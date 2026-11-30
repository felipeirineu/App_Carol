import { buildPushPayload } from '@block65/webcrypto-web-push';
import { chavePublicaPush, endpointPush, MAX_APARELHOS } from '../functions/_lib/push.js';
import { escolherAvisos } from './horarios.js';

export function criarPayload(assinatura, aviso, vapid) {
  const mensagem = { titulo: aviso.titulo, texto: aviso.texto.slice(0, 200),
    caminho: aviso.caminho, chave: aviso.chave };
  return buildPushPayload({ data: JSON.stringify(mensagem), options: { ttl: 900 } }, assinatura, vapid);
}

export async function processarRodada(env, relogio, enviar = fetch) {
  const resumo = { leituras: 0, enviados: 0, recusados: 0 };
  if (env.PUSH_ATIVO !== 'true' || !env.DB || !chavePublicaPush(env.VAPID_PUBLICA)
    || typeof env.VAPID_PRIVADA !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(env.VAPID_PRIVADA)
    || !/^https:\/\/[a-z0-9.-]+$/i.test(env.PUSH_ORIGEM || '')) return resumo;
  const vapid = { publicKey: env.VAPID_PUBLICA, privateKey: env.VAPID_PRIVADA, subject: env.PUSH_ORIGEM };
  const agora = relogio.getTime();
  async function ler(sql, ...args) {
    const resultado = await env.DB.prepare(sql).bind(...args).all();
    resumo.leituras += resultado.meta.rows_read || 0;
    return resultado.results;
  }
  const inscritos = await ler(`SELECT id, endpoint, p256dh, auth, criado_em FROM push_inscricoes
    WHERE valido_ate > ? ORDER BY valido_ate LIMIT ?`, agora, MAX_APARELHOS);
  if (!inscritos.length) return resumo;
  const avisos = (await escolherAvisos(ler, relogio)).slice(0, 8);

  const tarefas = new Map();
  for (const aviso of avisos) {
    for (const inscrito of inscritos) {
      if (inscrito.criado_em > aviso.em || !endpointPush(inscrito.endpoint)) continue;
      tarefas.set(aviso.chave + ':' + inscrito.id, { aviso, inscrito });
    }
  }
  if (!tarefas.size) return resumo;

  // Reserve antes de enviar. Um timeout pode ocorrer depois de o provedor aceitar o push.
  const reservadas = await ler(`INSERT INTO notificacoes_enviadas (chave, criado_em)
    SELECT value, ? FROM json_each(?) WHERE true
    ON CONFLICT(chave) DO NOTHING RETURNING chave`, agora, JSON.stringify([...tarefas.keys()]));
  const revogar = new Map();
  for (let i = 0; i < reservadas.length; i += 4) {
    await Promise.all(reservadas.slice(i, i + 4).map(async ({ chave }) => {
      const { aviso, inscrito } = tarefas.get(chave);
      try {
        const assinatura = { endpoint: inscrito.endpoint, keys: { p256dh: inscrito.p256dh, auth: inscrito.auth } };
        const payload = await criarPayload(assinatura, aviso, vapid);
        const resposta = await enviar(inscrito.endpoint, { ...payload, redirect: 'error', signal: AbortSignal.timeout(5000) });
        if (resposta.ok) resumo.enviados++;
        else {
          resumo.recusados++;
          if ([404, 410].includes(resposta.status)) revogar.set(inscrito.id, inscrito);
        }
      } catch { resumo.recusados++; }
    }));
  }
  if (revogar.size) {
    // Preserve uma inscrição que tenha sido renovada depois da leitura.
    const removidas = await env.DB.batch([...revogar.values()].map(({ id, auth, p256dh }) =>
      env.DB.prepare('DELETE FROM push_inscricoes WHERE id = ? AND auth = ? AND p256dh = ?').bind(id, auth, p256dh)));
    resumo.leituras += removidas.reduce((soma, resultado) => soma + (resultado.meta.rows_read || 0), 0);
  }
  return resumo;
}

export default {
  async scheduled(evento, env) {
    const resumo = await processarRodada(env, new Date(evento.scheduledTime));
    console.log('Rodada de notificações', resumo);
  },
  fetch() { return new Response(null, { status: 404 }); },
};
