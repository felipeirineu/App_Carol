import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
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
    TURNSTILE_SITEKEY: 'sitekey-de-teste', TURNSTILE_SEGREDO: 'segredo-de-teste' };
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

function publica(rota, { dados, ip = '192.0.2.1', config = env } = {}) {
  const request = new Request('https://agenda.example.invalid/api/public/' + rota, {
    method: dados ? 'POST' : 'GET',
    headers: { 'CF-Connecting-IP': ip },
    body: dados ? JSON.stringify(dados) : undefined,
  });
  return onRequest({ request, env: config, params: { route: ['public', ...rota.split('/')] } });
}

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
  assert.deepEqual(await aceita.json(), { pagamento: {
    pix_chave: 'pix@example.invalid', link_hotmart: 'https://pay.hotmart.com/exemplo', valor: 1,
  } });
  assert.deepEqual(await env.DB.prepare('SELECT status, telefone, contato_id FROM inscricoes WHERE evento_id = ?').bind(id).first(),
    { status: 'pendente', telefone: '+5500900000020', contato_id: 1 });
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
  for (let i = 0; i < 11; i++) {
    const resposta = await publica('inscricoes', { ip: '192.0.2.55', dados: inscricao('limite',
      { telefone: '+550090001' + String(i).padStart(4, '0') }) });
    assert.equal(resposta.status, i === 10 ? 429 : 201);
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
  assert.deepEqual(await aceita.json(), { pagamento: { valor: 0, pix_chave: null, link_hotmart: null } });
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
