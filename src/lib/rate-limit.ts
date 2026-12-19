
/** Limitador em memória por chave (IP ou user + rota). Simples, sem dependências (v1).
 *  Desligável com RATE_LIMIT=off (testes e2e locais). */
import { NextResponse } from 'next/server';

type Bucket = { n: number; reset: number };
const buckets = new Map<string, Bucket>();

const ENABLED = process.env.RATE_LIMIT !== 'off';

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  if (!ENABLED) return true;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  b.n += 1;
  if (b.n > limit) return false;
  return true;
}

export function ipOf(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0].trim() || 'local');
}

/** Resposta 429 com cabeçalho Retry-After — devolve-o quando o limite é excedido. */
export function tooMany(retryAfterS = 60) {
  return NextResponse.json(
    { error: 'Demasiadas tentativas. Aguarda um pouco e tenta de novo.' },
    { status: 429, headers: { 'Retry-After': String(retryAfterS) } },
  );
}
