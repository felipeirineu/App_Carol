# Instruções permanentes para o Codex (GPT)

Você está desenvolvendo o PWA **Caroline Vessani** (área de gestão da Carol). Leia `README.md` e `docs/colaboracao/` antes de alterar o código.

1. Trabalhe só na tarefa marcada como **VEZ: CODEX** em `docs/colaboracao/FILA.md`. Não adiante tarefas da fila.
2. Primeiro planeje: arquivos atingidos e critérios de aceite, registrados em `docs/colaboracao/CODEX_PARA_CLAUDE.md`. Depois codifique e rode os testes.
3. Português do Brasil na interface e nos comentários; inglês só em identificadores técnicos quando fizer sentido.
4. Nunca invente dados reais: nomes, telefones, valores, chaves Pix, links de Hotmart ou de reunião. Dados de exemplo ficam só em `public/js/demo.js` e são marcados "(exemplo)".
5. Visual no padrão do iOS (a Carol usa iPhone): use os tokens de `public/css/app.css` e os ícones SVG de `ICONES` em `public/js/app.js`. Sem emojis em botões e abas. Teste no modo claro e no escuro.
6. Sem dados sensíveis em git, logs ou código. Toda rota `/api/admin/*` exige login validado no servidor.
7. WhatsApp: só links `wa.me` com texto pré-preenchido, enviados pela Carol. Nada de envio automático.
8. A parte pública (`PARTE_PUBLICA`) fica **desligada** até o Felipe autorizar.
9. Mudanças no banco: crie um arquivo novo em `database/migrations/` (nunca altere uma migração já aplicada). Não aplique nada no banco real.
10. Ao terminar, abra um pull request para o `main` e escreva o relatório (**Produzido / Testes executados / Limitações / Pendências**) na descrição do PR e em `CODEX_PARA_CLAUDE.md`. Não diga que rodou testes que não rodou.
