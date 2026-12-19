import { q } from '@/lib/db';
import { json } from '@/lib/api';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return json({ ok: false }, 404);
  await q(`UPDATE works SET plays = plays + 1 WHERE id = $1 AND status = 'published'`, [n]);
  return json({ ok: true });
}
