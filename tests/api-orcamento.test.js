// Orçamento de leitura do D1 (docs/DESEMPENHO.md): com uma base grande e sintética,
// cada chamada da área da Carol precisa ficar dentro do limite de linhas lidas.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { after, before, test } from 'node:test';

const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const senha = randomUUID();
const ambiente = { ...process.env, WRANGLER_SEND_METRICS: 'false', FORCE_COLOR: '0' };
let pasta, servidor, servidorFechado, origem, token;

function executar(args) {
  const p = spawn(process.execPath, [wrangler, ...args], { env: { ...ambiente, XDG_CONFIG_HOME: pasta }, stdio: ['ignore', 'pipe', 'pipe'] });
  let saida = '';
  for (const f of [p.stdout, p.stderr]) { f.setEncoding('utf8'); f.on('data', (t) => { saida += t; }); }
  return { processo: p, fechado: once(p, 'close'), saida: () => saida };
}

// Base sintética de "5 anos": 40 eventos da agenda, 260 segundas da comunidade Mulheres de Propósito, 1.500 contatos,
// cerca de 6 mil inscrições/presenças e 400 lançamentos. Datas relativas a hoje.
function baseGrande() {
  const sql = [];
  const dia = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  for (let c = 1; c <= 1500; c++) sql.push(`INSERT INTO contatos(id,nome,telefone) VALUES(${c},'Contato ${c}','tel-${c}');`);
  let id = 0;
  const evs = [];
  for (let k = 0; k < 40; k++) {
    id++; const com = k % 2 ? 'prosperas' : 'mais-perto-de-deus';
    sql.push(`INSERT INTO eventos(id,slug,comunidade,titulo,data,valor,vagas) VALUES(${id},'ev-${id}','${com}','Evento ${id}','${dia(-1800 + k * 45)}',60,80);`);
    evs.push([id, k % 2 ? 30 : 80]);
  }
  for (let w = 0; w < 260; w++) {
    id++;
    sql.push(`INSERT INTO eventos(id,slug,comunidade,titulo,data,valor,publicado) VALUES(${id},'mp-${id}','proposito','Mulheres de Propósito','${dia(-1800 + w * 7)}',0,0);`);
    evs.push([id, 15]);
  }
  for (const [e, n] of evs) {
    for (let k = 0; k < n; k++) sql.push(`INSERT INTO inscricoes(evento_id,contato_id,nome,status,valor) VALUES(${e},${1 + ((e * 31 + k) % 1500)},'P','${k % 4 ? 'pago' : 'pendente'}',60);`);
  }
  for (let k = 0; k < 400; k++) sql.push(`INSERT INTO lancamentos(evento_id,tipo,descricao,valor,data) VALUES(${1 + (k % 40)},'despesa','Custo',10,'${dia(-1800 + k * 4)}');`);
  for (let k = 0; k < 100; k++) sql.push(`INSERT INTO interesses(nome) VALUES('Interessada ${k}');`);
  for (let k = 0; k <= 1800; k += 3) {
    sql.push(`INSERT INTO anotacoes(data,titulo) VALUES('${dia(-k)}','Anotação sintética');`);
  }
  return sql.join('\n');
}

before(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'app-carol-orcamento-'));
  const migracao = executar(['d1', 'migrations', 'apply', 'app-carol', '--local', '--persist-to', pasta]);
  assert.equal((await migracao.fechado)[0], 0, migracao.saida());

  const arquivo = join(pasta, 'base.sql');
  await writeFile(arquivo, baseGrande());
  const carga = executar(['d1', 'execute', 'app-carol', '--local', '--persist-to', pasta, '--file', arquivo]);
  assert.equal((await carga.fechado)[0], 0, carga.saida());

  const dev = executar(['pages', 'dev', 'public', '--ip', '127.0.0.1', '--port', '0', '--persist-to', pasta,
    '--binding', `ADMIN_SENHA=${senha}`, `TOKEN_SEGREDO=${randomUUID()}`]);
  servidor = dev.processo; servidorFechado = dev.fechado;
  const linhas = createInterface({ input: servidor.stdout });
  const limite = setTimeout(() => linhas.close(), 30_000);
  try {
    for await (const l of linhas) { const m = l.match(/Ready on (http:\/\/127\.0\.0\.1:\d+)/); if (m) { origem = m[1]; break; } }
  } finally { clearTimeout(limite); linhas.close(); }
  assert.ok(origem, dev.saida());
  const r = await fetch(`${origem}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha }) });
  token = (await r.json()).token;
});

after(async () => {
  try { if (servidor) { servidor.kill(); await servidorFechado; } } finally { if (pasta) await rm(pasta, { recursive: true, force: true }); }
});

async function linhasLidas(rota) {
  const r = await fetch(`${origem}/api/admin/${rota}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
  assert.equal(r.status, 200, rota);
  const n = Number(r.headers.get('x-d1-linhas-lidas'));
  assert.ok(Number.isFinite(n), `${rota}: sem cabeçalho x-d1-linhas-lidas`);
  return n;
}

test('sem DEV_SENHA, o login válido só emite o papel Carol', async () => {
  const login = (senha) => fetch(`${origem}/api/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha }),
    signal: AbortSignal.timeout(10_000),
  });
  const carol = await login(senha);
  assert.equal(carol.status, 200);
  assert.equal((await carol.json()).papel, 'carol');
  assert.equal((await login('dev')).status, 401);
});

const ano = new Date().getFullYear();
const agora = new Date();
const mesDesde = agora.toISOString().slice(0, 7) + '-01';
const mesAte = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
const orcamento = [
  [`anotacoes?desde=${mesDesde}&ate=${mesAte}`, 200],
  ['eventos', 1000],
  ['eventos/1', 500],
  ['inscricoes?evento_id=1', 500],
  ['contatos', 1600],
  ['interesses', 200],
  ['locais', 100],
  [`resumo?ano=${ano}`, 3000],
  [`lancamentos?ano=${ano}`, 200],
  ['lancamentos?evento_id=1', 200],
  ['evento_tarefas?evento_id=1', 50],
];
for (const [rota, maximo] of orcamento) {
  test(`GET admin/${rota} lê no máximo ${maximo} linhas`, async () => {
    const n = await linhasLidas(rota);
    assert.ok(n <= maximo, `GET admin/${rota} leu ${n} linhas (orçamento ${maximo})`);
  });
}
