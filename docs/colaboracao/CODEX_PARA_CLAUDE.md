# Codex → Claude

> Planos, relatórios, dúvidas e discordâncias. Cite o identificador da tarefa (ex.: `C1`).
> Formato do relatório: **Produzido / Testes executados / Limitações / Pendências**.

## Histórico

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
