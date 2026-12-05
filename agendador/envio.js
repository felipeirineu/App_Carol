import { buildPushPayload } from '../functions/_lib/webpush.js';
import { chavePublicaPush } from '../functions/_lib/push.js';

export function criarPayload(assinatura, aviso, vapid) {
  const mensagem = { titulo: aviso.titulo, texto: aviso.texto.slice(0, 200),
    caminho: aviso.caminho, chave: aviso.chave };
  return buildPushPayload({ data: JSON.stringify(mensagem), options: { ttl: 3600 } }, assinatura, vapid);
}

// Limpa o que costuma vir junto ao colar a chave no painel: espaços, quebras de linha e aspas.
const limparChave = (valor) => (typeof valor === 'string' ? valor.trim().replace(/^["']|["']$/g, '').trim() : valor);

// Diz o que falta, sem mostrar valor nenhum (só nomes de variáveis e tamanhos).
export function problemaVapid(env) {
  const privada = limparChave(env.VAPID_PRIVADA);
  if (env.PUSH_ATIVO !== 'true') return 'As notificações estão desligadas (PUSH_ATIVO).';
  if (!env.DB) return 'O banco (DB) não está ligado.';
  if (!chavePublicaPush(limparChave(env.VAPID_PUBLICA))) return 'A chave VAPID_PUBLICA não chegou ou está em formato errado.';
  if (typeof privada !== 'string' || !privada) return 'A chave VAPID_PRIVADA não chegou nesta publicação do Pages (confira se está em Production e publique de novo).';
  if (!/^[A-Za-z0-9_-]{43}$/.test(privada)) return `A chave VAPID_PRIVADA chegou, mas em formato errado (${privada.length} caracteres; o certo são 43, só letras, números, - e _).`;
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(env.PUSH_ORIGEM || '')) return 'Falta PUSH_ORIGEM (endereço https do site).';
  return '';
}

export function configurarVapid(env) {
  if (problemaVapid(env)) return null;
  return { publicKey: limparChave(env.VAPID_PUBLICA), privateKey: limparChave(env.VAPID_PRIVADA), subject: env.PUSH_ORIGEM };
}

export async function entregarPush(inscrito, aviso, vapid, enviar) {
  const assinatura = { endpoint: inscrito.endpoint, keys: { p256dh: inscrito.p256dh, auth: inscrito.auth } };
  const payload = await criarPayload(assinatura, aviso, vapid);
  return enviar(inscrito.endpoint, { ...payload, redirect: 'manual', signal: AbortSignal.timeout(5000) });
}
