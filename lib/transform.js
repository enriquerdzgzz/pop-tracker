/**
 * Transform CAPI inventario data into the formats needed by Simulator and Narrativa.
 */
import { TYP_CONFIGS, NARR_CONFIGS, RRSS_CONFIG } from './static-data';

// ── Estimate escrituracion date based on project and floor ──────────────────
function estimateEscrituracion(proyecto, piso) {
  if (proyecto === 'ATK') {
    const p = Math.max(Math.min(piso, 34), 12);
    const offset = Math.round((p - 12) / 22 * 8);
    const month = 3 + offset;
    return `2027-${String(month).padStart(2, '0')}`;
  } else {
    const p = Math.max(Math.min(piso, 32), 16);
    const offset = Math.round((p - 16) / 16 * 12);
    const totalMonth = 3 + offset;
    const year = 2028 + Math.floor((totalMonth - 1) / 12);
    const month = ((totalMonth - 1) % 12) + 1;
    return `${year}-${String(month).padStart(2, '0')}`;
  }
}

// ── Build ALL_TYPS from CAPI inventario ─────────────────────────────────────
export function buildAllTyps(inventario) {
  return TYP_CONFIGS.map(cfg => {
    const allUnits = inventario.filter(u => u.proyecto === cfg.proyecto && cfg.tipos.includes(u.tipo));
    const remaining = allUnits.filter(u => ['Disponible', 'Bloqueado'].includes(u.estatus));
    const disp = remaining.filter(u => u.estatus === 'Disponible');
    const bloq = remaining.filter(u => u.estatus === 'Bloqueado');
    const prices = remaining.map(u => u.precio).filter(p => p > 0);
    const m2s = remaining.map(u => u.m2).filter(m => m > 0);
    const sold = allUnits.filter(u => u.estatus === 'Vendido');
    const soldPrices = sold.map(u => u.precio).filter(p => p > 0);

    return {
      id: cfg.id,
      proj: cfg.proj,
      label: cfg.label,
      cat: cfg.cat,
      defJ: cfg.defJ,
      incVta: cfg.incVta,
      m2: m2s.length > 0 ? Math.round(m2s.reduce((a, b) => a + b, 0) / m2s.length * 100) / 100 : 0,
      uds: remaining.length,
      disp: disp.length,
      bloq: bloq.length,
      totOrig: allUnits.length,
      baseMin: prices.length > 0 ? Math.round(Math.min(...prices)) : 0,
      baseMax: prices.length > 0 ? Math.round(Math.max(...prices)) : 0,
      soldCount: sold.length,
      soldTotal: Math.round(soldPrices.reduce((a, b) => a + b, 0)),
    };
  });
}

// ── Build unit list for CAPI modelo tab ─────────────────────────────────────
export function buildUnits(inventario, proyecto) {
  return inventario
    .filter(u => u.proyecto === proyecto && ['Disponible', 'Bloqueado'].includes(u.estatus))
    .map(u => mapUnit(u, proyecto))
    .sort((a, b) => a.l - b.l);
}

// ── Build unit list including Separado for Tracker Final ────────────────────
export function buildUnitsAll(inventario, proyecto) {
  return inventario
    .filter(u => u.proyecto === proyecto && ['Disponible', 'Bloqueado', 'Separado'].includes(u.estatus))
    .map(u => mapUnit(u, proyecto))
    .sort((a, b) => a.l - b.l);
}

// ── Build complete unit list (all statuses including Vendido) ────────────────
export function buildUnitsComplete(inventario, proyecto) {
  return inventario
    .filter(u => u.proyecto === proyecto)
    .map(u => mapUnit(u, proyecto))
    .sort((a, b) => a.l - b.l);
}

function mapUnit(u, proyecto) {
  const statusMap = { Disponible: 'D', Bloqueado: 'B', Separado: 'S', Vendido: 'V' };
  return {
    u: u.unidad,
    s: statusMap[u.estatus] || u.estatus,
    t: u.tipo,
    m2: u.m2,
    p: parseInt(u.piso) || 0,
    l: Math.round(u.precio),
    e: estimateEscrituracion(proyecto, parseInt(u.piso) || 0),
    inv: u.tipo_de_inversion || '',
    vista: u.vista || '',
    tipologia: u.tipologia || '',
    recamaras: u.recamaras || '',
    banos: u.banos || '',
    precio_m2: u.precio_m2 || 0,
  };
}

// ── Build Narrativa Control data ────────────────────────────────────────────
export function buildNarrativaData(inventario) {
  return NARR_CONFIGS.map(cfg => {
    const allUnits = inventario.filter(u => u.proyecto === cfg.proyecto && cfg.tipos.includes(u.tipo));
    const remaining = allUnits.filter(u => ['Disponible', 'Bloqueado'].includes(u.estatus));
    const disp = remaining.filter(u => u.estatus === 'Disponible');
    const bloq = remaining.filter(u => u.estatus === 'Bloqueado');
    const prices = allUnits.map(u => u.precio).filter(p => p > 0);
    const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;
    const dispPrices = disp.map(u => u.precio).filter(p => p > 0);
    const cheapest = dispPrices.length > 0 ? Math.min(...dispPrices) : null;
    const cheapestUnit = cheapest ? disp.find(u => Math.round(u.precio) === Math.round(cheapest)) : null;

    const rrss = RRSS_CONFIG[cfg.key] || {};

    return {
      proj: cfg.proj,
      tipo: cfg.tipo,
      sub: cfg.sub,
      m2: cfg.m2avg,
      capi: avgPrice,
      capiPm2: cfg.m2avg > 0 ? Math.round(avgPrice / cfg.m2avg) : 0,
      rrss: rrss.rrss || null,
      rrssPm2: rrss.rrssPm2 || null,
      rrssNota: rrss.rrssNota || '',
      dispMin: cheapest ? Math.round(cheapest) : null,
      dispMinU: cheapestUnit ? `${cheapestUnit.unidad} (P${cheapestUnit.piso})` : null,
      dispMinPm2: cheapest && cfg.m2avg > 0 ? Math.round(cheapest / cfg.m2avg) : null,
      udsDisp: disp.length,
      udsBloq: bloq.length,
      udsTotal: remaining.length,
      edm: cfg.edm,
      edmProm: cfg.edmProm,
      jalon: cfg.jalon,
      totOrig: allUnits.length || cfg.totOrigFallback,
    };
  });
}
