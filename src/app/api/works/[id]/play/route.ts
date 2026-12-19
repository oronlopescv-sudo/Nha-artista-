import { q } from '@/lib/db';
import { json } from '@/lib/api';
import { ipOf, rateLimit } from '@/lib/rate-limit';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // contador público: 30 reproduções por IP a cada 10 min — o botão "play" do leitor
  // não conta mais que isso de alguém a ouvir a sério, e trava o enchedor de contadores
  if (!rateLimit(`play:${ipOf(req)}`, 30, 600_000)) return json({ ok: false }, 429);
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return json({ ok: false }, 404);
  await q(`UPDATE works SET plays = plays + 1 WHERE id = $1 AND status = 'published'`, [n]);
  return json({ ok: true });
}
