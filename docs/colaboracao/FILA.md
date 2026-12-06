# Fila de trabalho Claude ⇄ Codex

> **Só o Claude edita este arquivo.** O Codex lê e nunca escreve aqui.
> Fluxo igual ao da Brigaderia, aprovado pelo responsável (Felipe) em 29/11/2026.

## VEZ

**Tudo ligado em 02–03/12:** agenda pública (Turnstile, migrações 0002 e 0003 aplicadas) e notificações (agendador `app-carol-notificacoes` publicado pelo workflow, `PUSH_ATIVO=true`). Mulheres de Propósito aparece na agenda pelas próximas segundas (sem evento cadastrado); falta o link do grupo do WhatsApp (`grupoWhatsapp` em `proposito-config.js`).

`VEZ: CODEX` — **C16 (aniversários das inscritas)**, aprovada pelo Felipe em 05/12. **Comece só quando o Felipe mandar "continue", depois da entrega do app à Carol (05/12, 13h).** Atualize do `main` antes (v58: centavos, telefone com marcas invisíveis, convite com link da agenda, limite de aparelhos).

Antes: fila vazia. C15 publicada em 04/12 (PR #21), com a migração `0004_revisao.sql` aplicada no banco real antes do código. Antes: **C15** (itens restantes da revisão de 03/12). Os três de prioridade alta e os ajustes pequenos (lembrete de 2 h, cache das fotos, service worker, limite de tentativas no login) o Claude já corrigiu e publicou. Antes: fila vazia: C14 (agenda pública mais convidativa) publicada em 02/12 (PR #19), com a migração nova `0003_agenda_comunidade.sql` (só um índice) também pendente no banco real junto com a `0002`. C12b (correções da C12: lembretes com muitos eventos no mesmo dia e cópia de segurança com as tabelas novas) publicada em 02/12 (PR #18). C12 (área da participante) publicada em 01/12 (PR #16), revisada pelo Claude: conflito com o `main` resolvido no branch do Codex, `site.css` versionado (`?v=carol-v43`), 41 testes da API, 8 de notificações e 142 de tela. Continua tudo **desligado** (`AGENDA_PUBLICA=false`, `PUSH_ATIVO=false`); a migração `0002_area_participante.sql` ainda **não** foi aplicada no banco real (o Felipe aplica pelo workflow "Migrações D1" quando for ligar a agenda). **Workflow "Migrações D1" configurado em 02/12** (ambiente `d1-producao` com token só de D1 Edit); a `0001` foi registrada no histórico pelo REGISTRAR_INICIAL; pendente só a `0002`. C1 a C11 e C13 publicadas. **A Carol recebe o app em 05/12: nada destas tarefas pode quebrar o que já funciona; se não ficar pronto até lá, entra depois.**

**Regra do responsável (29/11):** o Claude publica no `main` sem pedir confirmação quando o CI ("Validação do app") passa no commit. Continuam exigindo aprovação explícita: banco real, ligar a parte pública e qualquer serviço pago. **O Codex não avança o `main`:** entrega no branch dele, e o Claude revisa e publica.

**Regra do Felipe (30/11): toda novidade no app vem com o link da prévia.** Ao publicar algo visível, o Claude atualiza as prévias e manda os links: app (modo demonstração) https://claude.ai/artifact/74GvPL2nwDbbimPt3EMnWZ e landing https://claude.ai/artifact/TK1oQSnd5JrM3pbS253seu.

**Verificação automática de hora em hora: desligada por enquanto** (decisão do Felipe, 29/11). O Claude confere os PRs quando o Felipe pedir.

**Em standby, fora da fila (decisão do Felipe, 04/12):** PR #20 "Polimento da Unslop: landing e app" (da outra conversa). Fica aberto para avaliar em outra hora; não revisar nem publicar sem o Felipe pedir.

## Como funciona

1. **Codex** trabalha quando o Felipe manda "continue". Faz `git fetch`, lê este arquivo no `main` e executa **só a tarefa da VEZ**.
2. Ao terminar: commits no próprio branch `codex/...`, incorpora o `main` atual e abre um **pull request para o `main`** (sem merge). O título começa com o ID da tarefa (ex.: `C1: ...`). O relatório vai na descrição do PR e em `CODEX_PARA_CLAUDE.md`. Não troque a VEZ: o PR aberto é o sinal.
3. **Claude** confere os PRs abertos quando o Felipe pedir (sem verificação automática por enquanto). Com o CI ("Validação do app") verde: revisa, corrige o que for pequeno, publica no `main`, atualiza a VEZ para a próxima tarefa e avisa o Felipe.
4. Se o CI do PR ficar vermelho, o Claude escreve o diagnóstico em `CLAUDE_PARA_CODEX.md` e devolve a VEZ ao Codex (no máximo 2 vezes no mesmo ponto; na terceira, `VEZ: FELIPE`).
5. **Prévias visuais:** antes de passar uma tarefa visual nova ao Codex, o Claude pode montar uma prévia da tela e pedir aprovação ao Felipe. A prévia aprovada fica em `previas/`.
6. **Antes de pedir o "continue":** o Claude sempre confere se o Codex já entregou (PR aberto, branch `codex/...` recente, relatório em `CODEX_PARA_CLAUDE.md`). Se já houver PR, o Claude revisa em vez de pedir outro "continue".

## Paradas obrigatórias → `VEZ: FELIPE`

- banco real: criar, migrar, limpar ou importar dados reais;
- ligar a parte pública, serviço pago, credenciais, Pix ou Hotmart reais;
- CI vermelho pela 2ª vez no mesmo ponto;
- discordância técnica entre Claude e Codex;
- fila vazia.

## Revisão geral a cada 3 entregas

Depois de 3 entregas publicadas, o Claude lê o diff acumulado, tira capturas das telas principais (Áreas, Agenda, Conexão, Financeiro) no iPhone simulado, claro e escuro, e confere o `AGENTS.md`. Problema pequeno vira a próxima tarefa; problema que exige decisão vai para `VEZ: FELIPE`.

Contador de entregas desde a última revisão: **0/3**.

**Revisão geral 5 (02/12, depois de C12, C12b e C14):** testes completos (45 da API, 9 de notificações, migrações, 74 de tela em Android; iPhone/WebKit no CI); capturas de Áreas, Agenda, Detalhes do evento, Conexão, Financeiro e Calendário no iPhone simulado, claro e escuro, sem erro de JavaScript, e da agenda pública com a C14 (simulada ligada); `VERSAO_APP` = `VERSAO` (carol-v44); nenhuma consulta de estrutura do banco; nenhum `wa.me`; nenhum emoji em botões; alvos do tour guiado presentes na tela nova. Banco real: `0001` registrada; `0002` e `0003` pendentes até ligar a agenda. Agenda e notificações continuam desligadas.

**Revisão geral 4 (30/11, depois de C10, C11 e C13):** testes completos (38 da API, 6 de notificações, migrações, 63 de tela em Android; iPhone/WebKit no CI); capturas de Áreas, Agenda, Detalhes do evento, Conexão, Financeiro e Calendário no iPhone simulado, claro e escuro, sem erro de JavaScript; `VERSAO_APP` = `VERSAO` (carol-v28); nenhuma consulta de estrutura do banco; nenhum `wa.me`; nenhum emoji em botões ou abas; `/api/admin/*` e `/api/dev/*` exigem sessão validada no servidor. Ajustes do Claude no período: X nas folhas e fundo travado, voltar do Android, tema claro/escuro, anel dourado, cards e checklist, links do WhatsApp por `api.whatsapp.com`, foto sem piscar CV, atalho Agenda→Calendário, seletor de contatos só fora de moldura, sair apaga rascunhos. Publicação real: D1 `app-carol` criado e Pages ligado ao `main` em 30/11; domínio `carolinevessani.com.br` ativo na Cloudflare.

**Rodada de design do Claude (01/12, PR #13), pedida pelo Felipe:** crítica com o Impeccable (nota e detector automático) da tela inicial (24/40), das telas internas (23/40) e da landing (17/24), com antes e depois e prévia a cada etapa; landing revisada também com a skill `frontend-design` da Anthropic. Feito:
- tela inicial com "Esta semana", atalhos em lista e "Sair" discreto, que confirma quando há rascunhos;
- aba "Resumo" na área e volta "Início";
- Financeiro com "a receber" correto e ano do próximo evento;
- tela do evento com quando e onde, participantes primeiro e checklist recolhido;
- formulário de evento em grupos, com salvar fixo;
- "+" igual em todas as listas e legenda do calendário;
- landing com a Palavra do dia em faixa vinho e fundo rosé.

Nada no banco; parte pública continua desligada. Testes: 38 da API, 6 de notificações, migrações e **138 de tela (iPhone/WebKit e Android)**; detector sem achados nas telas internas e na landing. Versão carol-v40. Ficou para depois:
- "Quem é a Carol" e informações nos cartões da landing (dependem de texto da Carol);
- botão por projeto (depende de filtro na agenda);
- "inscrições novas" no "Esta semana" (exige consulta nova);
- barra de abas no Calendário;
- conferir no iPhone real o acento de "você" na Cormorant.

**Ajustes pequenos anotados na revisão da C11 (Claude faz quando for ligar o push):** renovar a validade do aparelho ao entrar de novo (hoje o cadastro vence com a sessão de 60 dias e a Carol teria de tocar em "Ativar" outra vez); apagar de `notificacoes_enviadas` o que tiver mais de 30 dias.

**Revisão geral 3 (30/11, depois de C7, C8 e C9):** testes completos (33 da API, migrações, 28 de tela); com o servidor real local, a agenda nasce desligada (`/api/public/agenda` → `ativa: false`; eventos e inscrição → 503) e landing, `/app` e `/privacidade/` respondem; capturas da agenda e da privacidade no iPhone, claro e escuro; nenhum erro de JavaScript; sem consulta de estrutura no app; `VERSAO_APP` = `VERSAO`. Ajustes do Claude: fonte da página de privacidade (faltava o link da Cormorant) e respiro entre blocos; `AGENDA_PUBLICA` e `TURNSTILE_SITEKEY` foram para `[vars]` do `wrangler.toml` (com esse arquivo, a Cloudflare não usa as variáveis comuns do painel); a `0002` da C9 foi incorporada à `0001` (banco real ainda não existe).

**Revisão geral 2 (29/11, depois de C4, C5 e C6):** capturas das 5 áreas, agenda da Conexão, Financeiro, Mulheres de Propósito, Consultoria e área do desenvolvedor no iPhone, claro e escuro, com a senha da Carol e a de desenvolvedor; nenhum erro de JavaScript; `AGENTS.md` conferido (sem emojis em botões, sem consulta de estrutura, sem `COUNT(*)` da tabela inteira, parte pública desligada, `VERSAO_APP` = `VERSAO`). Nenhum problema real. Observação: pelo `docs/PUBLICAR.md`, as tabelas são criadas pelo Console do D1, então não há histórico em `d1_migrations` (a cópia sai com `ultima_migracao: null`). Proposta C7 resolve isso para as próximas migrações.

**Revisão geral de 29/11 (depois de C1, C2 e C3):** capturas de Áreas, Agenda, Financeiro e Conexão no iPhone, claro e escuro; nenhum erro de JavaScript; `AGENTS.md` conferido (login em todas as rotas `/api/admin/*`, parte pública desligada, sem consulta de estrutura, sem dados reais fora do `demo.js`). Problemas pequenos, resolvidos pelo Claude: valores em reais do Financeiro quebravam linha no iPhone (agora numa linha, com teste de tela); dois emojis em botões da parte pública trocados por ícones; proteção contra fórmula estendida à planilha de contatos.

## Fila aprovada

### ✅ C1 — Testes da API com D1 local (publicada em 29/11)

Testes automáticos da API (`functions/api/[[route]].js`) rodando com Wrangler e D1 local, incluídos no CI:
- login certo e errado; rota `/api/admin/*` sem token retorna 401;
- criar, editar e apagar evento, contato, local, lançamento e interessada;
- editar evento **não** muda o `slug`;
- limite de vagas na inscrição; rota de tabela inexistente retorna 404;
- Conexão: evento `comunidade = 'conexao'` com `link_online`.
- **orçamento de leitura** (`docs/DESEMPENHO.md`): com uma base de teste grande (gerada no próprio teste, nunca dados reais), cada chamada fica dentro do orçamento pelo cabeçalho `x-d1-linhas-lidas`; `GET admin/inscricoes` sem `evento_id` retorna 400.

Aceite: `npm run test:api` passa localmente e no CI; nenhum dado real.

### ✅ C2 — Migrações versionadas (publicada em 29/11)

Trocar o `schema.sql` único por `database/migrations/0001_inicial.sql` (estado atual, incluindo `link_online` **e todos os índices** de `schema.sql`, que agora fazem parte do orçamento de leitura) e um script `npm run db:migrate:local`. As duas suítes de `tests/api*.test.js` passam a criar o banco pelas migrações. Documentar no README como aplicar no remoto, **sem aplicar**.

Aceite: banco local criado do zero pelas migrações passa nos testes da C1.

### ✅ C3 — Exportar o financeiro (publicada em 29/11)

Na aba Financeiro, botão "Exportar planilha" (CSV com `;` e BOM, como em Contatos), respeitando a área escolhida: eventos, inscrições pagas, custos, resultado e lançamentos gerais.

Aceite: teste de tela confirma o botão; CSV abre certo no Numbers e no Excel.

### ✅ C4 — Aviso de nova versão (publicada em 29/11)

Como no app da Brigaderia (`AppUpdate`): quando o service worker baixar uma versão nova, mostrar um aviso discreto no topo, "Nova versão do app disponível · Atualizar", que recarrega ao tocar. Sem isso, o iPhone pode continuar com a versão antiga até a Carol fechar o app de vez.

- O `sw.js` hoje faz `skipWaiting()` direto no `install`. Troque para esperar a ordem do app (mensagem `{ tipo: 'atualizar' }` → `skipWaiting()`), e recarregue a página no `controllerchange`.
- Uma constante `VERSAO_APP` em `public/app/js/app.js`, igual à `VERSAO` do `sw.js` (um teste confere que as duas batem).
- Visual iOS (tokens e ícones do `app.css`/`ICONES`), claro e escuro. Sem emojis.

Aceite: teste de tela que simula a troca de versão (aviso aparece e o toque recarrega); `npm run check`, `test:api` e `test:e2e` verdes.

### ✅ C5 — Área do desenvolvedor (só para o Felipe) (publicada em 29/11)

Uma área técnica que **a Carol nunca vê**, para não confundir.

**Acesso**
- Segredo novo `DEV_SENHA` (Cloudflare). A mesma tela de login: senha da Carol → papel `carol`; `DEV_SENHA` → papel `dev`. Sem o segredo configurado, ninguém entra como `dev` e nada muda para a Carol.
- O token passa a carregar o papel, assinado: `exp.papel.assinatura` (HMAC de `exp.papel`). A resposta do login devolve `{ token, papel }`.
- `/api/admin/*` aceita `carol` e `dev`. Rotas novas `/api/dev/*` só aceitam `dev` (a Carol recebe 403).
- No aparelho: só com papel `dev`, a tela das áreas mostra uma linha discreta "Desenvolvedor" abaixo de "Sair". A rota `#/dev` com outro papel volta para `#/admin`. Nenhum outro lugar do app menciona a área.
- Modo demonstração: a senha `dev` entra como desenvolvedor; qualquer outra, como Carol.

**Conteúdo de `#/dev`** (lista agrupada no padrão iOS)
1. **Estado:** versão do app (`VERSAO_APP`), banco real ou modo demonstração, data/hora do servidor.
2. **Leituras do D1 nesta sessão:** soma do cabeçalho `x-d1-linhas-lidas` por rota desde que o app abriu (em memória, sem gravar nada), ao lado do orçamento de `docs/DESEMPENHO.md`.
3. **Tamanho das tabelas:** `GET /api/dev/tabelas` com `SELECT MAX(id)` de cada tabela (aproximado, lê 1 linha por tabela). **Nunca `COUNT(*)`.**
4. **Ferramentas:** limpar a memória das consultas; atualizar o app (apagar os caches do service worker e recarregar); rever a tela de presente; navegar pelas 43 Palavras do dia.
5. **Erros recentes de JavaScript neste aparelho** (em memória, os últimos 20), para o Felipe mandar ao Claude.

Aceite: testes da API (login dev, 403 da Carol em `/api/dev/*`, sem `DEV_SENHA` não há papel dev, `GET /api/dev/tabelas` ≤ 20 linhas lidas); testes de tela (a Carol não vê a entrada nem abre `#/dev`; o dev vê e abre), claro e escuro.

### ✅ C6 — Cópia de segurança (na área do desenvolvedor) (publicada em 29/11)

Botão "Baixar cópia de segurança" em `#/dev`: um arquivo `app-carol-copia-AAAA-MM-DD.json` com todas as tabelas e a última migração aplicada.

- Exportação **paginada**: `GET /api/dev/copia?tabela=&depois_de=<id>&limite=500` (`WHERE id > ? ORDER BY id LIMIT ?`; no máximo 500 linhas lidas por chamada). O aparelho busca página por página e mostra o progresso.
- Só leitura. **Restaurar não faz parte desta tarefa** (se precisar, o Claude faz à mão).

Aceite: testes da API (conteúdo completo com base sintética de mais de 500 linhas, orçamento por página, 403 para a Carol) e teste de tela do download.

## Aprovadas em 29/11

### ✅ C7 — Migrações do banco real pelo GitHub (publicada em 30/11)

Como o workflow "Homologação D1" da Brigaderia: um workflow manual (`workflow_dispatch`), só no `main`, com ambiente protegido e token D1 limitado à conta, com três modos: **PRE_CHECAGEM** (só leitura: lista migrações aplicadas e pendentes), **APLICAR_PENDENTES** (exige confirmação digitada) e **REGISTRAR_INICIAL** (marca a `0001` como aplicada num banco criado pelo Console, sem rodar SQL). Nenhum secret é criado pelo agente; o guia diz ao Felipe onde cadastrar.

Aceite: workflow validado em D1 local/efêmero no CI; documentação passo a passo em `docs/PUBLICAR.md`.

### ✅ C8 — Importar contatos do celular (publicada em 30/11)

A Carol tem os contatos no iPhone. Na aba Contatos, botão **"Importar contatos"**:

- **Arquivo vCard (.vcf)** — caminho principal no iPhone: no app Contatos, ela cria uma lista (ex.: "Meninas"), toca e segura → **Exportar** → salva em Arquivos, e escolhe o arquivo no app. Ler vários contatos num só arquivo (vCard 3.0 e 4.0, `FN`, `N`, `TEL`, `EMAIL`; ignorar foto e demais campos; acentos em UTF-8 e quoted-printable).
- **Planilha CSV** (Google Contatos, Excel, Numbers), com o mesmo fluxo.
- **"Escolher dos contatos"** (Contact Picker API, `navigator.contacts.select`) **só quando o aparelho oferecer** (detectar o recurso; hoje funciona no Chrome do Android). Sem o recurso, o botão não aparece.
- **Prévia com caixinhas** para escolher quem entra (todas marcadas por padrão), com busca por nome. Telefones normalizados; quem já existe (mesmo telefone) aparece como "já cadastrada" e fica desmarcada.
- Campo para escolher a **comunidade** das importadas (ou nenhuma). `origem = 'importacao'`.
- Gravação **em lotes** numa rota nova (`POST /api/admin/contatos/importar`, até 200 por chamada, com `INSERT` em lote e checagem de repetidos por telefone com índice), dentro do orçamento de `docs/DESEMPENHO.md`. Limite de 2.000 contatos por importação.
- Nenhum contato sai do aparelho antes de ela confirmar.

Aceite: testes da API (lote, repetidos, limite, orçamento de leitura) e testes de tela com um `.vcf` e um `.csv` de exemplo (dados fictícios), claro e escuro.

## Aprovada em 30/11

### ✅ C9 — Parte pública em `/agenda` (inscrição e pagamento) (publicada em 30/11)

Hoje `/agenda/` é uma página "em breve" (`public/agenda/index.html`). A parte pública que existe em `public/app/js/app.js` (atrás de `PARTE_PUBLICA`) passa a viver **separada**, em `/agenda/`, com JS próprio: visitantes não baixam o código da área da Carol.

- Lista dos próximos eventos publicados (todas as áreas), página de cada evento, inscrição (nome + WhatsApp) e pagamento por Pix (copiar chave) ou link do Hotmart, como já faz `mostrarPagamento`. O app **não processa pagamento**; a Carol marca quem pagou.
- **Proteção:** Cloudflare Turnstile no formulário (validado no servidor, segredo `TURNSTILE_SEGREDO`; sem o segredo, a inscrição pública fica desligada) e limite de inscrições por IP/telefone em janela de tempo.
- **LGPD:** caixa "Li e concordo com a política de privacidade" obrigatória e página `/privacidade/` (texto curto: dados coletados, finalidade, contato para remoção).
- Visual do `public/site.css` (mesma identidade da landing), claro e escuro. Orçamento de leitura de `docs/DESEMPENHO.md` (lista pública com janela de datas e cache HTTP curto).
- `PARTE_PUBLICA` do app pode ser removida depois que a `/agenda/` cobrir tudo.

Aceite: testes da API (inscrição com e sem Turnstile válido, limite, vagas, evento não publicado = 404) e testes de tela da agenda, do evento e da inscrição, claro e escuro. **Ligar em produção é decisão do Felipe.**

## Aprovadas em 30/11 (2)

### C10 — Calendário com anotações

Um calendário do mês para a Carol, no estilo do app Calendário do iPhone, com anotações por dia.

- **Onde:** na tela das áreas (`painelAreas`), um botão "Calendário" junto de "Locais dos eventos", abrindo `#/admin/calendario` (fora do filtro de área: mostra tudo).
- **Mês:** grade de 7 colunas (domingo a sábado), setas para mês anterior e seguinte, hoje destacado. Cada dia mostra **pontinhos** com a cor de cada área que tem algo nele: eventos (rosé, dourado, terracota), encontros da **Mulheres de Propósito** (roxo: os gerados por `proximosEncontros` e os salvos) e anotações (cinza ou a cor de destaque).
- **Dia selecionado:** lista do que há no dia (eventos levam para **Detalhes**, encontro de segunda leva para `#/admin/proposito/AAAA-MM-DD`) e botão **"+ Anotação"**: título (obrigatório), hora (opcional), texto (opcional) e **lembrete** (`nenhum`, `na hora`, `1 hora antes`, `1 dia antes`, guardado em minutos: `null`, 0, 60, 1440). Tocar numa anotação abre para editar ou apagar.
- **Banco:** migração nova `0002_anotacoes.sql` (o Claude incorpora à `0001` se o banco real ainda não existir): tabela `anotacoes (id, data, hora, titulo, texto, lembrete_minutos, criado_em)` e índice em `data`. Rotas: CRUD genérico de `anotacoes` com **GET só por janela** (`?desde=&ate=`, obrigatório, no máximo 62 dias).
- **Leitura:** um mês = eventos da janela (`admin/eventos?desde=&ate=`, já existe) + anotações da janela. Orçamento: anotações do mês ≤ 200 linhas lidas (acrescentar em `tests/api-orcamento.test.js` e `docs/DESEMPENHO.md`).
- **Modo demonstração:** algumas anotações de exemplo marcadas "(exemplo)".

Aceite: testes da API (janela obrigatória, CRUD, orçamento) e de tela (navegar meses, pontinhos, criar/editar/apagar anotação, abrir evento a partir do dia), claro e escuro, no iPhone.

### C11 — Notificações no iPhone (Web Push)

Notificações do app instalado para compromissos e proximidade de eventos. **Desligado por padrão; ligar é decisão do Felipe.**

- **Referência:** o app da Brigaderia (repositório público `felipeirineu/brigaderia-amor-zeloso`) já tem Web Push com VAPID e agendador (`worker/push-*`, `worker/push-scheduler.ts`, `docs/FASE_R6_LEMBRETES.md`, workflow "Ativar lembretes (manual)"). Adapte a ideia; não copie sem entender.
- **No app:** em `#/admin` (tela das áreas) ou na área do desenvolvedor, um botão "Ativar notificações" que só aparece quando o aparelho suporta (`'PushManager' in window` e app instalado: `display-mode: standalone`). No iPhone, explicar que é preciso **instalar na tela inicial** (iOS 16.4+). O pedido de permissão só acontece no toque. Botão para desativar.
- **Banco:** migração nova com `push_inscricoes` (endpoint único, chaves, papel, criado_em) e `notificacoes_enviadas` (chave única por aviso, para nunca repetir). Rotas `POST/DELETE /api/admin/push`.
- **Agendador:** Pages Functions não têm cron, então um **Worker separado** em `agendador/` (com `wrangler.toml` próprio, mesmo D1, Cron Trigger a cada 15 min) escolhe e envia os avisos. Publicação por **workflow manual** no GitHub (como a C7), com segredos `VAPID_PUBLICA`/`VAPID_PRIVADA` cadastrados pelo Felipe. Nenhum segredo ou deploy feito pelo agente.
- **Avisos (fuso America/Sao_Paulo):**
  1. Evento (Mais perto de Deus, Prósperas, Conexão): no dia anterior às 9h e 2 horas antes.
  2. Anotação com lembrete (C10): no horário pedido.
  3. Mulheres de Propósito: na segunda às 18h, "Hoje às 20h tem encontro. Envie o lembrete no WhatsApp", abrindo a tela do encontro.
- **Cota:** cada rodada lê só a janela das próximas horas com índice; `notificacoes_enviadas` garante que nada se repete; orçamento por rodada (≤ 300 linhas) com teste. 96 rodadas por dia ficam dentro do plano gratuito.
- **Visual e textos:** curtos, em português, sem emojis no título.

Aceite: testes da cifragem do payload, da escolha dos avisos com relógio fixo (incluindo virada de dia e horário de verão inexistente), da idempotência e do orçamento; teste de tela do botão (aparece só quando suportado); guia passo a passo em `docs/PUBLICAR.md` para o Felipe gerar as chaves e publicar o agendador.

## Aprovada em 30/11 (3)

### ✅ C12 — Área da participante: "Minha inscrição" (publicada em 01/12, PR #16)

Para quem se inscreve pela agenda pública (C9). **Só funciona com a agenda ligada; nada muda para a Carol se ela estiver desligada.**

- **Link pessoal, sem senha:** ao se inscrever, a participante recebe um link `/agenda/minha/?t=<token>` (token aleatório de 128 bits; no banco, só o **hash**). O link fica guardado no aparelho (`localStorage`) e a página "Minhas inscrições" lista as inscrições daquele aparelho. Em **Detalhes** do evento, a Carol tem, para cada inscrita, "Enviar link da inscrição" (conversa no WhatsApp com o link pré-preenchido, pelo `linkZap`, que usa `api.whatsapp.com/send`; nunca `wa.me`, que troca emojis por "?") e **"Desativar link"**.
- **Página da inscrição:** nome do evento, data, hora, local (com mapa), situação do pagamento (pendente/confirmado; Pix/Hotmart de novo se pendente). **Nunca mostra o telefone.** Mostra o primeiro nome da participante.
- **Fotos "como vai ser" e "como foi":** até 2 de cada por evento. **Antes** do evento aparecem as de "como vai ser"; **depois**, as de "como foi". Tocar leva ao **link do post** no Instagram (campo do evento) ou, sem ele, ao perfil `@maispertodedeus.mulheres`.
  - A Carol envia as fotos em **Detalhes** do evento; o aparelho reduz para ~1080 px em JPEG (~150 KB) antes de enviar.
  - **Guardadas no D1** (decisão do Felipe, 30/11): tabela `evento_fotos (id, evento_id, momento 'antes'|'depois', ordem, tipo, dados BLOB, criado_em)`, no máximo 2 por momento, ~300 KB por foto no servidor.
  - Servidas em `/api/public/fotos/<id>` com `Cache-Control: public, max-age=31536000, immutable` (id muda se a foto mudar), para quase não ler o D1.
- **Agenda dos próximos encontros** no fim da página (reaproveitar a lista da C9).
- **Notificações para a participante** (usa a estrutura da C11): convite "Instale na tela inicial para receber lembretes" (no iPhone só funciona instalado, iOS 16.4+; no Android funciona no Chrome). Avisos: no dia anterior às 9h, 2 horas antes e, no dia seguinte ao evento, "Veja como foi" (abre a página da inscrição), **só se houver fotos de "como foi"**. Inscrição de push ligada ao token (apagar o link apaga o push). PWA própria para `/agenda/` (manifest e service worker com escopo `/agenda/`), separada do `/app/`.
- **LGPD:** atualizar `/privacidade/` (link pessoal, fotos do evento, notificações e como desativar).
- **Banco:** migração nova (tokens com hash, `evento_fotos`, campo `link_instagram` em `eventos`, push das participantes). Orçamento de leitura de `docs/DESEMPENHO.md` para todas as rotas novas.

Aceite: testes da API (token válido/inválido/desativado, nada de telefone na resposta, fotos com limite e cache, orçamento), de tela (inscrever → link → página antes e depois do evento, fotos levando ao Instagram, agenda no fim), claro e escuro, iPhone e Android.


### C13 — Rascunho automático dos formulários (publicada em 30/11)

Aprovada pelo Felipe em 30/11. Hoje, se a Carol fechar uma janela (X, toque fora, voltar) ou sair do app no meio de um formulário, perde o que preencheu.

- **Onde:** todos os formulários que abrem em folha e criam ou editam algo: evento, anotação, contato, local, lançamento, inscrição manual. Botões de confirmação ("Sim, apagar") e o login ficam de fora.
- **Como:** enquanto ela digita (evento `input`, com espera de ~400 ms), guardar os campos no `localStorage` com a chave `carol-rascunho:<formulário>:<id ou "novo">`. Nada vai para o servidor (não gasta cota). Se o `localStorage` falhar (modo privado), o app segue normal, sem rascunho.
- **Ao reabrir o mesmo formulário com rascunho:** aviso discreto no topo da folha: "Você tinha um rascunho de <há quanto tempo>. **Continuar** · **Descartar**". Continuar preenche os campos; Descartar apaga.
- **Apaga o rascunho:** ao salvar com sucesso, ao descartar e depois de 7 dias.
- **Fechar com coisa preenchida:** fecha normalmente (sem pergunta) e o rascunho fica guardado; um toast curto avisa "Rascunho guardado".
- **Não guardar:** senhas, arquivos (fotos, importação de contatos) e campos ocultos.
- Funções genéricas (`ligarRascunho(form, chave)`), sem copiar código em cada tela.

Aceite: testes de tela para evento novo (preencher → fechar pelo X → reabrir → Continuar restaura; Descartar limpa; salvar apaga o rascunho), anotação editada (rascunho por id) e recarregar a página no meio do preenchimento; claro e escuro, iPhone e Android.

### C12b — Correções da C12 apontadas na revisão (publicada em 02/12)

As duas só têm efeito com a agenda e as notificações ligadas. Apontadas pela revisão automática do PR #16.

1. **Lembretes com muitos eventos no mesmo dia** (`agendador/participantes.js`): as fases `vespera` e `depois` selecionam até `MAX_EVENTOS_POR_FASE` (6) eventos do dia com `LIMIT`, sem excluir os que já não têm assinaturas pendentes. Com mais de 6 eventos publicados na mesma data, as rodadas pegam sempre os mesmos 6 e os demais nunca recebem o aviso. Corrigir escolhendo só eventos com assinatura pendente na fase (por exemplo, `EXISTS` no índice parcial `idx_push_part_<fase>`), dentro do orçamento de leitura do `docs/DESEMPENHO.md`. Teste no `tests/push.test.js` com 7 ou mais eventos no mesmo dia.
2. **Cópia de segurança sem as tabelas novas** (`copiaSeguranca()` em `functions/api/[[route]].js`): ela só lista as tabelas de `CAMPOS`, então `evento_fotos`, `inscricao_links` e `push_participantes` ficam de fora. Incluir com paginação (fotos em lotes pequenos, BLOB em base64) e tratar a chave `inscricao_id` de `inscricao_links`, que não se chama `id`. Avaliar se `push_participantes` deve entrar (são assinaturas renováveis; se ficar de fora, documentar o motivo). Teste na API.

### C14 — Agenda pública mais convidativa (publicada em 02/12; só tem efeito com a agenda ligada)

Aprovada pelo Felipe em 30/11, a partir de uma revisão de design da landing e da agenda. **Não muda nada enquanto a agenda estiver desligada** (`AGENDA_PUBLICA=false`). Visual no padrão do site (`public/site.css`), claro e escuro, alvos de toque de 44 px.

1. **Lista da agenda** (`/agenda/`): o cartão inteiro é tocável (não só o título sublinhado). **Data e valor em destaque**, acima do título; local e hora em linha secundária.
2. **Página do evento:** reunir **data, hora, local e valor numa linha** logo abaixo do título (hoje o valor fica no fim e o local se mistura à descrição).
3. **Vagas restantes** na página do evento, se houver limite de vagas: "Restam 5 vagas" / "Vagas esgotadas" (com inscrição desabilitada). Contagem no servidor com índice, dentro do orçamento de `docs/DESEMPENHO.md`; nada de baixar a lista de inscritas.
4. **Antes de enviar a inscrição**, explicar o que acontece depois: "A Carol confirma sua vaga depois do pagamento" (eventos pagos) ou "Sua vaga fica reservada" (gratuitos).
5. **Landing:** cada cartão de projeto com encontros (Mais perto de Deus, Prósperas, Conexão) leva à agenda filtrada por comunidade (`/agenda/?comunidade=...`). Mulheres de Propósito leva à explicação do encontro online; Consultoria continua "Em breve" e sem link. Com a agenda desligada, os cartões continuam só informativos.

Decisões para a Carol (deixar fácil de trocar em configuração): a ordem dos projetos na landing e se o valor aparece na lista pública ou só na página do evento (padrão: aparece nos dois).

Aceite: testes de tela da lista (cartão inteiro tocável, data e valor em destaque), da página do evento (linha de dados, vagas restantes e esgotadas), da mensagem antes de enviar e dos links dos cartões da landing (com a agenda ligada e desligada); claro e escuro, iPhone e Android; orçamento de leitura das rotas tocadas.

### C15 — Restante da revisão do Codex (03/12)

O Claude já corrigiu: valor "1.200,00" (app e API), cancelamento atômico, produção sem modo demonstração, lembrete de 2 h com pendentes antes do limite, fotos com cache de 1 dia, service worker só com respostas boas e **limite de 10 senhas erradas por IP por hora** no login (`agenda_limites`, chave HMAC). Falta:

1. **Inscrição idempotente:** gerar um identificador por envio no formulário da agenda e reaproveitar o resultado numa nova tentativa do mesmo envio (sem impedir inscrever outra pessoa com o mesmo telefone). Migração nova `0004_...` se precisar de coluna/índice; o Felipe aplica pelo workflow. Teste na API simulando a resposta perdida.
2. **Resumo no painel inicial:** a tela das áreas baixa a lista completa de interessadas só para mostrar a quantidade. Trocar por contagem no servidor (com índice), deixando nomes e telefones só na lista. Orçamento de `docs/DESEMPENHO.md`.
3. **Minhas inscrições mais rápida:** carregar em lotes pequenos e **mostrar cada cartão assim que chega** (sem esperar as 20), e carregar o próximo lote ao chegar ao fim da lista (rolagem). **Sem botão "Ver mais"** (decisão do Felipe em 02/12). Até 100 links guardados.
4. **Sair de todos os aparelhos:** na área do desenvolvedor, um botão que invalida as sessões emitidas antes de agora (ex.: data de corte guardada no D1 e conferida em `papelDaSessao`), para o caso de celular perdido, sem precisar trocar o `TOKEN_SEGREDO`. Documentar em `docs/PUBLICAR.md`.
5. **Dependências de desenvolvimento:** atualizar a cadeia Wrangler/Miniflare para uma versão que use `ws` corrigido; validar migrações locais, testes da API e do push.

Aceite: testes da API e de tela para cada item, claro e escuro, iPhone e Android; nada muda para a Carol além de ficar mais rápido e seguro.

## Aprovada em 05/12

### C16 — Aniversários das inscritas (depois da entrega de 05/12)

Pedido do Felipe: a Carol guarda o aniversário das mulheres, vê no calendário e recebe um lembrete para mandar parabéns. Decisões do Felipe: **só dia e mês** (sem ano, menos dado pessoal); a data vem da Carol (contato), da importação de contatos e de um campo **opcional** na inscrição da agenda.

1. **Banco:** migração nova `0006_aniversarios.sql` com `contatos.aniversario TEXT` no formato `MM-DD` (`CHECK` de formato) e índice em `aniversario`. Nunca alterar migração aplicada. O Felipe aplica pelo workflow "Migrações D1" **antes** de o código ir para o `main` (o Claude coordena).
2. **Contato (app):** campo "Aniversário" (dia e mês, dois selects ou um campo `dd/mm`) no formulário do contato; validação no servidor (`MM-DD` existente, aceitando 02-29). Mostrar "Aniversário: 12 de março" no contato.
3. **Importação:** ler `BDAY` do vCard (com ou sem ano, `--MMDD` do iPhone) e a coluna de aniversário do CSV do Google; guardar só mês e dia.
4. **Inscrição pública:** campo opcional "Dia do seu aniversário (opcional)" no formulário da agenda, com a finalidade dita no próprio campo ("para a Carol lembrar de você"). Grava no contato só se ele ainda não tiver data. Atualizar `/privacidade/`.
5. **Calendário e painel:** aniversários do mês no Calendário (tipo próprio na legenda, ícone de `ICONES`, sem emoji) e "Aniversariantes" no "Esta semana" da tela inicial. Consulta por intervalo de `MM-DD` com o índice (atenção à virada de ano em dezembro), dentro do orçamento de `docs/DESEMPENHO.md`.
6. **Parabéns:** em cada aniversariante, botão "Mandar parabéns" com `linkZap(telefone, texto)` e mensagem pronta e editável (exemplo: "Feliz aniversário, {primeiro nome}! Que Deus abençoe seu novo ano de vida. Com carinho, Carol"). Envio só pela Carol; nada automático.
7. **Notificação:** o agendador avisa a Carol às 8h (São Paulo) "Hoje é aniversário de Fulana" (ou "de 3 pessoas"), abrindo a lista do dia; chave em `notificacoes_enviadas` por dia. Sem dados da aniversariante além do primeiro nome no texto do push.
8. **Cópia de segurança e demonstração:** incluir a coluna nova na cópia; dados de exemplo só em `demo.js`, marcados "(exemplo)".

Aceite: testes da API (validação, importação vCard/CSV, consulta com virada de ano, orçamento de leitura), teste do agendador (aviso das 8h uma vez por dia) e de tela (contato, calendário, Esta semana, parabéns), claro e escuro, iPhone e Android. Nada muda para quem não tem aniversário cadastrado.

