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
      local_nome: 'Espaço de teste (exemplo)', inscricao_aberta: 1, vagas_restantes: 5,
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
      // A agenda não baixa o app; só a configuração do Mulheres de Propósito, que é compartilhada.
      const caminho = new URL(req.url()).pathname;
      if (caminho.startsWith('/app/js/') && caminho !== '/app/js/proposito-config.js') modulosApp.push(req.url());
    });
    await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: true, sitekey: 'sitekey-de-teste' } }));
    await page.route('**/api/public/eventos', (rota) => rota.fulfill({ json: [evento] }));
    await page.route('**/api/public/eventos/' + evento.slug, (rota) => rota.fulfill({ json: evento }));
    await page.route('**/api/public/inscricoes', (rota) => {
      inscricoes.push(rota.request().postDataJSON());
      if (inscricoes.length === 1) return rota.abort();
      return rota.fulfill({ status: 201, json: { pagamento: {
        pix_chave: 'pix@example.invalid', link_hotmart: 'https://pay.hotmart.com/exemplo', valor: 60,
      }, caminho: '/agenda/minha/?t=' + token } });
    });
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', (rota) => rota.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = { render(_, opcoes) { this.callback = opcoes.callback; this.callback('token-de-teste'); return 'widget'; },
        remove() {}, reset() { this.callback('token-renovado'); } };`,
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
    const cartao = page.locator('.agenda-encontro');
    const link = cartao.getByRole('link', { name: evento.titulo });
    await expect(link.locator('.agenda-destaques time')).toHaveAttribute('datetime', evento.data);
    await expect(link.locator('.agenda-destaques strong')).toHaveText(/R\$\s*60,00/);
    await expect(link.locator('.agenda-local-hora')).toHaveText(evento.local_nome + ' · 20:00');
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await link.click({ position: { x: 6, y: 6 } });
    const tituloEvento = page.getByRole('heading', { name: evento.titulo });
    await expect(tituloEvento).toBeVisible();
    const dadosEvento = tituloEvento.locator('xpath=following-sibling::*[1]');
    await expect(dadosEvento).toHaveClass('agenda-dados');
    await expect(dadosEvento.locator('time')).toHaveAttribute('datetime', evento.data);
    await expect(dadosEvento).toContainText(evento.local_nome);
    await expect(dadosEvento).toContainText('20:00');
    await expect(dadosEvento).toContainText(/R\$\s*60,00/);
    await expect(page.getByText('Restam 5 vagas')).toBeVisible();
    await expect(page.getByText('Sua vaga estará garantida após a confirmação do pagamento.')).toBeVisible();
    await page.getByLabel('Seu nome').fill('Participante de teste (exemplo)');
    await page.getByLabel('WhatsApp').fill('(00) 90000-0010');
    await page.getByRole('button', { name: 'Quero participar' }).click();
    expect(inscricoes).toEqual([]);
    await expect(page.locator('input[name=consentimento]:invalid')).toHaveCount(1);
    await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
    await page.getByRole('button', { name: 'Quero participar' }).click();
    await expect(page.getByText('Não foi possível conectar à agenda. Tente novamente.')).toBeVisible();
    await page.getByRole('button', { name: 'Quero participar' }).click();
    await expect(page.getByRole('heading', { name: 'Inscrição recebida!' })).toBeVisible();
    expect(inscricoes[0]).toEqual({
      slug: evento.slug, nome: 'Participante de teste (exemplo)', telefone: '(00) 90000-0010',
      consentimento: true, turnstile: 'token-de-teste', envio_id: expect.stringMatching(/^[a-f0-9-]{36}$/),
    });
    expect(inscricoes[1]).toEqual({ ...inscricoes[0], turnstile: 'token-renovado' });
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

test('landing: convite Próximos encontros fica no fim, com a agenda ligada ou não', async ({ page }) => {
  for (const ativa of [false, true]) {
    await page.route('**/api/public/agenda', (r) => r.fulfill({ json: { ativa, sitekey: null } }));
    await page.goto('/');
    await expect(page.locator('#palavra-frase')).not.toHaveText('Seja forte e corajosa.');
    const conviteAntes = () => page.evaluate(() => {
      const ordem = [...document.querySelectorAll('main > *')].map((el) => el.className.split(' ').at(-1));
      return ordem.findIndex((c) => c === 'convite' || c === 'no-topo') < ordem.indexOf('palavra');
    });
    await page.waitForLoadState('networkidle');
    expect(await conviteAntes()).toBe(false);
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

for (const colorScheme of ['light', 'dark']) {
  test(`eventos gratuitos explicam a reserva e desabilitam a inscrição ao esgotar (${colorScheme})`, async ({ page }) => {
    const evento = { slug: 'encontro-gratuito', titulo: 'Encontro gratuito (exemplo)', comunidade: 'prosperas',
      data: '2030-04-15', valor: 0, inscricao_aberta: 1, vagas_restantes: 1 };
    let inscricoes = 0;
    let desafios = 0;
    await page.emulateMedia({ colorScheme });
    await page.addInitScript(() => {
      if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
    });
    await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: true, sitekey: 'sitekey-de-teste' } }));
    await page.route('**/api/public/eventos/' + evento.slug, (rota) => rota.fulfill({ json: evento }));
    await page.route('**/api/public/inscricoes', (rota) => {
      inscricoes++;
      return rota.fulfill({ status: 409, json: { erro: 'As vagas deste evento esgotaram.' } });
    });
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', (rota) => {
      desafios++;
      return rota.fulfill({ contentType: 'application/javascript', body: `window.turnstile = {
        render(_, opcoes) { opcoes.callback('token-de-teste'); return 'widget'; }, remove() {}
      };` });
    });
    await page.goto('/agenda/?evento=' + evento.slug);
    const botao = page.getByRole('button', { name: 'Quero participar' });
    await expect(page.getByText('Resta 1 vaga')).toBeVisible();
    await expect(page.getByText('Sua vaga fica reservada.')).toBeVisible();
    await page.getByLabel('Seu nome').fill('Participante (exemplo)');
    await page.getByLabel('WhatsApp').fill('(00) 90000-0010');
    await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
    await botao.click();
    await expect(page.getByText('Vagas esgotadas')).toBeFocused();
    await expect(botao).toBeDisabled();
    expect(inscricoes).toBe(1);

    evento.vagas_restantes = 0;
    await page.reload();
    await expect(page.getByText('Vagas esgotadas')).toBeVisible();
    await expect(botao).toBeDisabled();
    await expect(page.getByLabel('Seu nome')).toHaveCount(0);
    expect(desafios).toBe(1);
  });
}

test('landing vincula projetos às listas filtradas e ao encontro online apenas com agenda ativa', async ({ page }) => {
  let ativa = false;
  let filtro;
  await page.addInitScript(() => {
    if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
  });
  await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa, sitekey: null } }));
  await page.route(/\/api\/public\/eventos\?comunidade=/, (rota) => {
    filtro = new URL(rota.request().url()).searchParams.get('comunidade');
    return rota.fulfill({ json: filtro === 'prosperas' ? [{
      slug: 'encontro-filtrado', titulo: 'Evento filtrado (exemplo)', comunidade: 'prosperas',
      data: '2030-04-15', valor: 0,
    }] : [] });
  });
  const foiLida = () => page.waitForResponse((r) => new URL(r.url()).pathname === '/api/public/agenda');
  await Promise.all([foiLida(), page.goto('/')]);
  await expect(page.locator('[data-projeto] a')).toHaveCount(0);
  ativa = true;
  await Promise.all([foiLida(), page.reload()]);
  const rotas = ['mais-perto-de-deus', 'prosperas', 'conexao', 'proposito'];
  for (const projeto of rotas) {
    const link = page.locator(`[data-projeto="${projeto}"]`).getByRole('link');
    await expect(link).toHaveAttribute('href', '/agenda/?comunidade=' + projeto);
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator('[data-projeto="consultoria"]')).toContainText('Em breve');
  await expect(page.locator('[data-projeto="consultoria"] a')).toHaveCount(0);

  await page.getByRole('link', { name: 'Prósperas' }).click({ position: { x: 6, y: 6 } });
  await expect(page.getByRole('heading', { name: 'Prósperas', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Evento filtrado (exemplo)' }))
    .toHaveAttribute('href', '/agenda/?evento=encontro-filtrado&comunidade=prosperas');
  expect(filtro).toBe('prosperas');

  await page.goto('/');
  await page.getByRole('link', { name: 'Mulheres de Propósito' }).click();
  await expect(page.getByRole('heading', { name: 'Mulheres de Propósito', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText('Mulheres de Propósito é uma comunidade gratuita, com encontros online às segundas-feiras.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Próximos encontros' })).toBeVisible();
  expect(filtro).toBe('proposito');
});

test('já inscrita: aviso no evento, Minhas inscrições enxuta e cancelamento pela inscrição', async ({ page }) => {
  const token = 'B'.repeat(22);
  const evento = { slug: 'cafe-teste', comunidade: 'mais-perto-de-deus', titulo: 'Café de teste (exemplo)', data: '2099-12-20',
    hora: '09:00', valor: 120, local_nome: 'Salão (exemplo)', inscricao_aberta: 1, vagas_restantes: null };
  let cancelada = false;
  await page.addInitScript(([t, s]) => {
    if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
    if (!sessionStorage.getItem('semeado')) {
      localStorage.setItem('carol-minhas-inscricoes', JSON.stringify([{ token: t, id: 7, slug: s }]));
      sessionStorage.setItem('semeado', '1');
    }
  }, [token, evento.slug]);
  await page.route('**/api/public/agenda', (r) => r.fulfill({ json: { ativa: true, sitekey: 'sitekey-de-teste' } }));
  await page.route('**/api/public/eventos', (r) => r.fulfill({ json: [evento] }));
  await page.route('**/api/public/eventos/' + evento.slug, (r) => r.fulfill({ json: evento }));
  await page.route('**/api/public/minha', (r) => (cancelada ? r.fulfill({ status: 404, json: { erro: 'Inscrição indisponível.' } })
    : r.fulfill({ json: { id: 7, slug: evento.slug, primeiro_nome: 'Participante', titulo: evento.titulo, data: evento.data,
      hora: evento.hora, valor: 120, status: 'pendente', momento: 'antes', fotos: [], pode_cancelar: 1, pix_chave: null } })));
  await page.route('**/api/public/minha/cancelar', (r) => { cancelada = true; return r.fulfill({ json: { ok: true } }); });

  await page.goto('/agenda/?evento=' + evento.slug);
  await expect(page.getByRole('heading', { name: 'Você já se inscreveu neste evento' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver minha inscrição' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Convidar alguém' })).toBeVisible();
  await expect(page.getByLabel('Seu nome')).toHaveCount(0);
  await page.getByRole('button', { name: 'Inscrever outra pessoa' }).click();
  await expect(page.getByLabel('Seu nome')).toBeVisible();

  await page.goto('/agenda/minha/');
  await expect(page.locator('#inscricoes-guardadas a', { hasText: evento.titulo })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver mais inscrições' })).toHaveCount(0);
  await expect(page.getByText('Abrir um link pessoal')).toHaveCount(0);
  await expect(page.locator('#proximos-encontros .selo', { hasText: 'Inscrita' })).toBeVisible();

  await page.locator('#inscricoes-guardadas a').first().click();
  await expect(page.getByRole('heading', { name: 'Minha inscrição' })).toBeVisible();
  const cancelar = page.getByRole('button', { name: 'Cancelar minha inscrição' });
  await cancelar.click();
  await page.getByRole('button', { name: /Toque de novo para confirmar/ }).click();
  await expect(page.getByRole('heading', { name: 'Inscrição cancelada' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('carol-minhas-inscricoes')))).toEqual([]);
});

test('Mulheres de Propósito aparece na agenda pelas próximas segundas, sem evento cadastrado', async ({ page }) => {
  // Sem service worker: no WebKit, as rotas simuladas do teste não pegam pedidos que passam por ele.
  await page.addInitScript(() => { if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null; });
  await page.clock.setFixedTime(new Date(2026, 11, 2, 12));
  await page.route('**/api/public/agenda', (r) => r.fulfill({ json: { ativa: true, sitekey: 'sitekey-de-teste' } }));
  await page.route('**/api/public/eventos*', (r) => r.fulfill({ json: [] }));
  await page.goto('/agenda/?comunidade=proposito');
  const cartoes = page.locator('.agenda-encontro');
  await expect(cartoes).toHaveCount(6);
  await expect(cartoes.first()).toContainText('Mulheres de Propósito');
  await expect(cartoes.first()).toContainText('Gratuito');
  await expect(cartoes.first().locator('time')).toHaveAttribute('datetime', '2026-12-07');
  await cartoes.first().locator('a').click({ position: { x: 6, y: 6 } });
  await expect(page.locator('#agenda-conteudo')).toContainText('Como participar');
  await expect(page.getByRole('heading', { name: 'Mulheres de Propósito', level: 1 })).toBeVisible();
  await expect(page.locator('.agenda-dados')).toContainText('Online');
  await expect(page.getByRole('link', { name: /grupo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Convidar alguém' })).toBeVisible();

  await page.goto('/agenda/');
  await expect(page.locator('.agenda-encontro', { hasText: 'Mulheres de Propósito' })).toHaveCount(2);
  await page.goto('/agenda/?evento=proposito-2026-12-08'); // terça: não é dia de encontro
  await expect(page.getByRole('heading', { name: 'Mulheres de Propósito', level: 1 })).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark']) {
  test(`minhas inscrições mostra cartões enquanto carrega e busca mais ao rolar (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const itens = Array.from({ length: 24 }, (_, i) => ({
      token: String(i + 1).padStart(22, '0'), id: i + 1, slug: 'evento-' + (i + 1),
    }));
    await page.addInitScript((links) => {
      if (navigator.serviceWorker) navigator.serviceWorker.register = async () => null;
      localStorage.setItem('carol-minhas-inscricoes', JSON.stringify(links));
    }, itens);
    await page.route('**/api/public/agenda', (rota) => rota.fulfill({ json: { ativa: true } }));
    await page.route('**/api/public/eventos', (rota) => rota.fulfill({ json: [] }));
    const pedidos = [];
    let liberarPrimeiro;
    const esperarPrimeiro = new Promise((resolve) => { liberarPrimeiro = resolve; });
    await page.route('**/api/public/minha', async (rota) => {
      const id = Number(rota.request().headers().authorization.slice(7));
      pedidos.push(id);
      if (id === 1) await esperarPrimeiro;
      await rota.fulfill({ json: { ...itens[id - 1], titulo: 'Encontro ' + id + ' (exemplo)', data: '2030-04-15', status: 'confirmado' } });
    });
    try {
      await page.goto('/agenda/minha/');
      await expect(page.getByRole('heading', { name: 'Encontro 2 (exemplo)', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Encontro 1 (exemplo)', exact: true })).toHaveCount(0);
      await expect.poll(() => [...pedidos].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    } finally {
      liberarPrimeiro();
    }
    await expect(page.getByRole('heading', { name: 'Encontro 1 (exemplo)', exact: true })).toBeVisible();
    for (const fim of [8, 12, 16, 20, 24]) {
      const cartao = page.getByRole('heading', { name: `Encontro ${fim} (exemplo)`, exact: true });
      await expect.poll(async () => {
        const carregado = await cartao.count();
        if (!carregado) await page.locator('#inscricoes-carregando').evaluate((status) => status.scrollIntoView());
        return carregado;
      }).toBe(1);
    }
    await expect(page.locator('#inscricoes-guardadas article')).toHaveCount(24);
    expect(new Set(pedidos).size).toBe(24);
  });
}
