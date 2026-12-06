import { CHECKLIST_PADRAO } from '../public/app/js/checklist.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { after, before, test } from 'node:test';

const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const senha = randomUUID();
const senhaDev = randomUUID();
const segredo = randomUUID();
const ambiente = { ...process.env, WRANGLER_SEND_METRICS: 'false', FORCE_COLOR: '0' };
let pasta;
let servidor;
let servidorFechado;
let origem;
let token;

function executarWrangler(argumentos) {
  const processo = spawn(process.execPath, [wrangler, ...argumentos], {
    env: { ...ambiente, XDG_CONFIG_HOME: pasta },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let saida = '';
  for (const fluxo of [processo.stdout, processo.stderr]) {
    fluxo.setEncoding('utf8');
    fluxo.on('data', (trecho) => { saida += trecho; });
  }
  return { processo, fechado: once(processo, 'close'), saida: () => saida };
}

before(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'app-carol-d1-'));
  const banco = executarWrangler([
    'd1', 'migrations', 'apply', 'app-carol', '--local', '--persist-to', pasta,
  ]);
  const [codigo] = await banco.fechado;
  assert.equal(codigo, 0, banco.saida());

  const dev = executarWrangler([
    'pages', 'dev', 'public', '--ip', '127.0.0.1', '--port', '0', '--persist-to', pasta,
    '--binding', 'AGENDA_PUBLICA=false', `ADMIN_SENHA=${senha}`, `TOKEN_SEGREDO=${segredo}`, `DEV_SENHA=${senhaDev}`,
  ]);
  servidor = dev.processo;
  servidorFechado = dev.fechado;
  const linhas = createInterface({ input: servidor.stdout });
  const limite = setTimeout(() => linhas.close(), 30_000);
  try {
    for await (const linha of linhas) {
      const pronto = linha.match(/Ready on (http:\/\/127\.0\.0\.1:\d+)/);
      if (pronto) {
        origem = pronto[1];
        break;
      }
    }
  } finally {
    clearTimeout(limite);
    linhas.close();
  }
  assert.ok(origem, dev.saida());
  const login = await api('POST', '/login', 200, { senha });
  assert.equal(login.papel, 'carol');
  assert.equal(typeof login.token, 'string');
  assert.ok(login.token.length > 0);
  token = login.token;
});

after(async () => {
  try {
    if (servidor) {
      servidor.kill();
      await servidorFechado;
    }
  } finally {
    if (pasta) await rm(pasta, { recursive: true, force: true });
  }
});

async function api(method, rota, status, dados, sessao) {
  const headers = {};
  if (sessao) headers.authorization = `Bearer ${sessao}`;
  if (dados !== undefined) headers['content-type'] = 'application/json';

  const resposta = await fetch(`${origem}/api${rota}`, {
    method,
    headers,
    body: JSON.stringify(dados),
    signal: AbortSignal.timeout(10_000),
  });
  const corpo = await resposta.json();
  assert.equal(resposta.status, status, `${method} ${rota}: ${corpo.erro ?? resposta.status}`);
  return corpo;
}

function admin(method, rota, status, dados) {
  return api(method, `/admin/${rota}`, status, dados, token);
}

test('autentica com a senha do teste e rejeita senha incorreta e acesso sem token', async () => {
  assert.deepEqual(await api('POST', '/login', 401, { senha: randomUUID() }), { erro: 'Senha incorreta.' });
  await api('GET', '/admin/eventos', 401);
  assert.ok(Array.isArray(await admin('GET', 'eventos', 200)));
});

test('protege as rotas de desenvolvedor e preserva a sessão antiga da Carol', async () => {
  await api('GET', '/dev/estado', 401);
  for (const rota of ['estado', 'tabelas']) await api('GET', `/dev/${rota}`, 403, undefined, token);
  const exp = String(Date.now() + 60_000);
  const assinatura = createHmac('sha256', segredo).update(exp).digest('base64').replace(/[+/=]/g, '');
  const legado = `${exp}.${assinatura}`;
  await api('GET', '/admin/eventos', 200, undefined, legado);
  await api('GET', '/dev/estado', 403, undefined, legado);
});

test('login dev permite gestão e diagnóstico dentro do orçamento', async () => {
  const login = await api('POST', '/login', 200, { senha: senhaDev });
  assert.equal(login.papel, 'dev');
  assert.match(login.token, /^\d{13}\.dev\.[A-Za-z0-9_-]{43}$/);
  await api('GET', '/admin/eventos', 200, undefined, login.token);
  const estado = await api('GET', '/dev/estado', 200, undefined, login.token);
  assert.ok(Math.abs(Date.now() - Date.parse(estado.hora_servidor)) < 60_000);

  const contatos = [];
  for (let i = 0; i < 25; i++) contatos.push(await admin('POST', 'contatos', 201, { nome: 'Contato sintético' }));
  try {
    const resposta = await fetch(`${origem}/api/dev/tabelas`, {
      headers: { authorization: `Bearer ${login.token}` }, signal: AbortSignal.timeout(10_000),
    });
    assert.equal(resposta.status, 200);
    const linhas = resposta.headers.get('x-d1-linhas-lidas');
    assert.match(linhas, /^\d+$/);
    assert.ok(Number(linhas) <= 20, `Leu ${linhas} linhas`);
    const tabelas = await resposta.json();
    assert.deepEqual(Object.keys(tabelas).sort(),
      ['anotacoes', 'contatos', 'evento_tarefas', 'eventos', 'inscricoes', 'interesses', 'lancamentos', 'locais']);
    assert.equal(tabelas.contatos, contatos.at(-1).id);
  } finally {
    for (const contato of contatos) await admin('DELETE', `contatos/${contato.id}`, 200);
  }
});

const casos = [
  {
    tabela: 'eventos',
    inicial: { titulo: 'Evento de Teste', comunidade: 'prosperas', data: '2099-01-01' },
    edicao: { titulo: 'Evento Editado', data: '2099-02-02' },
  },
  { tabela: 'contatos', inicial: { nome: 'Contato de teste' }, edicao: { nome: 'Contato editado' } },
  { tabela: 'locais', inicial: { nome: 'Local de teste' }, edicao: { capacidade: 2 } },
  {
    tabela: 'lancamentos',
    inicial: { tipo: 'despesa', descricao: 'Lançamento de teste', valor: 1 },
    edicao: { valor: 2 },
  },
  { tabela: 'interesses', inicial: { nome: 'Interessada de teste' }, edicao: { mensagem: 'Mensagem de teste' } },
];

for (const { tabela, inicial, edicao } of casos) {
  test(`cria, lista, edita e apaga em ${tabela}`, async () => {
    const criado = await admin('POST', tabela, 201, inicial);
    assert.ok(Number.isInteger(criado.id));
    for (const [campo, valor] of Object.entries(inicial)) assert.equal(criado[campo], valor);
    await verificarRegistro(tabela, criado);

    const rota = `${tabela}/${criado.id}`;
    const atualizado = await admin('PUT', rota, 200, edicao);
    assert.equal(atualizado.id, criado.id);
    for (const [campo, valor] of Object.entries(edicao)) assert.equal(atualizado[campo], valor);
    if (tabela === 'eventos') {
      assert.ok(criado.slug);
      assert.equal(atualizado.slug, criado.slug);
      const detalhe = await admin('GET', rota, 200);
      assert.equal(detalhe.slug, criado.slug);
      assert.equal(detalhe.titulo, edicao.titulo);
    }
    await verificarRegistro(tabela, atualizado);

    assert.deepEqual(await admin('DELETE', rota, 200), { ok: true });
    assert.ok(!(await admin('GET', tabela, 200)).some(({ id }) => id === criado.id));
  });
}

async function verificarRegistro(tabela, esperado) {
  const registros = await admin('GET', tabela, 200);
  const encontrado = registros.find(({ id }) => id === esperado.id);
  assert.ok(encontrado);
  for (const [campo, valor] of Object.entries(esperado)) assert.equal(encontrado[campo], valor);
}

test('com AGENDA_PUBLICA=false a agenda fica desligada e listar inscritas exige evento', async () => {
  assert.deepEqual(await api('GET', '/public/agenda', 200), { ativa: false, sitekey: null });
  await api('GET', '/public/eventos', 503);
  await api('POST', '/public/inscricoes', 503, {});
  await admin('GET', 'inscricoes', 400);
});

test('retorna 404 para tabela inexistente', async () => {
  await admin('GET', 'tabela-inexistente', 404);
});

test('persiste a comunidade e o link online do encontro Mulheres de Propósito', async () => {
  const link = 'https://reuniao.example.invalid/teste';
  const criado = await admin('POST', 'eventos', 201, {
    titulo: 'Encontro de teste', comunidade: 'proposito', data: '2099-01-05', link_online: link,
  });
  const eventos = await admin('GET', 'eventos', 200);
  const evento = eventos.find(({ id }) => id === criado.id);
  assert.equal(evento.comunidade, 'proposito');
  assert.equal(evento.link_online, link);
});

test('exporta todos os registros em páginas de até 500 linhas e só aceita desenvolvedor', async () => {
  const rota = '/dev/copia';
  await api('GET', rota, 401);
  await api('GET', rota, 403, undefined, token);
  await api('GET', `${rota}?tabela=contatos`, 403, undefined, token);

  const { token: sessao } = await api('POST', '/login', 200, { senha: senhaDev });
  const metadados = await api('GET', rota, 200, undefined, sessao);
  assert.deepEqual(metadados, {
    ultima_migracao: '0005_evento_prazo.sql',
    tabelas: ['locais', 'eventos', 'contatos', 'inscricoes', 'lancamentos', 'interesses', 'evento_tarefas', 'anotacoes',
      'evento_fotos', 'inscricao_links'],
  });
  await api('POST', rota, 404, {}, sessao);
  await api('GET', `${rota}?tabela=desconhecida`, 404, undefined, sessao);
  await api('GET', `${rota}?tabela=contatos&limite=501`, 400, undefined, sessao);
  await api('GET', `${rota}?tabela=contatos&depois_de=abc`, 400, undefined, sessao);

  const esperados = await admin('GET', 'contatos', 200);
  for (let i = 0; i < 507; i++) {
    esperados.push(await admin('POST', 'contatos', 201, { nome: `Contato sintético ${i}` }));
  }
  esperados.sort((a, b) => a.id - b.id);

  const dados = [];
  const busca = new URLSearchParams({ tabela: 'contatos', limite: '500' });
  for (const tamanho of [500, esperados.length - 500]) {
    const resposta = await fetch(`${origem}/api${rota}?${busca}`, {
      headers: { authorization: `Bearer ${sessao}` }, signal: AbortSignal.timeout(10_000),
    });
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get('cache-control'), 'no-store');
    const linhas = resposta.headers.get('x-d1-linhas-lidas');
    assert.match(linhas, /^\d+$/);
    assert.ok(Number(linhas) <= 501, `Página leu ${linhas} linhas`);
    const { registros, proximo_cursor } = await resposta.json();
    assert.equal(registros.length, tamanho);
    assert.equal(proximo_cursor, tamanho === 500 ? registros.at(-1).id : null);
    dados.push(...registros);
    busca.set('depois_de', proximo_cursor);
  }
  assert.deepEqual(dados, esperados);
});

test('importa até 200 contatos por lote com repetidos indexados e reenvio seguro', async () => {
  const rota = '/admin/contatos/importar';
  await api('POST', rota, 401, { contatos: [] });
  const contatos = Array.from({ length: 200 }, (_, i) => ({
    nome: 'Contato fictício ' + i,
    chave: randomUUID(),
    telefone: '+55 (00) 90000-' + String(i).padStart(4, '0'),
  }));
  await api('POST', rota, 400, { contatos: [...contatos, contatos[0]] }, token);
  await api('POST', rota, 400, { contatos, comunidade: 'desconhecida' }, token);
  const antigo = await admin('POST', 'contatos', 201, {
    nome: 'Contato fictício antigo', telefone: '(00) 90000-0000',
  });
  contatos[199] = { ...contatos[1], nome: 'Repetida no próprio lote' };

  async function importar(lote, comunidade = null) {
    const resposta = await fetch(origem + '/api' + rota, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ contatos: lote, comunidade }),
      signal: AbortSignal.timeout(10_000),
    });
    const resultado = await resposta.json();
    assert.equal(resposta.status, 200, resultado.erro);
    const linhas = resposta.headers.get('x-d1-linhas-lidas');
    assert.match(linhas, /^\d+$/);
    assert.ok(Number(linhas) <= 410, 'Leituras do lote: ' + linhas);
    return resultado;
  }
  assert.deepEqual(await importar(contatos, 'proposito'), { importados: 198, repetidos: 2 });
  assert.deepEqual(await importar(contatos, 'proposito'), { importados: 0, repetidos: 200 });
  const ultimo = { nome: 'Contato fictício final', telefone: '+55 (00) 90000-0199', chave: randomUUID() };
  assert.deepEqual(await importar([ultimo], 'proposito'), { importados: 1, repetidos: 0 });
  assert.deepEqual(await importar([...contatos.slice(0, -1), ultimo], 'proposito'), { importados: 0, repetidos: 200 });

  const semTelefone = [{ nome: 'Contato fictício por e-mail', email: 'caso@example.invalid', chave: randomUUID() }];
  assert.deepEqual(await importar(semTelefone), { importados: 1, repetidos: 0 });
  assert.deepEqual(await importar(semTelefone), { importados: 0, repetidos: 1 });

  const simultaneo = [{ nome: 'Contato fictício simultâneo', telefone: '+55 (00) 90000-0222' }];
  const [a, b] = await Promise.all([importar(simultaneo), importar(simultaneo)]);
  assert.equal(a.importados + b.importados, 1);

  const lista = await admin('GET', 'contatos', 200);
  assert.equal(lista.find((c) => c.id === antigo.id).telefone, '+5500900000000');
  const salvo = lista.find((c) => c.telefone === '+5500900000001');
  assert.equal(salvo.origem, 'importacao');
  assert.equal(salvo.comunidade, 'proposito');
  assert.equal(lista.find((c) => c.email === 'caso@example.invalid').comunidade, null);
});

test('evento novo nasce com o checklist padrão; Mulheres de Propósito não', async () => {
  const evento = await admin('POST', 'eventos', 201, { titulo: 'Café com checklist', comunidade: 'mais-perto-de-deus', data: '2099-03-01' });
  const tarefas = await admin('GET', `evento_tarefas?evento_id=${evento.id}`, 200);
  assert.deepEqual(tarefas.map((t) => t.titulo), CHECKLIST_PADRAO);
  assert.ok(tarefas.every((t) => t.feito === 0));

  await admin('PUT', `evento_tarefas/${tarefas[0].id}`, 200, { feito: 1 });
  const extra = await admin('POST', 'evento_tarefas', 201, { evento_id: evento.id, titulo: 'Comprar flores', ordem: CHECKLIST_PADRAO.length + 1 });
  const comContagem = await admin('GET', `eventos/${evento.id}`, 200);
  assert.equal(comContagem.tarefas_total, CHECKLIST_PADRAO.length + 1);
  assert.equal(comContagem.tarefas_feitas, 1);
  await admin('DELETE', `evento_tarefas/${extra.id}`, 200);

  await admin('GET', 'evento_tarefas', 400);
  const encontro = await admin('POST', 'eventos', 201, { titulo: 'Encontro online', comunidade: 'proposito', data: '2099-03-02' });
  assert.deepEqual(await admin('GET', `evento_tarefas?evento_id=${encontro.id}`, 200), []);

  await admin('DELETE', `eventos/${evento.id}`, 200);
  assert.deepEqual(await admin('GET', `evento_tarefas?evento_id=${evento.id}`, 200), []);
});

test('cria, lista por janela, edita e apaga anotações com lembrete opcional', async () => {
  const rota = 'anotacoes';
  await api('GET', '/admin/anotacoes?desde=2026-01-01&ate=2026-01-31', 401);
  for (const busca of ['', '?desde=2026-01-01', '?desde=2026-02-29&ate=2026-03-01',
    '?desde=2026-02-01&ate=2026-01-31', '?desde=2026-01-01&ate=2026-03-04']) {
    await admin('GET', rota + busca, 400);
  }
  const janeiro = rota + '?desde=2026-01-01&ate=2026-01-31';
  const janela62 = rota + '?desde=2026-01-01&ate=2026-03-03';
  const dados = { data: '2026-01-18', hora: '10:30', titulo: 'Anotação de teste', texto: 'Lembrete sintético', lembrete_minutos: 0 };
  await admin('POST', rota, 400, { ...dados, titulo: '   ' });
  await admin('POST', rota, 400, { ...dados, hora: '25:00' });
  await admin('POST', rota, 400, { ...dados, lembrete_minutos: 30 });
  const criada = await admin('POST', rota, 201, dados);
  for (const [campo, valor] of Object.entries(dados)) assert.equal(criada[campo], valor);
  const alvo = rota + '/' + criada.id;
  assert.deepEqual(await admin('GET', janeiro, 200), [criada]);
  assert.deepEqual(await admin('GET', janela62, 200), [criada]);
  const alterada = await admin('PUT', alvo, 200, { data: '2026-02-01', hora: null, titulo: 'Anotação editada', lembrete_minutos: 1440 });
  assert.equal(alterada.titulo, 'Anotação editada');
  assert.equal(alterada.hora, null);
  assert.equal(alterada.lembrete_minutos, 1440);
  assert.equal(alterada.texto, dados.texto);
  assert.deepEqual(await admin('GET', janeiro, 200), []);
  assert.deepEqual(await admin('GET', janela62, 200), [alterada]);
  const semLembrete = await admin('PUT', alvo, 200, { lembrete_minutos: null });
  assert.equal(semLembrete.lembrete_minutos, null);
  assert.deepEqual(await admin('DELETE', alvo, 200), { ok: true });
  assert.deepEqual(await admin('GET', janela62, 200), []);
});

test('resumo do ano conta as inscrições pendentes de cada evento (a receber do Financeiro)', async () => {
  const evento = await admin('POST', 'eventos', 201, {
    titulo: 'Evento antigo (teste)', comunidade: 'prosperas', data: '2001-03-10', valor: 50,
  });
  await admin('POST', 'inscricoes', 201, { evento_id: evento.id, nome: 'Pendente (teste)', status: 'pendente', valor: 50 });
  await admin('POST', 'inscricoes', 201, { evento_id: evento.id, nome: 'Paga (teste)', status: 'pago', valor: 50 });
  await admin('POST', 'inscricoes', 201, { evento_id: evento.id, nome: 'Confirmada (teste)', status: 'confirmado', valor: 0 });
  const { eventos } = await admin('GET', 'resumo?ano=2001', 200);
  const linha = eventos.find(({ id }) => id === evento.id);
  assert.equal(linha.pendentes, 1);
  assert.equal(linha.pagas, 1);
  // A lista padrão de eventos (últimos 60 dias em diante) não traz um evento de 2001.
  assert.equal((await admin('GET', 'eventos', 200)).some(({ id }) => id === evento.id), false);
  await admin('DELETE', `eventos/${evento.id}`, 200);
});

test('evento especial da Mulheres de Propósito: prazo de pagamento, checklist e financeiro', async () => {
  await admin('POST', 'eventos', 400, { titulo: 'Prazo inválido (teste)', comunidade: 'prosperas', data: '2002-12-12', pagamento_ate: '10/12' });
  const especial = await admin('POST', 'eventos', 201, {
    titulo: 'Especial (teste)', comunidade: 'proposito', data: '2002-12-12', valor: 80, pagamento_ate: '2002-12-10', especial: 1,
  });
  assert.equal(especial.pagamento_ate, '2002-12-10');
  assert.equal(especial.especial, 1);
  assert.equal((await admin('PUT', `eventos/${especial.id}`, 200, { titulo: ' encerramento de propósito ' })).titulo, 'Encerramento de Propósito');
  const segunda = await admin('POST', 'eventos', 201, { titulo: 'Segunda (teste)', comunidade: 'proposito', data: '2002-12-09', valor: 0 });
  assert.equal(segunda.especial, 0);
  // Só o evento especial ganha checklist; o encontro de segunda continua sem.
  assert.ok((await admin('GET', `evento_tarefas?evento_id=${especial.id}`, 200)).length > 0);
  assert.equal((await admin('GET', `evento_tarefas?evento_id=${segunda.id}`, 200)).length, 0);
  const { eventos } = await admin('GET', 'resumo?ano=2002', 200);
  assert.deepEqual(eventos.map(({ id }) => id), [especial.id]);
  // Tirar o prazo grava vazio.
  assert.equal((await admin('PUT', `eventos/${especial.id}`, 200, { pagamento_ate: '' })).pagamento_ate, null);
  await admin('DELETE', `eventos/${especial.id}`, 200);
  await admin('DELETE', `eventos/${segunda.id}`, 200);
});

test('rejeita valor em reais inválido (texto, negativo, mais de 2 casas) e aceita 1200', async () => {
  for (const valor of ['1.200,00', -5, 12.345, 'abc']) {
    await admin('POST', 'lancamentos', 400, { tipo: 'receita', descricao: 'Teste de valor (exemplo)', valor });
  }
  const ok = await admin('POST', 'lancamentos', 201, { tipo: 'receita', descricao: 'Teste de valor (exemplo)', valor: 1200 });
  assert.equal(ok.valor, 1200);
  // Centavos que o ponto flutuante não representa exatamente (19.99 * 100 = 1998.9999999999998).
  for (const valor of [19.99, 37.8, 1.14, 0.29]) {
    const centavos = await admin('POST', 'lancamentos', 201, { tipo: 'despesa', descricao: 'Centavos (exemplo)', valor });
    assert.equal(centavos.valor, valor);
  }
  const contato = await admin('POST', 'contatos', 201, { nome: 'Telefone formatado (exemplo)', telefone: '(00) 90000-0077' });
  assert.equal(contato.telefone, '+5500900000077');
  const resposta = await fetch(`${origem}/api/admin/eventos`, { headers: { authorization: `Bearer ${token}` } });
  assert.equal(resposta.headers.get('cache-control'), 'no-store');
});

test('o total de interessadas acompanha inserções e exclusões com duas leituras', async () => {
  const antes = await admin('GET', 'interesses/total', 200);
  const nova = await admin('POST', 'interesses', 201, { nome: 'Interessada de teste' });
  const resposta = await fetch(`${origem}/api/admin/interesses/total`, {
    headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000),
  });
  assert.equal(resposta.status, 200);
  assert.ok(Number(resposta.headers.get('x-d1-linhas-lidas')) <= 2);
  assert.deepEqual(await resposta.json(), { total: antes.total + 1 });
  await admin('DELETE', `interesses/${nova.id}`, 200);
  assert.deepEqual(await admin('GET', 'interesses/total', 200), antes);
});

test('só o desenvolvedor revoga todas as sessões e um novo login funciona', async () => {
  const dev = await api('POST', '/login', 200, { senha: senhaDev });
  await api('POST', '/dev/revogar-sessoes', 401, {});
  await api('POST', '/dev/revogar-sessoes', 403, {}, token);
  await api('POST', '/dev/revogar-sessoes', 200, {}, dev.token);
  await api('GET', '/admin/eventos', 401, undefined, token);
  await api('GET', '/dev/estado', 401, undefined, dev.token);
  const exp = String(Date.now() + 60_000);
  const assinatura = createHmac('sha256', segredo).update(exp).digest('base64').replace(/[+/=]/g, '');
  await api('GET', '/admin/eventos', 401, undefined, `${exp}.${assinatura}`);
  const novo = await api('POST', '/login', 200, { senha });
  await api('GET', '/admin/eventos', 200, undefined, novo.token);
});
