import { expect, test } from '@playwright/test';

async function preparar(page, { ativo = true, instalado = true, push = true, ios = false, caminho = '/app/#/admin', inscrito = false, chaveAntiga = false } = {}) {
  const pedidos = [];
  await page.route('**/api/**', async (rota) => {
    const path = new URL(rota.request().url()).pathname;
    if (path === '/api/saude') return rota.fulfill({ json: { ok: true } });
    if (path === '/api/admin/push') {
      const metodo = rota.request().method();
      if (metodo === 'GET') return rota.fulfill({ json: { ativa: ativo, chave: ativo ? 'BA' + 'A'.repeat(85) : null } });
      pedidos.push([metodo, rota.request().postDataJSON()]);
      return rota.fulfill({ json: { ok: true } });
    }
    return rota.fulfill({ json: [] });
  });
  await page.addInitScript(({ instalado, push, ios, inscrito, chaveAntiga }) => {
    localStorage.setItem('carol-token', (Date.now() + 60_000) + '.carol.teste');
    const media = window.matchMedia.bind(window);
    window.matchMedia = (query) => query === '(display-mode: standalone)' ? { matches: instalado } : media(query);
    if (ios) Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' });
    if (push) Object.defineProperty(window, 'PushManager', { value: class {} });
    else Reflect.deleteProperty(window, 'PushManager');
    window.permissoes = 0;
    Object.defineProperty(window, 'Notification', { value: { permission: inscrito ? 'granted' : 'default', requestPermission: async () => {
      window.permissoes++;
      return 'granted';
    } } });
    let sub;
    const endpoint = 'https://web.push.apple.com/QTESTE';
    const registro = {
      active: true,
      addEventListener() {},
      async update() {},
      pushManager: {
        getSubscription: async () => sub,
        subscribe: async () => {
          sub = { endpoint, toJSON: () => ({ endpoint, keys: { auth: 'teste', p256dh: 'teste' } }),
            unsubscribe: async () => { sub = undefined; return true; } };
          return sub;
        },
      },
    };
    if (inscrito) {
      // Aparelho já inscrito numa sessão anterior, com o cadastro vencido.
      sub = { endpoint, toJSON: () => ({ endpoint, keys: { auth: 'teste', p256dh: 'teste' } }),
        unsubscribe: async () => { window.desinscrito = true; sub = undefined; return true; } };
      // Inscrição feita com outra chave pública (as chaves VAPID foram trocadas).
      if (chaveAntiga) sub.options = { applicationServerKey: new Uint8Array(65).fill(7).buffer };
      localStorage.setItem('carol-push-valido-ate', '1');
    }
    navigator.serviceWorker.register = async () => registro;
    navigator.serviceWorker.getRegistration = async () => registro;
  }, { instalado, push, ios, inscrito, chaveAntiga });
  await page.goto(caminho);
  if (caminho === '/app/#/admin') {
    await expect(page.getByRole('heading', { name: 'Olá, Carol 💛' })).toBeVisible();
    await page.getByRole('button', { name: 'Amém' }).click();
  }
  return pedidos;
}

for (const colorScheme of ['light', 'dark']) {
  test(`oferece push no app instalado e pede permissão só após o toque (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const pedidos = await preparar(page);
    const ativar = page.getByRole('button', { name: 'Ativar notificações' });
    await expect(ativar).toBeVisible();
    expect(await page.evaluate(() => window.permissoes)).toBe(0);
    await ativar.click();
    const desativar = page.getByRole('button', { name: 'Desativar notificações' });
    await expect.poll(async () => await desativar.isVisible() ? 'ativado'
      : await page.locator('#toast').textContent()).toBe('ativado');
    expect(await page.evaluate(() => window.permissoes)).toBe(1);
    await desativar.click();
    await expect(ativar).toBeVisible();
    expect(pedidos).toEqual([
      ['POST', { endpoint: 'https://web.push.apple.com/QTESTE', keys: { auth: 'teste', p256dh: 'teste' } }],
      ['DELETE', { endpoint: 'https://web.push.apple.com/QTESTE' }],
    ]);
  });
}

test('omite o botão e explica como instalar no iPhone', async ({ page }) => {
  await preparar(page, { instalado: false, ios: true });
  await expect(page.getByText('No iPhone com iOS 16.4 ou posterior', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ativar notificações' })).toHaveCount(0);
  expect(await page.evaluate(() => window.permissoes)).toBe(0);
});

test('omite o botão sem suporte a PushManager', async ({ page }) => {
  await preparar(page, { push: false });
  expect(await page.evaluate(() => 'PushManager' in window)).toBe(false);
  await expect(page.getByRole('button', { name: 'Ativar notificações' })).toHaveCount(0);
});

test('omite o controle com o recurso desligado', async ({ page }) => {
  await preparar(page, { ativo: false });
  await expect(page.locator('#controles-push')).toBeHidden();
  expect(await page.evaluate(() => window.permissoes)).toBe(0);
});

test('abre o dia indicado pelo lembrete de anotação', async ({ page }) => {
  await preparar(page, { caminho: '/app/#/admin/calendario/2026-12-05' });
  await expect(page.getByRole('heading', { name: 'Calendário' })).toBeVisible();
  await expect(page.locator('[data-dia="2026-12-05"]')).toHaveAttribute('aria-pressed', 'true');
});

test('login novo renova sozinho o cadastro de um aparelho que já estava inscrito', async ({ page }) => {
  const pedidos = await preparar(page, { inscrito: true });
  await expect.poll(() => pedidos.length).toBe(1);
  expect(pedidos[0]).toEqual(['POST', { endpoint: 'https://web.push.apple.com/QTESTE', keys: { auth: 'teste', p256dh: 'teste' } }]);
  await expect(page.getByRole('button', { name: 'Desativar notificações' })).toBeVisible();
  expect(await page.evaluate(() => window.permissoes)).toBe(0);
});

test('chaves trocadas: descarta a inscrição antiga e volta a oferecer Ativar notificações', async ({ page }) => {
  const pedidos = await preparar(page, { inscrito: true, chaveAntiga: true });
  await expect(page.getByRole('button', { name: 'Ativar notificações' })).toBeVisible();
  expect(await page.evaluate(() => window.desinscrito)).toBe(true);
  expect(pedidos[0]).toEqual(['DELETE', { endpoint: 'https://web.push.apple.com/QTESTE' }]);
});
