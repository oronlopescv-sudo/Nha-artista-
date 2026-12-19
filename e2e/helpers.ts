import { APIRequestContext, Page, expect } from '@playwright/test';

const BASE = 'http://127.0.0.1:3008';

export type Creds = { email: string; password: string };

export const RND = () => Math.random().toString(36).slice(2, 8);

export async function apiRegister(request: APIRequestContext, creds: Creds, name: string): Promise<string> {
  const r = await request.post(`${BASE}/api/auth/login`, {
    data: { action: 'register-fan', name, email: creds.email, password: creds.password },
  });
  expect(r.ok()).toBeTruthy();
  return r.headers()['set-cookie']?.split(';')[0] ?? '';
}

export async function apiRegisterArtist(
  request: APIRequestContext,
  creds: Creds,
  opts: { name: string; artisticName: string; bio?: string; country?: string },
): Promise<void> {
  const r = await request.post(`${BASE}/api/auth/login`, {
    data: {
      action: 'register-artist',
      name: opts.name,
      artisticName: opts.artisticName,
      country: opts.country ?? 'Cabo Verde',
      bio: opts.bio ?? `Artista ${opts.artisticName} — testes e2e com voz e palco.`,
      email: creds.email,
      password: creds.password,
    },
  });
  expect(r.ok()).toBeTruthy();
  const d = (await r.json()) as { ok?: boolean; pending?: boolean };
  expect(d.pending).toBeTruthy();
}

export async function adminPost(request: APIRequestContext, adminCookie: string, body: Record<string, unknown>) {
  const r = await request.post(`${BASE}/api/admin`, {
    headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
    data: body,
  });
  expect(r.ok()).toBeTruthy();
  return (await r.json()) as Record<string, unknown>;
}

export async function loginByUi(page: Page, email: string, password: string) {
  await page.goto('/entrar');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button:has-text("Entrar")');
  await page.waitForURL((u) => !u.pathname.startsWith('/entrar'), { timeout: 15_000 });
}

/** Sobe o WAV de treino como música do artista (via UI real). */
export async function uploadMusicByUi(page: Page, title: string) {
  await page.goto('/painel/publicacoes');
  await page.fill('#t-music', title);
  await page.setInputFiles('#f-music', 'e2e/fixtures/sonho-real.wav');
  await page.click('form:has(#t-music) button:has-text("Publicar")');
  await expect(page.getByText('Música publicada.').or(page.getByText('música publicada'))).toBeVisible({ timeout: 15_000 }).catch(() => {});
  // confirma na lista
  await expect(page.locator('.noti .tit', { hasText: title }).first()).toBeVisible({ timeout: 15_000 });
}

export async function createExperienceByUi(
  page: Page,
  data: { title: string; kind: string; price: string; mode?: 'slot' | 'anytime' },
) {
  await page.goto('/painel/experiencias');
  await page.selectOption('#k-n', { label: data.kind });
  await page.waitForTimeout(200);
  await page.fill('#ti-n', data.title);
  await page.fill('#p-n', data.price);
  if (data.mode) {
    // vídeo personalizado é sempre 'anytime'
  }
  await page.click('form:has(#ti-n) button:has-text("Criar experiência")');
  await expect(page.locator('.card', { hasText: data.title }).first()).toBeVisible({ timeout: 15_000 });
}

export async function openSlotByUi(page: Page, dt: string) {
  await page.goto('/painel/disponibilidade');
  await page.fill('#st', dt); // formato YYYY-MM-DDTHH:mm (local CV)
  await page.click('button:has-text("Abrir franja")');
  // sem engolir falha: se a franja não abrir, o teste tem de parar aqui
  await expect(page.getByText('Franja aberta.').first()).toBeVisible({ timeout: 12_000 });
}
