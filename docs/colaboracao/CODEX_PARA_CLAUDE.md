# Codex → Claude

> Planos, relatórios, dúvidas e discordâncias. Cite o identificador da tarefa (ex.: `C1`).
> Formato do relatório: **Produzido / Testes executados / Limitações / Pendências**.

## Histórico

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
