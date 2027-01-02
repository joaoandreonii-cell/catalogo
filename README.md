# Catálogo Pacce Coleiras

Catálogo virtual de atacado da Pacce Coleiras: o lojista navega pelos produtos, monta o pedido com grade de tamanho × cor e o envia pelo WhatsApp da loja. A loja mantém o catálogo por um painel em `/admin`, e o build gera também os catálogos em PDF.

- **Site:** 100% estático (Next.js com `output: 'export'`), publicado no Cloudflare Pages.
- **Conteúdo:** arquivos JSON e fotos em `content/`, no próprio repositório. Cada publicação do painel é um commit.
- **Painel:** telas estáticas que falam com uma API nas Pages Functions (`functions/api/`), que grava no GitHub com um token que nunca sai do servidor.
- **PDFs:** gerados no build (`@react-pdf/renderer`), nunca no navegador.
- **Área do cliente (fase 8):** clientes aprovados entram com um código enviado por e-mail e veem os preços (Lojista ou Atacado) e o histórico dos próprios pedidos. Os clientes e os pedidos ficam num banco D1 da Cloudflare, nunca no Git, e o site estático e os PDFs continuam sem preço. Ela só aparece no site quando a chave pública do Turnstile está cadastrada (seção 11 de [Operação](docs/operacao.md)).
- **Produto em 3D (fase 9):** um cinto e quatro coleiras têm um modelo que o lojista gira na página do produto. Os modelos são montados por um programa em `modelos/` e servidos pelo próprio site (seção 13 de [Operação](docs/operacao.md)).

O desenho completo está no [spec](docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md). A área do cliente e os preços têm o [spec da fase 8](docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md), e o 3D, o [spec da fase 9](docs/superpowers/specs/2026-12-26-produto-em-3d-design.md). Os planos de cada fase ficam em [docs/superpowers/plans](docs/superpowers/plans).

## Documentos

- [Operação](docs/operacao.md): pôr no ar, token, senha, domínio, voltar versões, limites e problemas comuns.
- [Guia do painel](docs/guia-do-painel.md): o passo a passo ilustrado para a pessoa da loja.

## Pastas

```
content/            o catálogo: config, linhas, categorias, cores, produtos/*.json e fotos/*.jpg
src/app/            páginas do site, em (site)/, e do painel, em admin/
src/componentes/    telas (vitrine, grade, pedido, painel)
src/lib/            regras sem tela: conteúdo, grade, pedido, PDF, painel e a API (src/lib/api roda nos Workers)
modelos/            o programa que monta os modelos 3D; os arquivos prontos ficam em public/modelos/
functions/api/      as Pages Functions: um arquivo por rota, que chama src/lib/api (painel em clientes/ e na raiz; área do cliente em cliente/)
scripts/            build (validar, imagens, PDFs, índices), servidores locais, conferência e capturas do guia
scripts/fixtures/   a cópia fixa do conteúdo inicial (com os cintos já mesclados, fase 7b), gabarito dos testes
e2e/                testes ponta a ponta (Playwright)
docs/               spec, planos, operação e guia do painel
```

## Desenvolvimento

Precisa do **Node 22** (o do `.nvmrc`; é o que a Cloudflare usa) e do npm. No Windows, use o Git Bash para os comandos com variável na frente (`NOME=valor comando`).

```bash
npm ci                 # instala as dependências (versões exatas do package-lock.json)
npm run dev            # prepara imagens, PDFs e índices e abre o site em http://localhost:3000
npm run build          # o build de produção, a partir de content/, em out/
npm run servir         # serve out/ em http://localhost:4173
```

**O painel sem conta nenhuma:** depois de um build, o servidor local põe a API de verdade atrás de um GitHub de mentira, em memória (nada é gravado no disco nem enviado para fora):

```bash
PAINEL_SENHA=uma-senha-qualquer npm run painel:local
```

Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scripts/fixtures/conteudo-inicial` parte da cópia fixa; `PAINEL_ATRASO_BUILD_MS=3000` simula um build demorado.

**O `content/` é do painel.** Depois que o site estiver no ar, a loja publica pelo painel e cada publicação vira um commit no GitHub. Rode `git pull` antes de mexer no código e não edite `content/` à mão (detalhes em [Operação](docs/operacao.md#3-a-rotina-do-painel-e-do-repositório)).

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | site em modo de desenvolvimento (roda `preparar` antes) |
| `npm run build` | build de produção em `out/`: `preparar` + `next build` |
| `npm run build:teste` | o mesmo build, com a cópia fixa do conteúdo inicial no lugar de `content/` (para os testes ponta a ponta) |
| `npm run preparar` | valida o conteúdo, gera as imagens, os PDFs e os índices (`catalogo.json` e `versao.json`) |
| `npm run validar` | só a validação do conteúdo (erros param o build; avisos, não) |
| `npm run imagens` | só as imagens (WebP 400/800/1200 e o JPG do Open Graph) |
| `npm run pdfs` | só os 3 PDFs |
| `npm run indices` | só os índices |
| `npm run servir` | serve `out/` na porta 4173 |
| `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
| `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, modelos em 3D, API do painel, da tela Clientes e da área do cliente, e os preços e o histórico de pedidos só para quem entrou): 18 conferências |
| `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
| `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
| `npm run modelos` | monta os modelos 3D de novo, em `public/modelos/` (depois de mexer em `modelos/`; perto de um minuto) |
| `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
| `npm test` | testes unitários e de componente (Vitest) |
| `npm run test:watch` | os mesmos, refazendo a cada mudança |
| `npm run test:e2e` | testes ponta a ponta (Playwright; veja abaixo) |
| `npm run typecheck` | checagem de tipos (`tsc`) |

## Testes

```bash
npm test
npm run typecheck
```

Os testes ponta a ponta rodam sobre o **build da cópia fixa** do conteúdo inicial, e não sobre o `content/` de hoje, que muda pelo painel. O Playwright recusa um `out/` feito de outro conteúdo, dizendo o comando certo:

```bash
npm run build:teste
for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done   # os três têm de dar 000
npx playwright test --workers=4
```

- As portas 4173 (site), 4175 e 4176 (painel) têm de estar livres: um servidor antigo na 4173 seria reaproveitado, e o teste rodaria contra o build velho.
- Com mais de 4 operários, o antivírus desta máquina estoura os tempos dos testes.
- `npm run typecheck` lê os tipos que o Next gera em `.next/types`: depois de mover ou renomear páginas, rode um build antes.

## Variáveis de ambiente

| Variável | Onde | Para quê |
|---|---|---|
| `SITE_URL` | build | endereço público (QR code dos PDFs, sitemap, Open Graph); obrigatória na Cloudflare |
| `NODE_VERSION` | build | `22` na Cloudflare |
| `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` | build | o link "ver as implantações" do painel, quando uma publicação não entra no ar |
| `PASTA_DO_CONTEUDO` | build de teste | a pasta do conteúdo no lugar de `content/`; recusada no build da Cloudflare |
| `ADMIN_SENHA_HASH`, `SESSAO_SEGREDO`, `GITHUB_TOKEN` | Functions (segredos) | senha do painel, sessão e acesso ao repositório |
| `GITHUB_REPO`, `GITHUB_BRANCH` | Functions | `<dono>/catalogo` (o dono é a conta ou a organização do GitHub) e `main` |
| `LIMITES` | Functions (KV) | contagem de senhas erradas |
| `DB` | Functions (D1, só Production) | o banco `catalogo-clientes`: clientes, sessões, códigos e pedidos (seção 11.1) |
| `RESEND_API_KEY` | Functions (segredo) | envio dos e-mails aos clientes (seção 11.2) |
| `CLIENTE_SEGREDO`, `TURNSTILE_SECRET` | Functions (segredos) | códigos de entrada dos clientes e verificação contra robôs (seção 11.3) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build (Production, texto) | chave pública do Turnstile; é ela que liga "Entrar" e os preços no site (seção 11.4) |
| `PAINEL_SENHA`, `PAINEL_CONTEUDO`, `PAINEL_ATRASO_BUILD_MS`, `PAINEL_ROTAS_DE_TESTE` | painel local | só para `npm run painel:local` e os testes |

Segredos nunca entram no repositório: vão direto para a Cloudflare ([Operação](docs/operacao.md#26-segredos-variáveis-e-kv-das-functions)).

## Notas do Windows

- **Segmentos do Next:** no Windows, o export grava alguns arquivos de pré-carregamento (`__next.….txt`) em subpastas, e o navegador os pede com pontos no nome. Localmente esses pedidos dão 404 e a navegação continua normal; no build da Cloudflare (Linux) os nomes saem certos.
- **Lighthouse local:** o antivírus injeta um script e tira a compressão das páginas servidas por `http`. Para medir aqui, sirva por HTTPS; o número que vale é o do PageSpeed com o endereço publicado.
- **Comandos com variável na frente** (`NOME=valor npm run …`) funcionam no Git Bash, não no `cmd`.
