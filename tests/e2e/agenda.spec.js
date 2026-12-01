import { expect, test } from '@playwright/test';

test('agenda estática conserva o aviso de lançamento', async ({ page }) => {
  await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: false, sitekey: null } }));
  await page.goto('/agenda/');
  await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  await expect(page.getByText(/Em breve você vai ver/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Quero participar' })).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark']) {
  test(`agenda, inscrição e pagamento (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const evento = {
      slug: 'encontro-teste', titulo: 'Encontro de teste (exemplo)', comunidade: 'proposito',
      data: '2030-04-15', hora: '20:00', valor: 60, descricao: 'Descrição do encontro (exemplo).',
      local_nome: 'Espaço de teste (exemplo)', inscricao_aberta: 1,
    };
    const modulosApp = [];
    const inscricoes = [];
    page.on('request', (req) => {
      if (new URL(req.url()).pathname.startsWith('/app/js/')) modulosApp.push(req.url());
    });
    await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: true, sitekey: 'sitekey-de-teste' } }));
    await page.route('**/api/public/eventos', (rota) => rota.fulfill({ json: [evento] }));
    await page.route('**/api/public/eventos/' + evento.slug, (rota) => rota.fulfill({ json: evento }));
    await page.route('**/api/public/inscricoes', (rota) => {
      inscricoes.push(rota.request().postDataJSON());
      return rota.fulfill({ status: 201, json: { pagamento: {
        pix_chave: 'pix@example.invalid', link_hotmart: 'https://pay.hotmart.com/exemplo', valor: 60,
      } } });
    });
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', (rota) => rota.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = { render(_, opcoes) { opcoes.callback('token-de-teste'); return 'widget'; },
        remove() {}, reset() {} };`,
    }));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (texto) => { window.chaveCopiada = texto; } },
      });
    });

    await page.goto('/agenda/');
    await expect(page.getByRole('heading', { name: 'Próximos encontros' })).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(18, 13, 15)' : 'rgb(248, 241, 242)');
    await page.getByRole('link', { name: evento.titulo }).click();
    await expect(page.getByRole('heading', { name: evento.titulo })).toBeVisible();
    await expect(page.getByText(evento.local_nome)).toBeVisible();
    await page.getByLabel('Seu nome').fill('Participante de teste (exemplo)');
    await page.getByLabel('WhatsApp').fill('(00) 90000-0010');
    await page.getByRole('button', { name: 'Quero participar' }).click();
    expect(inscricoes).toEqual([]);
    await expect(page.locator('input[name=consentimento]:invalid')).toHaveCount(1);
    await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
    await page.getByRole('button', { name: 'Quero participar' }).click();
    await expect(page.getByRole('heading', { name: 'Inscrição recebida!' })).toBeVisible();
    expect(inscricoes).toEqual([{
      slug: evento.slug, nome: 'Participante de teste (exemplo)', telefone: '(00) 90000-0010',
      consentimento: true, turnstile: 'token-de-teste',
    }]);
    await expect(page.getByRole('link', { name: 'Pagar no Hotmart' })).toHaveAttribute('href', 'https://pay.hotmart.com/exemplo');
    await page.getByRole('button', { name: 'Copiar chave Pix' }).click();
    await expect(page.getByRole('status')).toHaveText('Chave Pix copiada.');
    expect(await page.evaluate(() => window.chaveCopiada)).toBe('pix@example.invalid');
    await page.getByRole('button', { name: 'Alternar modo claro e escuro' }).click();
    await page.goto('/privacidade/');
    await expect(page.locator('body')).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(248, 241, 242)' : 'rgb(18, 13, 15)');
    await expect(page.getByRole('heading', { name: 'Política de privacidade' })).toBeVisible();
    await expect(page.getByRole('link', { name: /perfil Mais perto de Deus/ })).toBeVisible();
    expect(modulosApp).toEqual([]);
  });
}

test('landing: convite sobe para o topo só com a agenda ligada', async ({ page }) => {
  for (const ativa of [false, true]) {
    await page.route('**/api/public/agenda', (r) => r.fulfill({ json: { ativa, sitekey: null } }));
    await page.goto('/');
    await expect(page.locator('#palavra-frase')).not.toHaveText('Seja forte e corajosa.');
    const conviteAntes = () => page.evaluate(() => {
      const ordem = [...document.querySelectorAll('main > *')].map((el) => el.className.split(' ').at(-1));
      return ordem.findIndex((c) => c === 'convite' || c === 'no-topo') < ordem.indexOf('palavra');
    });
    if (ativa) await expect.poll(conviteAntes).toBe(true);
    else { await page.waitForLoadState('networkidle'); expect(await conviteAntes()).toBe(false); }
    await page.unroute('**/api/public/agenda');
  }
});

test('landing no notebook: Mais perto de Deus ocupa duas colunas e a grade fecha em 2 linhas', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/');
  const caixas = await page.locator('.projeto').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: Math.round(r.width) })));
  expect(new Set(caixas.map((c) => c.top)).size).toBe(2);
  expect(caixas[0].w).toBeGreaterThan(caixas[1].w * 1.8);
});
