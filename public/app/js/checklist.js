// Checklist de cada evento: itens que já vêm marcados para fazer em todo evento novo
// (Mais perto de Deus, Prósperas e Conexão). A Carol pode acrescentar ou apagar itens por evento.
// Usado pelo app, pelo modo demonstração e pelo servidor (functions/api/[[route]].js).
export const CHECKLIST_PADRAO = [
  // Planejamento
  'Definir tema e palavra (ministração)',
  'Agendar local',
  'Confirmar horário',
  'Convidar ministrantes e louvor',
  'Fechar o café ou buffet',
  'Lançar os custos no financeiro',
  // Divulgação
  'Criar a arte do convite',
  'Postar no Instagram',
  'Enviar convite nos grupos de WhatsApp',
  'Conferir inscrições e pagamentos',
  // Preparação
  'Definir roteiro',
  'Decoração',
  'Brindes e lembrancinhas',
  'Som, microfone e playlist',
  'Combinar fotos e vídeo',
  'Organizar a equipe de apoio',
  'Enviar lembrete (véspera)',
  // Depois do encontro
  'Postar as fotos de "como foi"',
  'Mensagem de agradecimento às participantes',
];
// Os encontros online da comunidade Mulheres de Propósito não recebem o checklist padrão.
export const SEM_CHECKLIST = ['proposito'];
