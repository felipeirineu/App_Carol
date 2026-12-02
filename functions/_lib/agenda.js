import { NOMES_PROJETOS } from '../../public/agenda/config.js';
import { hojeAgenda as hoje, novoLink, participantePublico } from './participante.js';
import { normalizarTelefone } from '../../public/app/js/contatos-importacao.js';
import { telefoneImportacao } from './telefone.js';

const ACAO = 'agenda_inscricao';
const HORA_MS = 3_600_000;

const json = (corpo, status = 200, cache = 'no-store') => Response.json(corpo, {
  status, headers: { 'Cache-Control': cache },
});
const erro = (mensagem, status = 400) => json({ erro: mensagem }, status);
const eventoAusente = () => erro('Evento não encontrado.', 404);

export async function agendaPublica(env, request, [recurso, slug, ...resto], corpo) {
  const ativa = env.AGENDA_PUBLICA === 'true';
  const sitekey = ativa && env.TURNSTILE_SEGREDO && env.TURNSTILE_SITEKEY ? env.TURNSTILE_SITEKEY : null;
  if (request.method === 'GET' && recurso === 'agenda' && !slug) return json({ ativa, sitekey });
  if (!ativa) return erro('A agenda ainda está em breve.', 503);
  if (['minha', 'fotos'].includes(recurso)) {
    const dados = request.method === 'DELETE' ? await request.json().catch(() => ({})) : corpo;
    return participantePublico(env, request, [recurso, slug, ...resto], dados);
  }
  if (resto.length) return erro('Rota não encontrada.', 404);

  const db = env.DB;
  if (request.method === 'GET' && recurso === 'eventos') {
    if (slug) return detalheEvento(db, slug);
    const comunidade = new URL(request.url).searchParams.get('comunidade');
    if (comunidade !== null && !Object.hasOwn(NOMES_PROJETOS, comunidade)) return erro('Projeto não encontrado.');
    const lista = db.prepare(`SELECT e.slug, e.comunidade, e.titulo, e.data, e.hora, e.valor, l.nome AS local_nome
      FROM eventos e LEFT JOIN locais l ON l.id = e.local_id
      WHERE e.publicado = 1 ${comunidade === null ? '' : 'AND e.comunidade = ?'}
        AND e.data BETWEEN ${hoje} AND date('now','-3 hours','+90 days')
      ORDER BY e.data, e.hora LIMIT 100`);
    const { results } = await (comunidade === null ? lista.all() : lista.bind(comunidade).all());
    return json(results, 200, 'public, max-age=60, s-maxage=60');
  }
  if (request.method === 'POST' && recurso === 'inscricoes' && !slug) {
    if (!sitekey) return erro('As inscrições ainda não estão abertas.', 503);
    return inscrever(env, request, corpo);
  }
  return erro('Rota não encontrada.', 404);
}

async function detalheEvento(db, slug) {
  const evento = await db.prepare(`SELECT e.id, e.slug, e.comunidade, e.titulo, e.descricao, e.data, e.hora, e.valor, e.vagas,
    l.nome AS local_nome, l.endereco AS local_endereco, l.cidade AS local_cidade, e.data >= ${hoje} AS inscricao_aberta
    FROM eventos e LEFT JOIN locais l ON l.id = e.local_id WHERE e.slug = ? AND e.publicado = 1`).bind(slug).first();
  if (!evento) return eventoAusente();
  const { id, vagas, ...dados } = evento;
  let vagas_restantes = null;
  if (vagas > 0 && dados.inscricao_aberta) {
    const capacidade = Math.min(Math.ceil(vagas), Number.MAX_SAFE_INTEGER);
    // As duas faixas do índice pulam canceladas. A contagem para quando chega à capacidade.
    const { ocupadas } = await db.prepare(`SELECT COUNT(*) AS ocupadas FROM (
      SELECT 1 FROM inscricoes WHERE evento_id = ? AND status < 'cancelado'
      UNION ALL
      SELECT 1 FROM inscricoes WHERE evento_id = ? AND status > 'cancelado'
      LIMIT ?
    )`).bind(id, id, capacidade).first();
    vagas_restantes = capacidade - ocupadas;
  }
  return json({ ...dados, vagas_restantes });
}

async function validarTurnstile(segredo, request, token, ip) {
  try {
    const resposta = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: segredo, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    if (!resposta.ok) return false;
    const resultado = await resposta.json();
    return resultado.success === true && resultado.action === ACAO && resultado.hostname === new URL(request.url).hostname;
  } catch {
    return false;
  }
}

async function consumirLimite(db, segredo, ip, telefone) {
  const janela = Math.floor(Date.now() / HORA_MS);
  const encoder = new TextEncoder();
  const hmac = await crypto.subtle.importKey('raw', encoder.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hash = async (valor) => {
    const bytes = await crypto.subtle.sign('HMAC', hmac, encoder.encode('agenda:' + janela + ':' + valor));
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
  };
  const [chaveIP, chaveTelefone] = await Promise.all([hash('ip:' + ip), hash('tel:' + telefone)]);
  const { meta } = await db.prepare(`WITH chaves (chave, limite) AS (VALUES (?, 10), (?, 3)),
    permitido AS MATERIALIZED (
      SELECT NOT EXISTS (
        SELECT 1 FROM chaves c JOIN agenda_limites a ON a.janela = ? AND a.chave = c.chave
        WHERE a.tentativas >= c.limite
      ) AS ok
    )
    INSERT INTO agenda_limites (janela, chave, tentativas)
    SELECT ?, chave, 1 FROM chaves, permitido WHERE permitido.ok
    ON CONFLICT(janela, chave) DO UPDATE SET tentativas = tentativas + 1`)
    .bind(chaveIP, chaveTelefone, janela, janela).run();
  if (meta.changes !== 2) return false;

  await db.prepare(`DELETE FROM agenda_limites WHERE (janela, chave) IN (
    SELECT janela, chave FROM agenda_limites WHERE janela < ? ORDER BY janela, chave LIMIT 20
  )`).bind(janela - 24).run();
  return true;
}

// A vaga e o contato são verificados no mesmo lote. Um lote recusado por
// falta de vagas ou publicação revogada não cria contato órfão.
const eventoDisponivel = `e.id = ? AND e.publicado = 1 AND e.data >= ${hoje}
  AND (COALESCE(e.vagas, 0) = 0 OR e.vagas > (
    SELECT COUNT(*) FROM inscricoes WHERE evento_id = e.id AND status != 'cancelado'
  ))`;
const buscarContato = `SELECT id FROM contatos INDEXED BY idx_contatos_importacao_telefone
  WHERE (${telefoneImportacao}) = ? LIMIT 1`;

async function inscrever(env, request, corpo) {
  const { nome: entrada, telefone: informado, slug, consentimento, turnstile } = corpo || {};
  const nome = typeof entrada === 'string' ? entrada.trim() : '';
  const telefone = typeof informado === 'string' && informado.length <= 40 ? normalizarTelefone(informado) : '';
  if (!nome || nome.length > 120 || !telefone || typeof slug !== 'string' || !slug || slug.length > 100) {
    return erro('Confira o evento, o nome e o WhatsApp.');
  }
  if (consentimento !== true) return erro('É necessário concordar com a política de privacidade.');
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip || !/^[0-9a-f:.]{3,45}$/i.test(ip) || typeof turnstile !== 'string' || !turnstile || turnstile.length > 2048
    || !(await validarTurnstile(env.TURNSTILE_SEGREDO, request, turnstile, ip))) {
    return erro('Não foi possível validar a verificação de segurança. Tente novamente.', 403);
  }
  const db = env.DB;
  const autorizada = await consumirLimite(db, env.TURNSTILE_SEGREDO, ip, telefone);
  if (!autorizada) {
    const resposta = erro('Limite de tentativas atingido. Tente novamente na próxima hora.', 429);
    resposta.headers.set('Retry-After', String(Math.ceil((HORA_MS - Date.now() % HORA_MS) / 1000)));
    return resposta;
  }

  const evento = await db.prepare(`SELECT id FROM eventos WHERE slug = ? AND publicado = 1 AND data >= ${hoje}`).bind(slug).first();
  if (!evento) return eventoAusente();

  const digitos = telefone.slice(1);
  const link = await novoLink();
  const [, inscricao, , pagamento] = await db.batch([
    db.prepare(`INSERT INTO contatos (nome, telefone, comunidade, origem)
      SELECT ?, ?, e.comunidade, 'inscricao' FROM eventos e
      WHERE ${eventoDisponivel} AND NOT EXISTS (${buscarContato})`).bind(nome, telefone, evento.id, digitos),
    db.prepare(`INSERT INTO inscricoes (evento_id, contato_id, nome, telefone, status, valor)
      SELECT e.id, (${buscarContato}), ?, ?, CASE WHEN e.valor > 0 THEN 'pendente' ELSE 'confirmado' END,
        COALESCE(e.valor, 0) FROM eventos e WHERE ${eventoDisponivel}`).bind(digitos, nome, telefone, evento.id),
    db.prepare(`INSERT INTO inscricao_links(inscricao_id, token_hash)
      SELECT last_insert_rowid(), ? WHERE changes() = 1`).bind(link.hash),
    db.prepare(`SELECT CASE WHEN valor > 0 THEN pix_chave END AS pix_chave,
      CASE WHEN valor > 0 THEN link_hotmart END AS link_hotmart, COALESCE(valor, 0) AS valor
      FROM eventos WHERE id = ? AND publicado = 1 AND data >= ${hoje}`).bind(evento.id),
  ]);
  if (!pagamento.results.length) return eventoAusente();
  if (!inscricao.meta.changes) return erro('As vagas deste evento esgotaram.', 409);
  return json({ pagamento: pagamento.results[0], caminho: link.caminho }, 201);
}
