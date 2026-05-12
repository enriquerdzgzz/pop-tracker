import { readFileSync } from 'fs';
import { join } from 'path';

const HISTORY_PATH = join(process.cwd(), 'data', 'price-history.json');

function readHistory() {
  try {
    return JSON.parse(readFileSync(HISTORY_PATH, 'utf-8'));
  } catch {
    return { entries: [] };
  }
}

export async function GET() {
  const data = readHistory();
  return Response.json({ success: true, entries: data.entries });
}
