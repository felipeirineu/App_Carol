# Desempenho e cota do Cloudflare

## Por que isto existe

No app da Brigaderia, em 22/11/2026, o D1 passou de **5 milhões de linhas lidas no dia** (limite do plano gratuito) e
bloqueou as leituras até 00:00 UTC, derrubando o login. A causa foram verificações de estrutura do banco em toda
requisição: só abrir a sessão lia cerca de 7 mil linhas. Este app nasce com as regras abaixo para isso não se repetir.

## Regras

1. **Nada de consultar a estrutura do banco em tempo de execução** (`sqlite_schema`, `sqlite_master`, `pragma_*`).
   A estrutura muda só por migração.
2. **Nunca baixar uma tabela que cresce para sempre.** Inscrições só por evento (`?evento_id=`); eventos por janela de
   datas (padrão: últimos 60 dias em diante; `?desde=&ate=`); financeiro e lançamentos por ano (`?ano=`).
3. **Contagens vêm prontas do servidor** (`inscritas`, `pendentes`, `pagas` em cada evento), com índice.
   Não contar no aparelho baixando linhas.
4. **Toda consulta com `WHERE`/`ORDER BY` tem índice** (veja `database/migrations/0001_inicial.sql`). `COUNT(*)` da tabela inteira lê a tabela inteira.
5. **Memória no aparelho:** `api()` guarda as respostas GET por 5 minutos e limpa tudo em qualquer alteração.
   Trocar de aba não volta ao banco.
6. **Arquivos estáticos não passam pela API:** `public/_routes.json` limita as Functions a `/api/*`.
7. Toda resposta da API traz o cabeçalho **`x-d1-linhas-lidas`**. Use-o nos testes e para investigar.

## Orçamento por chamada

Medido em D1 local com dados de **5 anos de uso** (300 eventos, incluindo 260 segundas da comunidade Mulheres de Propósito, 1.500 contatos,
6.100 inscrições/presenças, 400 lançamentos e 100 interessadas), em 29/11/2026:

| Chamada | Linhas lidas | Orçamento |
| --- | ---: | ---: |
| `GET admin/eventos` (janela padrão) | 447 | 1.000 |
| `GET admin/eventos/:id` | 16 a 165 (cresce com as inscrições do evento) | 500 |
| `GET admin/inscricoes?evento_id=` | 161 | 500 |
| `GET admin/contatos` | 1.500 (= nº de contatos) | 1 por contato |
| `GET admin/interesses` | 101 | 1 por interessada + sessão |
| `GET admin/interesses/total` | 2 | 2 |
| `GET admin/resumo?ano=` | 1.352 | 3.000 |
| `GET admin/lancamentos?ano=` | 400 (ano com 400 lançamentos) | 1 por lançamento do ano |
| `GET admin/lancamentos?evento_id=` | 27 | 200 |
| `GET admin/evento_tarefas?evento_id=` | ≈ 1 por item do evento | 50 |

A sessão assinada custa uma consulta pela chave primária de `painel_estado` por requisição autenticada.
As rotas de diagnóstico `GET dev/estado` e `GET dev/tabelas` têm orçamentos de 1 e 20 linhas, respectivamente.
O total exibido no início usa outra chave primária da mesma tabela. A migração 0004 inicializa o total
uma vez. Inserções e exclusões de interessadas atualizam o contador na mesma transação.

A cópia de segurança é restrita ao desenvolvedor. `GET dev/copia` lê até 2 linhas do histórico, além da leitura da sessão, para
identificar a última migração e verificar se a área da participante está registrada. Cada página de
`GET dev/copia?tabela=&depois_de=&limite=500` lê até 500 linhas pela chave primária, além da leitura da sessão. Links pessoais
usam `inscricao_id` como cursor e exportam apenas o hash. Fotos são exportadas em `dados` em base64,
até 3 por página (cerca de 1,2 MB com fotos no tamanho máximo). As assinaturas Web Push ficam fora
da cópia porque contêm material de entrega e podem ser refeitas no aparelho.

A importação usa `POST admin/contatos/importar`, com até 200 contatos por chamada e orçamento de
410 linhas lidas. A prévia usa os contatos já carregados na tela. Cada gravação usa uma instrução
atômica com consulta pelo índice de telefone normalizado e proteção contra reenvio.

A agenda pública lista até 100 eventos publicados nos próximos 90 dias, com o nome do local.
Usa `idx_eventos_agenda_publica` na lista geral e `idx_eventos_agenda_comunidade` na lista filtrada.
O orçamento é de 210 linhas (eventos e locais), com cache HTTP de 60 segundos. O detalhe busca
pelo slug único com orçamento de 10 linhas, acrescido de até uma leitura por vaga ocupada
quando há limite. A contagem usa as duas faixas de status do índice `idx_inscricoes_evento` e
para ao atingir a capacidade. Eventos passados e eventos sem limite não consultam inscrições.
Na inscrição, a validação ocorre antes do acesso
ao D1, exceto pelo binding já configurado. O orçamento de escrita é de até 110 linhas mais duas
leituras indexadas das inscrições do próprio evento para conferir vagas. Os contadores de tentativas
são consultados por chave, com remoção limitada a 20 entradas antigas por inscrição autorizada. Uma repetição confirmada consulta a inscrição pelo índice único de envio e reaproveita a vaga existente.

O Calendário carrega eventos e anotações pela janela do mês, independente da área selecionada.
`GET admin/anotacoes?desde=&ate=` exige os dois limites e aceita até 62 dias. O índice por data
restringe a leitura à janela. O orçamento no teste com cinco anos de anotações sintéticas é de
200 linhas para um mês.

## Percurso completo

Login → área → agenda → inscritas → contatos → financeiro → agenda → áreas → Mulheres de Propósito → dia do encontro → Consultoria:

| Versão | Linhas lidas |
| --- | ---: |
| Antes (29/11, tabelas inteiras a cada tela) | 164.887 |
| Depois (janelas, contagens no servidor, memória) | **3.776** |

Com 30 percursos por dia, o app usa cerca de 113 mil linhas, ou seja, uns **2% da cota diária**.
Antes seriam cerca de 4,9 milhões, praticamente a cota inteira.

**Uma mudança que aumente bastante esses números precisa de justificativa no relatório da tarefa.**

## Agendador de notificações

A cada 15 minutos, o Worker busca apenas horários da janela de São Paulo, usando
índices parciais para eventos e anotações. A consulta devolve até 12 candidatos
por tipo. A rodada reserva até 8 avisos para até 4 aparelhos, em uma escrita
atômica, antes de enviar. Um erro de rede após a reserva não é reenviado.
O teto de 300 linhas por rodada corresponde a 28.800 linhas em 96 rodadas por
dia. `npm run test:push` mede as linhas do D1 local com cinco anos de histórico,
quatro aparelhos e disputas pela chave única.

## Área da participante

Cada consulta ao link pessoal faz uma busca pelo hash único, consulta a inscrição e o evento por
chave primária e lê até duas fotos pelo índice de evento/fase. A resposta privada usa `no-store`.
A lista do aparelho carrega até dez links por vez. O arquivo da foto é consultado pelo ID e enviado
como JPEG com um ano de cache imutável. Substituir a foto cria um ID novo.

| Operação | Orçamento em linhas D1 |
| --- | ---: |
| Consultar inscrição pelo link | 15 |
| Ver um arquivo de foto | 5 |
| Listar os espaços de fotos do evento | 10 |
| Enviar, substituir ou remover uma foto | 20 |
| Gerar ou revogar um link | 25 |
| Inscrever ou desativar um aparelho de uma participante | 25 |
| Rodada do agendador da participante | 300 |

A rodada da participante roda um minuto depois da rodada do painel, a cada 15 minutos. Ela usa
índices parciais por fase e marca as inscrições no D1 antes da entrega. Envia até 16 avisos em
uma rodada, consulta até seis eventos por fase e tem uma janela de até uma hora para as próximas
levas. Na véspera e no dia seguinte, a rodada aplica o limite aos eventos com assinaturas
pendentes na fase. No dia seguinte, também exige fotos. As duas seleções usam os índices
parciais das assinaturas. Uma recusa ou falha de rede após a marcação consome aquela tentativa.
