import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';
import { onRequest } from '../functions/api/[[route]].js';

const executar = promisify(execFile);
const siteverify = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
let pasta;
let plataforma;
let env;

before(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'carol-api-agenda-'));
  process.env.XDG_CONFIG_HOME = pasta;
  process.env.WRANGLER_SEND_METRICS = 'false';
  const { getPlatformProxy } = await import('wrangler');
  await executar(process.execPath, ['node_modules/wrangler/bin/wrangler.js',
    'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', pasta]);
  plataforma = await getPlatformProxy({ configPath: 'wrangler.toml', remoteBindings: false,
    persist: { path: join(pasta, 'v3') } });
  env = { DB: plataforma.env.DB, AGENDA_PUBLICA: 'true',
    TURNSTILE_SITEKEY: 'sitekey-de-teste', TURNSTILE_SEGREDO: 'segredo-de-teste',
    ADMIN_SENHA: 'local-teste', DEV_SENHA: 'dev-local-teste', TOKEN_SEGREDO: 'assinatura-local-teste', PUSH_ATIVO: 'true', VAPID_PUBLICA: 'B' + 'A'.repeat(86) };
});

after(async () => {
  await plataforma?.dispose();
  if (pasta) await rm(pasta, { recursive: true, force: true });
});

async function criarEvento(slug, { dias = 5, publicado = 1, vagas = 0, valor = 0 } = {}) {
  const data = new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
  return env.DB.prepare(`INSERT INTO eventos
    (slug, titulo, comunidade, data, publicado, vagas, valor, pix_chave, link_hotmart, link_online)
    VALUES (?, 'Encontro de teste (exemplo)', 'proposito', ?, ?, ?, ?, 'pix@example.invalid',
    'https://pay.hotmart.com/exemplo', 'https://reuniao.example.invalid/teste') RETURNING id`)
    .bind(slug, data, publicado, vagas, valor).first();
}

function chamar(rota, { dados, ip = '192.0.2.1', config = env, token, metodo = dados ? 'POST' : 'GET' } = {}) {
  const request = new Request('https://agenda.example.invalid/api/' + rota, {
    method: metodo,
    headers: { 'CF-Connecting-IP': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: dados ? JSON.stringify(dados) : undefined,
  });
  return onRequest({ request, env: config, params: { route: new URL(request.url).pathname.slice('/api/'.length).split('/') } });
}

const publica = (rota, opcoes) => chamar('public/' + rota, opcoes);

function simularTurnstile(t) {
  const original = globalThis.fetch;
  return t.mock.method(globalThis, 'fetch', async (url, opcoes) => {
    if (url !== siteverify) return original(url, opcoes);
    assert.equal(opcoes.method, 'POST');
    assert.equal(opcoes.body.get('secret'), 'segredo-de-teste');
    assert.ok(opcoes.body.get('remoteip'));
    const token = opcoes.body.get('response');
    return Response.json({
      success: token !== 'invalido',
      action: token === 'acao-errada' ? 'outra' : 'agenda_inscricao',
      hostname: token === 'hostname-errado' ? 'outro.example.invalid' : 'agenda.example.invalid',
    });
  });
}

function inscricao(slug, campos = {}) {
  return { slug, nome: 'Participante de teste (exemplo)', telefone: '(00) 90000-0020',
    turnstile: 'valido', consentimento: true, ...campos };
}

function dentroDoOrcamento(resposta, maximo) {
  const linhas = resposta.headers.get('x-d1-linhas-lidas');
  assert.match(linhas, /^\d+$/);
  assert.ok(Number(linhas) <= maximo, 'Linhas lidas: ' + linhas);
}

test('lista todas as áreas numa janela indexada e protege dados do evento', async () => {
  await criarEvento('encontro');
  await criarEvento('rascunho', { publicado: 0 });
  await criarEvento('passado', { dias: -2 });
  await criarEvento('distante', { dias: 100 });
  const lista = await publica('eventos');
  assert.equal(lista.status, 200);
  assert.equal(lista.headers.get('cache-control'), 'public, max-age=60, s-maxage=60');
  dentroDoOrcamento(lista, 110);
  assert.deepEqual((await lista.json()).map(({ slug }) => slug), ['encontro']);

  const detalhe = await publica('eventos/encontro');
  assert.equal(detalhe.status, 200);
  dentroDoOrcamento(detalhe, 10);
  const dados = await detalhe.json();
  assert.equal(dados.comunidade, 'proposito');
  for (const campo of ['pix_chave', 'link_hotmart', 'link_online']) assert.ok(!Object.hasOwn(dados, campo));
  assert.equal((await publica('eventos/rascunho')).status, 404);
});

test('exige consentimento e valida Turnstile no servidor antes de reservar vaga', async (t) => {
  const verificar = simularTurnstile(t);
  const { id } = await criarEvento('turnstile', { valor: 1 });
  const config = { ...env, TURNSTILE_SEGREDO: undefined };
  assert.deepEqual(await (await publica('agenda', { config })).json(), { ativa: true, sitekey: null });
  assert.equal((await publica('inscricoes', { config, dados: inscricao('turnstile') })).status, 503);
  assert.equal((await publica('inscricoes', { dados: inscricao('turnstile', { consentimento: false }) })).status, 400);
  assert.equal((await publica('inscricoes', { dados: inscricao('turnstile', { turnstile: '' }) })).status, 403);
  assert.equal(verificar.mock.callCount(), 0);
  for (const token of ['invalido', 'acao-errada', 'hostname-errado']) {
    const rejeitada = await publica('inscricoes', { dados: inscricao('turnstile', { turnstile: token }) });
    assert.equal(rejeitada.status, 403);
    dentroDoOrcamento(rejeitada, 0);
  }
  assert.equal(verificar.mock.callCount(), 3);
  await criarEvento('rascunho-inscricao', { publicado: 0 });
  const rascunho = await publica('inscricoes', { dados: inscricao('rascunho-inscricao', { telefone: '(00) 90000-0019' }) });
  assert.equal(rascunho.status, 404);

  const aceita = await publica('inscricoes', { dados: inscricao('turnstile') });
  assert.equal(aceita.status, 201);
  assert.equal(aceita.headers.get('cache-control'), 'no-store');
  dentroDoOrcamento(aceita, 100);
  const { pagamento, caminho } = await aceita.json();
  assert.deepEqual(pagamento, { pix_chave: 'pix@example.invalid', link_hotmart: 'https://pay.hotmart.com/exemplo', valor: 1, pagamento_ate: null });
  assert.match(caminho, /^\/agenda\/minha\/\?t=[A-Za-z0-9_-]{22}$/);
  assert.deepEqual(await env.DB.prepare('SELECT status, telefone, contato_id FROM inscricoes WHERE evento_id = ?').bind(id).first(),
    { status: 'pendente', telefone: '+5500900000020', contato_id: 1 });
});

test('prazo do pagamento: a página mostra o prazo e a inscrição fecha depois dele', async (t) => {
  simularTurnstile(t);
  const dia = (n) => new Date(Date.now() - 3 * 3600_000 + n * 86_400_000).toISOString().slice(0, 10);
  const prazo = async (slug, valor, data) => {
    const { id } = await criarEvento(slug, { valor });
    await env.DB.prepare('UPDATE eventos SET pagamento_ate = ? WHERE id = ?').bind(data, id).run();
  };
  await prazo('prazo-aberto', 80, dia(1));
  await prazo('prazo-vencido', 80, dia(-1));
  await prazo('prazo-gratis', 0, dia(1));
  const aberto = await (await publica('eventos/prazo-aberto')).json();
  assert.equal(aberto.inscricao_aberta, 1);
  assert.equal(aberto.pagamento_ate, dia(1));
  const vencido = await (await publica('eventos/prazo-vencido')).json();
  assert.equal(vencido.inscricao_aberta, 0);
  assert.equal((await (await publica('eventos/prazo-gratis')).json()).pagamento_ate, null);
  const aceita = await publica('inscricoes', { dados: inscricao('prazo-aberto', { telefone: '(00) 90000-0050' }), ip: '192.0.2.50' });
  assert.equal(aceita.status, 201);
  assert.equal((await aceita.json()).pagamento.pagamento_ate, dia(1));
  const recusada = await publica('inscricoes', { dados: inscricao('prazo-vencido', { telefone: '(00) 90000-0051' }), ip: '192.0.2.51' });
  assert.equal(recusada.status, 404);
});

test('limita por telefone normalizado e IP em uma janela de uma hora', async (t) => {
  simularTurnstile(t);
  const janela = 3_600_000;
  const hora = Math.floor(Date.now() / janela) * janela + 1000;
  t.mock.method(Date, 'now', () => hora);
  await criarEvento('limite');
  for (let i = 1; i <= 4; i++) {
    const resposta = await publica('inscricoes', { ip: '192.0.2.' + (10 + i), dados: inscricao('limite',
      { telefone: i % 2 ? '(00) 90000-0030' : '+55 (00) 90000-0030' }) });
    assert.equal(resposta.status, i === 4 ? 429 : 201);
    if (i === 4) assert.equal(resposta.headers.get('retry-after'), '3599');
    dentroDoOrcamento(resposta, 100);
  }
  for (let i = 0; i < 31; i++) {
    const resposta = await publica('inscricoes', { ip: '192.0.2.55', dados: inscricao('limite',
      { telefone: '+550090001' + String(i).padStart(4, '0') }) });
    assert.equal(resposta.status, i === 30 ? 429 : 201);
  }
  Date.now.mock.mockImplementation(() => hora + janela);
  assert.equal((await publica('inscricoes', { ip: '192.0.2.55', dados: inscricao('limite',
    { telefone: '(00) 90000-0030' }) })).status, 201);
});

test('duas inscrições concorrentes não ultrapassam a última vaga nem deixam contato órfão', async (t) => {
  simularTurnstile(t);
  const { id } = await criarEvento('ultima-vaga', { vagas: 1 });
  const numeros = ['+5500900000040', '+5500900000041'];
  const respostas = await Promise.all(numeros.map((telefone) => publica('inscricoes', {
    ip: '192.0.2.70', dados: inscricao('ultima-vaga', { telefone }),
  })));
  assert.deepEqual(respostas.map((r) => r.status).sort(), [201, 409]);
  const aceita = respostas.find((r) => r.status === 201);
  assert.deepEqual((await aceita.json()).pagamento, { valor: 0, pix_chave: null, link_hotmart: null, pagamento_ate: null });
  const registros = await env.DB.prepare('SELECT telefone, status FROM inscricoes WHERE evento_id = ?').bind(id).all();
  assert.equal(registros.results.length, 1);
  assert.equal(registros.results[0].status, 'confirmado');
  const contatos = await env.DB.prepare('SELECT telefone FROM contatos WHERE telefone IN (?, ?)').bind(...numeros).all();
  assert.deepEqual(contatos.results, [{ telefone: registros.results[0].telefone }]);
});

test('mantém o orçamento da lista quando há mais de 100 eventos publicados', async () => {
  await env.DB.prepare(`WITH RECURSIVE numeros(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM numeros WHERE n < 150)
    INSERT INTO eventos (slug, titulo, comunidade, data, publicado)
    SELECT 'serie-' || n, 'Série de teste (exemplo)', 'conexao', date('now', '+7 days'), 1 FROM numeros`).run();
  const resposta = await publica('eventos');
  assert.equal(resposta.status, 200);
  dentroDoOrcamento(resposta, 110);
  assert.equal((await resposta.json()).length, 100);
});

test('link pessoal expõe apenas o primeiro nome e revoga a inscrição de push', async (t) => {
  simularTurnstile(t);
  const { id } = await criarEvento('link-pessoal', { valor: 10 });
  const aceite = await publica('inscricoes', { dados: inscricao('link-pessoal', { telefone: '+5500900051001' }) });
  assert.equal(aceite.status, 201);
  const { caminho } = await aceite.json();
  const pessoal = new URL(caminho, 'https://agenda.example.invalid').searchParams.get('t');
  const antes = await publica('minha', { token: pessoal });
  assert.equal(antes.status, 200);
  assert.equal(antes.headers.get('cache-control'), 'no-store');
  dentroDoOrcamento(antes, 15);
  const dados = await antes.json();
  assert.equal(dados.primeiro_nome, 'Participante');
  for (const chave of ['nome', 'telefone', 'contato_id', 'link_online']) assert.ok(!Object.hasOwn(dados, chave));
  assert.equal(dados.pix_chave, 'pix@example.invalid');
  const { token_hash } = await env.DB.prepare('SELECT token_hash FROM inscricao_links WHERE inscricao_id = ?').bind(dados.id).first();
  assert.equal(token_hash.length, 43);
  assert.notEqual(token_hash, pessoal);
  assert.equal((await publica('minha', { token: 'A'.repeat(22) })).status, 404);
  dentroDoOrcamento(await publica('minha', { token: 'inválido' }), 0);
  assert.equal((await publica('minha', { token: pessoal, config: { ...env, AGENDA_PUBLICA: 'false' } })).status, 503);

  const sub = { endpoint: 'https://web.push.apple.com/teste', keys: { p256dh: env.VAPID_PUBLICA, auth: 'A'.repeat(22) } };
  const registrada = await publica('minha/push', { token: pessoal, dados: sub });
  assert.equal(registrada.status, 200);
  dentroDoOrcamento(registrada, 25);
  assert.equal((await chamaAdmin('links/' + dados.id, { metodo: 'DELETE' })).status, 401);
  const { token: sessao } = await (await chamar('login', { dados: { senha: env.ADMIN_SENHA } })).json();
  const desativada = await chamaAdmin('links/' + dados.id, { metodo: 'DELETE', token: sessao });
  assert.equal(desativada.status, 200);
  dentroDoOrcamento(desativada, 25);
  assert.equal((await publica('minha', { token: pessoal })).status, 404);
  assert.equal((await publica('minha/push', { token: pessoal, dados: sub })).status, 404);
  assert.equal(await env.DB.prepare('SELECT id FROM push_participantes WHERE evento_id = ?').bind(id).first(), null);

  const renovada = await chamaAdmin('links/' + dados.id, { dados: {}, token: sessao });
  assert.equal(renovada.status, 201);
  dentroDoOrcamento(renovada, 25);
  const novo = new URL((await renovada.json()).caminho, 'https://agenda.example.invalid').searchParams.get('t');
  await env.DB.prepare("UPDATE inscricoes SET status = 'pago' WHERE id = ?").bind(dados.id).run();
  const paga = await (await publica('minha', { token: novo })).json();
  assert.equal(paga.status, 'pago');
  assert.equal(paga.pix_chave, null);
  assert.equal(paga.link_hotmart, null);
  await env.DB.prepare("UPDATE inscricoes SET status = 'cancelado' WHERE id = ?").bind(dados.id).run();
  assert.equal((await publica('minha', { token: novo })).status, 404);
});

const chamaAdmin = (rota, opcoes) => chamar('admin/' + rota, opcoes);

test('fotos têm dois espaços por fase e trocam de URL ao substituir', async (t) => {
  simularTurnstile(t);
  const { id } = await criarEvento('fotos-pessoais');
  const { token: sessao } = await (await chamar('login', { dados: { senha: env.ADMIN_SENHA } })).json();
  const { caminho } = await (await publica('inscricoes', { dados: inscricao('fotos-pessoais', { telefone: '+5500900051002' }) })).json();
  const token = new URL(caminho, 'https://agenda.example.invalid').searchParams.get('t');
  const bytes = await readFile('public/app/assets/conexao.jpg');
  const dados = { jpeg: bytes.toString('base64') };
  const admin = (sufixo, opcoes = {}) => chamaAdmin('fotos/' + id + sufixo, { token: sessao, ...opcoes });
  assert.equal((await admin('/antes/3', { dados })).status, 404);
  assert.equal((await admin('/antes/1', { dados: { jpeg: 'A'.repeat(400_004) } })).status, 413);
  assert.equal((await admin('/antes/1', { dados: { jpeg: 'YQ==' } })).status, 400);
  const subir = async (fase) => {
    const imagem = await admin(fase, { dados });
    assert.equal(imagem.status, 201);
    dentroDoOrcamento(imagem, 20);
    return (await imagem.json()).id;
  };
  const primeira = await subir('/antes/1');
  const substituta = await subir('/antes/1');
  const outra = await subir('/antes/2');
  const depois = await subir('/depois/1');
  assert.notEqual(primeira, substituta);
  const lista = await admin('');
  dentroDoOrcamento(lista, 10);
  assert.equal((await lista.json()).length, 3);
  assert.equal((await publica('fotos/' + primeira)).status, 404);
  assert.equal((await publica('fotos/' + depois)).status, 404);
  const foto = await publica('fotos/' + substituta);
  assert.equal(foto.status, 200);
  assert.equal(foto.headers.get('content-type'), 'image/jpeg');
  assert.equal(foto.headers.get('cache-control'), 'public, max-age=86400');
  dentroDoOrcamento(foto, 5);
  assert.deepEqual(Buffer.from(await foto.arrayBuffer()), bytes);
  assert.deepEqual((await (await publica('minha', { token })).json()).fotos, [{ id: substituta }, { id: outra }]);
  await chamaAdmin('eventos/' + id, { token: sessao, metodo: 'PUT', dados: { link_instagram: 'https://www.instagram.com/p/Exemplo/?igsh=removido' } });
  await env.DB.prepare("UPDATE eventos SET data = '2020-04-01' WHERE id = ?").bind(id).run();
  const conclusao = await (await publica('minha', { token })).json();
  assert.equal(conclusao.momento, 'depois');
  assert.equal(conclusao.link_instagram, 'https://www.instagram.com/p/Exemplo/');
  assert.deepEqual(conclusao.fotos, [{ id: depois }]);
  assert.equal((await publica('fotos/' + depois)).status, 200);
  assert.equal((await publica('fotos/' + substituta)).status, 404);
  await env.DB.prepare('UPDATE eventos SET publicado = 0 WHERE id = ?').bind(id).run();
  assert.equal((await publica('minha', { token })).status, 404);
  assert.equal((await publica('fotos/' + depois)).status, 404);
});

test('exporta fotos em base64 e links por inscricao_id, sem credenciais de push', async () => {
  const { token: dev } = await (await chamar('login', { dados: { senha: env.DEV_SENHA } })).json();
  const { token: carol } = await (await chamar('login', { dados: { senha: env.ADMIN_SENHA } })).json();
  const { id } = await criarEvento('eventos-da-copia');
  const jpg = await readFile('public/app/assets/conexao.jpg');
  const { ultimo } = await env.DB.prepare('SELECT COALESCE(MAX(id), 0) AS ultimo FROM evento_fotos').first();
  const { results: pessoas } = await env.DB.prepare(`INSERT INTO inscricoes(evento_id,nome)
    VALUES (?, 'A (exemplo)'), (?, 'B (exemplo)'), (?, 'C (exemplo)') RETURNING id`).bind(id, id, id).all();
  await env.DB.batch([
    ...pessoas.map(({ id: pessoa }) => env.DB.prepare('INSERT INTO inscricao_links VALUES (?, ?)')
      .bind(pessoa, 'hash-exemplo-' + pessoa)),
    ...['antes', 'depois'].flatMap((momento) => [1, 2].map((ordem) => env.DB.prepare(`INSERT INTO evento_fotos
      (evento_id,momento,ordem,tipo,dados) VALUES (?,?,?,'image/jpeg',?)`).bind(id, momento, ordem, Uint8Array.from(jpg).buffer))),
  ]);

  const copiar = (busca = '', token = dev) => chamar('dev/copia' + busca, {
    token, config: { ...env, AGENDA_PUBLICA: 'false' },
  });
  const catalogo = await copiar();
  dentroDoOrcamento(catalogo, 3);
  const { tabelas } = await catalogo.json();
  assert.deepEqual(tabelas.slice(-2), ['evento_fotos', 'inscricao_links']);
  assert.ok(!tabelas.includes('push_participantes'));
  assert.equal((await copiar('?tabela=push_participantes')).status, 404);
  assert.equal((await copiar('?tabela=inscricao_links', carol)).status, 403);
  assert.equal((await copiar('?tabela=evento_fotos', carol)).status, 403);
  const fotos = await copiar('?tabela=evento_fotos&limite=500&depois_de=' + ultimo);
  assert.equal(fotos.headers.get('cache-control'), 'no-store');
  dentroDoOrcamento(fotos, 4);
  const primeira = await fotos.json();
  const fotos2 = await copiar('?tabela=evento_fotos&depois_de=' + primeira.proximo_cursor);
  dentroDoOrcamento(fotos2, 4);
  const segunda = await fotos2.json();
  assert.ok(primeira.proximo_cursor > 0);
  assert.equal(segunda.proximo_cursor, null);
  assert.deepEqual([primeira.registros.length, segunda.registros.length], [3, 1]);
  const registros = primeira.registros.concat(segunda.registros);
  assert.equal(new Set(registros.map((f) => f.id)).size, registros.length);
  assert.equal(registros.filter((f) => f.evento_id === id).length, 4);
  for (const foto of registros.filter((f) => f.evento_id === id)) assert.deepEqual(Buffer.from(foto.dados, 'base64'), jpg);

  const links = await copiar('?tabela=inscricao_links&limite=2&depois_de=' + (pessoas[0].id - 1));
  dentroDoOrcamento(links, 3);
  const pagina1 = await links.json();
  assert.equal(pagina1.proximo_cursor, pessoas[1].id);
  const links2 = await copiar('?tabela=inscricao_links&limite=2&depois_de=' + pagina1.proximo_cursor);
  dentroDoOrcamento(links2, 3);
  const pagina2 = await links2.json();
  assert.equal(pagina2.proximo_cursor, null);
  assert.deepEqual(pagina1.registros.concat(pagina2.registros),
    pessoas.map(({ id: pessoa }) => ({ inscricao_id: pessoa, token_hash: 'hash-exemplo-' + pessoa })));
});

test('filtra no D1 antes do limite, inclui locais e preserva a cota com 100 locais distintos', async () => {
  await env.DB.batch([
    env.DB.prepare(`WITH RECURSIVE numeros(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM numeros WHERE n < 120)
        INSERT INTO locais(nome) SELECT 'Local de filtro (exemplo) ' || n FROM numeros`),
    env.DB.prepare(`INSERT INTO eventos(slug,titulo,comunidade,data,hora,local_id,publicado)
      SELECT 'filtro-' || id, 'Encontro de filtro (exemplo)', 'prosperas', date('now','+8 days'), '13:00', id, 1
        FROM locais WHERE nome LIKE 'Local de filtro (exemplo)%'`),
  ]);
  const filtrada = await publica('eventos?comunidade=prosperas');
  assert.equal(filtrada.status, 200);
  dentroDoOrcamento(filtrada, 210);
  const eventos = await filtrada.json();
  assert.equal(eventos.length, 100);
  assert.ok(eventos.every((e) => e.comunidade === 'prosperas' && e.local_nome.startsWith('Local de filtro')));
  assert.equal(new Set(eventos.map((e) => e.local_nome)).size, 100);
  assert.equal((await publica('eventos?comunidade=desconhecida')).status, 400);
  const desativada = await publica('eventos?comunidade=prosperas', { config: { ...env, AGENDA_PUBLICA: 'false' } });
  assert.equal(desativada.status, 503);
  dentroDoOrcamento(desativada, 0);
});

test('conta vagas por evento, pula canceladas e para na capacidade', async () => {
  const { id } = await criarEvento('vagas-restantes', { vagas: 6 });
  const { id: ilimitado } = await criarEvento('sem-limite');
  const { id: passado } = await criarEvento('vagas-passado', { dias: -5, vagas: 6 });
  const popular = (evento, status, n) => env.DB.prepare(`WITH RECURSIVE numeros(n) AS (
    VALUES (1) UNION ALL SELECT n + 1 FROM numeros WHERE n < ?
  ) INSERT INTO inscricoes(evento_id,nome,status) SELECT ?, 'Pessoa (exemplo)', ? FROM numeros`).bind(n, evento, status);
  await env.DB.batch([
    popular(id, 'cancelado', 250), popular(id, 'pago', 1),
    popular(ilimitado, 'pendente', 400), popular(passado, 'pendente', 400),
  ]);
  const detalhe = await publica('eventos/vagas-restantes');
  assert.equal(detalhe.status, 200);
  dentroDoOrcamento(detalhe, 11);
  const dados = await detalhe.json();
  assert.equal(dados.vagas_restantes, 5);
  assert.ok(!Object.hasOwn(dados, 'id') && !Object.hasOwn(dados, 'inscricoes'));

  await env.DB.batch([popular(id, 'confirmado', 100), popular(id, 'pendente', 100)]);
  const esgotado = await publica('eventos/vagas-restantes');
  dentroDoOrcamento(esgotado, 16);
  assert.equal((await esgotado.json()).vagas_restantes, 0);

  for (const slug of ['sem-limite', 'vagas-passado']) {
    const resposta = await publica('eventos/' + slug);
    assert.equal(resposta.status, 200);
    dentroDoOrcamento(resposta, 10);
    assert.equal((await resposta.json()).vagas_restantes, null);
  }
});

test('a participante cancela pelo link pessoal antes do evento; paga não cancela', async (t) => {
  simularTurnstile(t);
  const { id } = await criarEvento('cancelar-link', { valor: 10 });
  const aceite = await publica('inscricoes', { dados: inscricao('cancelar-link', { telefone: '+5500900061001' }) });
  assert.equal(aceite.status, 201);
  const pessoal = new URL((await aceite.json()).caminho, 'https://agenda.example.invalid').searchParams.get('t');
  const antes = await (await publica('minha', { token: pessoal })).json();
  assert.equal(antes.slug, 'cancelar-link');
  assert.equal(antes.pode_cancelar, 1);

  await env.DB.prepare("UPDATE inscricoes SET status = 'pago' WHERE evento_id = ?").bind(id).run();
  const paga = await publica('minha/cancelar', { token: pessoal, dados: {} });
  assert.equal(paga.status, 409);
  assert.equal((await (await publica('minha', { token: pessoal })).json()).pode_cancelar, 0);

  await env.DB.prepare("UPDATE inscricoes SET status = 'pendente' WHERE evento_id = ?").bind(id).run();
  const cancelada = await publica('minha/cancelar', { token: pessoal, dados: {} });
  assert.equal(cancelada.status, 200);
  dentroDoOrcamento(cancelada, 25);
  assert.equal((await env.DB.prepare('SELECT status FROM inscricoes WHERE evento_id = ?').bind(id).first()).status, 'cancelado');
  assert.equal((await publica('minha', { token: pessoal })).status, 404);
  assert.equal((await publica('minha/cancelar', { token: 'A'.repeat(22), dados: {} })).status, 404);
});


test('login: depois de 10 senhas erradas na mesma hora, o IP espera (nem a senha certa entra)', async () => {
  const ip = '198.51.100.77';
  for (let i = 0; i < 10; i++) assert.equal((await chamar('login', { ip, dados: { senha: 'errada' } })).status, 401);
  assert.equal((await chamar('login', { ip, dados: { senha: env.ADMIN_SENHA } })).status, 429);
  assert.equal((await chamar('login', { ip: '198.51.100.78', dados: { senha: env.ADMIN_SENHA } })).status, 200);
});

test('reenviar após perder a resposta recupera a inscrição e não ocupa outra vaga', async (t) => {
  simularTurnstile(t);
  const { id } = await criarEvento('reenvio', { vagas: 2, valor: 35 });
  const dados = inscricao('reenvio', { telefone: '(00) 90001-0010', envio_id: crypto.randomUUID() });
  const enviar = (mudancas = {}) => publica('inscricoes', { ip: '192.0.2.90', dados: { ...dados, ...mudancas } });
  const respostaPerdida = await enviar();
  assert.equal(respostaPerdida.status, 201);
  const outra = await enviar({ nome: 'Outra participante (exemplo)', envio_id: crypto.randomUUID() });
  assert.equal(outra.status, 201);
  const repetida = await enviar({ turnstile: 'outra-validacao' });
  assert.equal(repetida.status, 200);
  dentroDoOrcamento(repetida, 6);
  assert.deepEqual(await repetida.json(), await respostaPerdida.json());
  assert.equal((await enviar({ nome: 'Outra participante (exemplo)' })).status, 410);
  const { total } = await env.DB.prepare('SELECT COUNT(*) AS total FROM inscricoes WHERE evento_id = ?').bind(id).first();
  assert.equal(total, 2);
  const { id: inscricaoId } = await env.DB.prepare('SELECT id FROM inscricoes WHERE envio_id = ?').bind(dados.envio_id).first();
  await env.DB.prepare('DELETE FROM inscricao_links WHERE inscricao_id = ?').bind(inscricaoId).run();
  assert.equal((await enviar()).status, 410);
});

test('dois reenvios simultâneos criam uma vaga e devolvem o mesmo link pessoal', async (t) => {
  simularTurnstile(t);
  await criarEvento('reenvio-simultaneo', { vagas: 1 });
  const dados = inscricao('reenvio-simultaneo', { telefone: '(00) 90001-0011', envio_id: crypto.randomUUID() });
  const enviar = (turnstile) => publica('inscricoes', { ip: '192.0.2.91', dados: { ...dados, turnstile } });
  const respostas = await Promise.all([enviar('primeira'), enviar('segunda')]);
  assert.deepEqual(respostas.map((r) => r.status).sort(), [200, 201]);
  assert.deepEqual(await respostas[0].json(), await respostas[1].json());
});

test('área do desenvolvedor: teste de notificação explica o que falta e lista os aparelhos', async () => {
  const { token } = await (await chamar('login', { ip: '198.51.100.90', dados: { senha: env.DEV_SENHA } })).json();
  const semChave = await chamar('dev/push-teste', { token, dados: {} });
  assert.equal(semChave.status, 503);
  assert.match((await semChave.json()).erro, /VAPID_PRIVADA/);
  const { token: carol } = await (await chamar('login', { ip: '198.51.100.91', dados: { senha: env.ADMIN_SENHA } })).json();
  assert.equal((await chamar('dev/push-teste', { token: carol, dados: {} })).status, 403);
  await env.DB.prepare('DELETE FROM push_inscricoes').run();
  const config = { ...env, VAPID_PRIVADA: 'A'.repeat(43) };
  const vazio = await chamar('dev/push-teste', { token, dados: {}, config });
  assert.equal(vazio.status, 200);
  assert.deepEqual(await vazio.json(), { aparelhos: [] });
});

test('a cópia básica continua disponível antes de registrar a migração da participante', async () => {
  const { token } = await (await chamar('login', { dados: { senha: env.DEV_SENHA } })).json();
  // Este D1 descartável não será usado por outros testes depois desta simulação.
  await env.DB.batch([
    ...['push_participantes', 'evento_fotos', 'inscricao_links'].map((t) => env.DB.prepare('DROP TABLE ' + t)),
    env.DB.prepare("DELETE FROM d1_migrations WHERE name IN ('0002_area_participante.sql', '0003_agenda_comunidade.sql', '0004_revisao.sql', '0005_evento_prazo.sql')"),
  ]);
  const consultar = (sufixo = '') => chamar('dev/copia' + sufixo, { token });
  const { ultima_migracao, tabelas } = await (await consultar()).json();
  assert.equal(ultima_migracao, '0001_inicial.sql');
  assert.ok(!tabelas.includes('evento_fotos') && !tabelas.includes('inscricao_links'));
  assert.equal((await consultar('?tabela=evento_fotos')).status, 404);
  assert.equal((await consultar('?tabela=eventos&limite=2')).status, 200);
  await env.DB.prepare('DROP TABLE d1_migrations').run();
  assert.deepEqual(await (await consultar()).json(), { ultima_migracao: null, tabelas });
});
