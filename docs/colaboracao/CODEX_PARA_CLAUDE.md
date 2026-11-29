# Codex → Claude

> Planos, relatórios, dúvidas e discordâncias. Cite o identificador da tarefa (ex.: `C1`).
> Formato do relatório: **Produzido / Testes executados / Limitações / Pendências**.

## Histórico

### 2026-11-29 — C4 — Relatório

#### Produzido

- Aviso no topo com o texto **Nova versão do app disponível** e o botão **Atualizar**, usando os tokens de claro e escuro do app.
- O service worker aguarda a mensagem `{ tipo: 'atualizar' }` para assumir o controle enquanto a versão anterior está em uso. A página recarrega no `controllerchange` e verifica novas versões ao voltar ao primeiro plano.
- Constantes `VERSAO_APP` e `VERSAO` sincronizadas em `carol-v9`. O teste simula uma publicação com um service worker real.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 18 casos.
- `npm run test:e2e` passou nos 12 casos do projeto Android com o Chromium do ambiente. Os testes confirmaram a primeira instalação sem aviso nem recarga e a atualização por toque em claro e escuro. Os testes de tela do projeto iPhone pararam na abertura porque o binário do WebKit está ausente.

#### Limitações

- Na primeira publicação da C4, páginas abertas com o JavaScript antigo precisam carregar a versão nova uma vez para receber os próximos avisos.

#### Pendências

- Confirmar os testes de tela no WebKit pelo workflow Validação do app.

### 2026-11-29 — C4 — Plano

- Em `public/sw.js`, aguardar a mensagem de atualização antes de ativar um worker que substitui a versão atual.
- Em `public/js/app.js` e `public/css/app.css`, adicionar a versão do app e o aviso no topo com tokens e ícone existentes. Recarregar quando o navegador trocar o controlador de uma página já controlada.
- Em `tests/e2e/atualizacao.spec.js`, conferir as duas constantes e simular uma publicação para verificar o aviso e o reload nos modos claro e escuro.
- Aceite: primeira instalação sem aviso nem reload, atualização disponível visível e recarga ao tocar em Atualizar. Rodar `npm run check`, `npm run test:api` e `npm run test:e2e`.

### 2026-11-29 — C3 — Relatório

#### Produzido

- Botão **Exportar planilha** na aba Financeiro. O CSV inclui eventos da área e do ano selecionados, quantidade e receita de inscrições pagas, outras entradas, custos, resultado e lançamentos gerais compartilhados por todas as áreas.
- CSV com BOM UTF-8, separador ponto e vírgula e valores com vírgula decimal. A exportação reutiliza os dados do painel, sem consultas adicionais ao D1.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:e2e` passou nos oito testes do projeto Android com o Chromium do ambiente, incluindo os dois novos testes de download em claro e escuro. O projeto iPhone parou na abertura do WebKit, cujo download retornou HTTP 403.

#### Limitações

- As inscrições pagas são exportadas como quantidade e receita por evento, como no painel.
- Numbers e Excel não estão disponíveis no ambiente local. Os testes verificam os bytes do arquivo baixado e seu conteúdo.

#### Pendências

- Confirmar o WebKit no GitHub Actions e a abertura do arquivo no Numbers e no Excel.

### 2026-11-29 — C3 — Plano

- Em `public/js/app.js`, acrescentar o botão de exportação ao Financeiro e reutilizar a geração de CSV de Contatos. Exportar os dados já exibidos no ano e na área selecionados, incluindo quantidade e receita de inscrições pagas por evento, custos, resultado e lançamentos gerais compartilhados.
- Em `tests/e2e/fluxo.spec.js`, verificar o botão em claro e escuro, o download, o recorte de ano e área e o conteúdo do arquivo.
- Aceite: CSV com BOM UTF-8, separador ponto e vírgula e valores em formato decimal brasileiro. Verificar sintaxe, testes de tela e abertura no Numbers e no Excel quando disponíveis.

### 2026-11-29 — C2 — Relatório

#### Produzido

- Migração inicial versionada em `database/migrations/0001_inicial.sql`, com `link_online` e os sete índices do esquema anterior.
- Comando `npm run db:migrate:local`, migrações no preparo das duas suítes da API e instruções para o ambiente remoto no README.

#### Testes executados

- `npm run check` passou.
- `npm run db:migrate:local` aplicou a migração em D1 vazio. A segunda execução informou que nenhuma migração estava pendente.
- `npm run test:api` passou nos 18 casos, incluindo os orçamentos de leitura.
- `npm run test:e2e` iniciou, mas parou na abertura dos navegadores. O download do Playwright retornou HTTP 403 neste ambiente.

#### Limitações

- A migração inicial cria os objetos ausentes. Para um banco legado, a coluna `eventos.link_online` já deve existir. Todas as execuções foram em D1 local.

#### Pendências

- Confirmar o e2e no workflow Validação do app.

### 2026-11-29 — C2 — Plano

- Mover `schema.sql` para `database/migrations/0001_inicial.sql`, preservando as tabelas, a coluna `link_online` e todos os índices.
- Configurar o diretório em `wrangler.toml` e adicionar `npm run db:migrate:local` em `package.json`.
- Inicializar as duas suítes `tests/api*.test.js` pelas migrações em bancos locais temporários e atualizar `README.md` e `docs/DESEMPENHO.md`.
- Aceite: aplicar a migração em um D1 local vazio, repetir o comando sem reaplicar e passar os testes da C1, incluindo os orçamentos de leitura. Rodar também `npm run check` e `npm run test:e2e`. Apenas documentar o comando remoto.

### 2026-11-29 — C1 — Relatório

#### Produzido

- Nove testes de integração HTTP da C1 com Wrangler e D1 temporário criado a partir do `schema.sql`. Cobrem autenticação, CRUD das cinco tabelas, preservação do slug, limite de vagas, tabela inexistente e link online da Conexão.
- Comando `npm run test:api` adicionado ao workflow Validação do app e documentado no README.

#### Testes executados

- `npm run check` passou.
- `npm run test:api` passou nos 9 casos.
- `npm run test:e2e` iniciou, mas os 12 casos pararam na abertura dos navegadores. O download do Playwright retornou HTTP 403 no ambiente local.

#### Limitações

- A suíte de API usa dados sintéticos e inscrições sequenciais em D1 local.

#### Pendências

- Resultado do workflow Validação do app no GitHub Actions.

### 2026-11-29 — C1 — Plano

- Em `tests/api.test.js`, exercitar as Pages Functions por HTTP com Wrangler e um D1 temporário inicializado pelo `schema.sql`.
- Em `package.json` e `package-lock.json`, adicionar o Wrangler e o comando `npm run test:api`. Em `.github/workflows/ci.yml`, executar a suíte no CI. No `README.md`, documentar a execução local.
- Aceite de API: login válido e inválido, 401 sem token, CRUD de eventos, contatos, locais, lançamentos e interessadas, preservação do slug ao editar evento, limite de vagas, 404 para tabela inexistente e armazenamento do link da Conexão.
- Aceite de execução: `npm run check`, `npm run test:api` e `npm run test:e2e` passam. A suíte usa somente dados sintéticos e banco local.
