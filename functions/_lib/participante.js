import { chavePublicaPush, endpointPush, MAX_APARELHOS } from './push.js';

export const hojeAgenda = "date('now','-3 hours')";
const tokenValido = /^[A-Za-z0-9_-]{22}$/;
const idValido = /^[1-9]\d{0,14}$/;
const MAX_FOTO = 300_000;

const json = (dados, status = 200) => Response.json(dados, {
  status, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
});
const erro = (msg, status = 400) => json({ erro: msg }, status);
const indisponivel = () => erro('Inscrição indisponível.', 404);
const fotoAusente = () => erro('Foto não encontrada.', 404);
const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hash = async (token) => base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
export async function novoLink(bytes = crypto.getRandomValues(new Uint8Array(16))) {
  const token = base64url(bytes);
  return { caminho: '/agenda/minha/?t=' + token, hash: await hash(token) };
}
const pushAtivo = (env) => env.PUSH_ATIVO === 'true' && chavePublicaPush(env.VAPID_PUBLICA);
const momentoVisivel = `CASE WHEN e.data < ${hojeAgenda} THEN 'depois' ELSE 'antes' END`;
const inscricaoComLink = `FROM inscricao_links t JOIN inscricoes i ON i.id = t.inscricao_id
  JOIN eventos e ON e.id = i.evento_id`;
const linkDisponivel = "t.token_hash = ? AND e.publicado = 1 AND i.status != 'cancelado'";

export function instagramPublico(valor) {
  if (typeof valor !== 'string' || valor.length > 300) return null;
  try {
    const url = new URL(valor);
    if (url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname)
      && !url.username && !url.password && !url.port && /^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
      return 'https://www.instagram.com' + url.pathname;
    }
  } catch { /* endereço inválido */ }
  return null;
}

export async function participantePublico(env, request, [recurso, id, ...resto], corpo) {
  if (resto.length) return indisponivel();
  const db = env.DB;
  if (recurso === 'fotos' && request.method === 'GET' && idValido.test(id)) {
    const foto = await db.prepare(`SELECT f.tipo, f.dados FROM evento_fotos f JOIN eventos e ON e.id = f.evento_id
      WHERE f.id = ? AND e.publicado = 1 AND f.momento = ${momentoVisivel}`).bind(id).first();
    if (!foto) return fotoAusente();
    return new Response(new Uint8Array(foto.dados), { headers: {
      'Content-Type': foto.tipo, 'X-Content-Type-Options': 'nosniff', // Um dia de cache: se uma foto for removida a pedido, some dos aparelhos e do cache em até 24 horas.
      'Cache-Control': 'public, max-age=86400',
    } });
  }

  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (recurso !== 'minha' || !tokenValido.test(token)) return indisponivel();
  const identidade = await hash(token);
  if (!id && request.method === 'GET') {
    const registro = await db.prepare(`SELECT i.id, i.nome, i.status, i.valor,
      e.id AS evento_id, e.slug, e.titulo, e.data, e.hora, e.link_instagram, ${momentoVisivel} AS momento,
      (e.data >= ${hojeAgenda} AND i.status != 'pago') AS pode_cancelar,
      CASE WHEN i.status = 'pendente' AND i.valor > 0 THEN e.pix_chave END AS pix_chave,
      CASE WHEN i.status = 'pendente' AND i.valor > 0 THEN e.link_hotmart END AS link_hotmart,
      CASE WHEN i.status = 'pendente' AND i.valor > 0 THEN e.pagamento_ate END AS pagamento_ate,
      l.nome AS local_nome, l.endereco AS local_endereco, l.cidade AS local_cidade, l.maps_url
      ${inscricaoComLink} LEFT JOIN locais l ON l.id = e.local_id WHERE ${linkDisponivel}`).bind(identidade).first();
    if (!registro) return indisponivel();
    const { results: fotos } = await db.prepare('SELECT id FROM evento_fotos WHERE evento_id = ? AND momento = ? ORDER BY ordem')
      .bind(registro.evento_id, registro.momento).all();
    const { nome, evento_id, ...dados } = registro;
    return json({ ...dados, primeiro_nome: nome.trim().split(/\s+/)[0], fotos,
      link_instagram: instagramPublico(registro.link_instagram), push: pushAtivo(env) ? env.VAPID_PUBLICA : null });
  }

  // A própria participante cancela pelo link pessoal: só antes do evento e se ainda não pagou
  // (pagamento feito: devolução é com a Carol). Cancelar também desliga os lembretes dessa inscrição.
  if (id === 'cancelar' && request.method === 'POST') {
    const alvo = await db.prepare(`SELECT i.id, i.status, e.data >= ${hojeAgenda} AS futuro
      ${inscricaoComLink} WHERE ${linkDisponivel}`).bind(identidade).first();
    if (!alvo) return indisponivel();
    if (alvo.status === 'pago') return erro('Sua inscrição já está paga. Para cancelar, fale com a gente pelo WhatsApp.', 409);
    if (!alvo.futuro) return erro('Este encontro já aconteceu.', 409);
    // Cancela e confere na mesma operação: se o pagamento foi confirmado entre a leitura e agora, nada muda
    // (os lembretes ficam) e a participante é orientada a falar com a equipe.
    const [cancelada] = await db.batch([
      db.prepare("UPDATE inscricoes SET status = 'cancelado' WHERE id = ? AND status NOT IN ('pago', 'cancelado') RETURNING id").bind(alvo.id),
      db.prepare(`DELETE FROM push_participantes WHERE inscricao_id = ?
        AND EXISTS (SELECT 1 FROM inscricoes WHERE id = ? AND status = 'cancelado')`).bind(alvo.id, alvo.id),
    ]);
    if (!cancelada.results.length) return erro('Sua inscrição já está paga. Para cancelar, fale com a gente pelo WhatsApp.', 409);
    return json({ ok: true });
  }

  if (id !== 'push' || !['POST', 'DELETE'].includes(request.method)) return indisponivel();
  const endpoint = endpointPush(corpo?.endpoint);
  if (!endpoint) return erro('Serviço de notificações inválido.');
  if (request.method === 'DELETE') {
    await db.prepare(`DELETE FROM push_participantes WHERE endpoint = ?
      AND inscricao_id = (SELECT inscricao_id FROM inscricao_links WHERE token_hash = ?)`).bind(endpoint, identidade).run();
    return json({ ok: true });
  }
  if (!pushAtivo(env)) return erro('Notificações desativadas.', 503);
  const { p256dh, auth } = corpo.keys || {};
  if (!chavePublicaPush(p256dh) || typeof auth !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(auth)) return erro('Inscrição de notificações inválida.');
  const { meta } = await db.prepare(`INSERT INTO push_participantes (inscricao_id, evento_id, endpoint, p256dh, auth, criado_em)
    SELECT i.id, e.id, ?, ?, ?, ? ${inscricaoComLink} WHERE ${linkDisponivel}
    AND (EXISTS (SELECT 1 FROM push_participantes WHERE inscricao_id = i.id AND endpoint = ?)
      OR NOT EXISTS (SELECT 1 FROM push_participantes WHERE inscricao_id = i.id LIMIT 1 OFFSET ?))
    ON CONFLICT(inscricao_id, endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`)
    .bind(endpoint, p256dh, auth, Date.now(), identidade, endpoint, MAX_APARELHOS - 1).run();
  if (!meta.changes) {
    const existe = await db.prepare(`SELECT i.id ${inscricaoComLink} WHERE ${linkDisponivel}`).bind(identidade).first();
    return existe ? erro('Limite de aparelhos atingido.', 409) : indisponivel();
  }
  return json({ ok: true });
}

export async function participanteAdmin(env, metodo, [recurso, id, momento, ordem, ...resto], corpo) {
  if (env.AGENDA_PUBLICA !== 'true') return erro('A agenda ainda está em breve.', 503);
  if (resto.length || !idValido.test(id)) return indisponivel();
  const db = env.DB;
  if (recurso === 'links' && !momento && ['POST', 'DELETE'].includes(metodo)) {
    const apagar = db.prepare('DELETE FROM inscricao_links WHERE inscricao_id = ?').bind(id);
    if (metodo === 'DELETE') {
      await apagar.run();
      return json({ ok: true });
    }
    const link = await novoLink();
    const [, novo] = await db.batch([apagar,
      db.prepare(`INSERT INTO inscricao_links(inscricao_id, token_hash)
        SELECT i.id, ? FROM inscricoes i JOIN eventos e ON e.id = i.evento_id
        WHERE i.id = ? AND i.status != 'cancelado' AND e.publicado = 1`).bind(link.hash, id),
    ]);
    return novo.meta.changes ? json({ caminho: link.caminho }, 201) : indisponivel();
  }

  if (recurso !== 'fotos') return fotoAusente();
  if (metodo === 'GET' && !momento) {
    const { results } = await db.prepare('SELECT id, momento, ordem FROM evento_fotos WHERE evento_id = ? ORDER BY momento, ordem')
      .bind(id).all();
    return json(results);
  }
  if (!['antes', 'depois'].includes(momento) || !['1', '2'].includes(ordem)) return fotoAusente();
  const apagar = db.prepare('DELETE FROM evento_fotos WHERE evento_id = ? AND momento = ? AND ordem = ?').bind(id, momento, ordem);
  if (metodo === 'DELETE') {
    await apagar.run();
    return json({ ok: true });
  }
  if (metodo !== 'POST') return fotoAusente();
  const texto = corpo?.jpeg;
  if (typeof texto !== 'string' || texto.length > Math.ceil(MAX_FOTO / 3) * 4) return erro('Envie um JPEG de até 300 KB.', 413);
  let jpeg;
  try { jpeg = Uint8Array.from(atob(texto), (c) => c.charCodeAt(0)); }
  catch { return erro('Foto inválida.'); }
  if (jpeg.length < 4 || jpeg[0] !== 255 || jpeg[1] !== 216 || jpeg[2] !== 255
    || jpeg[jpeg.length - 2] !== 255 || jpeg.at(-1) !== 217) return erro('Foto inválida.');
  const [, nova] = await db.batch([apagar,
    db.prepare(`INSERT INTO evento_fotos(evento_id, momento, ordem, tipo, dados)
      SELECT id, ?, ?, 'image/jpeg', ? FROM eventos WHERE id = ? RETURNING id`).bind(momento, ordem, jpeg.buffer, id),
  ]);
  return nova.results.length ? json(nova.results[0], 201) : fotoAusente();
}
