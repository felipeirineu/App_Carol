import { instagramPublico, participanteAdmin } from '../_lib/participante.js';
import { MAX_APARELHOS, pushAdmin } from '../_lib/push.js';
import { configurarVapid, entregarPush, problemaVapid } from '../../agendador/envio.js';
import { agendaPublica } from '../_lib/agenda.js';
import { CHECKLIST_PADRAO, SEM_CHECKLIST } from '../../public/app/js/checklist.js';
import { telefoneImportacao } from '../_lib/telefone.js';
import { arrumarTitulo } from '../../public/app/js/titulo.js';
import { COMUNIDADES_IMPORTACAO, normalizarTelefone, TAMANHO_LOTE } from '../../public/app/js/contatos-importacao.js';

// API do app (Cloudflare Pages Functions + D1).
// Rotas públicas: /api/public/*   Gestão: /api/admin/*   Diagnóstico: /api/dev/*

const CAMPOS = {
  locais: ['nome', 'endereco', 'cidade', 'maps_url', 'capacidade', 'observacoes'],
  eventos: ['slug', 'comunidade', 'titulo', 'descricao', 'data', 'hora', 'local_id', 'modalidade',
    'valor', 'vagas', 'link_hotmart', 'pix_chave', 'link_online', 'publicado', 'link_instagram', 'pagamento_ate', 'especial'],
  contatos: ['nome', 'telefone', 'email', 'instagram', 'cidade', 'comunidade', 'origem', 'observacoes'],
  inscricoes: ['evento_id', 'contato_id', 'nome', 'telefone', 'status', 'forma', 'valor'],
  lancamentos: ['evento_id', 'tipo', 'descricao', 'valor', 'data'],
  interesses: ['produto', 'nome', 'telefone', 'mensagem'],
  evento_tarefas: ['evento_id', 'titulo', 'feito', 'ordem'],
  anotacoes: ['data', 'hora', 'titulo', 'texto', 'lembrete_minutos'],
};
const OBRIGATORIOS = {
  locais: ['nome'], eventos: ['titulo', 'data', 'comunidade'], contatos: ['nome'],
  inscricoes: ['evento_id', 'nome'], lancamentos: ['tipo', 'descricao', 'valor'], interesses: ['nome'],
  evento_tarefas: ['evento_id', 'titulo'],
  anotacoes: ['data', 'titulo'],
};
const ORDEM = {
  locais: 'nome', eventos: 'data, hora', contatos: 'nome COLLATE NOCASE',
  inscricoes: 'criado_em DESC', lancamentos: 'data DESC, id DESC', interesses: 'criado_em DESC',
  evento_tarefas: 'ordem, id',
};

// Mede as linhas lidas no D1 em cada requisição (cabeçalho x-d1-linhas-lidas).
// O plano gratuito do D1 permite 5 milhões de linhas lidas por dia: cada tela tem um orçamento
// (veja docs/DESEMPENHO.md) e os testes da API conferem esse número.
function medir(db) {
  const total = { linhas: 0 };
  const conta = (r) => { total.linhas += r?.meta?.rows_read || 0; return r; };
  const stmt = (st) => ({
    original: st,
    bind: (...a) => stmt(st.bind(...a)),
    all: async () => conta(await st.all()),
    first: async () => (conta(await st.all()).results || [])[0] ?? null,
    run: async () => conta(await st.run()),
  });
  const medido = {
    prepare: (sql) => stmt(db.prepare(sql)),
    batch: async (pedidos) => (await db.batch(pedidos.map(({ original }) => original))).map(conta),
  };
  return { db: medido, total };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ANO = /^\d{4}$/;

const json = (dados, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const erro = (msg, status = 400) => json({ erro: msg }, status);

export async function onRequest(ctx) {
  if (!ctx.env.DB) return erro('Banco D1 não configurado (binding DB).', 500);
  const { db, total } = medir(ctx.env.DB);
  const resposta = await rotear({ ...ctx, env: { ...ctx.env, DB: db } });
  resposta.headers.set('x-d1-linhas-lidas', String(total.linhas));
  const [area] = [].concat(ctx.params.route || []);
  if (area === 'login' || area === 'dev' || area === 'admin' || (area === 'public' && !resposta.headers.has('cache-control'))) {
    resposta.headers.set('cache-control', 'no-store');
  }
  return resposta;
}

async function rotear({ request, env, params }) {
  try {
    const partes = [].concat(params.route || []);
    const metodo = request.method;
    const corpo = ['POST', 'PUT'].includes(metodo) ? await request.json().catch(() => ({})) : {};

    if (partes[0] === 'saude') return json({ ok: true });
    if (partes[0] === 'login' && metodo === 'POST') return login(env, corpo, request);
    if (partes[0] === 'public') {
      try {
        return await agendaPublica(env, request, partes.slice(1), corpo);
      } catch {
        return erro('A agenda está temporariamente indisponível. Tente novamente.', 503);
      }
    }
    if (partes[0] === 'admin' || partes[0] === 'dev') {
      const busca = new URL(request.url).searchParams;
      const papel = await papelDaSessao(env, request);
      if (!papel) return erro('Faça login novamente.', 401);
      if (partes[0] === 'dev') {
        if (papel !== 'dev') return erro('Acesso restrito.', 403);
        return await desenvolvedor(env.DB, metodo, partes.slice(1), busca, env, request, corpo);
      }
      if (partes[1] === 'push' && partes.length === 2) {
        const dados = metodo === 'DELETE' ? await request.json().catch(() => ({})) : corpo;
        return await pushAdmin(env, request, papel, dados);
      }
      if (['links', 'fotos'].includes(partes[1])) return await participanteAdmin(env, metodo, partes.slice(1), corpo);
      return await admin(env, metodo, partes.slice(1), corpo, busca);
    }
    return erro('Rota não encontrada.', 404);
  } catch (e) {
    return erro(e.message || 'Erro inesperado.', 500);
  }
}

// ---------- login ----------
const encoder = new TextEncoder();
const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

function chaveHmac(segredo) {
  return crypto.subtle.importKey('raw', encoder.encode(segredo), { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign', 'verify']);
}
// Senha errada conta tentativa por IP e por hora (até 10). A chave guardada é um HMAC: o IP não fica no banco.
const LOGIN_TENTATIVAS = 10;
const DURACAO_SESSAO = 60 * 86_400_000;

async function sessaoAtiva(db, exp) {
  try {
    const corte = await db.prepare("SELECT valor FROM painel_estado WHERE chave = 'revogacao_sessoes'").first();
    return Number(exp) - DURACAO_SESSAO > (corte?.valor ?? 0);
  } catch (err) {
    // Antes de aplicar a migração 0004 a tabela não existe: ninguém fica trancado para fora do painel.
    if (/no such table: painel_estado/i.test(err.message)) return true;
    throw err;
  }
}
async function chaveLogin(env, request) {
  const janela = Math.floor(Date.now() / 3_600_000);
  const ip = request?.headers.get('CF-Connecting-IP') || 'sem-ip';
  const assin = await crypto.subtle.sign('HMAC', await chaveHmac(env.TOKEN_SEGREDO), encoder.encode('login:' + janela + ':' + ip));
  return { janela, chave: 'login:' + base64(assin) };
}
async function login(env, corpo, request) {
  const senha = corpo?.senha;
  if (!env.ADMIN_SENHA || !env.TOKEN_SEGREDO) return erro('Senha do painel ainda não configurada.', 500);
  const limite = env.DB ? await chaveLogin(env, request) : null;
  if (limite) {
    const atual = await env.DB.prepare('SELECT tentativas FROM agenda_limites WHERE janela = ? AND chave = ?')
      .bind(limite.janela, limite.chave).first();
    if ((atual?.tentativas || 0) >= LOGIN_TENTATIVAS) return erro('Muitas tentativas. Tente de novo daqui a uma hora.', 429);
  }
  const papel = typeof senha === 'string' && senha === env.ADMIN_SENHA ? 'carol'
    : (env.DEV_SENHA && typeof senha === 'string' && senha === env.DEV_SENHA ? 'dev' : null);
  if (!papel) {
    if (limite) {
      await env.DB.prepare(`INSERT INTO agenda_limites (janela, chave, tentativas) VALUES (?, ?, 1)
        ON CONFLICT(janela, chave) DO UPDATE SET tentativas = tentativas + 1`).bind(limite.janela, limite.chave).run();
    }
    return erro('Senha incorreta.', 401);
  }
  const exp = Date.now() + DURACAO_SESSAO;
  const dados = `${exp}.${papel}`;
  const assin = await crypto.subtle.sign('HMAC', await chaveHmac(env.TOKEN_SEGREDO), encoder.encode(dados));
  return json({ token: `${dados}.${base64(assin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`, papel });
}
async function papelDaSessao(env, request) {
  const partes = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').split('.');
  const [exp, papel, assin] = partes;
  if (!/^\d{13}$/.test(exp) || Number(exp) <= Date.now() || !env.TOKEN_SEGREDO) return null;

  // Sessões emitidas antes dos papéis continuam válidas apenas como Carol.
  if (partes.length === 2 && /^[A-Za-z0-9]{1,43}$/.test(papel)) {
    const anterior = await crypto.subtle.sign('HMAC', await chaveHmac(env.TOKEN_SEGREDO), encoder.encode(exp));
    return papel === base64(anterior).replace(/[+/=]/g, '') && await sessaoAtiva(env.DB, exp) ? 'carol' : null;
  }
  if (partes.length !== 3 || (papel !== 'carol' && (papel !== 'dev' || !env.DEV_SENHA))
    || !/^[A-Za-z0-9_-]{43}$/.test(assin)) return null;
  const bytes = Uint8Array.from(atob(assin.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const valido = await crypto.subtle.verify('HMAC', await chaveHmac(env.TOKEN_SEGREDO),
    bytes, encoder.encode(`${exp}.${papel}`));
  return valido && await sessaoAtiva(env.DB, exp) ? papel : null;
}

async function desenvolvedor(db, metodo, [recurso, ...resto], busca, env, request, corpo = {}) {
  if (resto.length) return erro('Rota não encontrada.', 404);
  if (recurso === 'push-teste' && metodo === 'POST') return testarPush(env, request);
  if (recurso === 'push-limpar' && metodo === 'POST') {
    const manter = typeof corpo?.manter === 'string' ? corpo.manter.slice(0, 1000) : '';
    const { meta } = await db.prepare("DELETE FROM push_inscricoes WHERE papel = 'dev' AND endpoint <> ?").bind(manter).run();
    return json({ removidos: meta.changes || 0 });
  }
  if (recurso === 'revogar-sessoes' && metodo === 'POST') {
    await db.prepare("UPDATE painel_estado SET valor = MAX(valor, ?) WHERE chave = 'revogacao_sessoes'").bind(Date.now()).run();
    return json({ ok: true });
  }
  if (metodo !== 'GET') return erro('Rota não encontrada.', 404);
  if (recurso === 'estado') return json({ hora_servidor: new Date().toISOString() });
  if (recurso === 'copia') return copiaSeguranca(db, busca);
  if (recurso === 'tabelas') {
    const tamanhos = await Promise.all(Object.keys(CAMPOS).map(async (tabela) => {
      const { ultimo_id } = await db.prepare(`SELECT MAX(id) AS ultimo_id FROM ${tabela}`).first();
      return [tabela, ultimo_id ?? 0];
    }));
    return json(Object.fromEntries(tamanhos));
  }
  return erro('Rota não encontrada.', 404);
}

// Área do desenvolvedor: envia agora uma notificação de teste para os aparelhos do painel e devolve o que cada
// serviço de push respondeu (201 = entregue ao serviço; 403 = chaves VAPID diferentes; 404/410 = inscrição vencida).
async function testarPush(env, request) {
  if (env.PUSH_ATIVO !== 'true') return erro('As notificações estão desligadas (PUSH_ATIVO).', 503);
  const ambiente = { ...env, PUSH_ORIGEM: new URL(request.url).origin };
  const problema = problemaVapid(ambiente);
  if (problema) return erro(problema, 503);
  const vapid = configurarVapid(ambiente);
  const { results } = await env.DB.prepare(`SELECT id, endpoint, p256dh, auth, papel FROM push_inscricoes
    WHERE valido_ate > ? ORDER BY valido_ate DESC LIMIT ?`).bind(Date.now(), MAX_APARELHOS).all();
  const aviso = { titulo: 'Teste de notificação', texto: 'Se você está vendo isto, as notificações do app funcionam.',
    caminho: '/app/#/admin', chave: 'teste:' + Date.now() };
  const aparelhos = await Promise.all(results.map(async (inscrito) => {
    const servico = new URL(inscrito.endpoint).hostname;
    try {
      const resposta = await entregarPush(inscrito, aviso, vapid, fetch);
      return { papel: inscrito.papel, servico, status: resposta.status, ok: resposta.ok };
    } catch (err) {
      return { papel: inscrito.papel, servico, status: 0, ok: false, erro: String(err?.message || err).slice(0, 120) };
    }
  }));
  return json({ aparelhos });
}

const MIGRACAO_PARTICIPANTE = '0002_area_participante.sql';
const TABELAS_PARTICIPANTE = {
  evento_fotos: { chave: 'id', maximo: 3 },
  inscricao_links: { chave: 'inscricao_id', maximo: 500 },
};

function codificarFoto(foto) {
  const dados = new Uint8Array(foto.dados);
  let binario = '';
  for (let inicio = 0; inicio < dados.length; inicio += 8192) {
    binario += String.fromCharCode(...dados.subarray(inicio, inicio + 8192));
  }
  return { ...foto, dados: btoa(binario) };
}

async function copiaSeguranca(db, busca) {
  if (busca.size === 0) {
    let registro = null;
    try {
      registro = await db.prepare(`SELECT name, EXISTS (
        SELECT 1 FROM d1_migrations WHERE name = ?
      ) AS tem_participante FROM d1_migrations ORDER BY id DESC LIMIT 1`).bind(MIGRACAO_PARTICIPANTE).first();
    } catch (err) {
      // Instalações anteriores ao Wrangler Migrations podem ainda não ter histórico.
      if (!/no such table: d1_migrations\b/i.test(err.message)) throw err;
    }
    const tabelas = Object.keys(CAMPOS);
    if (registro?.tem_participante) tabelas.push(...Object.keys(TABELAS_PARTICIPANTE));
    return json({ tabelas, ultima_migracao: registro?.name ?? null });
  }

  const tabela = busca.get('tabela');
  const participante = Object.hasOwn(TABELAS_PARTICIPANTE, tabela);
  if (!participante && !Object.hasOwn(CAMPOS, tabela)) return erro('Tabela da cópia não encontrada.', 404);
  const cursor = busca.get('depois_de');
  if (cursor !== null && (!/^-?\d+$/.test(cursor) || !Number.isSafeInteger(Number(cursor)))) {
    return erro('Cursor da cópia inválido.');
  }
  const limite = busca.get('limite') ?? '500';
  if (!/^\d+$/.test(limite) || Number(limite) < 1 || Number(limite) > 500) {
    return erro('Informe um limite entre 1 e 500.');
  }
  const { chave, maximo } = participante ? TABELAS_PARTICIPANTE[tabela] : { chave: 'id', maximo: 500 };
  const tamanho = Math.min(Number(limite), maximo);
  try {
    const stmt = cursor === null
      ? db.prepare(`SELECT * FROM ${tabela} ORDER BY ${chave} LIMIT ?`).bind(tamanho)
      : db.prepare(`SELECT * FROM ${tabela} WHERE ${chave} > ? ORDER BY ${chave} LIMIT ?`).bind(Number(cursor), tamanho);
    const { results } = await stmt.all();
    const registros = tabela === 'evento_fotos' ? results.map(codificarFoto) : results;
    return json({ registros, proximo_cursor: registros.length === tamanho ? registros.at(-1)[chave] : null });
  } catch (err) {
    if (participante && /no such table: (?:main\.)?(?:evento_fotos|inscricao_links)\b/i.test(err.message)) {
      return erro('Tabela da cópia não encontrada.', 404);
    }
    throw err;
  }
}

// ---------- eventos do painel ----------
const SELECT_EVENTO = `SELECT e.*, l.nome AS local_nome, l.endereco AS local_endereco,
  l.cidade AS local_cidade, l.maps_url AS local_maps_url,
  (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status != 'cancelado') AS inscritas,
  (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status = 'pendente') AS pendentes,
  (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status = 'pago') AS pagas,
  (SELECT COUNT(*) FROM evento_tarefas t WHERE t.evento_id = e.id) AS tarefas_total,
  (SELECT COUNT(*) FROM evento_tarefas t WHERE t.evento_id = e.id AND t.feito = 1) AS tarefas_feitas
  FROM eventos e LEFT JOIN locais l ON l.id = e.local_id`;

const idImportacao = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function importarContatos(db, corpo) {
  const { contatos, comunidade = null } = corpo || {};
  if (!Array.isArray(contatos) || contatos.length < 1 || contatos.length > TAMANHO_LOTE) {
    return erro(`Envie de 1 a ${TAMANHO_LOTE} contatos por lote.`);
  }
  if (comunidade !== null && !COMUNIDADES_IMPORTACAO.includes(comunidade)) return erro('Comunidade inválida.');

  const lote = [];
  const telefones = new Set();
  for (const contato of contatos) {
    const { nome, telefone, email, chave } = contato || {};
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 300
      || (email != null && (typeof email !== 'string' || email.length > 320))
      || (telefone != null && (typeof telefone !== 'string' || telefone.length > 100))
      || (chave != null && (typeof chave !== 'string' || !idImportacao.test(chave)))) {
      return erro('O lote contém um contato inválido.');
    }
    const normalizado = normalizarTelefone(telefone);
    if (telefone?.trim() && !normalizado) return erro('O lote contém um telefone inválido.');
    if (normalizado && telefones.has(normalizado)) continue;
    if (normalizado) telefones.add(normalizado);
    lote.push({ nome: nome.trim(), telefone: normalizado || null, email: email?.trim() || null, chave: chave ?? null });
  }

  // Uma instrução de escrita mantém a checagem e a inserção no mesmo lote atômico.
  const { meta } = await db.prepare(`INSERT INTO contatos (nome, telefone, email, comunidade, origem, importacao_id)
    SELECT item.value ->> 'nome', item.value ->> 'telefone', item.value ->> 'email', ?, 'importacao', item.value ->> 'chave'
    FROM json_each(?) AS item
    WHERE (item.value ->> 'telefone') IS NULL OR NOT EXISTS (
      SELECT 1 FROM contatos INDEXED BY idx_contatos_importacao_telefone
      WHERE (${telefoneImportacao}) = substr(item.value ->> 'telefone', 2)
    )
    ON CONFLICT DO NOTHING`).bind(comunidade, JSON.stringify(lote)).run();
  return json({ importados: meta.changes, repetidos: contatos.length - meta.changes });
}

// ---------- painel da Carol ----------
function dataAnotacaoValida(data) {
  if (typeof data !== 'string' || !DATA.test(data)) return false;
  const dia = new Date(data + 'T00:00:00Z');
  return Number.isFinite(dia.getTime()) && dia.toISOString().slice(0, 10) === data;
}

async function admin(env, metodo, [rec, id], corpo, busca) {
  const db = env.DB;
  if (rec === 'contatos' && id === 'importar') {
    return metodo === 'POST' ? importarContatos(db, corpo) : erro('Método não suportado.', 405);
  }
  if (rec === 'interesses' && id === 'total' && metodo === 'GET') {
    try {
      const { valor } = await db.prepare("SELECT valor FROM painel_estado WHERE chave = 'interesses'").first();
      return json({ total: valor });
    } catch (err) {
      if (!/no such table: painel_estado/i.test(err.message)) throw err;
      const { total } = await db.prepare('SELECT COUNT(*) AS total FROM interesses').first();
      return json({ total });
    }
  }
  if (rec === 'resumo' && metodo === 'GET') return resumo(db, ANO.test(busca.get('ano') || '') ? busca.get('ano') : String(new Date().getFullYear()));
  const campos = CAMPOS[rec];
  if (!campos) return erro('Rota não encontrada.', 404);

  if (metodo === 'GET') {
    if (rec === 'anotacoes') {
      const desde = busca.get('desde');
      const ate = busca.get('ate');
      if (id || !dataAnotacaoValida(desde) || !dataAnotacaoValida(ate) || desde > ate
        || Date.parse(ate) - Date.parse(desde) >= 62 * 86_400_000) {
        return erro('Informe desde e ate com uma janela de até 62 dias.');
      }
      return json((await db.prepare('SELECT * FROM anotacoes WHERE data BETWEEN ? AND ? ORDER BY data, hora, id')
        .bind(desde, ate).all()).results);
    }
    // Inscrições só de um evento (?evento_id=): a tabela toda cresce para sempre.
    if (rec === 'inscricoes') {
      const ev = Number(busca.get('evento_id'));
      if (!ev) return erro('Informe o evento (evento_id).');
      return json((await db.prepare('SELECT * FROM inscricoes WHERE evento_id = ? ORDER BY criado_em DESC').bind(ev).all()).results);
    }
    // Checklist só de um evento (?evento_id=).
    if (rec === 'evento_tarefas') {
      const ev = Number(busca.get('evento_id'));
      if (!ev) return erro('Informe o evento (evento_id).');
      return json((await db.prepare(`SELECT * FROM evento_tarefas WHERE evento_id = ? ORDER BY ${ORDEM.evento_tarefas}`).bind(ev).all()).results);
    }
    if (rec === 'eventos') {
      if (id) {
        const ev = await db.prepare(`${SELECT_EVENTO} WHERE e.id = ?`).bind(id).first();
        return ev ? json(ev) : erro('Evento não encontrado.', 404);
      }
      // Janela de datas (?desde=&ate=): por padrão, dos últimos 60 dias em diante.
      const desde = DATA.test(busca.get('desde') || '') ? busca.get('desde') : null;
      const ate = DATA.test(busca.get('ate') || '') ? busca.get('ate') : '9999-12-31';
      const st = desde
        ? db.prepare(`${SELECT_EVENTO} WHERE e.data BETWEEN ? AND ? ORDER BY e.data, e.hora`).bind(desde, ate)
        : db.prepare(`${SELECT_EVENTO} WHERE e.data BETWEEN date('now','-60 days') AND ? ORDER BY e.data, e.hora`).bind(ate);
      return json((await st.all()).results);
    }
    if (rec === 'lancamentos') {
      const ev = Number(busca.get('evento_id'));
      if (ev) return json((await db.prepare(`SELECT * FROM lancamentos WHERE evento_id = ? ORDER BY ${ORDEM.lancamentos}`).bind(ev).all()).results);
      const ano = ANO.test(busca.get('ano') || '') ? busca.get('ano') : String(new Date().getFullYear());
      return json((await db.prepare(`SELECT * FROM lancamentos WHERE data BETWEEN ? AND ? ORDER BY ${ORDEM.lancamentos}`)
        .bind(`${ano}-01-01`, `${ano}-12-31`).all()).results);
    }
    return json((await db.prepare(`SELECT * FROM ${rec} ORDER BY ${ORDEM[rec]}`).all()).results);
  }
  if (metodo === 'DELETE' && id) {
    await db.prepare(`DELETE FROM ${rec} WHERE id = ?`).bind(id).run();
    return json({ ok: true });
  }
  const dados = {};
  for (const c of campos) if (Object.hasOwn(corpo ?? {}, c)) dados[c] = corpo[c] === '' ? null : corpo[c];
  if (rec === 'anotacoes') {
    if ('data' in dados && !dataAnotacaoValida(dados.data)) return erro('Informe uma data válida.');
    if ('titulo' in dados) {
      if (typeof dados.titulo !== 'string' || !dados.titulo.trim()) return erro('Informe o título.');
      dados.titulo = dados.titulo.trim();
    }
    if (dados.hora != null && (typeof dados.hora !== 'string' || !/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(dados.hora))) {
      return erro('Informe um horário válido.');
    }
    if (dados.texto != null && typeof dados.texto !== 'string') return erro('Informe um texto válido.');
    if (dados.lembrete_minutos != null && ![0, 60, 1440].includes(dados.lembrete_minutos)) return erro('Lembrete inválido.');
  }
  // Telefone do Brasil digitado de qualquer jeito ((67) 98800-1234) fica guardado como +5567988001234;
  // o que não for reconhecido continua como foi digitado.
  if (['contatos', 'inscricoes', 'interesses'].includes(rec) && typeof dados.telefone === 'string') {
    dados.telefone = normalizarTelefone(dados.telefone) || dados.telefone.trim() || null;
  }
  // Título sem espaços sobrando e com maiúscula no começo das palavras (o negrito do convite depende disso).
  if (rec === 'eventos' && typeof dados.titulo === 'string') dados.titulo = arrumarTitulo(dados.titulo) || null;
  // Prazo do pagamento (AAAA-MM-DD) e evento especial da Mulheres de Propósito (0 ou 1).
  if (rec === 'eventos' && dados.pagamento_ate != null && (typeof dados.pagamento_ate !== 'string' || !DATA.test(dados.pagamento_ate))) {
    return erro('Informe uma data válida para o pagamento.');
  }
  if (rec === 'eventos' && 'especial' in dados) dados.especial = dados.especial === 1 || dados.especial === true ? 1 : 0;
  // Valores em reais: número finito, sem negativo e com até 2 casas (o app converte "1.200,00" antes de enviar).
  if (['eventos', 'inscricoes', 'lancamentos'].includes(rec) && dados.valor != null) {
    const valor = typeof dados.valor === 'number' ? dados.valor : NaN;
    if (!Number.isFinite(valor) || valor < 0 || valor > 10_000_000 || Math.abs(Math.round(valor * 100) - valor * 100) > 1e-6) {
      // 19.99 * 100 dá 1998.9999999999998 em ponto flutuante: compara com tolerância.
      return erro('Valor inválido. Use, por exemplo, 1.200,00.');
    }
    dados.valor = Math.round(valor * 100) / 100;
  }
  if (rec === 'eventos' && 'link_instagram' in dados && env.AGENDA_PUBLICA !== 'true') {
    return erro('A agenda ainda está em breve.', 503);
  }
  if (rec === 'eventos' && dados.link_instagram != null) {
    dados.link_instagram = instagramPublico(dados.link_instagram);
    if (!dados.link_instagram) return erro('Informe o link HTTPS de um post ou Reel do Instagram.');
  }
  // Lançamento sem data entra com a data de hoje no Brasil (a lista do financeiro é por ano; em UTC, depois das 21h
  // já seria o dia seguinte).
  if (rec === 'lancamentos' && metodo === 'POST' && !dados.data) {
    dados.data = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  }
  if (rec === 'eventos' && metodo === 'POST' && !dados.slug && dados.titulo) dados.slug = await slugUnico(db, dados.titulo, dados.data);

  if (metodo === 'POST') {
    for (const c of OBRIGATORIOS[rec]) if (dados[c] == null) return erro(`Campo obrigatório: ${c}`);
    const cols = Object.keys(dados);
    const r = await db.prepare(`INSERT INTO ${rec} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')}) RETURNING *`)
      .bind(...cols.map((c) => dados[c])).first();
    // Evento novo já nasce com o checklist padrão (uma instrução só).
    if (rec === 'eventos' && (r.especial === 1 || !SEM_CHECKLIST.includes(r.comunidade))) {
      await db.prepare(`INSERT INTO evento_tarefas (evento_id, titulo, ordem) VALUES ${CHECKLIST_PADRAO.map(() => '(?, ?, ?)').join(', ')}`)
        .bind(...CHECKLIST_PADRAO.flatMap((titulo, i) => [r.id, titulo, i + 1])).run();
    }
    return json(r, 201);
  }
  if (metodo === 'PUT' && id) {
    const cols = Object.keys(dados);
    if (!cols.length) return erro('Nada para atualizar.');
    const r = await db.prepare(`UPDATE ${rec} SET ${cols.map((c) => `${c} = ?`).join(',')} WHERE id = ? RETURNING *`)
      .bind(...cols.map((c) => dados[c]), id).first();
    return r ? json(r) : erro('Registro não encontrado.', 404);
  }
  return erro('Método não suportado.', 405);
}

async function slugUnico(db, titulo, data) {
  const base = `${titulo}-${(data || '').slice(5).replace('-', '')}`.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  let slug = base, n = 2;
  while (await db.prepare('SELECT 1 FROM eventos WHERE slug = ?').bind(slug).first()) slug = `${base}-${n++}`;
  return slug;
}

// Financeiro de um ano (eventos da agenda; os encontros gratuitos de segunda da Mulheres de Propósito ficam de fora,
// os eventos especiais dela entram).
async function resumo(db, ano) {
  const { results } = await db.prepare(`SELECT e.id, e.titulo, e.data, e.comunidade, e.vagas, e.valor,
    (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status != 'cancelado') AS inscritas,
    (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status = 'pago') AS pagas,
    (SELECT COUNT(*) FROM inscricoes i WHERE i.evento_id = e.id AND i.status = 'pendente') AS pendentes,
    (SELECT COALESCE(SUM(valor),0) FROM inscricoes i WHERE i.evento_id = e.id AND i.status = 'pago') AS receita_inscricoes,
    (SELECT COALESCE(SUM(valor),0) FROM lancamentos l WHERE l.evento_id = e.id AND l.tipo = 'receita') AS outras_receitas,
    (SELECT COALESCE(SUM(valor),0) FROM lancamentos l WHERE l.evento_id = e.id AND l.tipo = 'despesa') AS despesas
    FROM eventos e WHERE e.data BETWEEN ? AND ? AND (e.comunidade != 'proposito' OR e.especial = 1) ORDER BY e.data DESC`)
    .bind(`${ano}-01-01`, `${ano}-12-31`).all();
  return json({ eventos: results });
}
