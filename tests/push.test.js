import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { promisify } from 'node:util';
import { criarPayload, limparEnviadas, processarRodada } from '../agendador/index.js';
import { escolherAvisos } from '../agendador/horarios.js';
import { processarParticipantes } from '../agendador/participantes.js';
import { onRequest } from '../functions/api/[[route]].js';

const executar = promisify(execFile);
const emissor = createECDH('prime256v1');
emissor.generateKeys();
const aparelho = createECDH('prime256v1');
aparelho.generateKeys();
const auth = randomBytes(16);
const instante = new Date('2026-11-30T12:00:00Z');
const assinatura = { endpoint: 'https://fcm.googleapis.com/fcm/send/teste',
  keys: { p256dh: aparelho.getPublicKey('base64url'), auth: auth.toString('base64url') } };
const env = { PUSH_ATIVO: 'true', PUSH_ORIGEM: 'https://carol.example.invalid',
  VAPID_PUBLICA: emissor.getPublicKey('base64url'),
  VAPID_PRIVADA: emissor.getPrivateKey().toString('hex').padStart(64, '0'),
  ADMIN_SENHA: 'senha-carol-teste', DEV_SENHA: 'senha-dev-teste', TOKEN_SEGREDO: 'assinatura-local-teste' };
env.VAPID_PRIVADA = Buffer.from(env.VAPID_PRIVADA, 'hex').toString('base64url');

let pasta, plataforma;
before(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'carol-push-'));
  process.env.XDG_CONFIG_HOME = pasta;
  process.env.WRANGLER_SEND_METRICS = 'false';
  const { getPlatformProxy } = await import('wrangler');
  await executar(process.execPath, ['node_modules/wrangler/bin/wrangler.js',
    'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', pasta]);
  plataforma = await getPlatformProxy({ configPath: 'wrangler.toml', remoteBindings: false,
    persist: { path: join(pasta, 'v3') } });
  env.DB = plataforma.env.DB;
});
beforeEach(async () => {
  await env.DB.batch(['push_inscricoes', 'notificacoes_enviadas', 'eventos', 'anotacoes']
    .map((tabela) => env.DB.prepare('DELETE FROM ' + tabela)));
});
after(async () => {
  await plataforma?.dispose();
  if (pasta) await rm(pasta, { recursive: true, force: true });
});

const stmt = (sql, ...args) => env.DB.prepare(sql).bind(...args);
const ler = async (sql, ...args) => (await stmt(sql, ...args).all()).results;
const evento = (titulo, data, hora, comunidade = 'conexao') => stmt(
  'INSERT INTO eventos (slug, titulo, comunidade, data, hora) VALUES (?, ?, ?, ?, ?)', titulo, titulo, comunidade, data, hora);
const nota = (data, hora, lembrete) => stmt(
  "INSERT INTO anotacoes (titulo, data, hora, lembrete_minutos) VALUES ('nota privada', ?, ?, ?)", data, hora, lembrete);
const dispositivo = (endpoint, validade = instante.getTime() + 60_000) => stmt(
  "INSERT INTO push_inscricoes (endpoint, p256dh, auth, papel, criado_em, valido_ate) VALUES (?, ?, ?, 'carol', ?, ?)",
  endpoint, assinatura.keys.p256dh, assinatura.keys.auth, instante.getTime() - 86_400_000, validade);

test('cifra e assina o payload segundo RFC 8291 e VAPID', async () => {
  const aviso = { titulo: 'Evento amanhã', texto: 'Encontro', caminho: '/app/#/admin/evento/1', chave: 'evento:1' };
  const req = await criarPayload(assinatura, aviso, {
    publicKey: env.VAPID_PUBLICA, privateKey: env.VAPID_PRIVADA, subject: env.PUSH_ORIGEM,
  });
  const body = Buffer.from(req.body);
  const sal = body.subarray(0, 16);
  const inicio = 21 + body[20];
  const pub = body.subarray(21, inicio);
  const compartilhado = aparelho.computeSecret(pub);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), aparelho.getPublicKey(), pub]);
  const material = hkdfSync('sha256', compartilhado, auth, info, 32);
  const extrair = (rotulo, n) => Buffer.from(hkdfSync('sha256', material, sal, Buffer.from(rotulo + '\0'), n));
  const aes = createDecipheriv('aes-128-gcm', extrair('Content-Encoding: aes128gcm', 16), extrair('Content-Encoding: nonce', 12));
  aes.setAuthTag(body.subarray(-16));
  const claro = Buffer.concat([aes.update(body.subarray(inicio, -16)), aes.final()]);
  const fim = claro.lastIndexOf(2);
  assert.ok(fim > 0 && claro.subarray(fim + 1).every((byte) => byte === 0));
  assert.deepEqual(JSON.parse(claro.subarray(0, fim)), aviso);
  assert.equal(req.headers['content-encoding'], 'aes128gcm');
  assert.equal(req.headers.ttl, '3600');
  assert.ok(body.byteLength < 1000); // sem enchimento até 4 KB

  const [, jwt, chave] = req.headers.authorization.match(/^vapid t=([^,]+),\s*k=(.+)$/);
  assert.equal(chave, env.VAPID_PUBLICA);
  const [cabecalho, dados, sig] = jwt.split('.');
  const publica = emissor.getPublicKey();
  const key = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256',
    x: publica.subarray(1, 33).toString('base64url'), y: publica.subarray(33).toString('base64url') } });
  assert.ok(verify('sha256', Buffer.from(cabecalho + '.' + dados), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(dados, 'base64url')).aud, 'https://fcm.googleapis.com');
});

test('escolhe os três tipos de aviso no fuso de São Paulo', async () => {
  await env.DB.batch([
    evento('amanhã', '2026-12-01', null, 'prosperas'), evento('duas horas', '2026-11-30', '11:00', 'mais-perto-de-deus'),
    evento('outra área', '2026-11-30', '11:00', 'proposito'),
    nota('2026-11-30', null, 0), nota('2026-11-30', '10:00', 60), nota('2026-12-01', '09:00', 1440),
    nota('2026-11-30', '09:00', null),
  ]);
  const avisos = await escolherAvisos(ler, instante);
  assert.deepEqual(avisos.map(({ titulo }) => titulo).sort(), [
    'Evento amanhã', 'Evento em duas horas', ...Array(3).fill('Lembrete de anotação'),
  ]);
  assert.ok(avisos.every(({ em }) => em === instante.getTime()));
  assert.equal(avisos.find(({ chave }) => chave.endsWith(':0')).caminho, '/app/#/admin/calendario/2026-11-30');
  assert.ok(avisos.filter(({ chave }) => chave.startsWith('anotacao')).every(({ texto }) => !texto.includes('privada')));
  const [proposito] = await escolherAvisos(ler, new Date('2026-11-30T21:00:00Z'));
  assert.equal(proposito.texto, 'Hoje às 20h tem encontro. Envie o lembrete no WhatsApp');
  assert.equal(proposito.caminho, '/app/#/admin/proposito/2026-11-30');
  assert.deepEqual(await escolherAvisos(ler, new Date('2026-12-01T21:00:00Z')), []);
  // A partir de janeiro de 2027, só a 1ª e a 3ª segunda do mês têm encontro.
  assert.equal((await escolherAvisos(ler, new Date('2027-01-04T21:00:00Z'))).length, 1);
  assert.deepEqual(await escolherAvisos(ler, new Date('2027-01-11T21:00:00Z')), []);
  assert.equal((await escolherAvisos(ler, new Date('2027-01-18T21:00:00Z'))).length, 1);
});

test('atravessa a meia-noite e ignora hora local inexistente em 2018', async () => {
  await env.DB.batch([
    evento('à meia-noite', '2026-12-01', '00:00'),
    evento('hora pulada', '2018-11-04', '00:10'), evento('hora válida', '2018-11-04', '01:10'),
    nota('2018-11-04', '00:10', 0), nota('2018-11-04', '01:10', 0),
  ]);
  assert.equal((await escolherAvisos(ler, new Date('2026-12-01T01:00:00Z')))[0].texto, 'à meia-noite');
  const [aviso] = await escolherAvisos(ler, new Date('2018-11-04T01:15:00Z'));
  assert.equal(aviso.texto, 'hora válida');
  assert.equal((await escolherAvisos(ler, new Date('2018-11-04T03:15:00Z'))).length, 1);
});

test('reserva avisos uma vez sob concorrência, elimina expiradas no provedor e inicia desligado', async () => {
  await evento('amanhã', '2026-12-01', '10:00').run();
  await dispositivo(assinatura.endpoint).run();
  await dispositivo(assinatura.endpoint + 'expirado', instante.getTime()).run();
  let tentativas = 0;
  const enviar = async (url, opcoes) => {
    assert.equal(url, assinatura.endpoint);
    assert.equal(opcoes.redirect, 'manual');
    tentativas++;
    return new Response(null, { status: 410 });
  };
  assert.deepEqual(await processarRodada({ ...env, PUSH_ATIVO: 'false' }, instante, enviar),
    { leituras: 0, enviados: 0, recusados: 0 });
  const rodadas = await Promise.all([processarRodada(env, instante, enviar), processarRodada(env, instante, enviar)]);
  assert.equal(tentativas, 1);
  assert.equal(rodadas.reduce((n, r) => n + r.recusados, 0), 1);
  assert.equal((await ler('SELECT chave FROM notificacoes_enviadas')).length, 1);
  assert.deepEqual(await ler('SELECT endpoint FROM push_inscricoes'), [{ endpoint: assinatura.endpoint + 'expirado' }]);
});

test('lê no máximo 300 linhas por rodada com histórico e quatro aparelhos', async () => {
  await env.DB.batch([
    env.DB.prepare(`WITH RECURSIVE dias(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM dias WHERE n < 1825)
      INSERT INTO eventos (slug, titulo, comunidade, data, hora)
      SELECT 'historico-' || n, 'Histórico', 'conexao', date('2026-11-29', '-' || n || ' days'), '11:00' FROM dias`),
    env.DB.prepare(`WITH RECURSIVE dias(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM dias WHERE n < 1825)
      INSERT INTO anotacoes (titulo, data, hora, lembrete_minutos)
      SELECT 'Histórico', date('2026-11-29', '-' || n || ' days'), '09:00', 0 FROM dias`),
    ...Array.from({ length: 4 }, (_, id) => dispositivo(assinatura.endpoint + id)),
  ]);
  for (let id = 0; id < 12; id++) {
    await env.DB.batch([
      evento('amanhã-' + id, '2026-12-01', '09:00'), evento('hoje-' + id, '2026-11-30', '11:00'),
      nota('2026-11-30', '09:00', 0), nota('2026-11-30', '10:00', 60), nota('2026-12-01', '09:00', 1440),
    ]);
  }
  const enviar = async () => new Response(null, { status: 201 });
  const primeira = await processarRodada(env, instante, enviar);
  const repetida = await processarRodada(env, instante, enviar);
  assert.equal(primeira.enviados, 32);
  assert.equal(repetida.enviados, 0);
  for (const { leituras } of [primeira, repetida]) assert.ok(leituras <= 300, 'Linhas lidas: ' + leituras);
  console.log('D1 local: ' + primeira.leituras + ' linhas na primeira rodada, ' + repetida.leituras + ' na repetição');
});

function api(rota, method, dados, token, config = env) {
  return onRequest({ request: new Request('https://carol.example.invalid/api/' + rota, {
    method, headers: token ? { authorization: 'Bearer ' + token } : {},
    body: dados ? JSON.stringify(dados) : undefined,
  }), env: config, params: { route: rota.split('/') } });
}

test('a API exige sessão, rejeita provedor desconhecido e revoga sem a flag', async () => {
  const { token } = await (await api('login', 'POST', { senha: env.ADMIN_SENHA })).json();
  const { token: dev } = await (await api('login', 'POST', { senha: env.DEV_SENHA })).json();
  const desativado = { ...env, PUSH_ATIVO: 'false' };
  assert.equal((await api('admin/push', 'POST', assinatura)).status, 401);
  assert.deepEqual(await (await api('admin/push', 'GET', null, token, desativado)).json(), { ativa: false, chave: null });
  assert.equal((await api('admin/push', 'POST', assinatura, token, desativado)).status, 503);
  assert.equal((await api('admin/push', 'POST', { ...assinatura, endpoint: 'https://fcm.googleapis.com.evil.invalid/teste' }, token)).status, 400);
  const estado = await api('admin/push', 'GET', null, token);
  assert.equal(estado.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await estado.json(), { ativa: true, chave: env.VAPID_PUBLICA });
  assert.equal((await api('admin/push', 'POST', assinatura, token)).status, 200);
  assert.equal((await api('admin/push', 'POST', assinatura, token)).status, 200);
  assert.equal((await api('admin/push', 'DELETE', assinatura, dev)).status, 200);
  assert.deepEqual(await ler('SELECT papel, valido_ate FROM push_inscricoes'), [{ papel: 'carol', valido_ate: Number(token.split('.')[0]) }]);
  assert.equal((await api('admin/push', 'DELETE', assinatura, token, desativado)).status, 200);
  assert.deepEqual(await ler('SELECT endpoint FROM push_inscricoes'), []);
});

test('aparelho novo toma a vaga do mais antigo; o desenvolvedor não tira aparelhos da Carol', async () => {
  const { token } = await (await api('login', 'POST', { senha: env.ADMIN_SENHA })).json();
  const { token: dev } = await (await api('login', 'POST', { senha: env.DEV_SENHA })).json();
  const em = (n) => ({ ...assinatura, endpoint: assinatura.endpoint + n });
  const papeis = async () => (await ler('SELECT endpoint, papel FROM push_inscricoes ORDER BY id'))
    .map((r) => r.papel + ':' + r.endpoint.slice(-2));
  for (const n of ['d1', 'd2', 'd3', 'd4']) assert.equal((await api('admin/push', 'POST', em(n), dev)).status, 200);
  assert.deepEqual(await papeis(), ['dev:d1', 'dev:d2', 'dev:d3', 'dev:d4']);
  assert.equal((await api('admin/push', 'POST', em('d5'), dev)).status, 200); // sai o d1 (mais antigo)
  assert.equal((await api('admin/push', 'POST', em('c1'), token)).status, 200);
  assert.equal((await api('admin/push', 'POST', em('c2'), token)).status, 200);
  assert.equal((await api('admin/push', 'POST', em('c3'), token)).status, 200);
  assert.equal((await api('admin/push', 'POST', em('c4'), token)).status, 200);
  assert.deepEqual((await papeis()).sort(), ['carol:c1', 'carol:c2', 'carol:c3', 'carol:c4']);
  assert.equal((await api('admin/push', 'POST', em('d6'), dev)).status, 409);
  assert.equal((await api('admin/push', 'POST', em('c5'), token)).status, 200);
  assert.equal((await api('admin/push', 'POST', em('c5'), token)).status, 200); // renovar o mesmo aparelho não tira ninguém
  assert.equal((await ler('SELECT COUNT(*) AS n FROM push_inscricoes'))[0].n, 4);
});

test('o desenvolvedor remove os aparelhos antigos dele e mantém o atual e os da Carol', async () => {
  const { token } = await (await api('login', 'POST', { senha: env.ADMIN_SENHA })).json();
  const { token: dev } = await (await api('login', 'POST', { senha: env.DEV_SENHA })).json();
  const em = (n) => ({ ...assinatura, endpoint: assinatura.endpoint + n });
  for (const n of ['d1', 'd2', 'd3']) await api('admin/push', 'POST', em(n), dev);
  await api('admin/push', 'POST', em('c1'), token);
  assert.equal((await api('dev/push-limpar', 'POST', { manter: em('d3').endpoint }, token)).status, 403);
  assert.deepEqual(await (await api('dev/push-limpar', 'POST', { manter: em('d3').endpoint }, dev)).json(), { removidos: 2 });
  assert.deepEqual((await ler('SELECT papel FROM push_inscricoes ORDER BY papel')).map((r) => r.papel), ['carol', 'dev']);
});

test('notifica participantes na véspera, duas horas antes e no dia seguinte só com fotos', async () => {
  const { id: eventoId } = await stmt(`INSERT INTO eventos(slug, titulo, comunidade, data, hora, publicado)
    VALUES ('notificar-participante', 'Evento (exemplo)', 'conexao', '2026-12-01', '11:00', 1) RETURNING id`).first();
  const { id } = await stmt("INSERT INTO inscricoes(evento_id, nome) VALUES (?, 'Pessoa (exemplo)') RETURNING id", eventoId).first();
  await stmt('INSERT INTO inscricao_links VALUES (?, ?)', id, 'hash-teste').run();
  await stmt(`INSERT INTO push_participantes(inscricao_id, evento_id, endpoint, p256dh, auth, criado_em)
    VALUES (?, ?, ?, ?, ?, ?)`, id, eventoId, assinatura.endpoint, assinatura.keys.p256dh, assinatura.keys.auth,
  instante.getTime() - 86_400_000).run();
  const config = { ...env, AGENDA_PUBLICA: 'true' };
  const enviar = async (_url, opcoes) => {
    assert.equal(opcoes.headers['content-encoding'], 'aes128gcm');
    return new Response(null, { status: 201 });
  };
  const rodar = (data, cfg = config) => processarParticipantes(cfg, new Date(data), enviar);
  assert.deepEqual(await rodar('2026-11-30T12:01:00Z', env), { leituras: 0, enviados: 0, recusados: 0 });
  const concorrentes = await Promise.all([rodar('2026-11-30T12:01:00Z'), rodar('2026-11-30T12:01:00Z')]);
  assert.equal(concorrentes.reduce((n, r) => n + r.enviados, 0), 1);
  assert.equal((await rodar('2026-12-01T12:01:00Z')).enviados, 1);
  assert.equal((await rodar('2026-12-02T13:01:00Z')).enviados, 0);
  await stmt(`INSERT INTO evento_fotos (evento_id, momento, ordem, tipo, dados)
    VALUES (?, 'depois', 1, 'image/jpeg', X'FFD8FFD9')`, eventoId).run();
  assert.equal((await rodar('2026-12-02T13:16:00Z')).enviados, 1);
  assert.equal((await rodar('2026-12-02T13:31:00Z')).enviados, 0);
  assert.deepEqual(await ler('SELECT vespera, duas_horas, depois FROM push_participantes'),
    [{ vespera: 1, duas_horas: 1, depois: 1 }]);
});

test('a rodada de participantes continua da última leva dentro do orçamento', async () => {
  const { id: eventoId } = await stmt(`INSERT INTO eventos(slug, titulo, comunidade, data, hora, publicado)
    VALUES ('lote-participante', 'Evento (exemplo)', 'conexao', '2026-12-01', '11:00', 1) RETURNING id`).first();
  await env.DB.batch([
    env.DB.prepare(`WITH RECURSIVE dias(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM dias WHERE n < 1825)
      INSERT INTO eventos (slug, titulo, comunidade, data, hora, publicado)
      SELECT 'historico-' || n, 'Histórico', 'conexao', date('2026-11-29', '-' || n || ' days'), '11:00', 1 FROM dias`),
    stmt(`WITH RECURSIVE numeros(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM numeros WHERE n < 30)
      INSERT INTO inscricoes(evento_id, nome) SELECT ?, 'Pessoa (exemplo)' FROM numeros`, eventoId),
    stmt("INSERT INTO inscricao_links SELECT id, 'teste-' || id FROM inscricoes WHERE evento_id = ?", eventoId),
    stmt(`INSERT INTO push_participantes(inscricao_id, evento_id, endpoint, p256dh, auth, criado_em)
      SELECT id, evento_id, ? || id, ?, ?, ? FROM inscricoes WHERE evento_id = ?`, assinatura.endpoint,
    assinatura.keys.p256dh, assinatura.keys.auth, instante.getTime() - 86_400_000, eventoId),
  ]);
  const config = { ...env, AGENDA_PUBLICA: 'true' };
  const enviar = async () => new Response(null, { status: 201 });
  const primeira = await processarParticipantes(config, new Date('2026-11-30T12:01:00Z'), enviar);
  const segunda = await processarParticipantes(config, new Date('2026-11-30T12:16:00Z'), enviar);
  assert.deepEqual([primeira.enviados, segunda.enviados], [16, 14]);
  for (const rodada of [primeira, segunda]) assert.ok(rodada.leituras <= 300, 'Linhas lidas: ' + rodada.leituras);
  console.log('D1 local, participantes: ' + primeira.leituras + ' e ' + segunda.leituras + ' linhas');
});

test('a véspera e o dia seguinte avançam além dos seis primeiros eventos', async () => {
  await env.DB.batch([
    env.DB.prepare(`WITH RECURSIVE numeros(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM numeros WHERE n < 60)
      INSERT INTO eventos (slug, titulo, comunidade, data, hora, publicado)
      SELECT 'vazio-' || n, 'Sem assinaturas (exemplo)', 'conexao', '2026-12-01', '07:00', 1 FROM numeros`),
    ...Array.from({ length: 9 }, (_, i) => stmt(`INSERT INTO eventos(slug,titulo,comunidade,data,hora,publicado)
      VALUES (?, 'Evento (exemplo)', 'conexao', '2026-12-01', ?, 1)`, 'aviso-' + i, '08:0' + i)),
  ]);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO inscricoes(evento_id,nome)
      SELECT id,'Pessoa (exemplo)' FROM eventos WHERE slug LIKE 'aviso-%'`),
    env.DB.prepare("INSERT INTO inscricao_links SELECT id, 'teste-' || id FROM inscricoes"),
    stmt(`INSERT INTO push_participantes(inscricao_id,evento_id,endpoint,p256dh,auth,criado_em)
      SELECT i.id,i.evento_id,? || e.slug,?,?,?
      FROM inscricoes i JOIN eventos e ON e.id = i.evento_id`, assinatura.endpoint + '/',
    assinatura.keys.p256dh, assinatura.keys.auth, instante.getTime() - 86_400_000),
    env.DB.prepare(`INSERT INTO evento_fotos(evento_id,momento,ordem,tipo,dados)
      SELECT id,'depois',1,'image/jpeg',X'FFD8FFD9' FROM eventos WHERE slug LIKE 'aviso-%' AND slug != 'aviso-0'`),
  ]);

  const config = { ...env, AGENDA_PUBLICA: 'true' };
  for (const [base, total] of [['2026-11-30T12:', 9], ['2026-12-02T13:', 8]]) {
    const enviados = new Set();
    const enviar = async (url) => {
      assert.ok(!enviados.has(url), 'duplicado: ' + url);
      enviados.add(url);
      return new Response(null, { status: 201 });
    };
    const leituras = [];
    for (const [minutos, esperados] of [['01', 6], ['16', total - 6], ['31', 0]]) {
      const rodada = await processarParticipantes(config, new Date(base + minutos + ':00Z'), enviar);
      assert.equal(rodada.enviados, esperados);
      assert.ok(rodada.leituras <= 300, 'Linhas lidas: ' + rodada.leituras);
      leituras.push(rodada.leituras);
    }
    assert.equal(enviados.size, total);
    assert.equal(enviados.has(assinatura.endpoint + '/aviso-0'), total === 9);
    console.log('D1 local, eventos na mesma data: ' + leituras.join(', '));
  }
});

test('limpa uma vez por dia, às 3h de São Paulo, os avisos enviados há mais de 30 dias', async () => {
  const tresDaManha = new Date('2026-12-10T06:00:00Z'); // 03:00 em São Paulo
  const dia = 86_400_000;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO notificacoes_enviadas (chave, criado_em) VALUES (?, ?)').bind('antiga', tresDaManha - 31 * dia),
    env.DB.prepare('INSERT INTO notificacoes_enviadas (chave, criado_em) VALUES (?, ?)').bind('recente', tresDaManha - 2 * dia),
  ]);
  assert.equal(await limparEnviadas(env, new Date('2026-12-10T15:00:00Z')), 0); // meio-dia: não limpa
  assert.equal(await limparEnviadas(env, tresDaManha), 1);
  const { results } = await env.DB.prepare('SELECT chave FROM notificacoes_enviadas ORDER BY chave').all();
  assert.deepEqual(results.map(({ chave }) => chave), ['recente']);
});
