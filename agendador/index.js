import { endpointPush, MAX_APARELHOS } from '../functions/_lib/push.js';
import { escolherAvisos, horarioLocal } from './horarios.js';
import { configurarVapid, entregarPush } from './envio.js';
import { processarParticipantes } from './participantes.js';

export { criarPayload } from './envio.js';

// Uma vez por dia (rodada das 3h, horário de São Paulo), apaga o registro de avisos enviados há mais de 30 dias.
// O registro só serve para não repetir o mesmo aviso; a tabela é pequena e a limpeza diária a mantém assim.
export async function limparEnviadas(env, relogio) {
  if (!env.DB || !/T03:0\d$/.test(horarioLocal(relogio))) return 0;
  const { meta } = await env.DB.prepare('DELETE FROM notificacoes_enviadas WHERE criado_em < ?')
    .bind(relogio.getTime() - 30 * 86_400_000).run();
  return meta.changes || 0;
}

export async function processarRodada(env, relogio, enviar = fetch) {
  const resumo = { leituras: 0, enviados: 0, recusados: 0 };
  const vapid = configurarVapid(env);
  if (!vapid) return resumo;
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
        const resposta = await entregarPush(inscrito, aviso, vapid, enviar);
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
    const relogio = new Date(evento.scheduledTime);
    const resumo = await (evento.cron === '1,16,31,46 * * * *'
      ? processarParticipantes(env, relogio) : processarRodada(env, relogio));
    await limparEnviadas(env, relogio).catch(() => {});
    console.log('Rodada de notificações', resumo);
  },
  fetch() { return new Response(null, { status: 404 }); },
};
