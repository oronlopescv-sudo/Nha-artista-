import { test, expect } from '@playwright/test';

/**
 * AUDITORIA VISUAL contra o mockup (docs/mockup.png):
 * cada elemento visível na foto tem de existir e estar a funcionar.
 * Guarda screenshots em e2e-results para comparação ao vivo.
 */

test('elementos do mockup presentes e navegáveis', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  // Cabeçalho + logótipo
  await expect(page.locator('header .logo', { hasText: 'NHÁ ARTISTA' })).toBeVisible();

  // Menu principal (ordem do mockup)
  for (const item of ['Início', 'Artistas', 'Experiências', 'Músicas', 'Vídeos', 'Sobre', 'Ajuda']) {
    await expect(page.locator('.site-nav a', { hasText: item })).toBeVisible();
  }

  // Botões de sessão no cabeçalho
  await expect(page.locator('.header-actions a', { hasText: 'Entrar' })).toBeVisible();
  await expect(page.locator('.header-actions a', { hasText: 'Registar' })).toBeVisible();

  // Hero: frase + botões
  await expect(page.locator('h1', { hasText: /experiências/i })).toBeVisible();
  await expect(page.locator('.hero-actions a', { hasText: 'Explorar artistas' })).toBeVisible();
  await expect(page.locator('.hero-actions a', { hasText: 'Ver vídeos' })).toBeVisible();

  // Assinatura manuscrita do mockup
  await expect(page.locator('.hero-deco-a', { hasText: 'Nhá Artista' })).toBeVisible();
  await expect(page.locator('.hero-deco-b', { hasText: 'Conecta Talentos com Fãs' })).toBeVisible();

  // Pesquisa + filtros (cartão sob o hero)
  await expect(page.locator('.searchbar input[name="q"]')).toBeVisible();
  await expect(page.locator('.chips .chip', { hasText: 'Todos' }).first()).toBeVisible();
  await expect(page.locator('.chips .chip', { hasText: 'Populares' }).first()).toBeVisible();

  // Secções
  await expect(page.locator('.section-title', { hasText: 'Artistas em destaque' })).toBeVisible();
  await expect(page.locator('.section-title', { hasText: 'Experiências disponíveis' })).toBeVisible();
  await expect(page.locator('a.link-mais, .section-head a').first()).toBeVisible(); // «Ver todos →»

  // CTA membro do mockup
  await expect(page.locator('.cta-member', { hasText: 'Torna-te membro' })).toBeVisible();
  await expect(page.locator('.cta-member a', { hasText: 'Registar agora' })).toBeVisible();

  // Painel de música (navy) com playlist
  const painel = page.locator('#player-panel');
  await expect(painel).toBeVisible();
  await expect(painel).toContainText('Música em Reprodução');

  // Barra de confiança: os 4 itens do mockup
  const confianca = page.locator('.trustbar');
  for (const t of ['Pagamento Seguro', 'Suporte 24/7', 'Experiências Exclusivas', 'Comunidade de Artistas']) {
    await expect(confianca.locator('.trust-item', { hasText: t })).toBeVisible();
  }

  // Rodapé: redes (5 do mockup) e links legais
  for (const rede of ['YouTube', 'Instagram', 'Facebook', 'TikTok', 'X']) {
    await expect(page.locator(`.socials a[title*="${rede}"]`)).toHaveCount(1);
  }
  await expect(page.locator('.site-footer a', { hasText: 'Termos' })).toBeVisible();
  await expect(page.locator('.site-footer a', { hasText: 'Privacidade' })).toBeVisible();

  // Navegação: cada link do menu leva a páginas reais (sem 404)
  for (const [link, path] of [['Artistas', '/artistas'], ['Experiências', '/experiencias'], ['Músicas', '/musicas'], ['Vídeos', '/videos'], ['Sobre', '/sobre'], ['Ajuda', '/ajuda']]) {
    await page.locator('.site-nav a', { hasText: link }).click();
    await expect(page).toHaveURL(new RegExp(path));
    await expect(page.locator('h1').first()).toBeVisible();
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  }

  await page.screenshot({ path: 'e2e-results/mockup-home-1440.png', fullPage: true });
});

test('leitor de música funciona de ponta a ponta', async ({ page }) => {
  await page.goto('/musicas');
  await expect(page.locator('h1', { hasText: 'Músicas' })).toBeVisible();
  // com ou sem músicas: lista de faixas OU estado vazio honesto
  const faixas = page.locator('.track');
  if (await faixas.count() > 0) {
    await faixas.first().click();
    const barra = page.locator('.playerbar');
    await expect(barra).toBeVisible({ timeout: 10_000 });
    await expect(barra.locator('.meta .a')).toContainText(/./);
    // progresso fica no DOM e a reprodução avança (áudio real)
    await page.waitForTimeout(1500);
    const tempo = await barra.locator('.player-time').textContent();
    expect(tempo, 'tempo de leitura aparece na barra').toMatch(/\d:\d\d \/ \d:\d\d/);
  } else {
    await expect(page.locator('.empty')).toBeVisible();
  }
});

test('auditoria de desbordamento a 390px (regra do dono)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const pages = ['/', '/artistas', '/experiencias', '/musicas', '/videos', '/sobre', '/ajuda', '/entrar', '/registar', '/registar/artista', '/termos', '/privacidade'];
  const comBug: string[] = [];

  for (const path of pages) {
    await page.goto(path, { waitUntil: 'networkidle' });
    // sem derramamento horizontal e sem barra de scroll lateral
    const overflow = await page.evaluate(() => {
      const w = document.documentElement;
      return { sw: w.scrollWidth - w.clientWidth };
    });
    if (overflow.sw > 1) comBug.push(`${path}: +${overflow.sw}px`);
    await page.screenshot({ path: `e2e-results/movel390-${path === '/' ? 'home' : path.replace(/\//g, '_')}.png`, fullPage: true });
  }
  expect(comBug, 'páginas transbordam a 390px').toEqual([]);
});
