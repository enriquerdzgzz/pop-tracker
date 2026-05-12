import { readFileSync } from 'fs';
import { join } from 'path';

const META_PATH = join(process.cwd(), 'data', 'edm-metadata.json');

export async function GET() {
  try {
    const data = JSON.parse(readFileSync(META_PATH, 'utf-8'));
    return Response.json({ success: true, ...data });
  } catch {
    return Response.json({ success: true, lastUpdated: null, updatedBy: null });
  }
}
