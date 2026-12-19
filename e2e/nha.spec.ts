import { test, expect, type BrowserContext } from '@playwright/test';
import { RND, uploadMusicByUi, musicaAutorizadaByUi, ligaMusicaByUi, createServiceByUi, openSlotByUi } from './helpers';

const ADMIN = { email: 'admin@nhaartisa.cv', password: 'placeholder' };

async function adminCookie(context: BrowserContext): Promise<string> {
  const cookies = await context.cookies('http://127.0.0.1:3008');
  return cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}

test.describe.configure({ mode: 'serial' });

test('ciclo completo: fã → artista → aprovação → música da equipa → serviço → franja → contratação → pagamento manual → confirmação → conclusão → avaliação → payout → definições', async ({ page, context }) => {
  // aceita os diálogos de confirmação das ações
  page.on('dialog', (d) => d.accept());
  // orçamento próprio: este único teste atravessa ~30 navegações por rotas
  // distintas; no servidor dev a primeira compilação de cada rota leva 1-13 s,
  // logo os 90 s globais não chegam nem devendo interromper um passo a meio
  test.setTimeout(300_000);
  const r1 = RND();
  const r2 = RND();
  const fanEmail = `fan-${r1}@e2e.nha`;
  const artistEmail = `art-${r2}@e2e.nha`;
  const artistName = `Kira ${r2}`;
  const musicTitle = `Sonho Real ${r1}`;
  const teamMusicTitle = `Autorizada ${r1}`;
  const expTitle = `Chamada de vídeo ${r1}`;

  /* ---------- 1. registo de fã pela interface ---------- */
  await test.step('registar fã', async () => {
    await page.goto('/registar');
    await page.fill('#name', `Fã ${r1}`);
    await page.fill('#remail', fanEmail);
    await page.fill('#rpassword', 'passe-fan-12345');
    await page.click('button:has-text("Criar conta de fã")');
    await page.waitForURL('**/conta', { timeout: 20_000 });
    await expect(page.getByText('Encomendas no total')).toBeVisible();
    await page.context().clearCookies();
  });

  /* ---------- 2. registo de artista + aprovação pelo admin ---------- */
  await test.step('registar artista (pendente) e admin aprova', async () => {
    await page.goto('/registar/artista');
    await page.fill('#a-name', `${artistName} gestor`);
    await page.fill('#a-email', artistEmail);
    await page.fill('#a-pass', 'passe-artista-1234');
    await page.fill('#a-art', artistName);
    await page.fill('#a-tag', 'Morna nova com voz antiga');
    await page.fill('#a-bio', `A ${artistName} assina morna e funaná. Este perfil é de teste e2e.`);
    await page.selectOption('#a-cat', { index: 1 });
    await page.click('button:has-text("Registar como artista")');
    await page.waitForURL('**/painel', { timeout: 20_000 });
    await expect(page.getByText('Perfil em análise')).toBeVisible();
    await page.context().clearCookies();

    // admin vê a fila e aprova
    await page.goto('/entrar');
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/admin', { timeout: 20_000 });
    await page.goto('/admin/artistas');
    const row = page.locator('tr', { hasText: artistName }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.getByRole('button', { name: 'Aprovar' }).click();
    await expect(page.getByText('Feito.').first()).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();
  });

  /* ---------- 3. artista publica a sua música; equipa autoriza e liga ---------- */
  await test.step('artista publica a sua música no painel', async () => {
    await page.goto('/entrar');
    await page.fill('#email', artistEmail);
    await page.fill('#password', 'passe-artista-1234');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/painel', { timeout: 20_000 });
    await uploadMusicByUi(page, musicTitle);
    await page.context().clearCookies();
  });

  await test.step('equipa publica música autorizada e liga o reprodutor', async () => {
    await page.goto('/entrar');
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/admin', { timeout: 20_000 });
    await musicaAutorizadaByUi(page, artistName, teamMusicTitle);
    await ligaMusicaByUi(page, artistName);
    // ficha pública: as músicas aparecem porque o reprodutor está ligado
    await page.goto(`/artistas?q=${encodeURIComponent(artistName)}`);
    await page.locator('.artist-card', { hasText: artistName }).first().click();
    await expect(page.getByRole('heading', { name: 'Músicas' })).toBeVisible({ timeout: 15_000 });
    // a música que o próprio artista publicou anda na lista do perfil
    await expect(page.locator('.track', { hasText: musicTitle }).first()).toBeVisible({ timeout: 15_000 });
    // leitor de ponta a ponta (áudio real dentro do perfil)
    await page.locator('.track', { hasText: musicTitle }).first().click();
    const barra = page.locator('.playerbar');
    await expect(barra).toBeVisible({ timeout: 10_000 });
    const inicial = (await barra.locator('.player-time').textContent()) ?? '';
    await page.waitForFunction(
      (antes: string) => {
        const t = document.querySelector('.playerbar .player-time')?.textContent ?? '';
        return /\d:\d\d \/ \d:\d\d/.test(t) && t !== antes;
      },
      inicial,
      { timeout: 15_000 },
    );
    await page.context().clearCookies();
  });

  /* ---------- 4. cria experiência com franja + abre disponibilidade ---------- */
  await test.step('artista cria experiência com data', async () => {
    await page.goto('/entrar');
    await page.fill('#email', artistEmail);
    await page.fill('#password', 'passe-artista-1234');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/painel', { timeout: 20_000 });
    await createServiceByUi(page, { title: expTitle, kind: 'Videochamada privada', price: '25.50' });
    // franja para amanhã cedo
    const d = new Date(Date.now() + 26 * 3600 * 1000);
    const yy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    // franja fixa em 15:30 CV para bater com a etiqueta do site
    await openSlotByUi(page, `${yy}-${mm}-${dd}T15:30`);
    await page.context().clearCookies();
  });

  /* ---------- 5. fã descobre e reserva ---------- */
  await test.step('fã reserva a experiência', async () => {
    await page.goto('/entrar');
    await page.fill('#email', fanEmail);
    await page.fill('#password', 'passe-fan-12345');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/conta', { timeout: 20_000 });

    // catálogo do artista (pesquisa pelo nome — o catálogo pagina 24 por página)
    await page.goto(`/artistas?q=${encodeURIComponent(artistName)}`);
    const cardArtista = page.locator('.artist-card', { hasText: artistName }).first();
    await cardArtista.click();
    await expect(page.getByRole('heading', { name: /Serviços para contratar/i })).toBeVisible();
    await page.locator('.card.exp-card', { hasText: expTitle }).first().click();
    // espera de facto pela navegação: o clique do cartão demora (hidratação) e,
    // sem isto, o expect seguinte pode cair no perfil, onde há francas-âncora
    await page.waitForURL(/\/experiencias\/\d+/);

    // página da experiência: escolhe a franja
    await expect(page.locator('.slot', { hasText: '15:30' }).first()).toBeVisible({ timeout: 15_000 });
    await page.locator('.slot', { hasText: '15:30' }).first().click();
    await page.fill('#brief', 'Gostava de falar sobre a minha morna preferida.');
    // nome do fã já vem preenchido; submete
    await page.click('form button:has-text("Contratar")');
    await expect(page.getByText(/criada/i).first()).toBeVisible({ timeout: 15_000 });

    // pagamento manual (transferência) — sem Stripe na instalação de teste
    await page.click('button:has-text("Pago por transferência")');
    await page.waitForURL('**/conta/reservas', { timeout: 15_000 });
    await expect(page.locator('.badge', { hasText: 'Aguarda pagamento' }).first()).toBeVisible();
    await page.context().clearCookies();
  });

  /* ---------- 6. admin confirma o recebimento ---------- */
  await test.step('admin confirma pagamento manual', async () => {
    await page.goto('/entrar');
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/admin', { timeout: 20_000 });
    await page.goto('/admin/pagamentos');
    const btn = page.getByRole('button', { name: 'Confirmar recebimento' }).first();
    await btn.click();
    await expect(page.getByText('Encomenda ficou paga — artista avisado.').first()).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();
  });

  /* ---------- 7. artista confirma e conclui; fã avalia ---------- */
  await test.step('artista confirma, conclui e o fã avalia', async () => {
    await page.goto('/entrar');
    await page.fill('#email', artistEmail);
    await page.fill('#password', 'passe-artista-1234');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/painel', { timeout: 20_000 });
    await page.goto('/painel/reservas');
    const card = page.locator('.card', { hasText: expTitle }).first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByRole('button', { name: 'Confirmar' }).click();
    await expect(page.getByText('Feito.').first()).toBeVisible({ timeout: 12_000 });
    await card.getByRole('button', { name: 'Marcar concluída' }).click();
    await expect(page.getByText('Feito.').first()).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();

    // fã avalia
    await page.goto('/entrar');
    await page.fill('#email', fanEmail);
    await page.fill('#password', 'passe-fan-12345');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/conta', { timeout: 20_000 });
    await page.goto('/conta/reservas');
    const avaliar = page.getByRole('button', { name: /Avaliar «/ }).first();
    await avaliar.click();
    await page.fill('textarea', 'Escala de morna: cinco estrelas, repito de certeza.');
    await page.click('button:has-text("Publicar avaliação")');
    await expect(page.getByText('Obrigado! Avaliação publicada.').first()).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();
  });

  /* ---------- 8. comissão e payout: admin vê e paga ao artista ---------- */
  await test.step('admin paga o ganho ao artista com referência', async () => {
    await page.goto('/entrar');
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/admin', { timeout: 20_000 });
    await page.goto('/admin/pagamentos');
    const form = page.locator('form', { hasText: 'Marcar paga' }).first();
    await expect(form).toBeVisible({ timeout: 15_000 });
    await form.locator('input').fill('MULTICAIXA-TESTE-0001');
    await form.getByRole('button', { name: 'Marcar paga' }).click();
    await expect(page.getByText('Transferência marcada como paga.').first()).toBeVisible({ timeout: 12_000 });

    // definições: muda a comissão e guarda
    await page.goto('/admin/definicoes');
    await page.fill('#cr', '22');
    await page.click('button:has-text("Guardar definições")');
    await expect(page.getByText('Definições guardadas.')).toBeVisible({ timeout: 12_000 });
    // repõe 20%
    await page.fill('#cr', '20');
    await page.click('button:has-text("Guardar definições")');
    await expect(page.getByText('Definições guardadas.')).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();
  });

  /* ---------- 9. o artista vê o ganho ---------- */
  await test.step('artista vê ganhos e avaliação', async () => {
    await page.goto('/entrar');
    await page.fill('#email', artistEmail);
    await page.fill('#password', 'passe-artista-1234');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/painel', { timeout: 20_000 });
    await page.goto('/painel/pagamentos');
    await expect(page.getByText('Já recebido')).toBeVisible();
    await page.goto('/painel/avaliacoes');
    await expect(page.getByText('cinco estrelas')).toBeVisible();
    await page.context().clearCookies();
  });

  /* ---------- 10. denúncia + moderação ---------- */
  await test.step('fã denuncia, admin resolve', async () => {
    await page.goto('/entrar');
    await page.fill('#email', fanEmail);
    await page.fill('#password', 'passe-fan-12345');
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/conta', { timeout: 20_000 });

    // abre a ficha do artista e denuncia
    await page.goto(`/artistas?q=${encodeURIComponent(artistName)}`);
    await page.locator('.artist-card', { hasText: artistName }).first().click();
    await page.getByRole('button', { name: 'Denunciar' }).click();
    await page.fill('#rep-artist, textarea[id^="rep-"]', 'Teste de denúncia e2e.');
    await page.click('button:has-text("Enviar denúncia")');
    await expect(page.getByText('Recebida — obrigado')).toBeVisible({ timeout: 12_000 });
    await page.context().clearCookies();

    await page.goto('/entrar');
    await page.fill('#email', ADMIN.email);
    await page.fill('#password', ADMIN.password);
    await page.click('button:has-text("Entrar")');
    await page.waitForURL('**/admin', { timeout: 20_000 });
    await page.goto('/admin/denuncias');
    await page.fill('input[aria-label="Resolução"]', 'Sem incidente — teste e2e');
    await page.click('button:has-text("Resolver")');
    await expect(page.getByText('Denúncia resolvida.').first()).toBeVisible({ timeout: 12_000 });
  });
});
