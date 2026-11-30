# Site público: landing e agenda

Estrutura em `public/`, publicada no mesmo projeto do Cloudflare Pages:

| Endereço | Arquivo | O que é |
| --- | --- | --- |
| `/` | `public/index.html` + `public/site.css` | Landing page: Carol, Palavra do dia, os 5 projetos e o convite para a agenda |
| `/agenda/` | `public/agenda/` | Agenda e inscrição públicas, com aviso “Em breve” até a ativação autorizada |\n| `/privacidade/` | `public/privacidade/index.html` | Política de privacidade da inscrição |
| `/app/` | `public/app/` | Área da Carol (PWA instalável) |
| `/api/*` | `functions/api/[[route]].js` | Servidor (só esta rota passa pelas Functions: `public/_routes.json`) |

A Palavra do dia da landing usa a mesma lista do app (`/app/js/palavras.js`), sem ler o banco.

## Textos provisórios (trocar pelos textos da Carol)

Tudo é surpresa de aniversário (05/12), então os textos abaixo são **rascunhos do Claude**, feitos a partir do
Instagram e do que o Henrique contou. No HTML eles estão marcados com `data-provisorio`.

| Onde | Texto atual |
| --- | --- |
| Lema, abaixo do nome | Palavras, direção e fé para sua caminhada. *(da bio do Instagram)* |
| Mais perto de Deus | Cafés e encontros de mulheres, com palavra, louvor, testemunhos e comunhão. |
| Prósperas | Encontros especiais para mulheres que crescem com propósito, sabedoria e fé. |
| Conexão | Um projeto com encontros e tema próprios, para caminhar em unidade. |
| Mulheres de Propósito | Comunidade online e gratuita, com encontros às segundas-feiras. |
| Consultoria | Acompanhamento individual, com sabedoria para cada passo. *(Em breve)* |

Também no app: a bio da tela de login (`CAROL.bio` em `public/app/js/app.js`) completa a frase do Instagram
("Porque quando nos aproximamos dEle, tudo muda.") com um final que **não** é dela. Trocar quando houver o texto real.
