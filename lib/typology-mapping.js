/**
 * Bidirectional mapping between Google Sheet tipología names and simulator IDs.
 */

// Sheet name → simulator ID
export const SHEET_TO_SIM = {
  'ATK Loft': 'atk-os',
  'ATK 1Rec': 'atk-1r',
  'ATK 2Rec': 'atk-2r',
  'PTK Loft': 'ptk-a',
  'PTK 1Rec': 'ptk-b',
  'PTK 2Rec1B': 'ptk-d',
  'PTK 2Rec2B': 'ptk-c',
};

// simulator ID → sheet name
export const SIM_TO_SHEET = Object.fromEntries(
  Object.entries(SHEET_TO_SIM).map(([k, v]) => [v, k])
);

// CAPI sub-type letter → simulator tipología ID
export const SUBTYPE_TO_TIP = {
  ATK: { A: 'atk-os', D: 'atk-os', C: 'atk-1r', B: 'atk-2r' },
  PTK: { A: 'ptk-a', B: 'ptk-b', C: 'ptk-c', D: 'ptk-d' },
};

// Tipología metadata for charts/display
export const TIP_INFO = {
  'atk-os': { label: 'Open Space', short: 'ATK OS', proyecto: 'ATK', color: '#DC2626', dashType: 'os' },
  'atk-1r': { label: '1R+1B (C)', short: 'ATK 1R', proyecto: 'ATK', color: '#DC2626', dashType: '1r' },
  'atk-2r': { label: '2R+2B (B)', short: 'ATK 2R', proyecto: 'ATK', color: '#DC2626', dashType: '2r2b' },
  'ptk-a': { label: 'Loft / OS (A)', short: 'PTK OS', proyecto: 'PTK', color: '#7C3AED', dashType: 'os' },
  'ptk-b': { label: '1R+1B (B)', short: 'PTK 1R', proyecto: 'PTK', color: '#7C3AED', dashType: '1r' },
  'ptk-d': { label: '2R+1B (D)', short: 'PTK 2R1B', proyecto: 'PTK', color: '#7C3AED', dashType: '2r1b' },
  'ptk-c': { label: '2R+2B (C)', short: 'PTK 2R2B', proyecto: 'PTK', color: '#7C3AED', dashType: '2r2b' },
};

// Dash patterns for Recharts (by typology category)
export const DASH_PATTERNS = {
  os: '2 2',
  '1r': '8 4',
  '2r1b': '8 4 2 4',
  '2r2b': '',
};
