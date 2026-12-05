export const MAX_APARELHOS = 4;

export function endpointPush(valor) {
  if (typeof valor !== 'string' || valor.length > 2048) return null;
  try {
    const url = new URL(valor);
    const host = url.hostname;
    const provedor = host === 'fcm.googleapis.com' || host === 'updates.push.services.mozilla.com'
      || host === 'web.push.apple.com' || host.endsWith('.push.apple.com');
    return url.protocol === 'https:' && !url.port && !url.username && !url.password && !url.hash
      && provedor && url.pathname !== '/' ? url.href : null;
  } catch {
    return null;
  }
}

export function chavePublicaPush(valor) {
  return typeof valor === 'string' && /^B[A-Za-z0-9_-]{86}$/.test(valor);
}

const jsonPush = (dados, status = 200) => Response.json(dados, { status, headers: { 'Cache-Control': 'no-store' } });

export async function pushAdmin(env, request, papel, corpo) {
  const chave = env.PUSH_ATIVO === 'true' && chavePublicaPush(env.VAPID_PUBLICA) ? env.VAPID_PUBLICA : null;
  if (request.method === 'GET') return jsonPush({ ativa: Boolean(chave), chave });
  if (!['POST', 'DELETE'].includes(request.method)) return jsonPush({ erro: 'Método não suportado.' }, 405);
  if (!chave && request.method === 'POST') return jsonPush({ erro: 'Notificações desativadas.' }, 503);

  const endpoint = endpointPush(corpo?.endpoint);
  if (!endpoint) return jsonPush({ erro: 'Serviço de notificações inválido.' }, 400);
  const db = env.DB;
  if (request.method === 'DELETE') {
    await db.prepare('DELETE FROM push_inscricoes WHERE endpoint = ? AND papel = ?').bind(endpoint, papel).run();
    return jsonPush({ ok: true });
  }

  const { p256dh, auth } = corpo.keys || {};
  if (!chavePublicaPush(p256dh) || typeof auth !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(auth)) {
    return jsonPush({ erro: 'Inscrição de notificações inválida.' }, 400);
  }
  const agora = Date.now();
  // O token já foi validado pela rota admin.
  const validade = Number(request.headers.get('authorization').replace(/^Bearer\s+/i, '').split('.')[0]);
  // Limite de quatro aparelhos: um aparelho novo toma a vaga do mais antigo em vez de ser recusado
  // (cada reinstalação cria uma inscrição nova, e as antigas ficariam ocupando vaga até a sessão vencer).
  // A Carol pode tirar qualquer um, primeiro os do desenvolvedor; o desenvolvedor só tira os dele.
  const liberar = db.prepare(`DELETE FROM push_inscricoes WHERE id IN (
      SELECT id FROM push_inscricoes WHERE valido_ate > ? AND endpoint <> ?
      ORDER BY (papel = 'carol') DESC, criado_em DESC, id DESC LIMIT -1 OFFSET ?)
    AND (? = 'carol' OR papel = 'dev')`).bind(agora, endpoint, MAX_APARELHOS - 1, papel);
  const [, { meta }] = await db.batch([liberar, db.prepare(`INSERT INTO push_inscricoes (endpoint, p256dh, auth, papel, criado_em, valido_ate)
    SELECT ?, ?, ?, ?, ?, ?
    WHERE EXISTS (SELECT 1 FROM push_inscricoes WHERE endpoint = ? AND papel = ? AND valido_ate > ?)
      OR NOT EXISTS (SELECT 1 FROM push_inscricoes WHERE valido_ate > ? LIMIT 1 OFFSET ?)
    ON CONFLICT(endpoint) DO UPDATE SET
      p256dh = excluded.p256dh, auth = excluded.auth, papel = excluded.papel, valido_ate = excluded.valido_ate,
      criado_em = CASE WHEN push_inscricoes.valido_ate > ? THEN push_inscricoes.criado_em ELSE excluded.criado_em END
    WHERE push_inscricoes.papel = excluded.papel OR push_inscricoes.valido_ate <= ?`)
    .bind(endpoint, p256dh, auth, papel, agora, validade, endpoint, papel, agora, agora, MAX_APARELHOS - 1, agora, agora)]);
  if (!meta.changes) return jsonPush({ erro: 'Não foi possível cadastrar este aparelho: os quatro lugares estão com aparelhos da Carol.' }, 409);
  return jsonPush({ ok: true });
}
