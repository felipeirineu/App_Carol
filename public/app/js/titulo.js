// Título de evento arrumado antes de salvar e no convite: tira espaços sobrando (o negrito do WhatsApp quebra com
// "*Título *") e põe maiúscula no começo das palavras ("mulheres de propósito" vira "Mulheres de Propósito").
// Palavras pequenas de ligação ficam minúsculas no meio do título; o que já tem maiúscula (PIX, iPhone) não muda.
const LIGACAO = new Set(['a', 'à', 'as', 'às', 'ao', 'aos', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'na', 'nas',
  'no', 'nos', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo', 'pelos', 'por', 'pra', 'pro', 'sem', 'um', 'uma']);

// Nomes que têm grafia própria e não seguem a regra (o nome da comunidade é "Mais perto de Deus").
const NOMES = ['Mais perto de Deus'];

export function arrumarTitulo(texto) {
  if (typeof texto !== 'string') return texto;
  let primeira = true;
  const titulo = texto.replace(/\s+/g, ' ').trim().replace(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu, (palavra) => {
    const inicio = primeira;
    primeira = false;
    if (palavra !== palavra.toLowerCase()) return palavra;
    if (!inicio && LIGACAO.has(palavra)) return palavra;
    return palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1);
  });
  return NOMES.reduce((t, nome) => t.replace(new RegExp(nome.replace(/ /g, '\\s+'), 'giu'), nome), titulo);
}
