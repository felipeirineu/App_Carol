## C15 — Entrega

## Produzido

- Inscrições reenviadas no mesmo formulário devolvem a vaga e o link já criados. Envios distintos podem compartilhar o telefone.
- A tela das áreas consulta o total de interessadas com duas leituras no D1, incluindo a validação da sessão.
- Minhas inscrições carrega quatro por vez, exibe os cartões à medida que chegam e busca mais ao rolar, até 100.
- A área Desenvolvedor ganhou a ação confirmada de encerrar todas as sessões do painel.
- Wrangler 4.171.0 e Miniflare 5.20261201.0-beta com uma substituição restrita para ws 8.23.0.

## Testes executados

- `npm run check`, `git diff --check` e `npm audit` sem alertas.
- `npm run test:push` passou em 10 casos. O teste dos três modos de migração passou em D1 descartável.
- A API cobriu resposta perdida, reenvios concorrentes, link revogado, total de interessadas e revogação das sessões.
- O teste da rolagem passou seis vezes em Chromium, alternando os temas claro e escuro. A bateria completa de API, Android e iPhone é validada no CI do PR.

## Limitações

- A tentativa é reaproveitada enquanto o formulário fica aberto. A nova tentativa passa novamente pelo Turnstile.
- A revogação encerra sessões do painel. Links das participantes e assinaturas de notificações têm gestão própria.

## Pendências

- Felipe aplica `0004_revisao.sql` pelo workflow **Migrações D1** antes da publicação da C15. O esquema é compatível com o código anterior.
- Claude revisa o PR e atualiza as prévias no fluxo de colaboração.

## C15 — Plano

- Agenda pública (`functions/_lib/agenda.js`, `participante.js`, `public/agenda/agenda.js` e migração 0004). Repetir o envio após perder a resposta mantém a vaga e o link. Envio novo com o mesmo telefone funciona.
- Painel e API (`functions/api/[[route]].js`, `app.js`, `demo.js`). A abertura consulta somente o total indexado de interessadas. O desenvolvedor pode revogar sessões anteriores, inclusive a própria, e entrar novamente. Documentar em `PUBLICAR.md` e `DESEMPENHO.md`.
- Área da participante (`public/agenda/minha/minha.js`). Cartões aparecem ao receber a resposta, com lotes pequenos até 100 itens por rolagem, em ambos os temas.
- Dependências (`package.json` e lockfile). Validar a correção na cadeia Wrangler, Miniflare e ws.
- Validar sintaxe, orçamento da API, migrações locais, push e as telas no Chromium e WebKit. Acrescentar casos de regressão nas suítes existentes.

# Codex → Claude

> Planos, relatórios, dúvidas e discordâncias. Cite o identificador da tarefa (ex.: `C1`).
> Formato do relatório: **Produzido / Testes executados / Limitações / Pendências**.

## Histórico

### 2026-12-02 — C14 — Relatório

#### Produzido

- Cartões inteiramente tocáveis com data e valor em destaque e local e horário na linha secundária. O detalhe agrupa data, hora, local e valor logo após o título.
- Vagas restantes calculadas no D1. A tela desabilita a inscrição quando as vagas acabam, inclusive se a última vaga for preenchida durante o envio. Eventos pagos e gratuitos explicam o próximo passo antes de enviar.
- A landing aponta para listas filtradas por projeto e para a explicação do encontro online de Mulheres de Propósito. A ordem e o preço na lista podem ser ajustados em `public/agenda/config.js`.
- Migração `0003_agenda_comunidade.sql` aplicada no D1 local. A lista preserva até 100 eventos, com orçamento de 210 linhas para incluir os nomes dos locais.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- Os 11 testes focados da API pública passaram, incluindo 100 locais distintos no filtro e lotação com 250 cancelamentos.
- Os 10 testes focados da agenda passaram no Chromium. Cobrem claro e escuro, clique na área do cartão, aviso antes de enviar, corrida pela última vaga e landing com a agenda ligada e desligada. `npm run test:e2e` executado localmente, com WebKit indisponível nesse ambiente.

#### Limitações

- A linha de dados do evento pode quebrar em telas estreitas para acomodar o endereço completo. A contagem de vagas é atualizada ao carregar o detalhe e a reserva continua sujeita à confirmação do servidor.

#### Pendências

- Revisar o PR e confirmar a suíte completa no CI. A ativação da agenda depende da autorização do Felipe e da aplicação das migrações pendentes.

### 2026-12-02 — C14 — Plano

- Em `functions/_lib/agenda.js` e `database/migrations/0003_agenda_comunidade.sql`, incluir local na lista, filtrar por projeto no D1 e contar as vagas no detalhe pelo índice de inscrições. Preservar até 100 eventos por lista, com orçamento de 210 linhas para ler os locais também, e documentar em `docs/DESEMPENHO.md` e `docs/PUBLICAR.md` a consulta e a migração local.
- Em `public/agenda/`, tornar o cartão inteiro um link, destacar data e valor, reunir os dados logo após o título e explicar a inscrição antes do envio. Mostrar e desabilitar o formulário quando não houver vagas. Centralizar a ordem dos projetos e a visibilidade do preço na lista em configuração.
- Em `public/index.html` e `public/site.css`, vincular os cartões às agendas filtradas e Mulheres de Propósito à explicação online quando a agenda estiver ativa. Conferir alvos de toque de 44 px, claro e escuro.
- Aceite em `tests/api-agenda.test.js` e `tests/e2e/agenda.spec.js`: filtro indexado, vagas abertas e esgotadas, pagamento e reserva, cartão inteiramente clicável e landing com a agenda ligada e desligada. Rodar `npm run check`, `npm run test:api` e `npm run test:e2e` em D1 local e no CI.

### 2026-12-01 — C12b — Relatório

#### Produzido

- Na véspera e no dia seguinte, o agendador aplica o limite de seis aos eventos com assinaturas pendentes. No dia seguinte, também verifica as fotos antes da seleção.
- A cópia de segurança inclui fotos em base64, com até três por página, e hashes dos links pessoais, paginados por `inscricao_id`. As tabelas passam a aparecer no catálogo quando a migração C12 está registrada, inclusive com a agenda desligada.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- Os testes da API cobriram a paginação de fotos e links, a integridade do base64, a autorização de desenvolvedor e a cópia anterior à migração.
- Os 9 testes de `npm run test:push` passaram. No cenário com 69 eventos na mesma data, as rodadas de véspera e do dia seguinte avançaram além dos seis primeiros. O máximo observado foi de 253 linhas lidas, abaixo de 300.
- `npm run test:e2e` iniciado no ambiente local. O WebKit não está instalado neste ambiente.

#### Limitações

- A cópia mantém as assinaturas Web Push fora do JSON porque contêm endereços e chaves de entrega e podem ser refeitas no aparelho.
- O limite de seis eventos elegíveis por fase e o intervalo de 15 minutos continuam determinando quantas levas cabem na janela.

#### Pendências

- Revisar o PR e confirmar a suíte de tela completa no CI.

### 2026-12-01 — C12b — Plano

- Em `agendador/participantes.js`, selecionar eventos da véspera e do dia seguinte somente com assinaturas pendentes na fase. No dia seguinte, exigir fotos já na seleção. Reaproveitar os índices existentes e preservar o limite de 300 linhas por rodada em `tests/push.test.js`, com mais de seis eventos na mesma data.
- Em `functions/api/[[route]].js`, incluir fotos e hashes dos links no catálogo de cópia após o registro da migração, com páginas pequenas em base64 para fotos e cursor por `inscricao_id` para links. Preservar instalações que ainda aguardam a migração. Documentar em `README.md` e `docs/DESEMPENHO.md` a exclusão das assinaturas Web Push, que podem ser refeitas no aparelho.
- Aceite em `tests/api*.test.js`: duas páginas de fotos e links, integridade do base64, autorização de desenvolvedor, ausência de assinaturas no arquivo e compatibilidade com a cópia anterior. Executar `npm run check`, `npm run test:api`, `npm run test:push` e `npm run test:e2e`.

### 2026-12-01 — C12 — Relatório

#### Produzido

- Área **Minha inscrição** com primeiro nome, dados do evento, mapa e pagamento. **Minhas inscrições** guarda os links neste aparelho e lista as inscrições salvas. A inscrição pública gera um link aleatório e o D1 guarda somente o hash.
- Em **Detalhes**, a Carol pode gerar um link para enviar pelo WhatsApp, revogá-lo e gerenciar duas fotos de cada fase. A substituição cria uma nova URL. A página privada carrega apenas a fase do dia e mostra a agenda no fim.
- PWA separada para a agenda. Lembretes optativos na véspera, cerca de duas horas antes e no dia seguinte quando houver fotos. O Worker usa uma rodada separada da gestão e a revogação do link remove os lembretes vinculados.
- Migração nova `0002_area_participante.sql` e documentação de privacidade, publicação e orçamento. O D1 real e as configurações de produção ficaram fora da execução.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou em 41 casos. A cobertura da C12 inclui link inválido ou revogado, ausência de telefone, limites e cache de fotos e desligamento pela configuração.
- `npm run test:push` passou em 8 casos. Com 30 assinaturas e cinco anos de histórico, as duas rodadas leram 218 e 206 linhas, abaixo de 300. O Worker também empacotou com `wrangler deploy --dry-run`.
- `npm run test:e2e` executado. 69 testes de Chromium passaram na suíte e os dois casos novos de gestão e lembretes passaram numa execução focada. O WebKit não está instalado localmente.

#### Limitações

- Gerar um novo link revoga o anterior e os lembretes vinculados. As fotos de **Como foi** abrem no dia seguinte, no fuso de São Paulo. Fotos já baixadas podem continuar no cache público durante a validade publicada.
- O agendador envia até 16 avisos e consulta até seis eventos por fase a cada rodada. O lembrete de duas horas pode chegar mais perto do evento quando há uma próxima leva. O teste de push usa provedor simulado.

#### Pendências

- Confirmar os testes no WebKit pelo CI. A ativação depende de autorização, aplicação da migração e configuração conforme `docs/PUBLICAR.md`.

### 2026-12-01 — C12 — Plano

- Em `database/migrations/0002_area_participante.sql`, adicionar links com hash, fotos com limite por posição e inscrições de push vinculadas ao link. Em `functions/_lib/agenda.js`, `functions/_lib/participante.js` e `functions/api/[[route]].js`, emitir o link na inscrição, consultar uma visão sem telefone, gerenciar links e fotos sob sessão e manter as rotas atrás da configuração da agenda.
- Em `public/agenda/`, implementar Minha inscrição, lista de links no aparelho, pagamentos, fotos por fase, agenda e PWA de escopo próprio. Em `public/app/`, adicionar gestão de links, fotos e endereço do Instagram aos detalhes do evento e sincronizar o cache.
- Em `agendador/`, reaproveitar a entrega cifrada da C11 para lembretes da participante, com cron próprio no mesmo Worker, deduplicação e consultas limitadas. Em `public/privacidade/`, `docs/DESEMPENHO.md` e `docs/PUBLICAR.md`, documentar dados, orçamento e ativação quando autorizada.
- Aceite em `tests/`: testar link válido, inválido e revogado, respostas sem telefone, fotos limitadas e com cache, revogação de push e horários com D1 local. Exercitar inscrição, recuperação do link, eventos antes/depois, fotos, agenda, claro e escuro em WebKit e Chromium. Executar `npm run check` e `npm run test:e2e`.

### 2026-11-30 — C13 — Relatório

#### Produzido

- Rascunho automático nas folhas de eventos, anotações, contatos, locais, lançamentos, inscrições manuais, consultoria e Mulheres de Propósito. O app guarda as alterações no aparelho após cerca de 400 ms e também ao fechar ou sair da página.
- Ao reabrir, a Carol pode continuar ou descartar. O rascunho é removido depois de salvar ou após sete dias, quando o app é aberto ou volta ao primeiro plano.
- Criações ligadas a uma área, data ou encontro têm rascunhos próprios. O modo demonstração usa chaves separadas.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- Os nove testes novos do Chromium passaram. Eles cobrem restauração, descarte, salvamento, anotações por ID e recarga imediata em claro e escuro, além de expiração, fechamento pelo fundo e ausência de espaço no armazenamento.
- `npm run test:e2e` executado. O download local do WebKit retornou 403.

#### Limitações

- Cada rascunho fica no navegador ou app instalado em que foi criado. O recurso depende de armazenamento local disponível. Campos de senha, arquivo e campos ocultos são ignorados.

#### Pendências

- Conferir o WebKit pelo GitHub Actions e revisar o PR.

### 2026-11-30 — C13 — Plano

- Em `public/app/js/rascunhos.js`, guardar apenas as alterações elegíveis no `localStorage` após cerca de 400 ms. Separar registros por formulário e ID e distinguir criações vinculadas a um dia ou encontro. Remover rascunhos vencidos em sete dias e tolerar indisponibilidade de armazenamento.
- Em `public/app/js/app.js`, integrar as folhas de criação e edição, preservar alterações ao fechar ou recarregar e limpar o rascunho após confirmação do salvamento. Em `public/app/css/app.css`, estilizar o aviso com **Continuar** e **Descartar**. Incluir o módulo no cache de `public/app/sw.js` e no comando de sintaxe de `package.json`.
- Aceite em `tests/e2e/rascunhos.spec.js`. Exercitar evento novo, descarte, salvamento, anotação por ID e recarga em claro e escuro. Conferir expiração, fechamento antes da espera e armazenamento indisponível. Rodar `npm run check` e `npm run test:e2e`. A tarefa usa somente o armazenamento do aparelho.

### 2026-11-30 — C11 — Relatório

#### Produzido

- Web Push desligado por padrão no app instalado, com ativação por toque, revogação e orientação de instalação no iPhone. O toque no aviso abre o evento, o dia do calendário ou o encontro de Mulheres de Propósito.
- API autenticada por papel, migração `0002_notificacoes.sql` e Worker separado com cron de 15 minutos. O Worker seleciona avisos no fuso de São Paulo, cifra os dados e reserva cada envio no D1 para evitar duplicatas.
- Workflow manual restrito ao `main` e ao ambiente `push-producao`. O passo a passo de configuração está em `docs/PUBLICAR.md`.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou em 37 casos. A suíte de migrações passou em D1 descartável.
- `npm run test:push` passou em 6 casos, incluindo cifragem, virada de dia, horário de verão, idempotência concorrente e revogação. O cenário com 5 anos de histórico e 4 aparelhos leu 282 linhas na primeira rodada e 251 na repetição, abaixo do teto de 300.
- `npm run test:e2e` foi executado. O Chromium passou na bateria final de 41 casos, incluindo claro, escuro e abertura do dia do lembrete. O download do WebKit retornou 403 no ambiente local.
- `wrangler deploy --dry-run` empacotou o Worker.

#### Limitações

- O agendador processa até 8 avisos para 4 aparelhos ativos por rodada. Janelas perdidas e excedentes ficam sem reprocessamento. Anotações sem hora usam 9h.
- O cadastro vence com a sessão. A entrega Web Push em aparelho físico ainda precisa ser conferida após uma ativação autorizada.

#### Pendências

- Confirmar o WebKit no CI e revisar o PR.
- A aplicação da migração ao D1 real, o cadastro de chaves e a publicação do agendador dependem da autorização do Felipe. Nesta entrega, a migração rodou apenas localmente.

### 2026-11-30 — C11 — Plano

- Em `public/app/`, adicionar controle de Web Push compatível com o app instalado e abrir a tela certa ao tocar num aviso. Em `functions/api/[[route]].js`, `functions/_lib/` e `database/migrations/`, proteger o cadastro por papel e usar índices e chaves únicas.
- Em `agendador/`, escolher avisos pela janela em America/Sao_Paulo, reservar cada envio antes da chamada externa e cifrar o payload com Web Push/VAPID. Compartilhar a configuração de Mulheres de Propósito com o app.
- Em `.github/workflows/`, criar publicação manual protegida e executar testes locais no CI. Documentar a configuração voluntária no README, em `docs/PUBLICAR.md` e `docs/DESEMPENHO.md`.
- Aceite: verificar payload cifrado, virada de dia e horário de verão, idempotência, orçamento de 300 linhas, cadastro autenticado e visibilidade do botão. Rodar check, testes da API e de tela. Manter o recurso desligado por padrão e usar apenas serviços simulados nos testes.

### 2026-11-30 — C10 — Relatório

#### Produzido

- **Calendário** na tela das áreas, com navegação mensal, marcadores por área e lista do dia. Os eventos abrem **Detalhes**, e os encontros de Mulheres de Propósito abrem a tela da data.
- Criação, edição e exclusão de anotações com hora, texto e lembrete opcionais. A migração `0002_anotacoes.sql` cria a tabela e o índice por data. A API autenticada exige uma janela de até 62 dias.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 37 casos, incluindo CRUD, validação da janela e o orçamento de até 200 linhas para o mês de teste.
- Os 31 testes de tela no Chromium passaram, incluindo o calendário em 390 px, claro e escuro. O WebKit está ausente no ambiente local.

#### Limitações

- O horário do lembrete é salvo na anotação. O envio de notificações pertence à C11.

#### Pendências

- Confirmar os testes no WebKit pelo CI. A migração foi executada somente em D1 local.

### 2026-11-30 — C10 — Plano

- Em `public/app/js/app.js` e `public/app/css/app.css`, adicionar o calendário mensal a partir das áreas, com marcadores por tipo, seleção de dia e atalhos para os detalhes do evento e Mulheres de Propósito. Incluir criação, edição e exclusão de anotações e seleção de lembrete em minutos.
- Em `database/migrations/0002_anotacoes.sql`, criar tabela e índice por data. Em `functions/api/[[route]].js`, usar o CRUD autenticado e exigir janela de até 62 dias. Em `public/app/js/demo.js`, acrescentar anotações fictícias. Sincronizar a versão em `public/app/sw.js`.
- Aceite em `tests/api*.test.js` e `tests/e2e/`: validar janela, CRUD, até 200 linhas lidas no mês de teste, navegação, marcadores, detalhes e edição em claro e escuro. Registrar o orçamento em `docs/DESEMPENHO.md`, atualizar o README e rodar check, API e e2e.

### 2026-11-30 — C9 — Relatório

#### Produzido

- Agenda pública em `/agenda/` com lista, detalhe, inscrição e instruções de Pix e Hotmart após o envio. A página usa JavaScript próprio e o painel em `/app/` foi preservado.
- Política em `/privacidade/`, consentimento obrigatório, validação de Turnstile, limite por IP e telefone e reserva de vagas em transação. A lista usa janela de 90 dias e cache HTTP de 60 segundos.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 33 casos. Os testes da agenda usaram D1 descartável e Turnstile simulado e cobriram rascunhos, limite de tentativas, última vaga concorrente e orçamento de leitura.
- Os 28 casos do Chromium passaram, incluindo o fluxo da agenda em claro e escuro. O WebKit está ausente no ambiente local.

#### Limitações

- A agenda começa desligada. Pagamentos são externos e a Carol confirma o pagamento no painel.

#### Pendências

- Confirmar WebKit no CI. Somente após autorização de Felipe, aplicar a migração `0002_agenda_publica.sql`, configurar o Turnstile e ativar a agenda conforme `docs/PUBLICAR.md`.

### 2026-11-30 — C9 — Plano

- Em `public/agenda/`, `public/privacidade/` e `public/site.css`, implementar lista, evento, inscrição, pagamento e política com a identidade da landing, em claro e escuro. Carregar JS próprio da agenda e manter `/app/` intacto.
- Em `functions/api/[[route]].js` e numa nova migração D1, proteger as rotas públicas por configuração desligada por padrão. Validar consentimento e Turnstile no servidor, limitar inscrições por IP e telefone, impedir excesso de vagas em transação e aplicar cache HTTP curto à lista.
- Em `tests/api*.test.js`, `tests/e2e/` e `package.json`, cobrir lista, inscrição, pagamento, Turnstile inválido/ausente, limite, vagas concorrentes, rascunho, claro e escuro. Documentar orçamento e ativação no README, em `docs/LANDING.md`, `docs/DESEMPENHO.md` e `docs/PUBLICAR.md`.
- Aceite: `npm run check`, `npm run test:api` e `npm run test:e2e`. Usar D1 descartável e Turnstile simulado. A ativação em produção fica para decisão explícita do Felipe.

### 2026-11-30 — C8 — Relatório

#### Produzido

- **Importar contatos** aceita vCard 3.0/4.0, CSV e o seletor nativo quando disponível. A prévia local permite buscar, escolher a comunidade e revisar até 2.000 contatos. Telefones já cadastrados ficam desmarcados, e o envio começa após a confirmação.
- A API grava lotes de até 200, normaliza telefones e usa um índice para identificar repetidos. A migração `0002_importacao_contatos.sql` também permite reenviar o mesmo lote sem duplicar contatos sem telefone.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 28 casos. O teste de importação conferiu repetidos, concorrência, reenvio e o orçamento de 410 linhas lidas por lote.
- Os 25 testes de tela no Chromium passaram, incluindo vCard e CSV em claro e escuro, o limite da prévia e o seletor simulado. O WebKit está ausente do ambiente local.

#### Limitações

- Cada contato guarda um telefone e um e-mail. O seletor nativo foi simulado no Playwright.

#### Pendências

- Confirmar o WebKit no GitHub Actions. O uso no D1 real depende da aplicação autorizada da migração `0002`.

### 2026-11-30 — C8 — Plano

- Em `public/js/contatos-importacao.js`, ler vCard e CSV no aparelho e normalizar telefones. Em `public/js/app.js`, `public/js/demo.js` e `public/css/app.css`, integrar seleção de arquivo, Contact Picker quando disponível, prévia com busca e comunidade, e progresso por lote. Incluir o módulo no cache de `public/sw.js`.
- Em `functions/api/[[route]].js` e numa migração nova, gravar até 200 por chamada com deduplicação indexada e proteger reenvios de lote. Documentar o uso e o orçamento no README e em `docs/DESEMPENHO.md`.
- Aceite: até 2.000 contatos por importação, nenhum envio antes da confirmação, repetidos por telefone desmarcados, origem importação e gravação em D1 local. Cobrir lote, limites, repetidos e leituras na API e exercitar vCard e CSV na tela em claro e escuro.

### 2026-11-29 — C7 — Relatório

#### Produzido

- Workflow manual **Migrações D1**, restrito ao `main` e vinculado ao ambiente `d1-producao`. A pré-checagem só lê. As escritas são serializadas e exigem confirmação digitada.
- **REGISTRAR_INICIAL** compara o esquema existente com a `0001` e grava somente o histórico. **APLICAR_PENDENTES** usa o Wrangler para executar os arquivos pendentes em ordem.
- Teste em D1 descartável integrado ao CI e guia de configuração e operação em `docs/PUBLICAR.md`.

#### Testes executados

- `npm run check`, `node --check scripts/d1-migracoes.mjs` e `git diff --check` passaram.
- Os três modos passaram em D1 descartável, incluindo confirmação inválida, pré-checagem sem criação de histórico, preservação dos dados ao registrar a inicial e aplicação da migração seguinte.
- Os 22 testes da API e os 19 testes de tela no Chromium passaram. O WebKit está ausente do ambiente local.

#### Limitações

- A validação das migrações usou somente D1 local. O registro inicial recusa divergências na definição das tabelas e dos índices.

#### Pendências

- Felipe configura o ambiente protegido `d1-producao`, o token e as variáveis do alvo antes da primeira execução autorizada. Confirmar o WebKit pelo CI.

### 2026-11-29 — C7 — Plano

- Em `.github/workflows/d1-migracoes.yml`, adicionar despacho manual pelo `main`, ambiente protegido, serialização e confirmação para escritas. Em `scripts/d1-migracoes.mjs`, implementar a pré-checagem sem escrita, a aplicação via Wrangler e o registro da inicial somente no histórico.
- Em `tests/d1-migracoes.test.mjs` e no CI existente, exercitar os três modos contra D1 local descartável, com banco vazio e com esquema já instalado. Conferir que o registro preserva dados e que a pré-checagem não cria histórico.
- Em `docs/PUBLICAR.md`, documentar o ambiente, o token de conta, as confirmações e os passos para cada modo.
- Aceite: testes locais e CI sem credenciais remotas, modos validados e workflow pronto para configuração pelo Felipe. Rodar também `npm run check` e `npm run test:e2e`.

### 2026-11-29 — C6 — Relatório

#### Produzido

- Botão **Baixar cópia de segurança** em `#/dev`, com progresso por tabela e download de `app-carol-copia-AAAA-MM-DD.json`. O JSON inclui as seis tabelas do app e a última migração registrada.
- Exportação de leitura restrita ao papel dev. Cada página usa a chave primária e retorna até 500 registros. As respostas da API usam `Cache-Control: no-store`.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 22 casos em D1 local. O teste exportou todos os registros de uma tabela com mais de 500 contatos sintéticos, conferiu o orçamento de cada página e confirmou o retorno 403 para Carol.
- Os 19 casos do projeto Android passaram com Chromium local, incluindo a conferência do nome e do conteúdo do download em claro e escuro. Os testes de tela do projeto iPhone pararam na abertura porque o WebKit está ausente neste ambiente.

#### Limitações

- A cópia é montada no aparelho a partir de leituras sucessivas. Alterações feitas durante a exportação podem aparecer parcialmente. Sem histórico de migrações, o campo `ultima_migracao` é nulo.

#### Pendências

- Confirmar os testes de tela no WebKit pelo GitHub Actions.

### 2026-11-29 — C6 — Plano

- Em `functions/api/[[route]].js`, usar a autorização dev existente para exportar somente as tabelas do app, paginadas por ID, e consultar a última migração registrada no D1.
- Em `public/js/app.js`, `public/js/demo.js` e `public/css/app.css`, acrescentar o botão, o progresso e o download JSON. Em `public/sw.js`, sincronizar a versão. Documentar a cópia e o orçamento no README e em `docs/DESEMPENHO.md`.
- Aceite em `tests/api.test.js` e `tests/e2e/fluxo.spec.js`: conteúdo integral com mais de 500 registros sintéticos, até 500 linhas lidas por página, 403 para Carol e download com nome e conteúdo corretos. Rodar check, API e e2e.

### 2026-11-29 — C5 — Relatório

#### Produzido

- Área **Desenvolvedor** com acesso pelo login existente. O papel é assinado no token e conferido pela API. Sessões anteriores continuam válidas como Carol.
- Diagnóstico com versão, hora do servidor, leituras do D1 e orçamento por rota, tamanho aproximado das tabelas, ferramentas de manutenção, navegação pelas 43 Palavras do dia e os últimos 20 erros de JavaScript em memória.
- A consulta de tamanho usa o maior ID de cada tabela. O README documenta o segredo opcional `DEV_SENHA`.

#### Testes executados

- `npm run check` e `git diff --check` passaram.
- `npm run test:api` passou nos 21 casos em D1 local, incluindo login dev, 403 para Carol, sessão legada, segredo ausente e limite de 20 linhas para consultar o tamanho das tabelas.
- Os 16 casos do projeto Android passaram com Chromium local, incluindo os fluxos da Carol e do desenvolvedor em claro e escuro. O projeto iPhone parou na abertura do WebKit, que está ausente no ambiente local.

#### Limitações

- O maior ID é uma estimativa do tamanho e pode incluir lacunas de exclusões. O registro de erros conserva horário, tipo e, quando disponível, arquivo e linha. Mensagens e dados de formulários ficam fora do registro.

#### Pendências

- Confirmar os testes de tela no WebKit pelo GitHub Actions.
- A habilitação em produção depende da configuração autorizada de `DEV_SENHA` no Cloudflare Pages.

### 2026-11-29 — C5 — Plano

- Em `functions/api/[[route]].js`, assinar o papel na sessão, preservar as sessões antigas da Carol e exigir papel dev para estado e tamanho aproximado das tabelas.
- Em `public/js/app.js`, `public/js/demo.js` e `public/css/app.css`, integrar a área privada ao login, mostrar diagnósticos e ferramentas no padrão iOS e manter métricas e erros em memória. Sincronizar a versão em `public/sw.js`.
- Documentar o segredo opcional no README e o orçamento das rotas em `docs/DESEMPENHO.md`.
- Aceite em `tests/api*.test.js` e `tests/e2e/fluxo.spec.js`: validar login dev, compatibilidade da Carol, 403 nas rotas dev, segredo ausente, até 20 linhas lidas e acesso pela interface em claro e escuro. Rodar check, API e e2e.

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
