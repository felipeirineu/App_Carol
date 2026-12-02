// Comunidade Mulheres de Propósito: online, gratuita, com data certa (não é cadastrada como evento).
// Ao mudar para encontros quinzenais: intervaloDias = 14 e referencia = uma segunda em que houve encontro (AAAA-MM-DD).
// grupoWhatsapp: link de convite do grupo (https://chat.whatsapp.com/...). Sem ele, a agenda pública manda falar pelo Instagram.
export const PROPOSITO = { nome: 'Mulheres de Propósito', hora: '20:00', intervaloDias: 7, referencia: null, grupoWhatsapp: null };

const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Próximas n segundas de encontro, a partir de hoje (inclui hoje, se for segunda). Usada pelo app e pela agenda pública.
export function proximasSegundas(n, hoje = new Date()) {
  const d = new Date(hoje); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7));
  if (PROPOSITO.intervaloDias === 14 && PROPOSITO.referencia) {
    const semanas = Math.round((d - new Date(`${PROPOSITO.referencia}T12:00:00`)) / 604800000);
    if (semanas % 2) d.setDate(d.getDate() + 7);
  }
  return Array.from({ length: n }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + PROPOSITO.intervaloDias * i); return isoLocal(x); });
}

// Uma data é dia de encontro? (segunda e, se quinzenal, na semana certa)
export function ehDiaDeEncontro(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
  const d = new Date(`${iso}T12:00:00`);
  return !Number.isNaN(d.getTime()) && isoLocal(d) === iso && proximasSegundas(1, d)[0] === iso;
}
