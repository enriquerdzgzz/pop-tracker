/**
 * Static data: competition, strategy defaults, EDM, RRSS config.
 * EDM data se actualiza mensualmente. Strategy defaults son decisiones de negocio.
 */

// ── Colors ──────────────────────────────────────────────────────────────────
export const ATK = '#DC2626';
export const PTK = '#7C3AED';
export const GOLD = '#F59E0B';
export const GREEN = '#10B981';
export const RED = '#EF4444';

// ── Formatters ──────────────────────────────────────────────────────────────
export const fmtM = (n) => n ? `$${(n / 1e6).toFixed(2)}M` : '—';
export const fmtK = (n) => n ? `$${Math.round(n / 1000)}K` : '—';
export const fmtF = (n) => n ? `$${n.toLocaleString('es-MX', { maximumFractionDigits: 0 })}` : '—';
export const fmtPct = (n) => n != null ? `${(n * 100).toFixed(1)}%` : '—';
export const fmtPm2 = (n) => n ? `$${Math.round(n).toLocaleString()}/m²` : '—';
export const fmtN = (n) => n ? `$${Math.round(n).toLocaleString()}` : '—';

// ── Tipologia configs (strategy defaults) ───────────────────────────────────
export const TYP_CONFIGS = [
  { id: 'atk-os', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['A', 'D'], label: 'Open Space', cat: 'os', defJ: 6, incVta: 1.0 },
  { id: 'ptk-a', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['A'], label: 'Loft / OS (A)', cat: 'os', defJ: 0, incVta: 0.5 },
  { id: 'atk-1r', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['C'], label: '1R+1B (C)', cat: '1r', defJ: 10, incVta: 1.5 },
  { id: 'ptk-b', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['B'], label: '1R+1B (B)', cat: '1r', defJ: 0, incVta: 0.5 },
  { id: 'ptk-d', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['D'], label: '2R+1B (D)', cat: '2r1b', defJ: 0, incVta: 0.5 },
  { id: 'atk-2r', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['B'], label: '2R+2B (B)', cat: '2r', defJ: 14, incVta: 2.0 },
  { id: 'ptk-c', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['C'], label: '2R+2B (C)', cat: '2r', defJ: 0, incVta: 0.5 },
];

// ── Competition data (from EDM) ─────────────────────────────────────────────
export const COMP_DATA = [
  { name: 'RIBA Santa Lucía', cat: 'os', m2: 33, price: 3700000, pm2: 112121, entrega: '2028' },
  { name: 'Barrio Sta Lucía', cat: 'os', m2: 38.5, price: 4500000, pm2: 116883, entrega: '2028' },
  { name: 'Monteleva', cat: 'os', m2: 47.8, price: 4349800, pm2: 91000, entrega: '2027' },
  { name: 'El Fundador', cat: 'os', m2: 40, price: 3800000, pm2: 95000, entrega: '2028' },
  { name: 'Monteleva', cat: '1r', m2: 50.32, price: 4700000, pm2: 93402, entrega: '2027' },
  { name: 'Torre Diego', cat: '1r', m2: 46.77, price: 4800000, pm2: 102630, entrega: '2028' },
  { name: 'Novus Fundidora', cat: '1r', m2: 53, price: 5682645, pm2: 107240, entrega: '2026' },
  { name: 'RIBA Santa Lucía', cat: '1r', m2: 44, price: 4700000, pm2: 106818, entrega: '2028' },
  { name: 'Barrio Sta Lucía', cat: '1r', m2: 47.7, price: 4481703, pm2: 93956, entrega: '2028' },
  { name: 'Novus Fundidora', cat: '2r', m2: 64.92, price: 6816600, pm2: 105000, entrega: '2026' },
  { name: 'RIBA Santa Lucía', cat: '2r', m2: 59, price: 5300000, pm2: 89831, entrega: '2028' },
  { name: 'Torre Diego', cat: '2r', m2: 77.59, price: 6100000, pm2: 78618, entrega: '2028' },
  { name: 'Monteleva', cat: '2r', m2: 68.52, price: 5200000, pm2: 75890, entrega: '2027' },
  { name: 'El Fundador', cat: '2r', m2: 60, price: 5100000, pm2: 85000, entrega: '2028' },
  { name: 'Barrio Sta Lucía', cat: '2r', m2: 82.5, price: 7240847, pm2: 87768, entrega: '2028' },
];

// ── CAPI Model pool configs ─────────────────────────────────────────────────
export const POOL_CFG = {
  A: { l: 'OS(A)', c: '#3B82F6', inc: 1 },
  D: { l: 'OS(D)', c: '#60A5FA', inc: 1 },
  C: { l: '1R(C)', c: '#F59E0B', inc: 1.5 },
  B: { l: '2R(B)', c: '#8B5CF6', inc: 2 },
};
export const PTK_POOL = {
  A: { l: 'Loft(A)', c: '#A78BFA', inc: 0.5 },
  B: { l: '1R(B)', c: '#C084FC', inc: 0.5 },
  C: { l: '2R2B(C)', c: '#E879F9', inc: 0.5 },
  D: { l: '2R1B(D)', c: '#F0ABFC', inc: 0.5 },
};

// ── ATK CAPI pools (display grouping) ───────────────────────────────────────
export const ATK_POOLS = [
  { types: ['A', 'D'], label: 'OPEN SPACE', sub: '' },
  { types: ['C'], label: '1R+1B', sub: '' },
  { types: ['B'], label: '2R+2B', sub: '' },
];
export const PTK_POOLS = [
  { types: ['A'], label: 'LOFT / OS (A)', cfg: PTK_POOL.A },
  { types: ['B'], label: '1R+1B (B)', cfg: PTK_POOL.B },
  { types: ['D'], label: '2R+1B (D)', cfg: PTK_POOL.D },
  { types: ['C'], label: '2R+2B (C)', cfg: PTK_POOL.C },
];

// ── Months timeline ─────────────────────────────────────────────────────────
export const MONTHS = [
  'Feb 2026', 'Mar 2026', 'Abr 2026', 'May 2026', 'Jun 2026', 'Jul 2026',
  'Ago 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dic 2026',
  'Ene 2027', 'Feb 2027', 'Mar 2027',
];

// ── Narrativa Control: RRSS config (lo que se publica en campaña) ───────────
export const RRSS_CONFIG = {
  'ATK-A': { rrss: 4200000, rrssPm2: 108132, rrssNota: 'Precio "desde" en anuncios Meta y sitio web' },
  'ATK-D': { rrss: null, rrssPm2: null, rrssNota: 'No se publica aparte, va dentro del "desde $4.2M"' },
  'ATK-C': { rrss: null, rrssPm2: null, rrssNota: 'No se publica como tipología independiente' },
  'ATK-B': { rrss: 5200000, rrssPm2: 82617, rrssNota: 'Precio "2 recámaras desde" en anuncios' },
  'PTK-A': { rrss: 4207678, rrssPm2: 105192, rrssNota: 'Precio "desde" PTK en anuncios' },
  'PTK-B': { rrss: 4646000, rrssPm2: 94816, rrssNota: '$4.6M en comunicación 1 recámara' },
  'PTK-D': { rrss: 5118000, rrssPm2: 86746, rrssNota: '$5.1M en comunicación 2 recámaras' },
  'PTK-C': { rrss: 5486000, rrssPm2: 85813, rrssNota: 'Precio hasta $5.76M' },
};

// ── Narrativa Control: EDM data per tipologia (Marzo 2026) ──────────────────
export const NARR_CONFIGS = [
  {
    key: 'ATK-A', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['A', 'D'],
    tipo: 'Loft A-1', sub: 'N29-35 · 38.84m²', m2avg: 38.84,
    jalon: 6, totOrigFallback: 70,
    edm: [
      { n: 'RIBA', m2: 33, p: 3800000, pm2: 115152, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL T1', m2: 39.8, p: 4133962, pm2: 103868, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL T2', m2: 38.5, p: 4607844, pm2: 119684, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva', m2: 47.8, p: 4690000, pm2: 98117, zona: 'Sta Lucía', ent: 2027 },
      { n: 'El Fundador', m2: 40, p: 4600000, pm2: 115000, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Vía Zócalo Taller', m2: 45.72, p: 4500000, pm2: 98425, zona: 'Centro', ent: 2027 },
      { n: 'Vía Zócalo Studio', m2: 52.99, p: 4586950, pm2: 86563, zona: 'Centro', ent: 2027 },
      { n: 'Amelia A1', m2: 43, p: 3612000, pm2: 84000, zona: 'Centro', ent: 2028 },
      { n: 'Amelia A2', m2: 44.5, p: 3438000, pm2: 77258, zona: 'Centro', ent: 2028 },
      { n: 'Semillero', m2: 31.19, p: 3019614, pm2: 96814, zona: 'Centro', ent: 2028 },
      { n: 'Libertad HO', m2: 33, p: 2500000, pm2: 75758, zona: 'Centro', ent: 2027 },
      { n: 'Amará', m2: 57, p: 4800000, pm2: 84211, zona: 'Centro', ent: 2027 },
    ], edmProm: 96238,
  },
  {
    key: 'ATK-D', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['D'],
    tipo: 'D - 1R', sub: 'N28-35 · 38.84m²', m2avg: 38.84,
    jalon: 10, totOrigFallback: 42,
    edm: [
      { n: 'RIBA B', m2: 44, p: 4777390, pm2: 108577, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Torre Diego 1A', m2: 46.77, p: 4817294, pm2: 103000, zona: 'Centro', ent: 2028 },
      { n: 'Barrio SL N1', m2: 47.7, p: 4700635, pm2: 98546, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL N2', m2: 47.6, p: 4847394, pm2: 101836, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva A1', m2: 50.32, p: 4690000, pm2: 93203, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Novus T7', m2: 58.33, p: 5682645, pm2: 97422, zona: 'Fundidora', ent: 2027 },
      { n: 'Semillero B', m2: 41.16, p: 3785096, pm2: 91961, zona: 'Centro', ent: 2028 },
      { n: 'Qorus Lennon', m2: 46, p: 3641773, pm2: 79169, zona: 'Centro', ent: 2028 },
      { n: 'Amelia A3', m2: 46, p: 3780000, pm2: 82174, zona: 'Centro', ent: 2028 },
      { n: 'Somara A1', m2: 52.88, p: 4200000, pm2: 79425, zona: 'Centro', ent: 2027 },
      { n: 'Adiana H', m2: 36, p: 3206000, pm2: 89056, zona: 'Centro', ent: 2027 },
      { n: 'Adiana F', m2: 38, p: 3270000, pm2: 86053, zona: 'Centro', ent: 2027 },
    ], edmProm: 92452,
  },
  {
    key: 'ATK-C', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['C'],
    tipo: 'C - 1R+1B', sub: '47.5-49.9m²', m2avg: 48.7,
    jalon: 10, totOrigFallback: 42,
    edm: [
      { n: 'RIBA B', m2: 44, p: 4777390, pm2: 108577, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Torre Diego 1A', m2: 46.77, p: 4817294, pm2: 103000, zona: 'Centro', ent: 2028 },
      { n: 'Torre Diego 1E', m2: 62.08, p: 5260756, pm2: 84742, zona: 'Centro', ent: 2028 },
      { n: 'Barrio SL N1', m2: 47.7, p: 4700635, pm2: 98546, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva A1', m2: 50.32, p: 4690000, pm2: 93203, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Novus T7', m2: 58.33, p: 5682645, pm2: 97422, zona: 'Fundidora', ent: 2027 },
      { n: 'Dualia B1', m2: 58.15, p: 4916323, pm2: 84546, zona: 'Centro', ent: 2028 },
      { n: 'Dualia B2', m2: 58.49, p: 4700000, pm2: 80356, zona: 'Centro', ent: 2028 },
      { n: 'Somara A2', m2: 61.42, p: 4600000, pm2: 74894, zona: 'Centro', ent: 2027 },
      { n: 'Somara A3', m2: 61.91, p: 4900000, pm2: 79147, zona: 'Centro', ent: 2027 },
      { n: 'Libertad HO', m2: 50, p: 6400000, pm2: 128000, zona: 'Centro', ent: 2027 },
    ], edmProm: 93858,
  },
  {
    key: 'ATK-B', proj: 'ÁTIKO', proyecto: 'ATK', tipos: ['B'],
    tipo: 'B - 2R+2B', sub: '62.89-63m²', m2avg: 62.95,
    jalon: 14, totOrigFallback: 82,
    edm: [
      { n: 'RIBA C', m2: 59, p: 5200000, pm2: 88136, zona: 'Sta Lucía', ent: 2028 },
      { n: 'RIBA D', m2: 73, p: 6800000, pm2: 93151, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Torre Diego 2B', m2: 77.59, p: 7511087, pm2: 96805, zona: 'Centro', ent: 2028 },
      { n: 'Monteleva B', m2: 68.52, p: 5438500, pm2: 79371, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Monteleva C', m2: 79.23, p: 5845900, pm2: 73784, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Barrio SL DT', m2: 82.5, p: 7896506, pm2: 95715, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Parq SL B', m2: 60, p: 5188574, pm2: 86476, zona: 'Sta Lucía', ent: 2027 },
      { n: 'El Fundador', m2: 60, p: 5400000, pm2: 90000, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Vía Zócalo A', m2: 64.06, p: 5252229, pm2: 81989, zona: 'Centro', ent: 2027 },
      { n: 'Amelia B', m2: 69.5, p: 5846000, pm2: 84115, zona: 'Centro', ent: 2028 },
      { n: 'Novus T3', m2: 85, p: 7763691, pm2: 91338, zona: 'Fundidora', ent: 2027 },
      { n: 'Qorus Cerati', m2: 85, p: 6295108, pm2: 74060, zona: 'Centro', ent: 2028 },
      { n: 'Dualia C3', m2: 77.78, p: 5404666, pm2: 69487, zona: 'Centro', ent: 2028 },
      { n: 'Norcéntrico B', m2: 64, p: 4400000, pm2: 68750, zona: 'Centro', ent: 2028 },
      { n: 'Somara B1', m2: 73.54, p: 5400000, pm2: 73429, zona: 'Centro', ent: 2027 },
      { n: 'Somara B2', m2: 83.71, p: 6300000, pm2: 75260, zona: 'Centro', ent: 2027 },
      { n: 'Adiana G', m2: 55, p: 4370000, pm2: 79455, zona: 'Centro', ent: 2027 },
      { n: 'Adiana A', m2: 60, p: 4690000, pm2: 78167, zona: 'Centro', ent: 2027 },
      { n: 'Amará B', m2: 72.5, p: 6100000, pm2: 84138, zona: 'Centro', ent: 2027 },
    ], edmProm: 82296,
  },
  {
    key: 'PTK-A', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['A'],
    tipo: 'A - Loft/OS', sub: '39.87-40.85m²', m2avg: 39.87,
    jalon: 0, totOrigFallback: 108,
    edm: [
      { n: 'RIBA', m2: 33, p: 3800000, pm2: 115152, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL T1', m2: 39.8, p: 4133962, pm2: 103868, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL T2', m2: 38.5, p: 4607844, pm2: 119684, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva', m2: 47.8, p: 4690000, pm2: 98117, zona: 'Sta Lucía', ent: 2027 },
      { n: 'El Fundador', m2: 40, p: 4600000, pm2: 115000, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Vía Zócalo Taller', m2: 45.72, p: 4500000, pm2: 98425, zona: 'Centro', ent: 2027 },
      { n: 'Amelia A1', m2: 43, p: 3612000, pm2: 84000, zona: 'Centro', ent: 2028 },
      { n: 'Semillero', m2: 31.19, p: 3019614, pm2: 96814, zona: 'Centro', ent: 2028 },
      { n: 'Amará', m2: 57, p: 4800000, pm2: 84211, zona: 'Centro', ent: 2027 },
    ], edmProm: 101697,
  },
  {
    key: 'PTK-B', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['B'],
    tipo: 'B - 1R+1B', sub: '48.28-49.53m²', m2avg: 49,
    jalon: 0, totOrigFallback: 112,
    edm: [
      { n: 'RIBA B', m2: 44, p: 4777390, pm2: 108577, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Torre Diego 1A', m2: 46.77, p: 4817294, pm2: 103000, zona: 'Centro', ent: 2028 },
      { n: 'Barrio SL N1', m2: 47.7, p: 4700635, pm2: 98546, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Barrio SL N2', m2: 47.6, p: 4847394, pm2: 101836, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva A1', m2: 50.32, p: 4690000, pm2: 93203, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Novus T7', m2: 58.33, p: 5682645, pm2: 97422, zona: 'Fundidora', ent: 2027 },
      { n: 'Semillero B', m2: 41.16, p: 3785096, pm2: 91961, zona: 'Centro', ent: 2028 },
      { n: 'Qorus Lennon', m2: 46, p: 3641773, pm2: 79169, zona: 'Centro', ent: 2028 },
      { n: 'Somara A1', m2: 52.88, p: 4200000, pm2: 79425, zona: 'Centro', ent: 2027 },
      { n: 'Dualia B1', m2: 58.15, p: 4916323, pm2: 84546, zona: 'Centro', ent: 2028 },
      { n: 'Adiana H', m2: 36, p: 3206000, pm2: 89056, zona: 'Centro', ent: 2027 },
    ], edmProm: 93249,
  },
  {
    key: 'PTK-D', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['D'],
    tipo: 'D - 2R+1B', sub: '59.44m²', m2avg: 59.44,
    jalon: 0, totOrigFallback: 38,
    edm: [
      { n: 'RIBA C', m2: 59, p: 5200000, pm2: 88136, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Monteleva B', m2: 68.52, p: 5438500, pm2: 79371, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Parq SL B', m2: 60, p: 5188574, pm2: 86476, zona: 'Sta Lucía', ent: 2027 },
      { n: 'El Fundador', m2: 60, p: 5400000, pm2: 90000, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Vía Zócalo A', m2: 64.06, p: 5252229, pm2: 81989, zona: 'Centro', ent: 2027 },
      { n: 'Amelia B', m2: 69.5, p: 5846000, pm2: 84115, zona: 'Centro', ent: 2028 },
      { n: 'Dualia C3', m2: 77.78, p: 5404666, pm2: 69487, zona: 'Centro', ent: 2028 },
      { n: 'Somara B1', m2: 73.54, p: 5400000, pm2: 73429, zona: 'Centro', ent: 2027 },
      { n: 'Adiana G', m2: 55, p: 4370000, pm2: 79455, zona: 'Centro', ent: 2027 },
      { n: 'Norcéntrico A', m2: 63, p: 4300000, pm2: 68254, zona: 'Centro', ent: 2028 },
    ], edmProm: 80071,
  },
  {
    key: 'PTK-C', proj: 'PÓRTIKO', proyecto: 'PTK', tipos: ['C'],
    tipo: 'C - 2R+2B', sub: '63.93m²', m2avg: 63.93,
    jalon: 0, totOrigFallback: 27,
    edm: [
      { n: 'RIBA C', m2: 59, p: 5200000, pm2: 88136, zona: 'Sta Lucía', ent: 2028 },
      { n: 'RIBA D', m2: 73, p: 6800000, pm2: 93151, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Torre Diego 2B', m2: 77.59, p: 7511087, pm2: 96805, zona: 'Centro', ent: 2028 },
      { n: 'Monteleva B', m2: 68.52, p: 5438500, pm2: 79371, zona: 'Sta Lucía', ent: 2027 },
      { n: 'Barrio SL DT', m2: 82.5, p: 7896506, pm2: 95715, zona: 'Sta Lucía', ent: 2028 },
      { n: 'El Fundador', m2: 60, p: 5400000, pm2: 90000, zona: 'Sta Lucía', ent: 2028 },
      { n: 'Vía Zócalo A', m2: 64.06, p: 5252229, pm2: 81989, zona: 'Centro', ent: 2027 },
      { n: 'Novus T3', m2: 85, p: 7763691, pm2: 91338, zona: 'Fundidora', ent: 2027 },
      { n: 'Amará B', m2: 72.5, p: 6100000, pm2: 84138, zona: 'Centro', ent: 2027 },
      { n: 'Somara B1', m2: 73.54, p: 5400000, pm2: 73429, zona: 'Centro', ent: 2027 },
      { n: 'Adiana B', m2: 65, p: 5070000, pm2: 78000, zona: 'Centro', ent: 2027 },
      { n: 'Norcéntrico B', m2: 64, p: 4400000, pm2: 68750, zona: 'Centro', ent: 2028 },
    ], edmProm: 85068,
  },
];
