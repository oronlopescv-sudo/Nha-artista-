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

/** O artista sobe a sua própria música no painel (via UI real). */
export async function uploadMusicByUi(page: Page, title: string) {
  await page.goto('/painel/publicacoes');
  await page.fill('#t-music', title);
  await page.setInputFiles('#f-music', 'e2e/fixtures/sonho-real.wav');
  await page.click('form:has(#t-music) button:has-text("Publicar")');
  // confirma na lista
  await expect(page.locator('.noti .tit', { hasText: title }).first()).toBeVisible({ timeout: 15_000 });
}

/** Uploads da equipa: admin adiciona música autorizada ao perfil do artista. */
export async function musicaAutorizadaByUi(page: Page, artistName: string, title: string) {
  await page.goto('/admin/musicas');
  await page.selectOption('#ma-artist', { label: artistName });
  await page.fill('#ma-title', title);
  await page.setInputFiles('#ma-file', 'e2e/fixtures/sonho-real.wav');
  await page.click('button:has-text("Adicionar música")');
  await expect(page.getByText('Música adicionada.').first()).toBeVisible({ timeout: 12_000 });
}

/** O admin liga o reprodutor de música do artista no separador Artistas. */
export async function ligaMusicaByUi(page: Page, artistName: string) {
  await page.goto('/admin/artistas');
  const row = page.locator('tr', { hasText: artistName }).first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  await row.getByRole('button', { name: 'Ligar música' }).click();
  await expect(page.getByText('Feito.').first()).toBeVisible({ timeout: 12_000 });
}

export async function createServiceByUi(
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
  await page.click('form:has(#ti-n) button:has-text("Criar serviço")');
  await expect(page.locator('.card', { hasText: data.title }).first()).toBeVisible({ timeout: 15_000 });
}

export async function openSlotByUi(page: Page, dt: string) {
  await page.goto('/painel/disponibilidade');
  await page.fill('#st', dt); // formato YYYY-MM-DDTHH:mm (local CV)
  await page.click('button:has-text("Abrir franja")');
  // sem engolir falha: se a franja não abrir, o teste tem de parar aqui
  await expect(page.getByText('Franja aberta.').first()).toBeVisible({ timeout: 12_000 });
}
