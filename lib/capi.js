/**
 * CAPI connection library — shared login, fetch, and parsing logic.
 * Mirrors the proven patterns from pop-pipeline.
 */

const API = process.env.CAPI_API_BASE || 'https://api.capisoftware.com.mx/popinvestments/capi-b/public/api';

const PROJECTS = [
  {
    id: 1, slug: 'atiko', proy: 'ATK', name: 'Átiko',
    unitTypes: [
      { id: 12, name: 'Departamentos' },
      { id: 20, name: 'Comercio' },
      { id: 43, name: 'Bodegas' },
      { id: 57, name: 'ACCESOS' },
    ],
  },
  {
    id: 3, slug: 'portiko', proy: 'PTK', name: 'Pórtiko',
    unitTypes: [
      { id: 30, name: 'Inventario Portiko' },
      { id: 39, name: 'Comercio' },
      { id: 44, name: 'Bodegas' },
      { id: 59, name: 'Accesos' },
    ],
  },
];

// Tipología mapping
const TIPO_MAP = {
  ATK: { A: 'Loft/OS', D: 'Loft/OS', C: '1R+1B', B: '2R+2B' },
  PTK: { A: 'Loft/OS', B: '1R+1B', D: '2R+1B', C: '2R+2B' },
};

// Excluded tipo_unidad values
const EXCLUDED_UNIT_TYPES = ['ACCESOS', 'Accesos', 'Bodegas', 'Bodega', 'Comercio'];

// In-memory cache
let _cache = null;
let _cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

// ── CAPI helpers ────────────────────────────────────────────────────────────

async function capiLogin() {
  const resp = await fetch(`${API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      grant_type: 'password',
      client_id: parseInt(process.env.CAPI_CLIENT_ID || '2'),
      client_secret: process.env.CAPI_CLIENT_SECRET || 'Eao2zeU7EJoFMHkTcwQxBgBYlAmYdxekhQqO7qN4',
      username: process.env.CAPI_USER,
      password: process.env.CAPI_PASSWORD,
      provider: false,
    }),
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`CAPI login HTTP ${resp.status}: ${text.substring(0, 200)}`);
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`CAPI login: non-JSON response`); }
  if (data.error) throw new Error(`CAPI login error: ${data.message}`);
  return `${data.token_type} ${data.access_token}`;
}

async function capiCall(url, method, token, body) {
  const opts = {
    method,
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'macro-modulo-id': '2',
      modulo_id: '5',
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const resp = await fetch(url, opts);
  const text = await resp.text();
  if (!resp.ok) throw new Error(`CAPI ${method} HTTP ${resp.status}: ${text.substring(0, 200)}`);
  try { return JSON.parse(text); } catch { throw new Error(`CAPI non-JSON response`); }
}

function parseInventarioRow(row, unitTypeName, grupo) {
  const unit = { tipo_unidad: unitTypeName, grupo };
  for (const cell of row) {
    if (cell.tipo_columna === 'unidad') {
      unit.nombre = cell.nombre;
      unit.estatus = cell.estatus;
      unit.estatus_color = cell.estatus_color;
      unit.estatus_id = cell.estatus_id;
      unit.unidad_detalle_id = cell.unidad_detalle_id;
    } else if (cell.tipo_columna === 'lista') {
      // With showOnlyListActive:true, CAPI returns exactly 1 lista cell = active price
      const val = cell.valor !== undefined && cell.valor !== null ? cell.valor : cell.nombre;
      unit.lista_activa = Number(val) || 0;
    } else if (['filtro', 'columna', 'precio', 'area'].includes(cell.tipo_columna) || cell.descripcion || cell.caption) {
      const key = (cell.descripcion || cell.caption || `col_${cell.columna_id}`).toLowerCase().replace(/\s+/g, '_');
      unit[key] = cell.valor !== undefined && cell.valor !== null ? cell.valor : cell.nombre;
    }
  }
  return unit;
}

function getUnitPrice(unit) {
  // Use lista_activa from showOnlyListActive:true
  if (unit.lista_activa && Number(unit.lista_activa) > 0) return Number(unit.lista_activa);
  return 0;
}

function isExcluded(unit) {
  if (EXCLUDED_UNIT_TYPES.includes(unit.tipo_unidad)) return true;
  if (EXCLUDED_UNIT_TYPES.includes(unit.tipo)) return true;
  // Exclude test records
  const nombre = (unit.nombre || '').toUpperCase();
  if (nombre === 'A1' || nombre === 'A9') return true;
  return false;
}

function isTestClient(name) {
  if (!name) return false;
  return name.toLowerCase().includes('prueba');
}

function mapTipologia(proy, tipo) {
  const map = TIPO_MAP[proy];
  return map ? (map[tipo] || null) : null;
}

// ── Main fetch ──────────────────────────────────────────────────────────────

async function fetchAllFromCAPI() {
  let token;
  try {
    token = await capiLogin();
  } catch (e) {
    await new Promise(r => setTimeout(r, 1000));
    token = await capiLogin();
  }

  const results = {};

  async function fetchProject(project) {
    const [inventarioResults, sepData, ventData] = await Promise.all([
      Promise.all(
        project.unitTypes.map(ut =>
          capiCall(`${API}/unidades_por_proyecto`, 'POST', token, {
            data: { proyecto_id: project.id, unidad_id: ut.id, agrupar: true, showOnlyListActive: true },
          }).then(invData => ({ invData, ut })).catch(() => null)
        )
      ),
      capiCall(`${API}/ventas-por-proyecto`, 'POST', token, {
        project_id: project.id, clientes_id: [], etapa: 'Separación', show_vencidas: false,
      }).catch(() => []),
      capiCall(`${API}/ventas-por-proyecto`, 'POST', token, {
        project_id: project.id, clientes_id: [], etapa: 'Venta', show_vencidas: false,
      }).catch(() => []),
    ]);

    const allUnits = [];
    for (const result of inventarioResults) {
      if (!result?.invData?.registros) continue;
      for (const reg of result.invData.registros) {
        if (!reg.data) continue;
        for (const row of reg.data) {
          allUnits.push(parseInventarioRow(row, result.ut.name, reg.grupo));
        }
      }
    }

    results[project.proy] = {
      project,
      inventario: allUnits,
      separaciones: Array.isArray(sepData) ? sepData : [],
      ventas: Array.isArray(ventData) ? ventData : [],
    };
  }

  await Promise.all(PROJECTS.map(p => fetchProject(p)));
  results._dataTimestamp = new Date().toISOString();
  return results;
}

// ── Exported functions ──────────────────────────────────────────────────────

export async function getCAPIData(forceRefresh = false) {
  if (!forceRefresh && _cache && Date.now() - _cacheTime < CACHE_TTL) {
    return { ..._cache, _meta: { fromCache: true, cacheAge: Math.round((Date.now() - _cacheTime) / 1000) } };
  }

  const rawData = await fetchAllFromCAPI();
  _cache = rawData;
  _cacheTime = Date.now();
  return { ...rawData, _meta: { fromCache: false, fetchedAt: new Date().toISOString() } };
}

export function processInventario(rawData) {
  const result = [];

  for (const proy of ['ATK', 'PTK']) {
    const projData = rawData[proy];
    if (!projData) continue;

    for (const unit of projData.inventario) {
      if (isExcluded(unit)) continue;

      const tipo = unit.tipo || '';
      const tipologia = mapTipologia(proy, tipo);
      if (!tipologia) continue;

      const precio = getUnitPrice(unit);
      const m2 = parseFloat(unit.total_m2 || unit.interior_m2 || 0);
      const precioM2 = m2 > 0 ? Math.round(precio / m2) : 0;

      // Find matching venta/separacion
      const nombre = unit.nombre || '';
      let cliente = null;
      let vendedor = null;
      let fechaVenta = null;
      let fechaEscrituracion = null;

      const ventas = projData.ventas || [];
      const separaciones = projData.separaciones || [];
      const allTransactions = [...ventas, ...separaciones];

      for (const tx of allTransactions) {
        if (String(tx.unidadClaves) === String(nombre)) {
          cliente = tx.prospecto_propietarios_all_names || tx.prospecto?.nombre_completo || null;
          vendedor = tx.vendedor?.nombre_completo || null;
          fechaVenta = tx.fecha_venta_efectiva || tx.fecha_programa_pagos || null;
          fechaEscrituracion = tx.fecha_escrituracion || null;
          break;
        }
      }

      // Skip test clients
      if (isTestClient(cliente)) continue;

      result.push({
        proyecto: proy,
        proyecto_nombre: projData.project.name,
        unidad: nombre,
        tipo,
        tipologia,
        m2,
        precio,
        precio_m2: precioM2,
        estatus: unit.estatus || 'Disponible',
        piso: unit.piso || '',
        vista: unit.vista || '',
        torre: unit.torre || '',
        recamaras: unit.recamaras || '',
        banos: unit.banos || '',
        tipo_de_inversion: unit.tipo_de_inversion || '',
        cliente,
        vendedor,
        fecha_venta: fechaVenta,
        fecha_escrituracion: fechaEscrituracion,
      });
    }
  }

  return result;
}

export function processResumen(inventario) {
  const resumen = {};

  for (const unit of inventario) {
    const key = `${unit.proyecto}-${unit.tipologia}`;
    if (!resumen[key]) {
      resumen[key] = {
        proyecto: unit.proyecto,
        proyecto_nombre: unit.proyecto_nombre,
        tipologia: unit.tipologia,
        total: 0,
        vendidas: 0,
        separadas: 0,
        disponibles: 0,
        bloqueadas: 0,
        precios: [],
        m2s: [],
        precios_m2: [],
      };
    }

    const r = resumen[key];
    r.total++;

    switch (unit.estatus) {
      case 'Vendido': r.vendidas++; break;
      case 'Separado': r.separadas++; break;
      case 'Disponible': r.disponibles++; break;
      case 'Bloqueado': r.bloqueadas++; break;
    }

    if (unit.precio > 0) r.precios.push(unit.precio);
    if (unit.m2 > 0) r.m2s.push(unit.m2);
    if (unit.precio_m2 > 0) r.precios_m2.push(unit.precio_m2);
  }

  return Object.values(resumen).map(r => ({
    proyecto: r.proyecto,
    proyecto_nombre: r.proyecto_nombre,
    tipologia: r.tipologia,
    total: r.total,
    vendidas: r.vendidas,
    separadas: r.separadas,
    disponibles: r.disponibles,
    bloqueadas: r.bloqueadas,
    remanentes: r.disponibles + r.bloqueadas,
    pct_vendidas: r.total > 0 ? Math.round((r.vendidas / r.total) * 100) : 0,
    pct_remanentes: r.total > 0 ? Math.round(((r.disponibles + r.bloqueadas) / r.total) * 100) : 0,
    precio_min: r.precios.length > 0 ? Math.min(...r.precios) : 0,
    precio_max: r.precios.length > 0 ? Math.max(...r.precios) : 0,
    precio_promedio: r.precios.length > 0 ? Math.round(r.precios.reduce((a, b) => a + b, 0) / r.precios.length) : 0,
    m2_promedio: r.m2s.length > 0 ? Math.round(r.m2s.reduce((a, b) => a + b, 0) / r.m2s.length * 10) / 10 : 0,
    precio_m2_promedio: r.precios_m2.length > 0 ? Math.round(r.precios_m2.reduce((a, b) => a + b, 0) / r.precios_m2.length) : 0,
    // For "desde" — minimum price among available units only
    precio_desde: (() => {
      // Not implemented here — computed on frontend from disponibles
      return r.precios.length > 0 ? Math.min(...r.precios) : 0;
    })(),
  }));
}

export { PROJECTS, TIPO_MAP, EXCLUDED_UNIT_TYPES };
