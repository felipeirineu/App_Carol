import { buildPushPayload } from '../functions/_lib/webpush.js';
import { chavePublicaPush } from '../functions/_lib/push.js';

export function criarPayload(assinatura, aviso, vapid) {
  const mensagem = { titulo: aviso.titulo, texto: aviso.texto.slice(0, 200),
    caminho: aviso.caminho, chave: aviso.chave };
  return buildPushPayload({ data: JSON.stringify(mensagem), options: { ttl: 900 } }, assinatura, vapid);
}

export function configurarVapid(env) {
  if (env.PUSH_ATIVO !== 'true' || !env.DB || !chavePublicaPush(env.VAPID_PUBLICA)
    || typeof env.VAPID_PRIVADA !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(env.VAPID_PRIVADA)
    || !/^https:\/\/[a-z0-9.-]+$/i.test(env.PUSH_ORIGEM || '')) return null;
  return { publicKey: env.VAPID_PUBLICA, privateKey: env.VAPID_PRIVADA, subject: env.PUSH_ORIGEM };
}

export async function entregarPush(inscrito, aviso, vapid, enviar) {
  const assinatura = { endpoint: inscrito.endpoint, keys: { p256dh: inscrito.p256dh, auth: inscrito.auth } };
  const payload = await criarPayload(assinatura, aviso, vapid);
  return enviar(inscrito.endpoint, { ...payload, redirect: 'error', signal: AbortSignal.timeout(5000) });
}
