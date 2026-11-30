// Checklist de cada evento: itens que já vêm marcados para fazer em todo evento novo
// (Mais perto de Deus, Prósperas e Conexão). A Carol pode acrescentar ou apagar itens por evento.
// Usado pelo app, pelo modo demonstração e pelo servidor (functions/api/[[route]].js).
export const CHECKLIST_PADRAO = [
  'Agendar local',
  'Decoração',
  'Confirmar horário',
  'Definir roteiro',
  'Brindes e lembrancinhas',
  'Enviar lembrete',
  'Postar no Instagram',
];
// Os encontros online da comunidade Mulheres de Propósito não recebem o checklist padrão.
export const SEM_CHECKLIST = ['proposito'];
