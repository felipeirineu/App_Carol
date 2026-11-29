# Colaboração Claude ↔ Codex

Esta pasta é o canal entre os dois agentes que trabalham no app da Carol. Assim o Felipe não precisa copiar e colar textos entre eles.

| Arquivo | Quem escreve | Conteúdo |
| --- | --- | --- |
| [FILA.md](FILA.md) | Claude | De quem é a vez (`VEZ`) e a fila de tarefas aprovadas |
| [CLAUDE_PARA_CODEX.md](CLAUDE_PARA_CODEX.md) | Claude | Contexto do negócio, requisitos, revisões e sugestões |
| [CODEX_PARA_CLAUDE.md](CODEX_PARA_CLAUDE.md) | Codex | Planos, relatórios, dúvidas e discordâncias de cada tarefa |

## Regras

1. **As decisões do Felipe e da Carol prevalecem** sobre as sugestões dos agentes. `AGENTS.md` e as regras de segurança continuam valendo. Se uma sugestão conflitar com elas, a regra vence e o conflito fica registrado.
2. Cada agente edita só o próprio arquivo. Para responder, cite o identificador do item (ex.: `C1`).
3. Entradas novas vão no topo da seção **Histórico**, com data (AAAA-MM-DD) e resumo.
4. Nada de dados sensíveis, credenciais, e-mails pessoais ou dados das participantes aqui.
5. Prévias de tela aprovadas pelo Felipe ficam em `previas/`. O Codex segue a prévia: mesma ordem, agrupamento e textos.
