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
    await expect(page.locator('body')).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(18, 13, 15)' : 'rgb(250, 246, 242)');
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
    await expect(page.locator('body')).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(250, 246, 242)' : 'rgb(18, 13, 15)');
    await expect(page.getByRole('heading', { name: 'Política de privacidade' })).toBeVisible();
    await expect(page.getByRole('link', { name: /perfil Mais perto de Deus/ })).toBeVisible();
    expect(modulosApp).toEqual([]);
  });
}
