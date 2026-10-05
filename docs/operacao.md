# Operação do catálogo

Para quem cuida do site. A pessoa da loja usa o guia do painel (`docs/guia-do-painel.md`); este documento explica como pôr o catálogo no ar, mantê-lo e resolver problemas.

Nada aqui pede programação. Os comandos rodam na pasta do projeto, num terminal com Node 22 (o do `.nvmrc`).

**Regra de ouro:** senha, token e segredos vão **direto para a Cloudflare**. Nunca para um arquivo do projeto, um commit, um e-mail ou uma conversa.

## Sumário

1. [Como o catálogo funciona](#1-como-o-catálogo-funciona)
2. [Primeira publicação: montar tudo do zero](#2-primeira-publicação-montar-tudo-do-zero)
3. [A rotina do painel e do repositório](#3-a-rotina-do-painel-e-do-repositório)
4. [Renovar o token do GitHub (todo ano)](#4-renovar-o-token-do-github-todo-ano)
5. [Trocar a senha do painel](#5-trocar-a-senha-do-painel)
6. [Ligar um domínio próprio](#6-ligar-um-domínio-próprio)
7. [Voltar uma versão](#7-voltar-uma-versão)
8. [Limites do plano gratuito](#8-limites-do-plano-gratuito)
9. [CPU das Functions e as iterações da senha](#9-cpu-das-functions-e-as-iterações-da-senha)
10. [Problemas comuns](#10-problemas-comuns)

## 1. Como o catálogo funciona

- **GitHub:** um repositório **privado** na organização da loja guarda o código e o conteúdo. A branch `main` é o que está no ar. O conteúdo fica em `content/` (produtos, fotos, linhas, categorias, cores e configurações).
- **Cloudflare Pages:** a cada commit na `main`, roda `npm run build` (valida o conteúdo, reduz as fotos, gera os 3 PDFs e o site) e publica a pasta `out/`. Se o build falhar, a versão anterior continua no ar.
- **Pages Functions:** a API do painel (`functions/api/`, só em `/api/*`). É ela que guarda o token do GitHub e grava os commits.
- **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
- **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).

## 2. Primeira publicação: montar tudo do zero

Siga na ordem. Depois de cada passo, o **Confira** diz o que tem de aparecer; se não aparecer, não siga adiante. Este roteiro também serve para remontar o projeto, se um dia for preciso.

### 2.1 Contas (em nome da loja)

1. Crie a conta da Cloudflare (plano **Free**) com o e-mail da loja e adicione quem cuida do site como administrador (Manage Account → Members).
2. Crie uma **organização gratuita** no GitHub com o e-mail da loja e adicione quem cuida do site como **Owner**.

**Confira:** você entra nas duas contas com o seu usuário; na Cloudflare aparece "Workers & Pages"; na organização do GitHub, o seu papel é Owner. Nenhuma das duas pediu cartão de crédito.

### 2.2 Repositório

1. Na organização, crie um repositório **privado** chamado `catalogo`, vazio (sem README, sem licença).
2. No computador, na pasta do projeto:

   ```bash
   git remote add origin https://github.com/<organizacao>/catalogo.git
   git push -u origin main
   ```
3. Não crie regras de proteção (branch protection ou rulesets) na `main`: o painel grava direto nela.

**Confira:** a página do repositório mostra "Private", os commits e as pastas `content/`, `functions/` e `src/`.

### 2.3 Token do GitHub

1. GitHub → foto do perfil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Preencha:
   - **Token name:** `catalogo-painel`;
   - **Resource owner:** a organização da loja;
   - **Expiration:** 1 ano (o máximo que a organização permite, 366 dias);
   - **Repository access:** *Only select repositories* → `catalogo`;
   - **Permissions** → **Repository permissions** → **Contents:** *Read and write* (o *Metadata: Read-only* entra sozinho).
3. Clique em **Generate token** e deixe a página aberta: o token aparece **uma vez só** e vai direto para a Cloudflare no passo 2.6.
4. Anote na agenda a data de vencimento, com uma semana de folga (seção 4).

**Confira:** a lista de tokens mostra `catalogo-painel` com a data de vencimento; nas configurações da organização (Personal access tokens → Active tokens) ele aparece sem "pending" (token de Owner não precisa de aprovação).

### 2.4 Senha do painel e segredo da sessão

1. Escolha a senha do painel: **pelo menos 12 caracteres**, de preferência 4 ou 5 palavras aleatórias, guardada num gerenciador de senhas. É ela que a pessoa da loja vai usar.
2. Gere o hash da senha. Rode no **PowerShell** ou no Windows Terminal (assim o que você digita não aparece na tela; no Git Bash a digitação aparece):

   ```bash
   npm run gerar-hash-senha
   ```
   A saída é uma linha `ADMIN_SENHA_HASH=pbkdf2$10000$…$…`. O valor é **tudo depois do `=`**.
3. Gere o segredo da sessão (32 bytes aleatórios):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

**Confira:** o hash começa com `pbkdf2$10000$` e tem 4 partes separadas por `$`; o segredo tem 44 caracteres terminados em `=`.

### 2.5 Projeto no Cloudflare Pages

1. **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**. Autorize o app do Cloudflare Pages na organização da loja, só no repositório `catalogo`.
2. Configure:
   - **Project name:** por exemplo `realacessorios` (o site fica em `https://realacessorios.pages.dev`; se o nome estiver ocupado, escolha outro);
   - **Production branch:** `main`;
   - **Framework preset:** *None*;
   - **Build command:** `npm run build`;
   - **Build output directory:** `out`;
   - **Root directory:** em branco.
3. Em **Environment variables**, antes do primeiro deploy:
   - `SITE_URL` = `https://<projeto>.pages.dev` (o endereço do passo anterior, sem barra no fim);
   - `NODE_VERSION` = `22`.
4. **Save and Deploy**.
5. Depois, em **Settings** → **Variables and Secrets**, confira que `SITE_URL` e `NODE_VERSION` valem também para **Preview**: sem `SITE_URL`, o build de qualquer outra branch falha de propósito.

**Confira:** o deploy termina com *Success* em poucos minutos; no log aparecem "Conteúdo válido: 16 produtos", "PDFs prontos: 3 arquivo(s)" e "Índices prontos"; `https://<projeto>.pages.dev` abre o catálogo. Se o log parar em "Defina a variável de build SITE_URL", cadastre a variável e use **Retry deployment**.

### 2.6 Segredos, variáveis e KV das Functions

1. **Workers & Pages** → **KV** → **Create namespace** → `catalogo-limites`.
2. No projeto: **Settings** → **Bindings** → **Add** → **KV namespace**: *Variable name* `LIMITES`, namespace `catalogo-limites` (em **Production**).
3. **Settings** → **Variables and Secrets** → **Production** → **Add**:

   | Nome | Tipo | Valor |
   |---|---|---|
   | `ADMIN_SENHA_HASH` | Secret | o hash do passo 2.4 (cole como está, com os `$`) |
   | `SESSAO_SEGREDO` | Secret | o segredo do passo 2.4 |
   | `GITHUB_TOKEN` | Secret | o token do passo 2.3 |
   | `GITHUB_REPO` | Text | `<organizacao>/catalogo` |
   | `GITHUB_BRANCH` | Text | `main` |
   | `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` | Text | o endereço da página **Deployments** do projeto (copie da barra do navegador) |

   O último é o link "Ver as implantações na Cloudflare" que o painel mostra quando uma publicação não entra no ar.
4. **Settings** → **Build** → **Build cache** → **Enable** (os builds ficam mais rápidos).
5. Variáveis novas só valem para os próximos deploys: **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.

**Confira:** com o deploy novo no ar, rode no computador:

```bash
npm run conferir -- https://<projeto>.pages.dev
```

Tem de terminar em **"11 de 11 conferências passaram."** Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam; se "API (Pages Functions)" falhar com 404, as Functions não foram publicadas (confira se a pasta `functions/` está no repositório e o log do build).

### 2.7 Entrar no painel

1. Abra `https://<projeto>.pages.dev/admin` e entre com a senha.
2. Teste uma senha errada: a resposta "Senha incorreta" demora cerca de 1 segundo.

**Confira:** a lista mostra os 16 produtos, e recarregar a página não pede a senha de novo (a sessão dura 7 dias). Se nenhuma senha funcionar, veja a seção 5 (o `$` do hash).

### 2.8 Uma publicação de ponta a ponta

1. Em **Configurações**, mude o subtítulo da página inicial (por exemplo, acrescente "(teste)") e clique em **Publicar** → **Publicar agora**. Anote a hora.
2. Espere o "No ar ✓ (site e PDFs atualizados)" e anote a hora de novo (o critério é até 5 minutos).
3. Confira o subtítulo novo na página inicial.
4. Em **Histórico**, use **Desfazer a última publicação** e espere o "No ar ✓" outra vez.

**Confira:** o site volta ao subtítulo de antes; o histórico do GitHub tem os dois commits ("Painel: altera Configurações" e "Painel: volta o catálogo para a versão…"). Guarde os dois tempos: a fase 6b usa.

### 2.9 Antes de divulgar aos lojistas

- **Obrigatório:** a loja confirma que o WhatsApp **(49) 3555-2636** recebe mensagens (é para lá que os pedidos vão). Se for outro número, mude em **Configurações** pelo painel.
- **Pode ser depois:** as pendências do spec §17 (cores reais das coleiras de polipropileno, referências por tamanho, cintos 16911 e 894, divergências das refs. 1547, 1690 e 1667, fotos novas). A loja resolve todas pelo painel; os marcadores "a revisar" só aparecem lá.

## 3. A rotina do painel e do repositório

- **O conteúdo é do painel; o código é do Git.** A loja muda produtos, fotos, linhas, cores e configurações pelo painel; cada publicação vira um commit na `main` do GitHub.
- **Antes de mexer no código, `git pull`.** O `content/` do seu computador fica para trás a cada publicação da loja. Não edite `content/` à mão: se for inevitável, faça commit e push na hora e avise a loja (um rascunho aberto no painel vai mostrar conflito).
- **O rascunho fica neste navegador.** Enquanto não publica, o que a pessoa fez está só no navegador em que ela trabalhou (outro computador ou o celular não veem). Limpar os dados do navegador apaga o rascunho.
- **Fotos novas ficam no navegador até publicar.** Elas só vão para o GitHub na publicação.
- **Juntar alterações antes de publicar.** Cada publicação é um build, e o plano gratuito tem 500 por mês.
- **Conflito se resolve item por item.** Se outra publicação mexeu num item que o rascunho também mexeu, o painel mostra o conflito com duas saídas: "Manter a minha versão" ou "Descartar minhas alterações neste item".
- **Testes ponta a ponta:** rodam sobre a cópia fixa do conteúdo inicial (`npm run build:teste`), não sobre o `content/` de hoje.
- **Logs da API:** **Workers & Pages** → projeto → **Deployments** → o deploy → **Functions** → **Begin log stream**. Os erros do GitHub aparecem como `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`; o token nunca aparece no log.

## 4. Renovar o token do GitHub (todo ano)

Quando o token vence, o painel abre mas não publica, e mostra "A conexão com o GitHub expirou. Avise quem cuida do site…". Renove uma semana antes:

1. Gere um token novo como no passo 2.3 (ou use **Regenerate token** no token atual).
2. Na Cloudflare: **Settings** → **Variables and Secrets** → **Production** → `GITHUB_TOKEN` → **Edit** → cole o novo → **Save**.
3. **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.
4. Abra o painel: a lista de produtos carrega (é o token que busca o catálogo).
5. Apague o token antigo no GitHub.

## 5. Trocar a senha do painel

1. `npm run gerar-hash-senha` no PowerShell, com a senha nova (seção 2.4).
2. Cloudflare: `ADMIN_SENHA_HASH` → **Edit** → cole o valor depois do `=` → **Save** → **Retry deployment**.
3. Entre no painel com a senha nova.

**Sessões abertas** continuam valendo por até 7 dias. Para tirar todo mundo na hora, troque também o `SESSAO_SEGREDO` (passo 2.4).

**O `$` do hash.** O valor tem `$` (`pbkdf2$10000$…`). No painel da Cloudflare, cole como está. Em um terminal, nunca escreva `echo "pbkdf2$10000$…"` com aspas duplas: o terminal troca `$1…` por nada. Se a senha certa nunca entra e o `npm run conferir` diz "ADMIN_SENHA_HASH (formato inválido)", foi isso: cadastre o valor de novo pelo painel da Cloudflare.

**Muitas tentativas:** 5 senhas erradas em 15 minutos bloqueiam aquele endereço de internet pelo resto dos 15 minutos ("Muitas tentativas. Tente novamente em N minutos").

## 6. Ligar um domínio próprio

1. No projeto: **Custom domains** → **Set up a custom domain** → por exemplo `catalogo.realacessoriosloja.com.br`.
   - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
   - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
3. `npm run conferir -- https://catalogo.realacessoriosloja.com.br` tem de dar 11 de 11.
4. No painel, entre de novo (a sessão é por endereço).
5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
   - *If incoming requests match:* **URI Path** *equals* `/api/login`;
   - *With the same characteristics:* IP;
   - *When rate exceeds:* 5 requests per 10 seconds;
   - *Then take action:* **Block**, por 10 seconds.

   O plano gratuito tem 1 regra, com período e bloqueio de 10 segundos. Sem domínio na Cloudflare (só o `pages.dev`) não há onde criar a regra: a defesa é a senha longa, o PBKDF2 e o limite de 100 mil requisições por dia das Functions.

O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega por ele para o domínio, use **Bulk Redirects** da conta (gratuito).

## 7. Voltar uma versão

- **Conteúdo (o normal):** painel → **Histórico** → **Voltar para esta versão** (qualquer uma das últimas 20 publicações) ou **Desfazer a última publicação**. O painel cria um commit novo com o `content/` daquela versão; o código não muda. Só funciona sem rascunho pendente (publique ou descarte antes).
- **Catálogo publicado quebrado:** se o painel disser "O catálogo publicado tem problemas", o **Histórico** continua abrindo para voltar a uma versão boa.
- **Código:** Cloudflare → **Deployments** → um deploy de produção anterior → **⋯** → **Rollback to this deployment** (volta na hora, sem mudar o GitHub; o próximo commit publica de novo). Para desfazer de vez, `git revert` e push.

## 8. Limites do plano gratuito

| Recurso | Limite | O que gasta |
|---|---|---|
| Builds do Pages | 500 por mês, 1 por vez, até 20 minutos | cada publicação do painel e cada push |
| Arquivos do site | 20.000, até 25 MiB cada | hoje uns 300 (4 variantes por foto, 3 PDFs) |
| Pages Functions | 100.000 requisições por dia, 10 ms de CPU por requisição | só o painel usa |
| Workers KV | 1.000 gravações e 100.000 leituras por dia | só as senhas erradas gravam |
| API do GitHub | 5.000 requisições por hora com o token | umas 6 por publicação |
| Custo | **R$ 0** | nenhum cartão cadastrado; a conta mostra o plano Free |

## 9. CPU das Functions e as iterações da senha

- **Onde ver:** **Workers & Pages** → projeto → **Functions Metrics**: "CPU time per execution" (mediana e percentis) e "Invocation Statuses" (*Exceeded Resources* tem de ficar em zero).
- **A senha é a parte cara:** o PBKDF2 do login. O número de iterações vai dentro do hash (`pbkdf2$10000$…`, padrão 10.000).
- **Se o login passar de uns 8 ms de mediana, ou aparecer *Exceeded Resources*,** gere o hash com menos iterações e troque o `ADMIN_SENHA_HASH` (seção 5):

  ```bash
  npm run gerar-hash-senha -- --iteracoes 5000
  ```
  O mínimo é 1.000 e o máximo, 100.000. Use o maior número que couber: mais iterações deixam mais lento quem tenta adivinhar a senha.

## 10. Problemas comuns

| O que aparece | Causa provável | O que fazer |
|---|---|---|
| "A conexão com o GitHub expirou" | token vencido ou apagado | seção 4 |
| "Não encontramos o repositório ou a branch no GitHub" | `GITHUB_REPO` ou `GITHUB_BRANCH` errados, ou token sem acesso ao repositório | confira as variáveis e o token (seção 2.3) |
| "O GitHub pediu uma pausa" | limite de requisições do GitHub | espere alguns minutos |
| "A publicação não entrou no ar" (depois de 10 minutos) | o build falhou; o site continua na versão anterior | abra o link das implantações, leia o log do build e, se preciso, volte uma versão (seção 7) |
| A senha certa não entra | o `$` do hash se perdeu no cadastro | seção 5 |
| "Muitas tentativas" | 5 senhas erradas em 15 minutos | espere o tempo indicado |
| "Falta configurar na Cloudflare: …" | variável ou segredo sem cadastro | seção 2.6 e **Retry deployment** |
| Build falha com "PASTA_DO_CONTEUDO não vale no build da Cloudflare" | a variável do build de teste foi cadastrada no projeto | apague a variável e use **Retry deployment** |
| Build falha na validação do conteúdo | alguém mexeu em `content/` fora do painel | corrija o arquivo ou volte uma versão pelo painel (seção 7) |
| O painel fica em "Carregando o painel…" | JavaScript bloqueado ou navegador muito antigo | use um navegador atualizado |
