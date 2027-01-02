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
11. [Área do cliente](#11-área-do-cliente)
12. [Incidente com dados de clientes](#12-incidente-com-dados-de-clientes)
13. [O produto em 3D](#13-o-produto-em-3d)

## 1. Como o catálogo funciona

- **GitHub:** um repositório **privado** (na conta de quem cuida do site ou numa organização da loja) guarda o código e o conteúdo. A branch `main` é o que está no ar. O conteúdo fica em `content/` (produtos, fotos, linhas, categorias, cores, configurações e preços).
- **Cloudflare Pages:** a cada commit na `main`, roda `npm run build` (valida o conteúdo, reduz as fotos, gera os 3 PDFs e o site) e publica a pasta `out/`. Se o build falhar, a versão anterior continua no ar.
- **Pages Functions:** a API do painel (`functions/api/`, só em `/api/*`). É ela que guarda o token do GitHub e grava os commits.
- **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
- **Preços (fase 8a).** Os preços por categoria (Lojista e Atacado) ficam em `content/precos.json`, gravado pela tela **Preços** do painel, em centavos. O build só confere esse arquivo (preço de produto ou tamanho que não existe derruba o build) e **nunca o publica**: nenhuma página, índice ou PDF tem preço, e o `npm run conferir` confirma que `/precos.json` e `/content/precos.json` dão 404. A tela também baixa e importa uma planilha do Excel (fase 8a2), lida e gravada no próprio navegador: a planilha não passa por servidor nenhum. Os preços só vão aparecer para os clientes com a área do cliente (fase 8b).
- **Clientes (fase 8b).** Os clientes que verão os preços ficam num banco **D1** da Cloudflare (binding `DB`, só em Produção), e não no Git: os dados pessoais nunca entram no repositório. A tela **Clientes** do painel grava nele na hora, sem publicar, e as tabelas são criadas sozinhas na primeira requisição. Os e-mails aos clientes (aprovação, boas-vindas e recusa) saem pelo **Resend**, com a chave `RESEND_API_KEY`. O passo a passo está na seção 11.
- **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).
- **Dois tipos de endereço.** O endereço principal, `https://<projeto>.pages.dev`, é o site de verdade e sempre mostra a publicação mais recente. Cada build também ganha um link com um número na frente (`https://<número>.<projeto>.pages.dev`): é um retrato daquela versão e nunca se atualiza. Use e divulgue só o endereço principal. O `/versao.json` de cada endereço diz de qual commit ele é.
- **A marca.** O nome da loja (nos títulos das páginas, no rodapé, na mensagem do WhatsApp e nos PDFs), o e-mail, o telefone, o endereço, as redes sociais e o slogan vêm de **Configurações** no painel. Instagram, Facebook e slogan podem ficar vazios, e o que estiver vazio não aparece. O logo e os ícones do site saem do PDF do logo da loja, `assets/marca/logo-pacce.pdf`, pelo `npm run logos`. Esse passo conhece este PDF (as cores e a posição de cada parte do logo): trocar o arquivo por um logo de outro desenho **não é só substituir**, pede ajuste no programa que lê o PDF (`scripts/marca/logo-do-pdf.ts`) e nos testes dele, então peça a quem programa. Trocar nome, e-mail, redes e slogan não pede isso: é só em **Configurações**.

## 2. Primeira publicação: montar tudo do zero

Siga na ordem. Depois de cada passo, o **Confira** diz o que tem de aparecer; se não aparecer, não siga adiante. Este roteiro também serve para remontar o projeto, se um dia for preciso.

### 2.1 Contas

O melhor é que as contas fiquem **em nome da loja**, para o catálogo não depender do login de uma pessoa. Se isso não for possível agora, crie as contas no e-mail de quem cuida do site (foi assim na primeira publicação) e passe para a loja depois (veja o fim desta seção).

1. Crie a conta da Cloudflare (plano **Free**), de preferência com o e-mail da loja. Quem cuida do site entra como administrador (Manage Account → Members).
2. No GitHub, o repositório pode ficar na conta de quem cuida do site ou numa **organização gratuita**, criada com o e-mail da loja e com quem cuida do site como **Owner**. Os dois jeitos funcionam; o que muda está indicado nos passos 2.2, 2.3, 2.5 e 2.6.

**Confira:** você entra nas duas contas; na Cloudflare aparece "Workers & Pages"; se criou a organização, o seu papel nela é Owner. Nenhuma das duas pediu cartão de crédito.

**Passar para a loja depois:** na Cloudflare, convide o e-mail da loja em Manage Account → Members, como administrador. No GitHub, o repositório pode ser transferido para uma organização, mas aí o dono muda: o token (2.3) e a conexão do projeto no Pages (2.5) podem ter de ser refeitos, e o `GITHUB_REPO` (2.6) passa a ter o novo dono.

### 2.2 Repositório

1. Na conta (ou organização) escolhida em 2.1, crie um repositório **privado** chamado `catalogo`, vazio (sem README, sem licença).
2. No computador, na pasta do projeto:

   ```bash
   git remote add origin https://github.com/<dono>/catalogo.git
   git push -u origin main
   ```
   (`<dono>` é o nome da conta ou da organização do GitHub.)
3. Não crie regras de proteção (branch protection ou rulesets) na `main`: o painel grava direto nela.

**Confira:** a página do repositório mostra "Private", os commits e as pastas `content/`, `functions/` e `src/`.

### 2.3 Token do GitHub

1. GitHub → foto do perfil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Preencha:
   - **Token name:** `catalogo-painel`;
   - **Resource owner:** o dono do repositório (a sua conta ou a organização);
   - **Expiration:** 1 ano (366 dias);
   - **Repository access:** *Only select repositories* → `catalogo`;
   - **Permissions** → **Repository permissions** → **Contents:** *Read and write* (o *Metadata: Read-only* entra sozinho).
3. Clique em **Generate token** e deixe a página aberta: o token aparece **uma vez só** e vai direto para a Cloudflare no passo 2.6.
4. Anote na agenda a data de vencimento, com uma semana de folga (seção 4).

**Confira:** a lista de tokens mostra `catalogo-painel` com a data de vencimento. Se o dono é uma organização, nas configurações dela (Personal access tokens → Active tokens) o token aparece sem "pending" (token de Owner não precisa de aprovação); numa conta pessoal não há essa tela.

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

> **Atenção: crie um projeto *Pages*, e não um *Worker*.** A tela de criação da Cloudflare mostra os dois. O formulário do Pages tem **Framework preset** e **Build output directory** e **não** tem *Deploy command*. Se o formulário pedir um *Deploy command* (`npx wrangler deploy`), ou se o log do build terminar falando em `Worker Name`, `OpenNext` e `wrangler deploy`, você criou um Worker: o build do catálogo passa, o deploy falha e nada é publicado. Apague o Worker (**Settings** → **Delete**) e recomece em **Create application** → **Pages** → **Connect to Git**.

1. **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**. Autorize o app do Cloudflare Pages na conta (ou organização) dona do repositório, só no repositório `catalogo`.
2. Configure:
   - **Project name:** por exemplo `pacce-catalogo` (o site fica em `https://pacce-catalogo.pages.dev`). Se o nome estiver ocupado, a Cloudflare sugere outro, com um sufixo (como `catalogo-3yn`): **anote o endereço final**, porque o `SITE_URL` tem de ser exatamente ele;
   - **Production branch:** `main`;
   - **Framework preset:** *None*;
   - **Build command:** `npm run build`;
   - **Build output directory:** `out`;
   - **Root directory:** em branco.
3. Em **Environment variables**, antes do primeiro deploy:
   - `SITE_URL` = `https://<projeto>.pages.dev` (o endereço final do passo anterior, e não o de exemplo; sem barra no fim);
   - `NODE_VERSION` = `22`.
4. **Save and Deploy**.
5. Depois, em **Settings** → **Variables and Secrets**, confira que `SITE_URL` e `NODE_VERSION` valem também para **Preview**: sem `SITE_URL`, o build de qualquer outra branch falha de propósito.

**Confira:** o deploy termina com *Success* em poucos minutos; no log aparecem "Conteúdo válido: 16 produtos", "PDFs prontos: 3 arquivo(s)" e "Índices prontos"; `https://<projeto>.pages.dev` abre o catálogo. Se o log parar em "Defina a variável de build SITE_URL", cadastre a variável e use **Retry deployment**.

Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) acusa no `robots.txt` e no sitemap, e os QR codes dos PDFs e o botão "Ver no catálogo online e fazer o pedido" de cada produto ficam apontando para o lugar errado: corrija a variável em Production e em Preview e use **Retry deployment**.

### 2.6 Segredos, variáveis e KV das Functions

1. Abra a página **Workers KV** (no menu lateral; se não achar, digite "KV" na busca do painel da Cloudflare) → **Create instance** → nome `catalogo-limites` → **Create**.
2. No projeto (**Workers & Pages** → o projeto): **Settings** → **Bindings** → **Add** → **KV namespace**: *Variable name* `LIMITES`, *KV namespace* `catalogo-limites` (em **Production**).
3. **Settings** → **Variables and Secrets** → **Production** → **Add**:

   | Nome | Tipo | Valor |
   |---|---|---|
   | `ADMIN_SENHA_HASH` | Secret | o hash do passo 2.4 (cole como está, com os `$`) |
   | `SESSAO_SEGREDO` | Secret | o segredo do passo 2.4 |
   | `GITHUB_TOKEN` | Secret | o token do passo 2.3 |
   | `GITHUB_REPO` | Text | `<dono>/catalogo` (o dono da 2.2: a conta ou a organização) |
   | `GITHUB_BRANCH` | Text | `main` |
   | `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` | Text | o endereço da página **Deployments** do projeto (copie da barra do navegador) |

   - **Secret** é o valor guardado cifrado: no formulário, escolha o tipo *Secret* ou clique em **Encrypt** (o nome muda conforme a versão do painel). Depois de salvo, ninguém vê o valor, nem você. **Text** é o tipo comum (*Plaintext*).
   - O último é o link "Ver as implantações na Cloudflare" que o painel mostra quando uma publicação não entra no ar.
4. **Settings** → **Build** → **Build cache** → **Enable** (os builds ficam mais rápidos).
5. Variáveis novas só valem para os próximos deploys: **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.

**Confira:** com o deploy novo no ar, rode no computador:

```bash
npm run conferir -- https://<projeto>.pages.dev
```

Tem de terminar em **"18 de 18 conferências passaram."**
- Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
- Se "API (Pages Functions)", "API da tela Clientes", "API da área do cliente", "Preços só para quem entrou" ou "Histórico de pedidos só para quem entrou" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
- Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.

### 2.7 Entrar no painel

1. Abra `https://<projeto>.pages.dev/admin` e entre com a senha.
2. Teste uma senha errada: a resposta "Senha incorreta" demora cerca de 1 segundo.

**Confira:** a lista mostra os 16 produtos, e recarregar a página não pede a senha de novo (a sessão dura 7 dias). Se nenhuma senha funcionar, veja a seção 5 (o `$` do hash).

### 2.8 Uma publicação de ponta a ponta

1. Em **Configurações**, mude o subtítulo da página inicial (por exemplo, acrescente "(teste)") e clique em **Publicar** → **Publicar agora**. Anote a hora.
2. Espere o "No ar ✓ (site e PDFs atualizados)" e anote a hora de novo (o critério é até 5 minutos).
3. Confira o subtítulo novo na página inicial.
4. Em **Histórico**, use **Desfazer a última publicação** e espere o "No ar ✓" outra vez.

**Confira:** o site volta ao subtítulo de antes; o histórico do GitHub tem os dois commits ("Painel: altera Configurações" e "Painel: volta o catálogo para a versão…"). Guarde os dois tempos: a conferência final (2.9) usa.

**Atenção ao endereço:** para ver o site atualizado, abra sempre o endereço principal (`https://<projeto>.pages.dev`) e recarregue com Ctrl+F5. Os links com um número na frente (a Cloudflare os mostra na lista **Deployments**, e o check do commit no GitHub traz um deles) são retratos de uma versão antiga e não se atualizam: quem abre um deles vê o catálogo de quando aquele build foi feito.

### 2.9 Conferência final (uma vez)

Depois de 2.8 e antes de divulgar. Cada linha diz quem faz e o que tem de acontecer. Anote numa cópia desta lista o que sair diferente: é o que falta corrigir. Nada aqui pede senha ou token além de entrar no painel.

**Os critérios de sucesso do catálogo:**

| # | O que fazer | Quem | Tem de acontecer |
|---|---|---|---|
| 1 | Em https://pagespeed.web.dev/, com a opção **Celular** (*Mobile*), medir as 5 páginas: `/`, `/linha/pet`, `/p/coleira-dupla-de-polipropileno`, `/p/bainha-couro-para-facao` e `/pedido` (com o endereço `https://<projeto>.pages.dev` na frente) | quem cuida do site, ou o agente pelo navegador | **Desempenho** e **Acessibilidade** com 90 ou mais em todas. A medida varia uns pontos: se uma ficar abaixo, meça de novo e anote os dois números |
| 2 | Os tempos de 2.8 | quem cuida do site | do clique em **Publicar agora** até o **No ar ✓**, até 5 minutos |
| 3 | Cadastrar um produto de teste com uma foto e grade, publicar, ver no site e no PDF completo; depois excluir e publicar de novo | a pessoa da loja, só com o guia do painel | consegue sozinha; o produto aparece no site e no PDF em até 5 minutos; a foto mostra "Processando" logo depois de publicar e aparece sozinha quando chega o **No ar ✓** |
| 4 | Montar e enviar um pedido de 3 produtos e 35 unidades, uma vez no celular e outra no computador | alguém de fora da loja (um lojista de confiança) | menos de 3 minutos em cada |
| 5 | A linha "PDF completo" do `npm run conferir` | quem cuida do site | até 8 MB |
| 6 | Custo: na Cloudflare, **Manage Account** → **Billing**; no GitHub, a conta (ou a organização) dona do repositório → **Settings** → **Billing and licensing** (em telas antigas, *Billing and plans*) | quem cuida do site | as duas no plano **Free**, sem cartão cadastrado |
| 7 | CPU das Functions: sair e entrar no painel umas 10 vezes e abrir as telas; no dia seguinte, **Workers & Pages** → o projeto → **Functions Metrics** | quem cuida do site | "CPU time per execution" com mediana até uns 8 ms e *Exceeded resources* em zero. Se passar, siga a seção 9 |

**Em aparelho de verdade (um Android com o Chrome e um iPhone com o Safari), feito por quem cuida do site:**

| # | O que fazer | Tem de acontecer |
|---|---|---|
| 8 | No site, num produto com grade, tocar numa célula com "0" e digitar 3 | a célula fica com "3" (o 3 substitui o 0, não vira "03" nem "30"), principalmente no iPhone |
| 9 | Um pedido pequeno, com **Enviar pelo WhatsApp** | o WhatsApp abre na conversa com o número da loja, com a mensagem pronta |
| 10 | Um pedido grande: muitos tamanhos e cores, até a mensagem passar de 3.000 caracteres | aparece "A mensagem ficou longa para ir direto no link. Ela já foi copiada: cole a mensagem na conversa do WhatsApp."; o WhatsApp abre sem texto e, ao colar, vem a mensagem inteira. Se o navegador não deixar copiar (acontece no Safari do iPhone), aparece no lugar "A mensagem ficou longa para ir direto no link. Copie o texto abaixo e cole na conversa do WhatsApp." com o texto para copiar à mão: também é o previsto, e a mensagem inteira tem de chegar na conversa |
| 11 | No painel, num produto, **Tirar foto** | a câmera abre; a foto entra no produto já em pé |
| 12 | No iPhone, escolher uma foto da galeria (as do iPhone são HEIC) | a foto entra normalmente (o iPhone a converte), ou aparece "Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo."; nunca uma foto quebrada |
| 13 | No computador, uma foto com mais de 25 MB | "A foto tem N MB e o limite é de 25 MB. Reduza a foto antes de enviar." |
| 14 | No iPhone, o painel numa aba privada do Safari: entrar, editar um produto e recarregar a aba | o painel funciona e publica; ao recarregar, ou o rascunho continua, ou o painel avisa "Este navegador não permite guardar o rascunho: ele se perde se você fechar a página." Nunca perde a edição sem avisar |
| 15 | Com o leitor de tela (TalkBack no Android, VoiceOver no iPhone): a lista de produtos do painel e a grade de um produto no site | cada item é lido com o nome; os botões ↑ e ↓ dizem o que fazem; cada célula da grade diz o tamanho e a cor |
| 16 | O painel num celular de tela estreita (como um iPhone SE) | nada fica cortado e a página não rola para o lado |

**Opcional, um conflito de verdade:** no painel, mude o nome de um produto sem publicar. Em outra aba, no GitHub, abra `content/produtos/<id>.json` desse produto → o lápis (*Edit*) → mude o `"resumo"` → **Commit changes**. Volte ao painel e recarregue: aparece o conflito, com "Manter a minha versão" e "Descartar minhas alterações neste item". Escolha uma, publique e, se quiser, use **Desfazer a última publicação**.

### 2.10 Antes de divulgar aos lojistas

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
- **Endereços antigos.** Na fase 7b, os 8 cintos viraram 4 produtos (o tipo de cinta virou variante) pelo `scripts/mesclar-cintos.ts`, que rodou uma vez só. Os 7 endereços antigos continuam valendo: o `public/_redirects` leva cada um ao produto novo. Excluir um produto pelo painel tira o endereço dele do ar; para um endereço antigo levar a outro produto, quem programa acrescenta uma linha nesse arquivo. O redirecionamento leva a query string junto (`?ref=` de um link antigo chega ao produto novo) e vale só para o endereço sem barra final. **Cuidado ao voltar no tempo:** se o conteúdo for restaurado para uma versão anterior à 7b (os 8 cintos antigos), tire também as 7 linhas do `public/_redirects`; senão os endereços antigos continuam levando a produtos que não existem mais.
- **Logs da API:** **Workers & Pages** → projeto → **Deployments** → o deploy → **View details** → **Functions** → **Begin log stream**. O log não fica guardado: só aparece o que acontece com a página aberta, então abra o log e repita o que deu erro.
  - Os erros do GitHub aparecem como `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`; o token nunca aparece no log.
  - Exemplos: `HTTP 401 (autenticacao) — Bad credentials` é o token vencido ou apagado (seção 4); `HTTP 403 (sem-permissao) — Resource not accessible by personal access token (permissões aceitas: contents=write)` é o token sem a permissão (seção 10); `HTTP 404 (nao-encontrado)` é o `GITHUB_REPO` errado ou o token sem o repositório.

## 4. Renovar o token do GitHub (todo ano)

Quando o token vence, o painel não abre: mostra "Não foi possível abrir o painel" e "A conexão com o GitHub expirou. Avise quem cuida do site…". O site público continua no ar. Renove uma semana antes:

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

1. No projeto: **Custom domains** → **Set up a custom domain** → por exemplo `catalogo.pacce.com.br`.
   - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
   - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 18 de 18.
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
| D1 (banco dos clientes) | 500 MB por banco, 5 milhões de linhas lidas e 100.000 gravadas por dia | a tela Clientes: dezenas de clientes cabem com muita folga |
| Resend (e-mails) | 3.000 por mês e 100 por dia | um e-mail por aprovação, boas-vindas ou recusa, por código pedido e por pedido de cadastro |
| Turnstile (verificação contra robôs) | grátis, sem limite de verificações | uma verificação por pedido de código |
| Custo | **R$ 0** | nenhum cartão cadastrado; a conta mostra o plano Free |

## 9. CPU das Functions e as iterações da senha

- **Onde ver:** **Workers & Pages** → projeto → **Functions Metrics**: "CPU time per execution" (mediana e percentis) e "Invocation Statuses" (*Exceeded Resources* tem de ficar em zero).
- **A senha é a parte cara:** o PBKDF2 do login. O número de iterações vai dentro do hash (`pbkdf2$10000$…`, padrão 10.000).
- **Por que 10.000:** no computador de desenvolvimento, o PBKDF2 com 10.000 iterações gasta de 2 a 3 ms; a Cloudflare usa a mesma criptografia nativa do navegador (WebCrypto), então o login deve ficar bem abaixo dos 10 ms do plano gratuito. A conferência final (2.9, item 7) confirma com o número de verdade.
- **Se o login passar de uns 8 ms de mediana, ou aparecer *Exceeded Resources*,** gere o hash com menos iterações e troque o `ADMIN_SENHA_HASH` (seção 5):

  ```bash
  npm run gerar-hash-senha -- --iteracoes 5000
  ```
  O mínimo é 1.000 e o máximo, 100.000. Use o maior número que couber: mais iterações deixam mais lento quem tenta adivinhar a senha.

## 10. Problemas comuns

| O que aparece | Causa provável | O que fazer |
|---|---|---|
| "A conexão com o GitHub expirou" | token vencido ou apagado | seção 4 |
| "O token do GitHub não tem a permissão de que o painel precisa" | o token não tem *Contents: Read and write* (sem leitura, o painel não abre; só com leitura, abre mas não publica) | GitHub → **Settings** → **Developer settings** → **Fine-grained tokens** → `catalogo-painel` → **Edit** → *Contents: Read and write* → **Update**. O valor do token não muda: a Cloudflare não precisa de nada |
| "Não encontramos o repositório ou a branch no GitHub" | `GITHUB_REPO` ou `GITHUB_BRANCH` errados, ou token sem acesso ao repositório | confira as variáveis e o token (seção 2.3) |
| "O GitHub pediu uma pausa" | limite de requisições do GitHub | espere alguns minutos |
| "A publicação não entrou no ar" (depois de 10 minutos) | o build falhou; o site continua na versão anterior | abra o link das implantações, leia o log do build e, se preciso, volte uma versão (seção 7) |
| A senha certa não entra | o `$` do hash se perdeu no cadastro | seção 5 |
| "Muitas tentativas" | 5 senhas erradas em 15 minutos | espere o tempo indicado |
| "Falta configurar na Cloudflare: …" | variável ou segredo sem cadastro | seção 2.6 e **Retry deployment** |
| Build falha com "PASTA_DO_CONTEUDO não vale no build da Cloudflare" | a variável do build de teste foi cadastrada no projeto | apague a variável e use **Retry deployment** |
| Build falha na validação do conteúdo | alguém mexeu em `content/` fora do painel | corrija o arquivo ou volte uma versão pelo painel (seção 7) |
| O painel fica em "Carregando o painel…" | JavaScript bloqueado ou navegador muito antigo | use um navegador atualizado |
| O Publicar agora fica desabilitado | há erro de validação (o quadro vermelho Corrija antes de publicar), conflito ou nada alterado | siga o guia do painel, seção 9 |
| O site mostra uma versão antiga (menos produtos, o produto novo não aparece) mesmo com o painel em No ar ✓ | você está num link de implantação (com um número na frente do endereço) ou numa aba antiga | abra o endereço principal e recarregue com Ctrl+F5; o `/versao.json` mostra o commit no ar, para comparar com o do GitHub |
| O build passa, mas falha em `npx wrangler deploy` (o log fala em Worker e OpenNext) | o projeto foi criado como Worker, e não como Pages | apague o Worker e recrie pelo caminho do Pages (aviso da seção 2.5) |
| O `npm run conferir` acusa o `SITE_URL` (o `robots.txt` e o sitemap citam outro endereço) | a variável tem um endereço diferente do real, ou o de exemplo | corrija o `SITE_URL` em Production e em Preview (seção 2.5) e use **Retry deployment** |
| A tela Clientes diz "A lista de clientes ainda não foi ligada" | o banco D1 não foi criado ou não está ligado como `DB` em Production (nas prévias ele nunca fica ligado) | seção 11.1 |
| A tela Clientes avisa "Os e-mails ainda não estão ligados" | falta a chave `RESEND_API_KEY` | seção 11.2 |
| No site, "Não deu para confirmar que você não é um robô" | a verificação contra robôs não passou, ou o `TURNSTILE_SECRET` não é o par da chave pública (seção 11.3) | recarregue a página; se repetir para todos, confira as duas chaves do Turnstile |
| O cliente diz que o código não chega | o e-mail não tem cadastro aprovado (a tela é a mesma de propósito), foi para o spam, ou o Resend está desligado ou no limite do dia | confira na tela Clientes se ele está ativo e com o e-mail certo; se estiver, peça que olhe o spam |
| "Muitos códigos pedidos" ou "Muitos pedidos de cadastro" | o limite contra abuso: 5 códigos por e-mail e 20 por conexão por hora, e 5 pedidos de cadastro por conexão por dia | espere o tempo da mensagem; um cliente de verdade raramente chega lá |
| "O e-mail não foi enviado; avise o cliente pelo WhatsApp." | limite do dia do Resend (100), domínio que deixou de estar verificado ou Resend fora do ar | avise o cliente; se repetir, confira o domínio e a chave no Resend (seção 11.2) |
| "O 3D não abriu. Confira a conexão e toque de novo" | a internet caiu enquanto o modelo (até 1,6 MB) era baixado | toque de novo em **Ver em 3D**; se acontecer com todos, rode o `npm run conferir`: a conferência Modelos em 3D guardados por um ano diz se falta algum arquivo |
| "O 3D parou." | o aparelho ficou sem memória de vídeo, por exemplo com muitas abas abertas | toque de novo em **Ver em 3D**; se repetir, feche outras abas |
| "Este aparelho não consegue mostrar o 3D" | navegador antigo, sem WebGL 2, ou com o WebGL desligado | use um navegador atualizado; a foto continua valendo |

## 11. Área do cliente

A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta; desde a 8b3, o cliente que entra vê os preços da categoria dele na página do produto, no pedido e na mensagem do WhatsApp; desde a 8c, o pedido que ele manda pelo WhatsApp fica guardado em "Seus pedidos", em Minha conta, onde ele o repete. Tudo isso só aparece depois do último passo da seção 11.4. Até lá, o site público continua igual, e nenhum preço sai do servidor.

### 11.1 Banco dos clientes (D1)

Não depende de nada: dá para fazer a qualquer hora. Sem ele, a tela Clientes diz que a lista ainda não foi ligada.

1. No painel da Cloudflare, abra **Storage & Databases** → **D1 SQL Database** (se não achar, digite "D1" na busca) → **Create Database** → nome `catalogo-clientes` → deixe a localização automática → **Create**.
2. No projeto (**Workers & Pages** → o projeto): **Settings** → **Bindings** → **Add** → **D1 database**: *Variable name* `DB`, *D1 database* `catalogo-clientes`, em **Production**. Não ligue o banco em Preview: os links de prévia não devem tocar os dados dos clientes.
3. Bindings novos só valem para os próximos deploys: **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.
4. **Confira:** no painel, a tela **Clientes** abre com "Nenhum cliente cadastrado ainda." As tabelas são criadas sozinhas na primeira vez que a tela abre: não é preciso colar SQL no console do D1.

O D1 guarda um histórico automático de 7 dias (*Time Travel*, no plano grátis), que permite voltar o banco no tempo pelo painel da Cloudflare em caso de acidente. Um cliente excluído some da tela na hora, mas ainda fica nesse histórico por até 7 dias.

### 11.2 E-mails (Resend)

Depende de mexer no DNS de `pacce.com.br`. Até lá, aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso, e a tela Clientes diz isso.

**Faça esta parte só na hora de ligar a área do cliente, na ordem da seção 11.4.** Os e-mails de aprovação e de boas-vindas trazem o botão "Entrar no catálogo", que leva à página `/entrar`, e prometem um código para entrar: com o e-mail ligado e a página ainda desligada, o cliente cairia em "A área do cliente ainda não está disponível".

1. Crie uma conta em `resend.com` (plano Free: 3.000 e-mails por mês e 100 por dia). Os termos do Resend (conferidos em 03/11/2026) não proíbem o uso comercial do plano grátis, e dizem que ele pode virar pago se passar dos limites.
2. **Domains** → **Add Domain** → `pacce.com.br`. Escolha a região mais perto do Brasil que aparecer na lista. Deixe desligados o rastreamento de aberturas e de cliques: os e-mails são avisos, e os links não devem passar por outro endereço.
3. O Resend mostra os registros de DNS que pedir (em 03/11/2026 foram três: um TXT `resend._domainkey` com a chave DKIM e dois CNAME, `send` e `rsend`, que apontam para os servidores do Resend). Cadastre-os no DNS de `pacce.com.br` exatamente como aparecem, sem apagar nem mudar nenhum registro que já exista. Eles ficam em subdomínios e não mexem no e-mail que a loja já usa. O DNS de `pacce.com.br` fica na Merkata (`ns1.merkata.app.br` e `ns2.merkata.app.br`) e já tem SPF e DMARC (`p=quarantine`): não crie outro `_dmarc`. Se o domínio não tiver um `_dmarc`, crie um TXT com nome `_dmarc` e valor `v=DMARC1; p=none;`.
4. Espere o domínio ficar **Verified** (de minutos a algumas horas).
5. **API Keys** → **Create API Key** → nome `catalogo`, permissão *Sending access*, domínio `pacce.com.br` → copie a chave (começa com `re_`). **Não cole a chave em conversa, e-mail ou print.**
6. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `RESEND_API_KEY`, tipo *Secret*, com a chave → **Save** → **Retry deployment** (passo 3 da seção 11.1).
7. **Confira:** o aviso "Os e-mails ainda não estão ligados" some da tela Clientes. Cadastre um cliente de teste com o seu próprio e-mail: o e-mail de boas-vindas chega em até um minuto (olhe também o spam), de `Pacce Coleiras <catalogo@pacce.com.br>`, e a resposta vai para o e-mail da loja em **Configurações**. Depois, exclua o cliente de teste.

### 11.3 Segredo dos códigos e verificação contra robôs (Turnstile)

Não depende do DNS. Os códigos de 6 números ficam guardados com o `CLIENTE_SEGREDO`. A verificação contra robôs (o Turnstile, grátis) protege as telas que mandam e-mail. Os segredos vão direto para a Cloudflare: **nunca para uma conversa, um e-mail ou um print.**

1. Gere o segredo dos códigos numa janela do PowerShell **fora do Claude Code**, como o segredo da sessão (seção 2.4):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
2. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `CLIENTE_SEGREDO`, tipo *Secret*, com o valor do passo 1.
3. No painel da Cloudflare, abra **Turnstile** (se não achar, digite "Turnstile" na busca) → **Add widget**:
   - nome `catalogo`;
   - em *Hostnames*, `<projeto>.pages.dev` (o endereço principal; com um domínio próprio, acrescente-o também);
   - *Widget Mode*: **Managed**;
   - **Create**.
4. A tela mostra duas chaves. A **Secret Key** vai em **Variables and Secrets** → **Production** → **Add** → `TURNSTILE_SECRET`, tipo *Secret*. A **Site Key** é pública: guarde-a para o último passo da seção 11.4.
5. **Retry deployment** (passo 3 da seção 11.1).

**Confira:** o `npm run conferir` continua com tudo certo. O site ainda não mostra "Entrar": isso é o último passo da 11.4.

### 11.4 Ligar a área do cliente

A ordem importa: cada passo depende do anterior, e o último é o que faz o "Entrar" aparecer no site.

1. O banco (seção 11.1), se ainda não foi criado. Depois de criá-lo, confira no painel o que o banco de verdade faz:
   - cadastre dois clientes de teste com o mesmo e-mail: o segundo tem de ser recusado com "Já existe um cliente com este e-mail";
   - bloqueie e desbloqueie um deles;
   - exclua os dois.
2. O segredo dos códigos e o Turnstile (seção 11.3).
3. O Resend (seção 11.2), com o DNS.
4. **Por último, a chave pública:**
   - **Variables and Secrets** → **Production** → **Add** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, tipo *Text*, com a **Site Key** da seção 11.3, passo 4. Não cadastre em Preview: os links de prévia ficam sem a área do cliente.
   - **Retry deployment**. Esta variável vale no build: o site é gerado de novo com o "Entrar" no cabeçalho.

**Confira, de ponta a ponta, com um e-mail seu:**
1. Peça cadastro em `/cadastro`. O código chega ao e-mail, e o aviso "Novo pedido de cadastro" chega ao e-mail da loja.
2. Aprove no painel. O e-mail de aprovação chega.
3. Entre em `/entrar` com o código. O cabeçalho mostra o nome da empresa, e Minha conta mostra os dados.
4. Bloqueie no painel: Minha conta volta para Entrar. Desbloqueie.
5. Exclua a conta em Minha conta.
6. Rode o `npm run conferir`: tudo certo.
7. Faça a conferência dos preços (seção 11.5) e a do histórico de pedidos (seção 11.6).

### 11.5 Conferir os preços para o cliente

Faça com um e-mail seu e o WhatsApp da loja. **O pedido de teste chega de verdade à loja:** avise quem atende que é um teste.

**Antes:** na tela **Preços**, o produto de teste precisa ter preço nas duas categorias, e um tamanho sem preço em alguma delas (para ver o "sob consulta"). Os preços chegam ao cliente junto com a publicação: um preço publicado agora só aparece para o cliente depois do **No ar ✓**, porque o site e o servidor dos preços são publicados juntos.

1. Peça cadastro em `/cadastro` com o seu e-mail e aprove no painel como **Lojista** (passos 1 e 2 da conferência da seção 11.4).
2. Entre em `/entrar` e abra o produto de teste:
   - a planilha (ou a lista, ou a sanfona no celular) mostra o preço de cada tamanho;
   - ao digitar quantidades, aparecem o valor de cada linha e o total em reais na barra de baixo;
   - um tamanho sem preço diz "sob consulta", e o total ganha "+ itens sob consulta".
3. Adicione ao pedido e abra o **Pedido**: "Dados da sua conta" mostra os dados do cadastro, e cada produto mostra "quantidade × preço = valor", o subtotal e o total.
4. Toque em **Enviar pelo WhatsApp**: a mensagem sai com os dados da conta e os valores. Ela não diz "Lojista" nem "Atacado".
5. No painel, na ficha do cliente, mude a categoria para **Atacado** e salve. Abra o pedido de novo: os preços são os de Atacado.
6. **Bloqueie** o cliente: o site volta a ser o de quem não entrou, sem nenhum valor. **Desbloqueie**, entre de novo e **exclua** o cliente de teste.

**O que o agente confere por fora,** sem precisar de você:
- o `npm run conferir`: 18 de 18, inclusive "Preços só para quem entrou" (a rota dos preços responde 401 sem a sessão do cliente) e "Histórico de pedidos só para quem entrou" (as três rotas do histórico respondem 401 sem a sessão);
- a página anônima não faz nenhuma chamada a `/api`, e nenhum arquivo do site nem o PDF tem preço;
- o PageSpeed das páginas públicas continua com 90 ou mais em desempenho e acessibilidade.

### 11.6 Conferir o histórico de pedidos

Faça logo depois da seção 11.5, com o mesmo cliente de teste (antes de excluí-lo) e o WhatsApp da loja. **O pedido de teste chega de verdade à loja:** avise quem atende.

1. Entre no site com o cliente de teste. Em **Minha conta**, a seção **Seus pedidos** diz que ainda não há nenhum pedido.
2. Monte um pedido com dois produtos, escreva uma observação e toque em **Enviar pelo WhatsApp**. O WhatsApp abre na hora, como sempre. Na pergunta "Conseguiu enviar?", toque em **Sim, limpar pedido**.
3. Abra **Minha conta**: **Seus pedidos** mostra o pedido, com número, data, unidades e total. Toque nele: a cópia mostra cada linha com "quantidade × preço = valor", o subtotal, o total, a observação e "Os valores são os do dia do envio".
4. Toque em **Repetir este pedido**: as mesmas quantidades voltam para o pedido, e **Ver o pedido →** leva até ele, com os preços de hoje. Com produtos já no pedido, o site pergunta antes de substituir.
5. No painel, na tela **Clientes**, a linha do cliente de teste mostra **Último pedido: nº … · data**, e a ficha mostra quantos pedidos ele tem.
6. Se quiser ver o aviso de um pedido que não entrou no histórico: desligue a internet do aparelho, toque em **Enviar pelo WhatsApp** (o WhatsApp abre do mesmo jeito) e ligue a internet de novo. Ao abrir **Minha conta** ou o **Pedido**, o site avisa "Um pedido enviado em … não entrou no seu histórico", tenta de novo sozinho e diz quando entrou.
7. **Exclua** o cliente de teste pelo painel (ou por **Excluir minha conta**): os pedidos dele somem junto. O número do pedido nunca é usado de novo.

O número do pedido aparece só em **Seus pedidos** e no painel: a mensagem do WhatsApp não leva número nenhum.

Só o botão **Enviar pelo WhatsApp** guarda o pedido no histórico, no clique (mesmo que a pessoa responda "Não, manter" depois, o pedido já foi guardado). **Copiar pedido** não guarda: o pedido colado à mão no WhatsApp não aparece em **Seus pedidos** nem no painel.

**O que o agente confere por fora,** sem precisar de você: o `npm run conferir` com 18 de 18, e que `catalogo.json`, `out/` e os PDFs continuam sem preço.

## 12. Incidente com dados de clientes

Um incidente é qualquer acesso, perda ou vazamento dos dados dos clientes que não devia ter acontecido. Por exemplo: a senha do painel ou a conta da Cloudflare nas mãos de outra pessoa, ou um e-mail com os dados de um cliente mandado para outro.

1. **Conter, na hora.**
   - Troque a senha do painel e o `SESSAO_SEGREDO` (seção 5): quem estava no painel sai.
   - Se o problema foi no acesso dos clientes, troque também o `CLIENTE_SEGREDO` (seção 11): os códigos já pedidos param de valer.
   - Para tirar todos os clientes do site de uma vez, abra o banco `catalogo-clientes` na Cloudflare → **Console** e rode `DELETE FROM sessoes;`.
   - Um cliente em especial: **Bloquear acesso** na ficha dele, na tela Clientes.
2. **Entender:** quais dados, de quantos clientes, desde quando e como. Anote tudo, com as datas.
3. **Comunicar, se o incidente puder trazer risco ou dano relevante aos clientes:**
   - Comunique a ANPD, pelo formulário do site dela, e os clientes afetados, por e-mail.
   - O prazo é de 3 dias úteis a partir de quando a loja soube. Por ser de pequeno porte, a loja tem o dobro: **6 dias úteis**.
   - A comunicação pode ser completada depois, em até 20 dias úteis.
   - Diga o que aconteceu, quais dados foram afetados, o que a loja já fez e o que o cliente pode fazer.
4. **Registrar:** guarde o registro do incidente por pelo menos **5 anos**, mesmo quando não precisar comunicar. Anote o que houve, o que foi feito, se foi comunicado e por quê.

Os prazos são os da Resolução CD/ANPD nº 15/2024, com o prazo em dobro que a Resolução CD/ANPD nº 2/2022 dá às empresas de pequeno porte. Eles foram conferidos em 25/10/2026: confira a versão em vigor no site da ANPD e, se puder, com o advogado ou o contador da loja.

## 13. O produto em 3D

Sete produtos têm modelo em 3D. Ele abre pelo botão **Ver em 3D**, sobre a foto.

| Produto | Item da grade | Pasta do modelo |
| --- | --- | --- |
| Cinto para Carpinteiro em Couro Cromo | *Polipropileno* (Ref. 1727) | `modelos/cinto-carpinteiro/` |
| Coleira de Couro - Cromo | *Nº 04* (Ref. 1659) | `modelos/coleira/` |
| Coleira de Couro - Atanado | *Nº 10* (Ref. 21) | a mesma da coleira cromo |
| Coleira de Couro Cromo com Destorcedor | *Nº 13* (Ref. 1794) | a mesma da coleira cromo |
| Coleira de Couro Natural Atanado com Destorcedor | *Nº 13* (Ref. 1798) | a mesma da coleira cromo: o modelo da cromo com destorcedor, em outro couro |
| Coleira de Couro Dupla com Destorcedor | *Nº 13* (Ref. 1689) | a mesma da coleira cromo: o modelo da cromo com destorcedor, com o forro costurado |
| Coleira Dupla de Polipropileno | *Nº 13* (Ref. 1784) | a mesma da coleira cromo: o modelo é preto, com a fita, os ilhoses e as costuras no lugar do couro, dos furos e dos rebites |

- **De onde vem.** Um programa do próprio projeto monta cada produto peça por peça, com medidas em milímetros tiradas das fotos. Ele grava os arquivos prontos em `public/modelos/` e a ficha deles em `src/lib/modelos/prontos.json`. O build do site só copia esses arquivos, e nada vem de outro endereço.
- **Cada modelo mostra um item só,** e a legenda do 3D diz qual. O da coleira cromo é o do Nº 04, o da atanado, o do Nº 10, e o das três com destorcedor, o do Nº 13. O da polipropileno é o do Nº 13, na cor preta: de um tamanho para outro, as ferragens e a quantidade de rebites mudam.
- **Ele gira sozinho até o primeiro toque,** menos em dois casos: quando a pessoa pediu menos movimento no aparelho, e em computador sem placa de vídeo (ou com a aceleração gráfica do navegador desligada), em que o giro contínuo travaria a página.
- **O painel não mexe no 3D.** O modelo é ligado ao produto e ao item da grade. Se a loja excluir um dos dois, o 3D some e o site publica normalmente. Trocar o nome, a REF, os textos ou as fotos do produto não desliga o 3D.
- **Em que foto o botão aparece.** Na foto do item que tem o modelo e nas que não dizem de que item são, como a capa das coleiras. Na foto ligada a outro item da grade ele não aparece, e sobra a miniatura **3D**, embaixo do quadro. Ao trocar a foto da cinta de polipropileno, escolha de novo, em **A foto 1 mostra**, o item *Polipropileno*: é o que põe a legenda certa na foto e faz a grade de pedido levar a ela.
- **Cadastrar um produto não cria o 3D dele.** Cada produto precisa do seu modelo, feito por quem programa.
- **Corrigir um modelo** é trabalho de quem programa:
  1. Na pasta do modelo, mude as medidas em `medidas.ts`, as cores em `gerar.ts` ou os textos dos destaques em `destaques.ts`. Um modelo novo entra na lista de `modelos/fontes.ts`.
  2. Rode `npm run modelos`. Leva perto de um minuto e troca os arquivos prontos. Use o Node 22, o do projeto: em outra versão as contas mudam nas últimas casas, e até os modelos em que ninguém mexeu trocam de arquivo.
  3. Confira a página e faça um commit só, com as fontes e os arquivos prontos. Se alguém esquecer o passo 2, o `npm test` acusa.
