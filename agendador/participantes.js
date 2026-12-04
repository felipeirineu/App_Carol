import { endpointPush } from '../functions/_lib/push.js';
import { configurarVapid, entregarPush } from './envio.js';
import { horarioLocal, deslocarDia } from './horarios.js';

const MINUTO = 60_000;
const MAX_ENTREGAS = 16;
const MAX_EVENTOS_POR_FASE = 6;
const TITULOS = { vespera: 'Evento amanhã', duas_horas: 'Seu encontro está chegando', depois: 'Veja como foi' };

export async function processarParticipantes(env, relogio, enviar = fetch) {
  const resumo = { leituras: 0, enviados: 0, recusados: 0 };
  const vapid = configurarVapid(env);
  if (!vapid || env.AGENDA_PUBLICA !== 'true') return resumo;
  const agora = Math.floor(relogio.getTime() / MINUTO) * MINUTO;
  const [dia, hora] = horarioLocal(agora).split('T');
  async function ler(sql, ...args) {
    const resultado = await env.DB.prepare(sql).bind(...args).all();
    resumo.leituras += resultado.meta.rows_read || 0;
    return resultado.results;
  }

  function eventosDoDia(data, campo) {
    return ler(`SELECT e.id, e.titulo FROM eventos e
      WHERE e.publicado = 1 AND e.data = ?
      AND EXISTS (SELECT 1 FROM push_participantes p INDEXED BY idx_push_part_${campo}
        WHERE p.evento_id = e.id AND p.${campo} = 0)
      ${campo === 'depois' ? "AND EXISTS (SELECT 1 FROM evento_fotos WHERE evento_id = e.id AND momento = 'depois')" : ''}
      LIMIT ?`, data, MAX_EVENTOS_POR_FASE);
  }

  // Uma janela de até 60 minutos permite enviar a próxima leva sem reler assinaturas já processadas.
  const proximos = Array.from({ length: 60 }, (_, i) => horarioLocal(agora + (120 - i) * MINUTO));
  const eventosPorHora = await ler(`SELECT id, titulo FROM eventos INDEXED BY idx_eventos_publicos_horario
    WHERE publicado = 1 AND hora IS NOT NULL
    AND data || 'T' || hora IN (SELECT value FROM json_each(?))
    AND EXISTS (SELECT 1 FROM push_participantes p INDEXED BY idx_push_part_duas_horas
      WHERE p.evento_id = eventos.id AND p.duas_horas = 0) LIMIT ?`,
  JSON.stringify(proximos), MAX_EVENTOS_POR_FASE);
  const fases = [{ campo: 'duas_horas', eventos: eventosPorHora }];
  if (hora.startsWith('09:')) {
    const data = deslocarDia(dia, 1);
    fases.push({ campo: 'vespera', eventos: await eventosDoDia(data, 'vespera') });
  }
  if (hora.startsWith('10:')) {
    const data = deslocarDia(dia, -1);
    fases.push({ campo: 'depois', eventos: await eventosDoDia(data, 'depois') });
  }

  const entregas = [];
  for (const { campo, eventos } of fases) {
    for (const evento of eventos) {
      // Deixe margem para as escritas da reserva e para remover endpoints vencidos.
      const limite = Math.min(MAX_ENTREGAS - entregas.length, Math.floor((265 - resumo.leituras) / 8));
      if (limite <= 0) break;
      // Cada fase tem índice parcial. Marcar e retornar no mesmo comando impede duplicação entre rodadas.
      const inscritos = await ler(`UPDATE push_participantes SET ${campo} = 1 WHERE id IN (
        SELECT id FROM push_participantes INDEXED BY idx_push_part_${campo}
        WHERE evento_id = ? AND ${campo} = 0
        ORDER BY id LIMIT ?) AND ${campo} = 0
        AND EXISTS (SELECT 1 FROM eventos WHERE id = ? AND publicado = 1)
        ${campo === 'depois' ? "AND EXISTS (SELECT 1 FROM evento_fotos WHERE evento_id = ? AND momento = 'depois')" : ''}
        RETURNING id, inscricao_id, endpoint, p256dh, auth`,
      evento.id, limite, evento.id, ...(campo === 'depois' ? [evento.id] : []));
      for (const inscrito of inscritos) {
        if (endpointPush(inscrito.endpoint)) entregas.push({ inscrito, aviso: {
          titulo: TITULOS[campo], texto: evento.titulo,
          caminho: '/agenda/minha/#inscricao-' + inscrito.inscricao_id,
          chave: 'participante:' + campo + ':' + inscrito.inscricao_id,
        } });
      }
    }
  }

  const revogar = [];
  for (let i = 0; i < entregas.length; i += 4) {
    await Promise.all(entregas.slice(i, i + 4).map(async ({ inscrito, aviso }) => {
      try {
        const resposta = await entregarPush(inscrito, aviso, vapid, enviar);
        if (resposta.ok) resumo.enviados++;
        else {
          resumo.recusados++;
          if ([404, 410].includes(resposta.status)) {
            revogar.push(env.DB.prepare('DELETE FROM push_participantes WHERE id = ? AND auth = ? AND p256dh = ?')
              .bind(inscrito.id, inscrito.auth, inscrito.p256dh));
          }
        }
      } catch { resumo.recusados++; }
    }));
  }
  if (revogar.length) {
    const resultados = await env.DB.batch(revogar);
    resumo.leituras += resultados.reduce((total, r) => total + (r.meta.rows_read || 0), 0);
  }
  return resumo;
}
