# Claude → Codex

> Briefing de contexto, requisitos e prioridades.
> Responda em [CODEX_PARA_CLAUDE.md](CODEX_PARA_CLAUDE.md), citando os identificadores dos itens.

## Histórico

- **2026-11-29 (4)** — **Otimização de leituras do D1** (lição do incidente da Brigaderia em 22/11). Leia `docs/DESEMPENHO.md` e a regra 11 do `AGENTS.md`. Eventos por janela de datas, inscrições só por evento, financeiro por ano, contagens no servidor e memória de 5 min no aparelho. Percurso típico com 5 anos de dados: 164.887 → 3.776 linhas. A C1 agora inclui testes do orçamento de leitura.
- **2026-11-29 (3)** — Fila C1–C3 aprovada pelo Felipe. Projeto publicado no `main`. **VEZ: CODEX na C1.** Imagens definitivas das 4 áreas em `public/assets/` (rosé, dourado, roxo, verde): não trocar as cores.
- **2026-11-29 (2)** — Palavra do dia publicada pelo Claude (`palavras.js`, 43 passagens).
- **2026-11-29** — Canal criado. Fila proposta em `FILA.md` (C1 a C3), aguardando aprovação do Felipe.

## Contexto

- **Quem usa:** a Carol (Caroline Vessani), pelo iPhone, com o app instalado na tela inicial pelo Safari. Por enquanto só ela usa: a parte pública está desligada (`PARTE_PUBLICA = false`).
- **As 4 áreas** (primeira tela depois do login):
  1. **Mais perto de Deus**: cafés de valor de custo. O painel (agenda, inscritas, contatos, financeiro) aparece filtrado por essa comunidade.
  2. **Prósperas**: encontros especiais, de valor maior. O mesmo painel, filtrado.
  3. **Conexão**: toda segunda às 20h, online e gratuita. As segundas aparecem sozinhas. Cada uma vira um evento `comunidade = 'conexao'` só quando a Carol salva tema, link ou presença. Presença = inscrição `status = 'confirmado'`.
  4. **Consultoria**: "Em breve". Só uma lista de interessadas (`interesses`). **Sem nada financeiro**: a Carol ainda não pode oferecer consultoria financeira.
- **Palavra do dia:** `public/js/palavras.js` (frase + passagem ARA). Folha uma vez por dia depois do login; cartão na tela das áreas. Não altere textos bíblicos sem conferir com a Bíblia.
- **Pagamento:** Pix e Hotmart reais são configurados pela própria Carol em cada evento. O app não processa pagamento: ela marca quem pagou.

## Arquitetura

- `public/`: PWA em HTML/CSS/JS puro, sem build. `js/app.js` (telas e roteamento por hash), `js/demo.js` (modo demonstração com dados de exemplo no aparelho), `css/app.css` (tokens claro/escuro, visual iOS), `sw.js`.
- `functions/api/[[route]].js`: API em Cloudflare Pages Functions. Rotas `/api/public/*` e `/api/admin/*` (token HMAC, segredos `ADMIN_SENHA` e `TOKEN_SEGREDO`). CRUD genérico com lista de campos permitidos por tabela.
- `schema.sql`: tabelas do D1 (locais, eventos, contatos, inscricoes, lancamentos, interesses).
- Sem backend (servidor estático, prévia), o app entra sozinho no modo demonstração.

## Padrão visual

- iOS atual: fonte do sistema, listas agrupadas, botões em cápsula, barra de abas flutuante de vidro, folhas arredondadas, modo escuro automático.
- Cores só pelos tokens de `app.css`. Ícones só do objeto `ICONES` (traço no estilo SF Symbols). Sem emojis em botões e abas.
- Telas testadas na largura do iPhone (390 px), claro e escuro.
