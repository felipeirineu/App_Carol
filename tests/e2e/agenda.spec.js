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
    const token = 'A'.repeat(22);
    let depois = false;
    const instagram = 'https://www.instagram.com/p/Exemplo/';
    await page.route('**/api/public/minha', (rota) => {
      expect(rota.request().headers().authorization).toBe('Bearer ' + token);
      return rota.fulfill({ json: {
        id: 12, primeiro_nome: 'Participante', titulo: evento.titulo, data: evento.data, hora: '20:00',
        local_nome: evento.local_nome, valor: 60, status: depois ? 'pago' : 'pendente',
        momento: depois ? 'depois' : 'antes', fotos: [{ id: depois ? 93 : 92 }],
        link_instagram: depois ? instagram : null, pix_chave: depois ? null : 'pix@example.invalid',
      } });
    });
    await page.route('**/api/public/fotos/*', (rota) => rota.fulfill({ path: 'public/app/assets/conexao.jpg' }));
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
      }, caminho: '/agenda/minha/?t=' + token } });
    });
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', (rota) => rota.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = { render(_, opcoes) { opcoes.callback('token-de-teste'); return 'widget'; },
        remove() {}, reset() {} };`,
    }));
    await page.addInitScript(() => {
      if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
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
    await page.getByRole('link', { name: 'Ver minha inscrição' }).click();
    await expect(page).toHaveURL(/\/agenda\/minha\/#inscricao-12$/);
    await expect(page.getByRole('heading', { name: 'Minha inscrição', exact: true })).toBeVisible();
    await expect(page.getByText('Olá, Participante.')).toBeVisible();
    await expect(page.getByText('Pagamento pendente')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Como vai ser · foto 1 no Instagram' }))
      .toHaveAttribute('href', 'https://www.instagram.com/maispertodedeus.mulheres/');
    await expect(page.getByRole('link', { name: 'Ver mapa' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Próximos encontros' })).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(18, 13, 15)' : 'rgb(248, 241, 242)');
    expect(await page.locator('body').innerText()).not.toContain('90000-0010');

    depois = true;
    await page.getByRole('link', { name: 'Minhas inscrições' }).click();
    await expect(page.getByRole('heading', { name: 'Minhas inscrições' })).toBeVisible();
    await page.locator('#inscricoes-guardadas').getByRole('link', { name: evento.titulo }).click();
    await expect(page.getByText('Inscrição confirmada')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copiar chave Pix' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Como foi · foto 1 no Instagram' })).toHaveAttribute('href', instagram);
    await expect(page.getByRole('link', { name: 'Como foi · foto 1 no Instagram' }).locator('img')).toHaveAttribute('src', '/api/public/fotos/93');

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

test('Carol gera o link para WhatsApp, revoga e envia foto em Detalhes', async ({ page }) => {
  const token = 'A'.repeat(22);
  const evento = { id: 1, titulo: 'Evento (exemplo)', data: '2030-04-15', comunidade: 'proposito', publicado: 1 };
  const pessoa = { id: 4, nome: 'Participante (exemplo)', telefone: '+5500900000010', status: 'pago', valor: 60 };
  const chamadas = [];
  let fotos = [];
  await page.addInitScript(() => {
    localStorage.setItem('carol-token', (Date.now() + 60_000) + '.carol.teste');
    if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
  });
  await page.route('**/api/**', async (rota) => {
    const pedido = rota.request();
    const caminho = new URL(pedido.url()).pathname;
    switch (caminho) {
      case '/api/saude': return rota.fulfill({ json: { ok: true } });
      case '/api/public/agenda': return rota.fulfill({ json: { ativa: true } });
      case '/api/admin/eventos/1': return rota.fulfill({ json: evento });
      case '/api/admin/inscricoes': return rota.fulfill({ json: [pessoa] });
      case '/api/admin/links/4':
        chamadas.push(pedido.method());
        return rota.fulfill({ json: pedido.method() === 'POST' ? { caminho: '/agenda/minha/?t=' + token } : { ok: true } });
      case '/api/admin/fotos/1': return rota.fulfill({ json: fotos });
      case '/api/admin/fotos/1/antes/1': {
        const { jpeg } = pedido.postDataJSON();
        expect(Buffer.from(jpeg, 'base64').subarray(0, 3).toString('hex')).toBe('ffd8ff');
        expect(Buffer.from(jpeg, 'base64').length).toBeLessThanOrEqual(150_000);
        fotos = [{ id: 1, momento: 'antes', ordem: 1 }];
        return rota.fulfill({ json: { id: 1 }, status: 201 });
      }
      default: return rota.fulfill({ json: [] });
    }
  });
  await page.goto('/app/#/admin/evento/1');
  await page.getByRole('button', { name: /Participante \(exemplo\)/ }).click();
  await page.getByRole('button', { name: 'Enviar link da inscrição' }).click();
  await page.getByRole('button', { name: 'Gerar novo link' }).click();
  const whatsapp = new URL(await page.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href'));
  expect(whatsapp.origin).toBe('https://api.whatsapp.com');
  expect(whatsapp.searchParams.get('text')).toContain('/agenda/minha/?t=' + token);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: /Participante \(exemplo\)/ }).click();
  await page.getByRole('button', { name: 'Desativar link' }).click();
  await page.getByRole('button', { name: 'Desativar link' }).click();
  await expect(page.getByText('Link desativado')).toBeVisible();
  expect(chamadas).toEqual(['POST', 'DELETE']);

  await page.getByRole('button', { name: 'Fotos da inscrição' }).click();
  await page.getByRole('dialog').locator('[data-foto="antes/1"]').setInputFiles('public/app/assets/conexao.jpg');
  await expect(page.getByRole('heading', { name: 'Como vai ser' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remover foto 1' })).toBeVisible();
});

test('agenda instalada pede permissão só ao ativar e revoga lembretes pelo link', async ({ page }) => {
  const token = 'A'.repeat(22);
  const pedidos = [];
  await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: true } }));
  await page.route('**/api/public/eventos', (rota) => rota.fulfill({ json: [] }));
  await page.route('**/api/public/minha', (rota) => rota.fulfill({ json: {
    id: 12, primeiro_nome: 'Participante', status: 'confirmado', titulo: 'Encontro (exemplo)', data: '2030-04-15',
    momento: 'antes', fotos: [], push: 'B' + 'A'.repeat(86),
  } }));
  await page.route('**/api/public/minha/push', (rota) => {
    expect(rota.request().headers().authorization).toBe('Bearer ' + token);
    pedidos.push([rota.request().method(), rota.request().postDataJSON().endpoint]);
    return rota.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(() => {
    const media = window.matchMedia.bind(window);
    window.matchMedia = (regra) => regra === '(display-mode: standalone)' ? { matches: true } : media(regra);
    Object.defineProperty(window, 'PushManager', { value: class {} });
    window.pedidosDePermissao = 0;
    Object.defineProperty(window, 'Notification', { value: { requestPermission: async () => {
      window.pedidosDePermissao++;
      return 'granted';
    } } });
    let inscricao;
    const registro = { active: true, pushManager: {
      getSubscription: async () => inscricao,
      subscribe: async () => {
        const endpoint = 'https://web.push.apple.com/Teste';
        inscricao = { endpoint, toJSON: () => ({ endpoint, keys: {} }) };
        return inscricao;
      },
    } };
    navigator.serviceWorker.register = async () => registro;
    navigator.serviceWorker.getRegistration = async () => registro;
  });

  await page.goto('/agenda/minha/?t=' + token);
  const ativar = page.getByRole('button', { name: 'Ativar lembretes' });
  await expect(ativar).toBeVisible();
  expect(await page.evaluate(() => window.pedidosDePermissao)).toBe(0);
  await ativar.click();
  await page.getByRole('button', { name: 'Desativar lembretes' }).click();
  await expect(ativar).toBeVisible();
  expect(await page.evaluate(() => window.pedidosDePermissao)).toBe(1);
  expect(pedidos).toEqual([['POST', 'https://web.push.apple.com/Teste'], ['DELETE', 'https://web.push.apple.com/Teste']]);
});
