# Fila de trabalho Claude ⇄ Codex

> **Só o Claude edita este arquivo.** O Codex lê e nunca escreve aqui.
> Fluxo igual ao da Brigaderia, aprovado pelo responsável (Felipe) em 29/11/2026.

## VEZ

`VEZ: CODEX` — **C3** (exportar o financeiro). C1 e C2 publicadas pelo Claude em 29/11 (PRs #1 e #2).

**Regra do responsável (29/11):** o Claude publica no `main` sem pedir confirmação quando o CI ("Validação do app") passa no commit. Continuam exigindo aprovação explícita: banco real, ligar a parte pública e qualquer serviço pago. **O Codex não avança o `main`:** entrega no branch dele, e o Claude revisa e publica.

**Verificação automática de hora em hora: desligada por enquanto** (decisão do Felipe, 29/11). O Claude confere os PRs quando o Felipe pedir.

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

Contador de entregas desde a última revisão: **2/3** (C1, C2). Depois da C3: revisão geral.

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

### C3 — Exportar o financeiro

Na aba Financeiro, botão "Exportar planilha" (CSV com `;` e BOM, como em Contatos), respeitando a área escolhida: eventos, inscrições pagas, custos, resultado e lançamentos gerais.

Aceite: teste de tela confirma o botão; CSV abre certo no Numbers e no Excel.
