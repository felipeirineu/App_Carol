// Comunidade Mulheres de Propósito: online, gratuita, com data certa (não é cadastrada como evento).
// Ritmo dos encontros (sempre às segundas):
// - intervaloDias: 7 = toda segunda; 14 = quinzenal, contando a partir de `referencia` (uma segunda com encontro, AAAA-MM-DD).
// - semanasDoMes + mensalDesde: a partir dessa data, só as segundas indicadas de cada mês ([1, 3] = 1ª e 3ª segunda).
//   Antes dela vale o intervaloDias.
// grupoWhatsapp: link de convite do grupo (https://chat.whatsapp.com/...). Sem ele, a agenda pública manda falar pelo Instagram.
export const PROPOSITO = {
  nome: 'Mulheres de Propósito', hora: '20:00', intervaloDias: 7, referencia: null,
  semanasDoMes: [1, 3], mensalDesde: '2027-01-01', grupoWhatsapp: null,
};

const DIA = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const somarDias = (iso, dias) => new Date(Date.parse(iso + 'T00:00:00Z') + dias * DIA).toISOString().slice(0, 10);
const mensal = (iso) => Array.isArray(PROPOSITO.semanasDoMes) && PROPOSITO.semanasDoMes.length > 0
  && ISO.test(PROPOSITO.mensalDesde || '') && iso >= PROPOSITO.mensalDesde;

// A data (AAAA-MM-DD) tem encontro? Mesma regra no app, na agenda pública e no agendador de notificações.
export function ehSegundaDeEncontro(iso) {
  if (!ISO.test(iso || '')) return false;
  const data = new Date(iso + 'T00:00:00Z');
  if (data.getUTCDay() !== 1) return false;
  if (mensal(iso)) return PROPOSITO.semanasDoMes.includes(Math.ceil(data.getUTCDate() / 7));
  if (PROPOSITO.intervaloDias !== 14) return true;
  const referencia = Date.parse((PROPOSITO.referencia || '') + 'T00:00:00Z');
  return Number.isFinite(referencia) && Math.round((data - referencia) / DIA) % 14 === 0;
}

// Próximas n segundas de encontro, a partir de hoje (inclui hoje, se for segunda). Usada pelo app e pela agenda pública.
export function proximasSegundas(n, hoje = new Date()) {
  const d = new Date(hoje); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7));
  const lista = [];
  // No máximo 5 anos de segundas: evita laço infinito se a regra ficar sem nenhuma data.
  for (let dia = isoLocal(d), i = 0; lista.length < n && i < 260; dia = somarDias(dia, 7), i++) {
    if (ehSegundaDeEncontro(dia)) lista.push(dia);
  }
  return lista;
}

// Uma data é um dos próximos encontros? (mesma conta da lista: as próximas 26 datas a partir de hoje)
export function ehDiaDeEncontro(iso, hoje = new Date()) {
  return ISO.test(iso || '') && proximasSegundas(26, hoje).includes(iso);
}

// Texto do ritmo, como "Toda segunda" ou "1ª e 3ª segunda do mês". Antes da troca, avisa a mudança.
export function frequenciaProposito(hoje = new Date()) {
  const semanas = PROPOSITO.semanasDoMes || [];
  const textoMensal = semanas.map((s) => s + 'ª').join(' e ').replace(/, ([^,]*)$/, ' e $1') + ' segunda do mês';
  const atual = PROPOSITO.intervaloDias === 14 ? 'Segunda sim, segunda não' : 'Toda segunda';
  const hojeIso = isoLocal(hoje);
  if (mensal(hojeIso)) return textoMensal;
  if (semanas.length && ISO.test(PROPOSITO.mensalDesde || '')) {
    const [ano, mes] = PROPOSITO.mensalDesde.split('-');
    const nomeMes = new Date(Number(ano), Number(mes) - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
    return `${atual} (a partir de ${nomeMes}: ${textoMensal})`;
  }
  return atual;
}

// Hora no padrão do Brasil: "16:00" vira "16h", "16:30" vira "16h30", "09:00" vira "9h". Usada no app, na agenda
// pública e nas notificações (fica aqui porque este arquivo já é carregado por todos eles).
export function horaBR(hora) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora || '');
  if (!m) return hora || '';
  return `${Number(m[1])}h${m[2] === '00' ? '' : m[2]}`;
}
