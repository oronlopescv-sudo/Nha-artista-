import { q } from '@/lib/db';

/** Estado do serviço. Sem segredos: só o essencial para o diagnóstico de produção. */
export async function GET() {
  let db = 'inacessível';
  let dbDetail = '';
  try {
    const r = await q<{ v: string }>(`SELECT current_setting('server_version') AS v`);
    db = `aceso (pg ${r[0]?.v ?? '?'})`;
  } catch (e) {
    dbDetail = `${(e as { code?: string }).code ?? ''} ${(e as { message?: string }).message ?? ''}`.trim().slice(0, 140);
  }
  return Response.json({
    ok: db.startsWith('aceso'),
    app: 'nha-artista',
    db,
    ...(dbDetail ? { dbDetail } : {}),
  });
}
