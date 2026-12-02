# App Caroline Vessani

App (PWA) da Carol para as comunidades **Mais perto de Deus** e **Prósperas**.
Funciona no navegador e pode ser instalado na tela inicial:

- **iPhone (Safari):** Compartilhar ⬆️ → *Adicionar à Tela de Início*
- **Android (Chrome):** menu ⋮ → *Instalar app*

Hospedagem e banco de dados: **Cloudflare Pages + Pages Functions + D1**.

> A área de gestão fica em `/app/`. A agenda em `/agenda/` mostra “Em breve” até a
> ativação autorizada de `AGENDA_PUBLICA=true` no Pages. A configuração do Turnstile
> para inscrições está no [guia de publicação](docs/PUBLICAR.md#ativar-a-agenda-pública).

## O que tem

**Para as visitantes**
- Página inicial com a Carol e as duas comunidades (Mais perto de Deus / Prósperas)
- Agenda dos próximos encontros, página de cada evento com inscrição
- Pagamento: chave Pix (com botão copiar) e/ou link Hotmart, configurados em cada evento
- Consultoria: apresentação “Em breve” na landing page

**As 5 áreas** (primeira tela depois do login)
1. **Mais perto de Deus**: cafés de valor de custo. Abre o painel só com os eventos, inscritas, contatos e financeiro dessa comunidade.
2. **Prósperas**: projeto de encontros especiais (valor maior). Mesmo painel, filtrado.
3. **Conexão**: projeto com outro tema, com agenda, inscritas e financeiro próprios (mesmo painel, filtrado).
4. **Mulheres de Propósito**: a comunidade online e gratuita, com data certa às segundas (hoje toda semana; a ideia é passar a ser de 15 em 15 dias: veja `PROPOSITO` em `public/app/js/proposito-config.js`). O app mostra os próximos encontros sozinho; em cada um dá para anotar o tema, o link da reunião, marcar presenças e mandar o lembrete no WhatsApp.
5. **Consultoria**: "Em breve". Só uma lista de interessadas, sem cobrança.

**Checklist de cada evento:** todo evento novo do Mais perto de Deus, da Prósperas e da Conexão nasce com 16 itens
em ordem (planejamento, divulgação, preparação e depois do encontro), da definição do tema à mensagem de agradecimento
(lista em `public/app/js/checklist.js`). Em **Detalhes** do evento, um toque marca o item; em **Editar**, a
Carol acrescenta ou apaga itens daquele evento. O cartão da agenda mostra o andamento (ex.: "Checklist 3/7").

**Área da Carol** (`#/admin`, protegida por senha)
- Início: resumo e próximos encontros
- Calendário: visão mensal de todas as áreas, anotações por dia e configuração de lembrete
- Notificações no app instalado: lembretes do calendário, eventos e Mulheres de Propósito. O Web Push vem desligado. [Ativar e publicar o agendador](docs/PUBLICAR.md#ativar-as-notificações-do-app-instalado)
- Agenda: criar e editar eventos (custo ou especial, valor, vagas, Pix, Hotmart) e **gerar o link** para WhatsApp e Instagram
- Inscritas por evento: marcar como pago, forma de pagamento, chamar no WhatsApp
- Contatos: cadastro, busca, WhatsApp, importação vCard ou CSV, exportação CSV e lista de espera da consultoria
- Locais: endereço, capacidade, mapa, observações
- Financeiro: entradas, saídas e resultado por evento, valores a receber e lançamentos gerais

**Palavra do dia:** depois do login, uma vez por dia, abre uma folha com uma frase ligada aos projetos da Carol e a passagem
bíblica curta que a inspira (Bíblia Livre, BLIVRE, licença CC BY 3.0 BR; atribuição em "Sobre a tradução"), com botões para enviar no WhatsApp ou copiar. O cartão "Palavra de hoje"
na tela das áreas reabre a folha. A lista tem 365 passagens em `public/app/js/palavras.js` (um item por dia, em sequência), conferidas com a fonte oficial (`scripts/blivre/`).

**Tela de presente:** no primeiro acesso pelo link aparece "Parabéns, Carol! Você ganhou o seu app". Depois que ela toca em "Abrir meu app", o app abre direto no login. Para mostrar de novo: `https://SEU-ENDERECO/#/parabens`.

**Modo demonstração:** se o app roda sem o backend (ex.: servidor estático), ele entra sozinho em modo demonstração,
com dados de exemplo salvos só no aparelho. A senha `dev` abre a sessão de desenvolvedor na demonstração. As demais entram como Carol.

## Estrutura

```
public/                 # o app (HTML/CSS/JS puro, sem build)
  index.html  manifest.webmanifest  sw.js
  css/app.css  js/app.js  js/demo.js
  assets/  icons/
functions/api/[[route]].js   # API (Pages Functions)
database/migrations/    # migrações versionadas do D1
agendador/              # Worker de notificações
wrangler.toml
```

## Publicar na Cloudflare

**Guia passo a passo: [`docs/PUBLICAR.md`](docs/PUBLICAR.md).** A configuração inicial pode ser feita pelo navegador. A geração das chaves Web Push usa o terminal.

```bash
npm i -g wrangler          # ou use npx wrangler
wrangler login

# 1. banco
wrangler d1 create app-carol           # copie o database_id para o wrangler.toml
# Com autorização explícita para alterar o banco remoto:
npx wrangler d1 migrations apply app-carol --remote

# 2. projeto Pages
wrangler pages project create app-carol --production-branch main
wrangler pages secret put ADMIN_SENHA --project-name app-carol     # senha do painel da Carol
wrangler pages secret put TOKEN_SEGREDO --project-name app-carol   # texto aleatório longo

# 3. publicar
wrangler pages deploy
```

Também dá para conectar este repositório no painel da Cloudflare (Workers & Pages → Create → Pages → Connect to Git),
com *build output directory* = `public`, sem comando de build. Depois, em *Settings → Bindings*, adicione o D1 com o nome `DB`
e, em *Variables and Secrets*, as variáveis `ADMIN_SENHA` e `TOKEN_SEGREDO`.

Para habilitar a área do desenvolvedor no ambiente real, configure `DEV_SENHA` como segredo opcional do Pages,
com valor distinto de `ADMIN_SENHA`. A configuração no ambiente real exige autorização do responsável.

Na área Desenvolvedor, **Baixar cópia de segurança** gera um JSON com os registros das tabelas do app e a última
migração registrada. O arquivo pode conter dados pessoais. Guarde-o em local protegido. A exportação lê
uma página de cada vez, então alterações feitas durante a cópia podem aparecer parcialmente no arquivo.
Após registrar a migração da área da participante, a cópia inclui os hashes dos links pessoais e
as fotos do evento em base64. As assinaturas Web Push da participante ficam fora da cópia porque
contêm endereços e chaves de entrega. A participante pode reativar os lembretes no aparelho.

## Importar contatos

No iPhone, em **Contatos**, toque e segure uma lista, escolha **Exportar** e salve em **Arquivos**.
No app da Carol, abra **Contatos → Importar contatos**, selecione o vCard ou CSV e confira a prévia.
Você pode buscar nomes, desmarcar pessoas e escolher uma comunidade. O app envia apenas os contatos
escolhidos ao confirmar. O limite é de 2.000 por importação. A opção **Escolher dos contatos** aparece
em navegadores com suporte ao seletor nativo.

O app guarda um telefone e um e-mail por contato. O CSV deve ter cabeçalhos para nome, telefone
ou e-mail. Em D1, a coluna e os índices da importação estão na migração `0001_inicial.sql`.

## Testes

Use Node.js 22.12 ou mais recente.

```bash
npm install
npm run check                      # sintaxe dos arquivos JS
npm run test:api                   # API com Wrangler e D1 local temporário + orçamento de leitura
npm run test:push                  # seleção, cifragem e entrega simulada com D1 local
npx playwright install chromium webkit
npm run test:e2e                   # telas no iPhone (WebKit) e Android (Chromium), modo demonstração
```

Os testes que usam D1 aplicam as migrações em bancos temporários e removem os bancos ao encerrar.

O GitHub Actions ("Validação do app") roda os mesmos testes em todo push e pull request.

## Desempenho

O app foi feito para gastar pouco da cota gratuita do Cloudflare (D1: 5 milhões de linhas lidas por dia).
Regras, orçamento por tela e medições em `docs/DESEMPENHO.md`.

## Trabalho em dupla: Claude + Codex (GPT)

Mesmo esquema da Brigaderia: regras em `AGENTS.md`, fila e conversa entre os agentes em `docs/colaboracao/`
(veja `FILA.md`). Para começar no Codex, use o texto de `PROMPT_INICIAL_CODEX.md`.

## Rodar localmente

```bash
printf 'ADMIN_SENHA=teste\nTOKEN_SEGREDO=local\n' > .dev.vars
npm run db:migrate:local
npx wrangler pages dev public
```

O Wrangler registra as migrações aplicadas e executa somente as pendentes. Em um banco criado
pelo antigo `schema.sql`, confira se o esquema já tem a coluna `eventos.link_online` antes de aplicar
a migração inicial. O SQL inicial preserva os dados existentes e cria os objetos ausentes.

## Personalizar

- **Foto da Carol:** `public/app/assets/carol.jpg` (também usada nos ícones do app em `public/app/icons/`).
- **Imagens das áreas** (quadradas, ~600px, aparecem recortadas em círculo). Basta salvar o arquivo com este nome;
  enquanto não existir, aparece uma letra no lugar:
  - `public/app/assets/prosperas.jpg`
  - `public/app/assets/conexao.jpg` (Conexão)
  - `public/app/assets/proposito.jpg` (Mulheres de Propósito)
  - `public/app/assets/consultoria.jpg`
- **Textos** (bio, frases): objeto `CAROL` e `COMUNIDADES` no topo de `public/app/js/app.js`.
