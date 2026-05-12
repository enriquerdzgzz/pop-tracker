import { SHEET_TO_SIM } from '@/lib/typology-mapping';

let cache = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

function detectTipologia(title) {
  const isATK = /[AÁ]TIKO/i.test(title);
  const isPTK = /P[OÓ]RTIKO/i.test(title);
  const proyecto = isATK ? 'ATK' : isPTK ? 'PTK' : null;
  if (!proyecto) return null;

  let tipologia;
  if (/2\s*Rec.*2\s*Ba|2Rec2B/i.test(title)) tipologia = proyecto === 'ATK' ? '2Rec' : '2Rec2B';
  else if (/2\s*Rec.*1\s*Ba|2Rec1B/i.test(title)) tipologia = '2Rec1B';
  else if (/2\s*Rec/i.test(title)) tipologia = proyecto === 'ATK' ? '2Rec' : '2Rec2B';
  else if (/1\s*Rec/i.test(title)) tipologia = '1Rec';
  else if (/Loft|Open/i.test(title)) tipologia = 'Loft';
  else tipologia = 'Loft';

  const sheetKey = `${proyecto} ${tipologia}`;
  const m2Match = title.match(/\((\d+\.?\d*)\s*m/);
  const refMatch = title.match(/Ref:\s*(\S+)/);

  return {
    proyecto,
    tipologia,
    tipologia_sim: SHEET_TO_SIM[sheetKey] || sheetKey,
    m2: m2Match ? parseFloat(m2Match[1]) : 0,
    ref: refMatch ? refMatch[1] : '',
    sheetKey,
  };
}

function parseNum(s) {
  if (!s || s === '—' || s === '-') return null;
  const clean = s.replace(/[$,%\s]/g, '').replace(/,/g, '');
  const n = parseFloat(clean);
  return isNaN(n) ? null : n;
}

function parseCSV(text) {
  const lines = text.split('\n').map(l => l.split(',').map(c => c.trim().replace(/^"|"$/g, '')));
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const first = (line[0] || '').trim();

    if (/[—–\-]/.test(first) && (/[AÁ]TIKO/i.test(first) || /P[OÓ]RTIKO/i.test(first))) {
      const meta = detectTipologia(first);
      if (!meta) { i++; continue; }

      const headerRow = lines[i + 1] || [];
      const meses = headerRow.slice(1).filter(m => m && m !== 'Δ%' && m !== 'D%');

      const dataRows = {};
      const rowLabels = [
        'precio_desde_capi', 'msi_hasta', 'mensualidad_capi', 'pago_inicial_capi',
        'precio_desde_pub', 'mensualidad_pub', 'pago_inicial_pub', 'gap',
      ];

      for (let r = 0; r < 8 && (i + 2 + r) < lines.length; r++) {
        const row = lines[i + 2 + r] || [];
        const label = rowLabels[r];
        dataRows[label] = row.slice(1, meses.length + 1).map(parseNum);
      }

      const deltaRow = lines[i + 2] || [];
      const deltaVal = parseNum(deltaRow[deltaRow.length - 1]);

      const capi = meses.map((mes, mi) => ({
        mes,
        precio: dataRows.precio_desde_capi?.[mi] ?? null,
        msi: dataRows.msi_hasta?.[mi] ?? null,
        mensualidad: dataRows.mensualidad_capi?.[mi] ?? null,
        pago_inicial: dataRows.pago_inicial_capi?.[mi] ?? null,
      }));

      const publicado = meses.map((mes, mi) => ({
        mes,
        precio: dataRows.precio_desde_pub?.[mi] ?? null,
        mensualidad: dataRows.mensualidad_pub?.[mi] ?? null,
        pago_inicial: dataRows.pago_inicial_pub?.[mi] ?? null,
      }));

      const gaps = meses.map((mes, mi) => ({
        mes,
        gap_pct: dataRows.gap?.[mi] ?? null,
      }));

      blocks.push({
        ...meta,
        meses,
        capi,
        publicado,
        gaps,
        delta_pct: deltaVal,
        lastUpdated: new Date().toISOString(),
      });

      i += 11;
    } else {
      i++;
    }
  }

  return blocks;
}

export async function GET(request) {
  const url = process.env.GOOGLE_SHEET_HISTORICO_CSV_URL;
  if (!url) {
    return Response.json(
      { error: true, message: 'Configurar GOOGLE_SHEET_HISTORICO_CSV_URL en Vercel' },
      { status: 503 }
    );
  }

  const refresh = new URL(request.url).searchParams.has('refresh');
  if (!refresh && cache && Date.now() - cacheTime < CACHE_TTL) {
    return Response.json({ success: true, data: cache, fromCache: true });
  }

  try {
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`Sheet fetch failed: ${resp.status}`);
    const text = await resp.text();
    const data = parseCSV(text);
    cache = data;
    cacheTime = Date.now();
    return Response.json({ success: true, data, fromCache: false });
  } catch (err) {
    if (cache) {
      return Response.json({ success: true, data: cache, fromCache: true, staleError: err.message });
    }
    return Response.json({ error: true, message: err.message }, { status: 503 });
  }
}
