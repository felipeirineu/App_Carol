import { PROPOSITO } from '../public/app/js/proposito-config.js';

const MINUTO = 60_000;
const fuso = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export const horarioLocal = (instante) => fuso.format(instante).replace(' ', 'T');
export const deslocarDia = (dia, dias) => new Date(Date.parse(dia) + dias * 86_400_000).toISOString().slice(0, 10);
const avisosEvento = "comunidade IN ('mais-perto-de-deus', 'prosperas', 'conexao')";
const LEITURA_POR_TIPO = 12;

function segundaDeEncontro(dia) {
  const data = new Date(dia);
  if (data.getUTCDay() !== 1) return false;
  if (PROPOSITO.intervaloDias === 7) return true;
  const referencia = Date.parse(PROPOSITO.referencia);
  return Number.isFinite(referencia) && (data - referencia) % (PROPOSITO.intervaloDias * 86_400_000) === 0;
}

export async function escolherAvisos(ler, relogio) {
  const minutoFinal = Math.floor(relogio.getTime() / MINUTO) * MINUTO;
  const janela = Array.from({ length: 15 }, (_, i) => minutoFinal - i * MINUTO);
  // Partimos de instantes reais. Horas puladas no verão não aparecem na busca.
  const alvos = (adiantamento) => new Map(janela.map((em) => [horarioLocal(em + adiantamento * MINUTO), em]));
  const locais = alvos(0);
  const proximos = alvos(120);
  const amanha = new Map([...locais].filter(([h]) => h.endsWith('T09:00'))
    .map(([h, em]) => [deslocarDia(h.slice(0, 10), 1), em]));
  const [eventos, vesp, ...anotadas] = await Promise.all([
    ler(`SELECT id, data, hora, titulo FROM eventos WHERE ${avisosEvento} AND hora IS NOT NULL
      AND data || 'T' || hora IN (SELECT value FROM json_each(?)) LIMIT ?`,
    JSON.stringify([...proximos.keys()]), LEITURA_POR_TIPO),
    amanha.size ? ler(`SELECT id, data, titulo FROM eventos WHERE ${avisosEvento}
      AND data IN (SELECT value FROM json_each(?)) LIMIT ?`, JSON.stringify([...amanha.keys()]), LEITURA_POR_TIPO) : [],
    ...[0, 60, 1440].map(async (lembrete) => {
      const horarios = alvos(lembrete);
      const notas = await ler(`SELECT id, data, COALESCE(hora, '09:00') AS hora FROM anotacoes
        WHERE lembrete_minutos IS NOT NULL AND lembrete_minutos = ?
        AND data || 'T' || COALESCE(hora, '09:00') IN (SELECT value FROM json_each(?)) LIMIT ?`,
      lembrete, JSON.stringify([...horarios.keys()]), LEITURA_POR_TIPO);
      return notas.map(({ id, data, hora }) => ({
        chave: 'anotacao:' + id + ':' + data + ':' + hora + ':' + lembrete,
        em: horarios.get(data + 'T' + hora), titulo: 'Lembrete de anotação',
        texto: 'Abra o calendário para conferir.', caminho: '/app/#/admin/calendario/' + data,
      }));
    }),
  ]);
  const avisos = [
    ...eventos.map(({ id, data, hora, titulo }) => ({
      chave: 'evento:' + id + ':2h:' + data + ':' + hora, em: proximos.get(data + 'T' + hora),
      titulo: 'Evento em duas horas', texto: titulo, caminho: '/app/#/admin/evento/' + id,
    })),
    ...vesp.map(({ id, data, titulo }) => ({
      chave: 'evento:' + id + ':vespera:' + data, em: amanha.get(data),
      titulo: 'Evento amanhã', texto: titulo, caminho: '/app/#/admin/evento/' + id,
    })),
    ...anotadas.flat(),
  ];
  for (const [horario, em] of locais) {
    const data = horario.slice(0, 10);
    if (horario.endsWith('T18:00') && segundaDeEncontro(data)) {
      avisos.push({ chave: 'proposito:' + data, em, titulo: PROPOSITO.nome,
        texto: 'Hoje às ' + PROPOSITO.hora.replace(':00', 'h') + ' tem encontro. Envie o lembrete no WhatsApp',
        caminho: '/app/#/admin/proposito/' + data });
    }
  }
  return avisos.sort((a, b) => a.em - b.em || a.chave.localeCompare(b.chave));
}
