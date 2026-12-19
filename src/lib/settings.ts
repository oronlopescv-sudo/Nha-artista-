import { q, one } from '@/lib/db';

export async function getSetting(key: string, fallback = ''): Promise<string> {
  const row = await one<{ value: string }>(`SELECT value FROM settings WHERE key = $1`, [key]);
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await q(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, value],
  );
}

export async function getCommissionRate(): Promise<number> {
  const raw = await getSetting('commission_rate', '20');
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 90) return 20;
  return Math.round(n);
}

export function splitPrice(priceCents: number, ratePct: number) {
  const commission = Math.round((priceCents * ratePct) / 100);
  return { commissionCents: commission, payoutCents: priceCents - commission };
}
