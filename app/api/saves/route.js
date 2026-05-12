import { cookies } from 'next/headers';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const SAVES_PATH = join(process.cwd(), 'data', 'saves.json');
const HISTORY_PATH = join(process.cwd(), 'data', 'price-history.json');

function readSaves() {
  try {
    return JSON.parse(readFileSync(SAVES_PATH, 'utf-8'));
  } catch {
    return { saves: [] };
  }
}

function writeSaves(data) {
  writeFileSync(SAVES_PATH, JSON.stringify(data, null, 2));
}

export async function GET() {
  const data = readSaves();
  return Response.json({ success: true, saves: data.saves });
}

export async function POST(request) {
  const cookieStore = await cookies();
  const role = cookieStore.get('pop-role')?.value;

  if (role !== 'admin') {
    return Response.json({ error: true, message: 'Solo admin puede guardar' }, { status: 403 });
  }

  const { author, description, snapshot } = await request.json();

  if (!author || !description || !snapshot) {
    return Response.json({ error: true, message: 'Faltan campos' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const save = {
    id,
    timestamp: new Date().toISOString(),
    author,
    description,
    snapshot,
  };

  const data = readSaves();
  data.saves.push(save);
  writeSaves(data);

  // Append to price-history if snapshot has priceSnapshot
  if (snapshot.priceSnapshot) {
    try {
      let histData;
      try { histData = JSON.parse(readFileSync(HISTORY_PATH, 'utf-8')); } catch { histData = { entries: [] }; }
      histData.entries.push({
        timestamp: save.timestamp,
        source: `save_${author.toLowerCase()}`,
        prices: snapshot.priceSnapshot,
      });
      writeFileSync(HISTORY_PATH, JSON.stringify(histData, null, 2));
    } catch { /* best-effort */ }
  }

  // Try to commit to git
  try {
    const { execSync } = await import('child_process');
    execSync(`cd "${process.cwd()}" && git add data/saves.json data/price-history.json && git commit -m "save: ${description.slice(0, 50)} — ${author}"`, {
      timeout: 10000,
      stdio: 'pipe',
    });
  } catch {
    // Git commit is best-effort
  }

  return Response.json({ success: true, save });
}
