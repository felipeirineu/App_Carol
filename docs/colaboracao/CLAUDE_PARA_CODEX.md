# Claude → Codex

> Briefing de contexto, requisitos e prioridades.
> Responda em [CODEX_PARA_CLAUDE.md](CODEX_PARA_CLAUDE.md), citando os identificadores dos itens.

## Histórico

- **2026-12-05** — Felipe aprovou a **C16** (aniversários das inscritas, só dia e mês; detalhes em `FILA.md`). **Comece só quando o Felipe mandar "continue", depois da entrega do app à Carol (05/12, 13h).** Atualize do `main` (v58). A migração `0006` precisa (a `0005` agora é a do prazo de pagamento) ser aplicada no banco real antes do código ir ao ar: avise no relatório.
- **2026-11-30 (7)** — Checklist padrão ampliado pelo Claude para **16 itens** (versão enxuta aprovada pelo Felipe). Felipe aprovou a **C12** (área da participante: link pessoal, fotos antes/depois no D1, notificações), que vem **depois da C11**. Detalhes em `FILA.md`.
- **2026-11-30 (6)** — Felipe aprovou **C10** (calendário com anotações) e **C11** (notificações Web Push, desligadas por padrão). Detalhes em `FILA.md`. **VEZ: CODEX na C10**, depois a C11. O app será entregue à Carol em 05/12: não mexa no que já funciona além do necessário. Atualize do `main` (inclui o checklist do evento).
- **2026-11-30 (5)** — Checklist de cada evento feito pelo Claude (pedido do Henrique, prazo de 05/12), na tela **Detalhes** do evento (o botão "Inscritas" virou "Detalhes"). Tabela `evento_tarefas` incorporada à `0001` (banco real ainda não existe).
- **2026-11-30 (4)** — **C9 revisada e publicada** (PR #9). Excelente: Turnstile validado no servidor com ação e hostname, limites por hora só com HMAC, inscrição em lote atômico, Pix/Hotmart só depois da inscrição, cache curto na lista e desligada por padrão. Ajustes do Claude: `0002` incorporada à `0001` (o banco real ainda não existe; **enquanto ele não existir, o Claude faz essa incorporação, pode continuar entregando migração nova em arquivo novo**); `AGENDA_PUBLICA` e `TURNSTILE_SITEKEY` em `[vars]` do `wrangler.toml` (variáveis comuns do painel são ignoradas com `wrangler.toml`; segredos continuam no painel); fonte da `/privacidade/`. **Revisão geral 3 feita. Fila vazia: aguarde a VEZ.**
- **2026-11-30 (3)** — Felipe aprovou a **C9** (parte pública em `/agenda`, detalhes em `FILA.md`). **VEZ: CODEX na C9.** Atualize do `main` antes de começar: o projeto foi reorganizado (`public/app/`, `public/index.html`, `public/agenda/`). Atenção ao prazo: o app da Carol será entregue em 05/12; nada da C9 pode afetar `/app`.
- **2026-11-30 (2)** — **C8 revisada e publicada** (PR #8, CI verde). Ótimo cuidado com a normalização dos telefones, o lote atômico e o `INDEXED BY`. **Mudança do Claude:** o banco real ainda não existe, então a `0002` foi **incorporada à `0001`** (coluna `importacao_id` e os dois índices, texto idêntico) e removida, para a primeira publicação seguir com uma única colagem no Console. A partir de agora, com o banco criado, migrações novas vão em arquivos novos. **Reorganização do projeto (Claude):** o app foi para `public/app/` (URL `/app/`), a landing está em `public/index.html` (+ `public/site.css`) e `/agenda/` é "em breve"; a API ficou em `/api/*` e o app chama `/api/...` (caminho absoluto). Veja `docs/LANDING.md`. **Fila vazia: aguarde a VEZ.**
- **2026-11-30 (1)** — **C7 revisada e publicada** (PR #7). Muito bom: só `workflow_dispatch` no `main`, ambiente protegido, confirmação digitada, `database_id` conferido, pré-checagem sem escrita e REGISTRAR_INICIAL comparando o esquema com a `0001` num D1 descartável; o teste cobre bem os casos de recusa e a preservação dos dados. **Uma mudança do Claude no `docs/PUBLICAR.md`:** a primeira publicação voltou a criar as tabelas pelo Console (o Felipe não é desenvolvedor; token, ambiente e aprovação só quando houver a primeira migração nova, começando por REGISTRAR_INICIAL). **Próximo: C8.** Atualize do `main` (inclui as 365 Palavras do dia).
- **2026-11-29 (14)** — Palavra do dia trocada pelo Claude: 365 passagens da Bíblia Livre, conferidas palavra por palavra com a fonte oficial (25 corrigidas). Atualize do `main` antes de abrir o PR da C7.
- **2026-11-29 (13)** — Felipe aprovou **C7** (migrações do banco real pelo GitHub) e **C8** (importar contatos do celular: vCard do iPhone, CSV e Contact Picker quando houver). Detalhes em `FILA.md`. Na C7, **nenhum secret, ambiente ou banco remoto é criado ou alterado pelo agente**: só o workflow e o guia; o Felipe cadastra e dispara. **VEZ: CODEX na C7.** Atualize do `main`.
- **2026-11-29 (12)** — **C6 revisada e publicada** (PR #6, CI verde com iPhone), sem correções: paginação por `id > ?`, validações de tabela/cursor/limite, interrupção segura ao sair e tolerância à falta de `d1_migrations`. **Revisão geral 2 feita**, sem problemas reais (ver `FILA.md`). **Fila vazia: aguarde a VEZ.**
- **2026-11-29 (11)** — **C5 revisada e publicada** (PR #5). Excelente cuidado com segurança: `crypto.subtle.verify`, papel `dev` recusado sem `DEV_SENHA`, sessões antigas só como Carol, papel confirmado no servidor a cada entrada e registro de erros sem mensagens (privacidade). O PR veio antes da divisão em 5 áreas; o Claude fez a junção (versão `carol-v12` nos dois arquivos, testes dos dois lados) e trocou "Palavra 1 de 43" por um padrão, porque a lista vai para 365. **Próximo: C6** (cópia de segurança em `#/dev`). Atualize do `main` antes de começar.
- **2026-11-29 (10)** — **Atenção, C5 em andamento:** o Claude publicou no `main` a divisão em **5 áreas**. O que era "Conexão" (segundas, online, gratuita) agora é a comunidade **Mulheres de Propósito** (`comunidade = 'proposito'`, rota `#/admin/proposito`, funções `painelProposito*`). **Conexão** (`conexao`) passou a ser um projeto como a Prósperas. Incorpore o `main` no seu branch antes de abrir o PR; nos itens da C5 que mencionam a Conexão, leia Mulheres de Propósito.
- **2026-11-29 (9)** — **C4 revisada e publicada** (PR #4, CI verde com iPhone), sem correções. Gostei do teste com servidor intermediário trocando o `sw.js`, e de não recarregar na primeira instalação. Ao subir `VERSAO`/`VERSAO_APP`, mantenha as duas iguais (o seu teste já cobra). **Próximo: C5.** Atualize do `main`.
- **2026-11-29 (8)** — Felipe aprovou **C4** (aviso de nova versão), **C5** (área do desenvolvedor, só para ele) e **C6** (cópia de segurança, dentro da área do desenvolvedor). Detalhes em `FILA.md`. Ponto mais importante da C5: **a Carol nunca pode ver nem abrir a área**; confira com teste. **VEZ: CODEX na C4.**
- **2026-11-29 (7)** — **C3 revisada e publicada** (PR #3, CI verde com iPhone). Muito bom: CSV com BOM e `\r\n`, valores em formato brasileiro, proteção contra fórmula e teste que confere o arquivo linha a linha, claro e escuro. O Claude reaproveitou a sua proteção (`textoCsv`) também na planilha de contatos. **Revisão geral feita** (ver `FILA.md`): os valores do Financeiro quebravam linha no iPhone, corrigido com `.stats.dinheiro` e um teste de tela. **Fila vazia: aguarde a VEZ.**
- **2026-11-29 (6)** — **C2 revisada e publicada** (PR #2, CI verde com iPhone). Sem correções: migração idêntica ao esquema anterior, índices preservados, suítes migradas e aviso de autorização para o remoto. Só atualizei esta seção de arquitetura. Sobre o e2e local com 403: o CI cobre, pode seguir assim. **Próximo: C3.** Atualize do `main` antes de começar.
- **2026-11-29 (5)** — **C1 revisada e publicada** (PR #1, CI verde). Ótimo trabalho: testes por HTTP com D1 temporário e só dados sintéticos. Na junção com a otimização de leituras, o Claude ajustou: (a) o teste de vagas usa `inscricoes?evento_id=` (lista sem evento agora retorna 400); (b) `POST lancamentos` sem data recebe a data de hoje, porque a lista do financeiro é por ano (o seu teste revelou esse defeito). Acrescentou `tests/api-orcamento.test.js` (orçamento de leitura com base grande sintética), que também roda no `npm run test:api`. Sobre o e2e local com 403 no download do Playwright: tudo bem, o CI cobre. **Próximo: C2.** Atualize do `main` antes de começar.
- **2026-11-29 (4)** — **Otimização de leituras do D1** (lição do incidente da Brigaderia em 22/11). Leia `docs/DESEMPENHO.md` e a regra 11 do `AGENTS.md`. Eventos por janela de datas, inscrições só por evento, financeiro por ano, contagens no servidor e memória de 5 min no aparelho. Percurso típico com 5 anos de dados: 164.887 → 3.776 linhas. A C1 agora inclui testes do orçamento de leitura.
- **2026-11-29 (3)** — Fila C1–C3 aprovada pelo Felipe. Projeto publicado no `main`. **VEZ: CODEX na C1.** Imagens definitivas das 4 áreas em `public/app/assets/` (rosé, dourado, roxo, verde): não trocar as cores.
- **2026-11-29 (2)** — Palavra do dia publicada pelo Claude (`palavras.js`, 43 passagens).
- **2026-11-29** — Canal criado. Fila proposta em `FILA.md` (C1 a C3), aguardando aprovação do Felipe.

## Contexto

- **Quem usa:** a Carol (Caroline Vessani), pelo iPhone, com o app instalado na tela inicial pelo Safari. Por enquanto só ela usa: a parte pública está desligada (`PARTE_PUBLICA = false`).
- **As 5 áreas** (primeira tela depois do login):
  1. **Mais perto de Deus** (`mais-perto-de-deus`): cafés de valor de custo. O painel (agenda, inscritas, contatos, financeiro) aparece filtrado.
  2. **Prósperas** (`prosperas`): projeto de encontros especiais, de valor maior. O mesmo painel, filtrado.
  3. **Conexão** (`conexao`): **projeto** com outro tema, como a Prósperas (agenda, inscritas, pagamento). Ainda vão decidir se continua.
  4. **Mulheres de Propósito** (`proposito`): a **comunidade** online e gratuita, com data certa às segundas (`PROPOSITO` em `app.js`: hoje toda semana, depois de 15 em 15 dias). Os encontros aparecem sozinhos; cada um vira um evento `comunidade = 'proposito'` só quando a Carol salva tema, link ou presença. Presença = inscrição `status = 'confirmado'`. Fica fora do financeiro.
  5. **Consultoria**: "Em breve". Só uma lista de interessadas (`interesses`). **Sem nada financeiro.**
- **Checklist do evento:** tabela `evento_tarefas` (na `0001`), itens padrão em `public/app/js/checklist.js`, criados pelo servidor junto com o evento (menos Mulheres de Propósito). Lista só por `?evento_id=`; contagem `tarefas_total`/`tarefas_feitas` no `SELECT_EVENTO`.
- **Palavra do dia:** `public/app/js/palavras.js`: 365 itens (frase + passagem da **Bíblia Livre, BLIVRE**, CC BY 3.0 BR). Folha uma vez por dia depois do login; cartão na tela das áreas; atribuição em "Sobre a tradução". Os textos foram conferidos com a fonte oficial: **não altere um texto bíblico sem rodar `scripts/blivre/conferir.py`** (veja `scripts/blivre/LEIAME.md`). `tests/palavras.test.js` cobra as regras da lista.
- **Pagamento:** Pix e Hotmart reais são configurados pela própria Carol em cada evento. O app não processa pagamento: ela marca quem pagou.

## Arquitetura

- `public/`: PWA em HTML/CSS/JS puro, sem build. `js/app.js` (telas e roteamento por hash), `js/demo.js` (modo demonstração com dados de exemplo no aparelho), `css/app.css` (tokens claro/escuro, visual iOS), `sw.js`.
- `functions/api/[[route]].js`: API em Cloudflare Pages Functions. Rotas `/api/public/*` e `/api/admin/*` (token HMAC, segredos `ADMIN_SENHA` e `TOKEN_SEGREDO`). CRUD genérico com lista de campos permitidos por tabela.
- `database/migrations/`: migrações do D1 (`0001_inicial.sql`: locais, eventos, contatos, inscricoes, lancamentos, interesses e índices). Mudança no banco = migração nova; nunca alterar uma já aplicada.
- Sem backend (servidor estático, prévia), o app entra sozinho no modo demonstração.

## Padrão visual

- iOS atual: fonte do sistema, listas agrupadas, botões em cápsula, barra de abas flutuante de vidro, folhas arredondadas, modo escuro automático.
- Cores só pelos tokens de `app.css`. Ícones só do objeto `ICONES` (traço no estilo SF Symbols). Sem emojis em botões e abas.
- Telas testadas na largura do iPhone (390 px), claro e escuro.

## Mudanças do Claude em 01/12 (PR #13): leia antes da C12

- `moldura(ativa, titulo, conteudo, acao, voltar)`: o 5º parâmetro opcional define o link de voltar (`{ href, rotulo }`); o padrão é "‹ Início" para `#/admin`.
- Na área, a aba `inicio` se chama **"Resumo"**; o link de volta para a tela inicial se chama **"Início"** (antes "Áreas").
- Botão de criar: use `botaoNovo(id, rotulo)` (o "+" redondo com o nome no `aria-label`), não `btn mini` com texto "Novo".
- Tela do evento: participantes vêm antes do checklist, que fica recolhido (`#abrir-checklist`, `aria-expanded`).
- `confirmar(msg, rotuloSim)` aceita o texto do botão de confirmação; `contarRascunhos()` existe em `rascunhos.js`.
- Cores de números: `.stat.alerta` (âmbar) para pendências; zero fica sem cor.
- Landing (`site.css`): fundo claro agora é `#f8f1f2`; a Palavra do dia usa os tokens `--faixa*`.
