# Publicar o app da Carol na Cloudflare

Guia passo a passo, **todo pelo navegador, sem terminal**. Leva uns 20 minutos.
Tudo cabe no **plano gratuito**: em nenhum momento é preciso cadastrar cartão ou escolher plano pago.
Se algum botão tiver outro nome no painel (a Cloudflare muda os textos às vezes), procure o mais parecido.

Você vai precisar de:
- acesso à conta da Cloudflare (ou criar uma em cloudflare.com, gratuita);
- acesso ao GitHub onde está o repositório `felipeirineu/App_Carol`;
- três senhas, que você mesmo cria (passo 5).

---

## 1. Criar o banco de dados

1. Entre em **dash.cloudflare.com**.
2. No menu da esquerda, abra **Storage & databases → D1 SQL database** (ou só **D1**).
3. Toque em **Create database** (Criar banco).
4. Nome: **`app-carol`** (exatamente assim). Localização: deixe a automática.
5. Toque em **Create**.

✅ Deu certo se: aparece a página do banco `app-carol`, com um **Database ID** (uma sequência como `1a2b3c4d-....`).

## 2. Criar as tabelas

1. Ainda na página do banco `app-carol`, abra a aba **Console**.
2. No GitHub, abra o arquivo `database/migrations/0001_inicial.sql`, toque em **Raw** e copie **todo** o conteúdo.
3. Cole no Console e toque em **Execute** (Executar).

✅ Deu certo se: o console mostra sucesso e, na aba **Tables**, aparecem 6 tabelas:
`contatos`, `eventos`, `inscricoes`, `interesses`, `lancamentos`, `locais`.

> Se der erro, não tente de novo: copie a mensagem e mande para o Claude.
> Este é o único SQL colado à mão. As próximas mudanças no banco vão pelo GitHub (veja o fim deste guia).

## 3. Mandar o número do banco para o Claude

Copie o **Database ID** (passo 1) e mande no chat do Claude. Ele não é senha; é só o "endereço" do banco.
O Claude coloca esse número no arquivo `wrangler.toml` e publica no `main`.

**Espere o Claude confirmar antes do passo 4.** Sem isso, a publicação falha.

## 4. Criar o site (Pages) ligado ao GitHub

1. No menu da esquerda, abra **Workers & Pages**.
2. Toque em **Create** (Criar) → aba **Pages** → **Connect to Git** (Importar de um repositório Git).
3. Autorize o GitHub, se pedir, **só para o repositório `felipeirineu/App_Carol`**.
4. Escolha o repositório `App_Carol` e preencha:

| Campo | O que colocar |
| --- | --- |
| Project name (nome do projeto) | `app-carol` |
| Production branch | `main` |
| Framework preset | **None** (nenhum) |
| Build command (comando de build) | deixe **vazio** |
| Build output directory (pasta de saída) | `public` |

5. Toque em **Save and Deploy** (Salvar e publicar) e espere terminar (1 a 2 minutos).

✅ Deu certo se: aparece "Success" e um endereço como **`https://app-carol.pages.dev`**.
Nele abre a **landing page**; o app da Carol fica em **`/app`**. O app abre, mas ainda em **modo demonstração**, porque faltam as senhas. Isso é esperado.

## 5. Criar as três senhas

Crie três senhas **diferentes entre si**:

| Nome (exatamente assim) | Para que serve | Dica |
| --- | --- | --- |
| `ADMIN_SENHA` | Senha que a **Carol** vai usar para entrar | Algo que ela consiga digitar no iPhone |
| `DEV_SENHA` | **Sua** senha, para a área do desenvolvedor | Tem de ser diferente da dela |
| `TOKEN_SEGREDO` | Segredo interno das sessões. Ninguém digita | Texto longo e aleatório, 40+ caracteres. Use o gerador de senhas do iPhone (app Senhas) ou de um gerenciador |

**Não mande nenhuma dessas senhas no chat**, nem para o Claude nem para o Codex.
Guarde num gerenciador de senhas.

Agora cadastre as três no projeto:

1. Em **Workers & Pages**, abra o projeto **app-carol** → **Settings** (Configurações) → **Variables and Secrets**.
2. Em **Production**, toque em **Add** (Adicionar).
3. Tipo: **Secret** (Segredo). Nome: `ADMIN_SENHA`. Valor: a senha da Carol. Salve.
4. Repita para `DEV_SENHA` e `TOKEN_SEGREDO`.

> Se o painel disser que as variáveis são gerenciadas pelo `wrangler.toml`: isso vale para variáveis comuns.
> **Segredos** continuam sendo cadastrados aqui.

## 6. Publicar de novo, para as senhas valerem

1. No projeto **app-carol**, abra a aba **Deployments** (Implantações).
2. No item mais recente, toque nos **três pontinhos → Retry deployment** (Tentar novamente).
3. Espere o "Success".

## 7. Conferir se está tudo certo

1. Abra **`https://app-carol.pages.dev/api/saude`**. Deve aparecer: `{"ok":true}`.
   - Se aparecer erro de banco: o passo 3 ainda não foi concluído pelo Claude, ou o banco não se chama `app-carol`.
2. Abra **`https://app-carol.pages.dev/app/#/admin`** e entre com a **sua** senha (`DEV_SENHA`).
   - Não deve aparecer a faixa amarela "Modo demonstração".
   - No fim da tela das áreas, toque em **Desenvolvedor**: em **Banco**, deve aparecer **D1**.
3. Crie um evento de teste numa área, abra, edite e apague. Se tudo funcionar, o banco está gravando.
4. Toque em **Sair** e entre com a senha da **Carol**: a linha "Desenvolvedor" **não** deve aparecer.

## 8. Entregar para a Carol

1. Mande para ela o endereço **`https://app-carol.pages.dev/app`** (abre a tela "Parabéns, Carol!"). Com o domínio pronto, será **`https://carolinevessani.com.br/app`**.
2. No iPhone dela, pelo **Safari**: botão **Compartilhar** (quadrado com a seta ⬆️) → **Adicionar à Tela de Início** → **Adicionar**.
3. Ela abre pelo ícone com a foto dela e entra com a senha `ADMIN_SENHA` (passe a senha para ela pessoalmente ou por ligação, não por mensagem escrita).

---

## Depois de publicado

- **Atualizações:** cada vez que o Claude publica no `main`, a Cloudflare publica o app sozinha em 1 a 2 minutos.
  No iPhone aparece "Nova versão do app disponível · Atualizar".
- **Mudanças no banco:** use o workflow manual descrito em [Migrações D1 pelo GitHub](#migrações-d1-pelo-github).
- **Consumo:** fica bem abaixo do plano gratuito (veja `docs/DESEMPENHO.md`).
  Para conferir, abra o banco `app-carol` → **Metrics** (Métricas).
- **Domínio `carolinevessani.com.br`** (já comprado no registro.br): fica por último, mas **antes de 05/12** se a ideia for entregar com ele.
  1. Na Cloudflare: **Add a domain** (Adicionar domínio) → `carolinevessani.com.br` → plano **Free**. Ela mostra **dois servidores DNS** (nameservers).
  2. No registro.br (o Henrique, como titular, ou você como contato técnico): **DNS → Alterar servidores DNS** → colar os dois da Cloudflare.
  3. A troca pode levar algumas horas. Quando a Cloudflare disser que o domínio está **Active**, abra o projeto **app-carol** → **Custom domains** → **Set up a custom domain** → `carolinevessani.com.br` (e, se quiser, `www.carolinevessani.com.br`).
  4. Pronto: `carolinevessani.com.br` abre a landing e `carolinevessani.com.br/app` abre o app.

## Migrações D1 pelo GitHub

**Não é preciso para a primeira publicação.** Só quando o Claude avisar que há a primeira mudança no banco
(um arquivo novo em `database/migrations/`). Aí você configura uma vez (abaixo) e, antes de tudo, roda
**REGISTRAR_INICIAL**, que anota no banco que a `0001` (colada no Console no passo 2) já foi aplicada.

O workflow **Migrações D1** roda manualmente a partir de `main`. Novos commits e publicações do Pages
seguem o fluxo normal do app.

### Configurar o acesso

1. No painel da Cloudflare, abra **My Profile → API Tokens → Create Token → Create Custom Token**.
   Dê um nome como `App Carol — migrações D1`. Em **Permissions**, selecione **Account → D1 → Edit**.
   Em **Account Resources**, inclua somente a conta que contém o D1 do app. Esse token pode alterar
   os bancos D1 dessa conta, então guarde-o como segredo.
2. No GitHub do repositório, abra **Settings → Environments → New environment** e crie
   `d1-producao`. Em **Deployment branches and tags**, escolha **Selected branches and tags**.
   Adicione uma regra do tipo **Branch** para `main`. Em **Required reviewers**, selecione Felipe
   ou o responsável pela aprovação da migração. Se Felipe for o único revisor, permita que ele
   revise a própria execução. Se a proteção não estiver disponível, mantenha o ambiente sem o segredo.
3. Em **Environment secrets** do ambiente `d1-producao`, adicione `D1_API_TOKEN` com o valor do token.
   Em **Environment variables**, adicione:

   | Variável | Onde encontrar |
   | --- | --- |
   | `CLOUDFLARE_ACCOUNT_ID` | Identificador da conta no painel da Cloudflare |
   | `D1_DATABASE_ID` | **Database ID** de `app-carol`, igual ao `database_id` de `wrangler.toml` no `main` |

### Executar uma migração

1. Abra **Actions → Migrações D1 → Run workflow**. Selecione a branch **main**,
   escolha **PRE_CHECAGEM** e inicie a execução. Abra a execução e aprove o uso de `d1-producao`.
   Veja **Aplicadas** e **Pendentes** no log do job. A pré-checagem apenas lê o histórico
   existente, inclusive quando ainda não há uma tabela de histórico.
2. Se você criou as tabelas pelo Console e a migração inicial aparecer pendente, confirme que o
   banco é o `app-carol`. Dispare **REGISTRAR_INICIAL**, digite **REGISTRAR 0001** e aprove a execução.
   Esse modo confere a definição das tabelas e índices com a inicial e grava somente o histórico
   em `d1_migrations`. Se houver divergência, encaminhe o log ao Claude antes de prosseguir.
3. Para um banco vazio ou para aplicar migrações posteriores, rode novamente **PRE_CHECAGEM** e
   confira a lista. Após autorizar a mudança no banco real, dispare **APLICAR_PENDENTES**,
   digite **APLICAR PENDENTES** e aprove a execução. O Wrangler executa os arquivos pendentes em ordem.
4. Rode **PRE_CHECAGEM** novamente para conferir o resultado. Em caso de erro em uma migração,
   confira quais arquivos foram registrados antes de repetir a execução.

## Ativar a agenda pública

A ativação em produção depende da autorização explícita do Felipe. Enquanto isso, `/agenda/` mostra "Em breve"
e o servidor recusa inscrições. O app em `/app/` não é afetado.

1. As tabelas da agenda já estão na migração inicial (`0001_inicial.sql`); não há nada a aplicar no banco.
2. No painel da Cloudflare, abra **Turnstile → Add widget** (Adicionar), modo **Managed**, com os domínios
   `carolinevessani.com.br` e `app-carol.pages.dev`. Ele mostra uma **Site Key** (pública) e uma **Secret Key** (segredo).
3. No projeto **app-carol** → **Settings → Variables and Secrets**, em **Production**, adicione um **Secret**
   chamado `TURNSTILE_SEGREDO` com a **Secret Key**. Não mande essa chave no chat.
4. Mande a **Site Key** para o Claude (ela é pública). Ele coloca no `wrangler.toml`, muda `AGENDA_PUBLICA` para
   `"true"` e publica. As variáveis comuns ficam no `wrangler.toml` porque, com esse arquivo no projeto,
   a Cloudflare não usa as variáveis comuns do painel (os segredos continuam no painel).
5. Confira um evento publicado em `/agenda/`, faça uma inscrição de teste e veja a política em `/privacidade/`.

A inscrição exige consentimento e Turnstile. Cada hora UTC permite até 10 tentativas verificadas
por IP e 3 por telefone, em toda a agenda. Pix e Hotmart aparecem depois da inscrição, quando
configurados em um evento com valor. A confirmação de pagamentos continua no painel da Carol.

## Se algo der errado

| O que aconteceu | O que fazer |
| --- | --- |
| A publicação (passo 4) falhou | Copie as últimas linhas do log de build e mande para o Claude |
| `/api/saude` mostra "Banco D1 não configurado" | O passo 3 não foi concluído: mande o Database ID para o Claude |
| A senha não entra | Confira se os segredos estão em **Production** e se você refez o passo 6 |
| A linha "Desenvolvedor" não aparece com a sua senha | `DEV_SENHA` não cadastrada ou igual à da Carol |
| O app continua em "Modo demonstração" | Abra `/api/saude` e mande para o Claude o que aparecer |
