# Catálogo Virtual Real Acessórios: design

- **Data:** 01/10/2026
- **Status:** aprovado em conversa, seção por seção; aguardando revisão deste documento
- **Projeto:** `C:\APPs\PACCE COLEIRAS\catalogo`
- **Referências visuais:** `docs/superpowers/specs/referencias/` (os mockups completos da etapa de brainstorming ficam em `.superpowers/brainstorm/`, só localmente)

---

## 1. Contexto e objetivo

A **Real Acessórios** é uma empresa familiar de artigos em couro, fundada em 1988 em Capinzal/SC e hoje na segunda geração. Ela fabrica duas linhas:

- **Linha Profissional**, para a construção civil: cintos de carpinteiro e de eletricista, bainhas para facão.
- **Linha Pet**: coleiras de couro e de polipropileno.

A *Relação de Produtos* já prevê expansão (guias, peitorais, focinheiras, bainha para canivete) e uma futura **Linha Pecuária** (buçais).

**Situação atual:**

- Loja na plataforma Magazord.
- Um protótipo Next.js (`joaoandreonii-cell/loja_real_acessorios`) com 16 produtos (28 SKUs) e fotos extraídas do site.
- O Plano de Ação da empresa prevê um catálogo em PDF e uma sessão de fotos profissional.

**Objetivo:** um **catálogo virtual de atacado para lojistas** (pet shops, agropecuárias, lojas de ferramentas). Ele precisa:

1. exibir os produtos de forma visual e interativa;
2. permitir montar um pedido com **grade de tamanho × cor** e enviá-lo pelo **WhatsApp** da loja;
3. oferecer um **painel** para uma pessoa da loja manter o catálogo sem programador;
4. gerar automaticamente **catálogos em PDF** como alternativa ao link.

## 2. Decisões tomadas

| Tema | Decisão |
|---|---|
| Público | Lojistas / revendedores (atacado) |
| Preços | **Nenhum preço** no catálogo, no pedido ou no PDF ("sob consulta"); a loja responde com preços pelo WhatsApp |
| Regras comerciais | Nenhuma regra fixa (sem pedido mínimo, múltiplos ou descontos) |
| Destino do pedido | **Só WhatsApp**, com mensagem formatada; nada é registrado em servidor |
| WhatsApp | Um único número da loja, configurável no painel |
| Cores | Grade tamanho × cor (o lojista escolhe a quantidade de cada combinação) |
| Painel | Uma pessoa da loja, interface simples, funcional no celular |
| Custo mensal | **R$ 0**, só planos gratuitos que permitem uso comercial |
| Informações do produto | Fotos, nome, descrição, **código de referência**, **ficha técnica e medidas** |
| Fotos | Novas fotos virão em breve; as atuais são provisórias; várias por produto |
| Dispositivos | Celular e computador, com a mesma importância |
| Direção visual | **Oficina**: técnico e utilitário (seção 7) |
| Grade de pedido | **Híbrida**: planilha no computador e sanfona por cor no celular |
| PDF | **Meio a meio** (2 produtos por página); um PDF completo dividido por linha e um PDF por linha; gerados automaticamente |
| Arquitetura | **Git como banco de dados + site estático** no Cloudflare Pages |

## 3. Escopo

**Dentro da v1:**

- Site público: início, páginas de linha, página de produto com grade, busca e revisão/envio do pedido.
- Painel `/admin`: produtos, grade, fotos, linhas/categorias, cores, configurações, publicação e histórico.
- Geração automática de 3 PDFs (completo + 1 por linha com produtos).
- Importação dos 16 produtos e fotos do protótipo.
- Documentação de operação e um guia do painel para a loja.

**Fora da v1 (de propósito):** preços, estoque, várias contas no painel, cadastro e login de lojistas, histórico de pedidos em servidor, representantes comerciais, outros idiomas, integração com Magazord/Shopify/marketplaces, pré-visualização do PDF antes de publicar e pontos de anatomia dentro do PDF.

## 4. Critérios de sucesso

1. Um lojista monta e envia um pedido com grade (ex.: 3 produtos, 35 unidades) em **menos de 3 minutos**, tanto no celular quanto no computador.
2. A pessoa da loja cadastra um produto novo com fotos e grade e publica **sem ajuda técnica**; o produto aparece no site e nos PDFs em **até 5 minutos**.
3. Site e PDFs sempre consistentes entre si, porque saem do mesmo build.
4. Custo mensal de **R$ 0**.
5. Páginas públicas com Lighthouse (celular) **≥ 90 em desempenho e acessibilidade**.
6. PDF completo com os 16 produtos iniciais com **≤ 8 MB**.

## 5. Arquitetura

### 5.1 Visão geral

```
GitHub (repositório, branch main)                Cloudflare Pages (plano gratuito)
 ├─ content/*.json        ──── build automático ────►  site estático (out/)
 ├─ content/produtos/*.json      a cada commit         ├─ /, /linha/*, /p/*, /pedido
 ├─ content/fotos/*.jpg                                ├─ /img/*        fotos otimizadas
 └─ código                                             ├─ /pdf/*.pdf    3 catálogos
          ▲                                            ├─ /catalogo.json, /versao.json
          │ commits via API do GitHub                  └─ /admin/*      painel (React, client-side)
          │                                           Pages Functions (/api/*)
          └──────────────── painel ───────────────────  login, logout, estado, blob,
                                                         publicar, historico, restaurar
```

- O **conteúdo** (produtos, linhas, cores, configurações, fotos) vive no repositório, ao lado do código.
- O **site público** é 100% estático. O pedido do lojista existe só no navegador dele.
- O **painel** é uma aplicação client-side em `/admin`. Ele lê e grava o conteúdo pela API própria (Pages Functions), que fala com o GitHub usando um token que nunca sai do servidor.
- **Cada publicação vira um commit.** O commit dispara o build, que regenera site, imagens e PDFs. Se o build falhar, a versão anterior continua no ar.

### 5.2 Stack

- **Next.js** (versão estável mais recente no início da implementação), App Router, `output: 'export'`, React, TypeScript.
- **Tailwind CSS** para estilos; tokens visuais da seção 7.
- **zod**: esquemas de conteúdo compartilhados entre painel, build e site.
- **zustand** (com persistência em `localStorage`) para o pedido.
- **sharp** para o processamento de imagens no build.
- **@react-pdf/renderer** para os PDFs no build; **qrcode** para os QR codes.
- **idb-keyval** (IndexedDB) para o rascunho do painel; **@dnd-kit** para ordenar arrastando.
- **Cloudflare Pages + Pages Functions** (TypeScript), com **Workers KV** para o limite de tentativas de login.
- Fontes do site via `next/font/google` (auto-hospedadas no build): **Archivo** (variável, eixo de largura) e **JetBrains Mono**.
- **Testes:** Vitest, Testing Library, Playwright, `@axe-core/playwright` e `pdfjs-dist` (leitura de texto dos PDFs nos testes).

Nomes de domínio no código ficam em português (`produto`, `linha`, `categoria`, `grade`, `pedido`), para casar com o vocabulário da loja.

### 5.3 Estrutura do repositório

```
content/
  config.json            dados da loja e textos do catálogo
  linhas.json            linhas de produtos
  categorias.json        categorias por linha
  cores.json             paleta global de cores
  produtos/<id>.json     um arquivo por produto
  fotos/<arquivo>.jpg    fotos (já reduzidas para ≤ 2000 px)
src/
  app/                   rotas do site e do painel (/admin/*)
  componentes/           UI (vitrine, grade, pedido, painel)
  lib/conteudo/          esquemas zod, leitura e índices
  lib/grade/             lógica da grade (chaves, totais, disponibilidade)
  lib/pedido/            estado, reconciliação e mensagem do WhatsApp
  lib/painel/            rascunho, publicação e redução de fotos
functions/api/           Pages Functions (seção 10)
scripts/                 validar, gerar-imagens, gerar-pdfs, gerar-indices, importar-prototipo, gerar-hash-senha
assets/fontes/           TTFs estáticos para o PDF
public/                  logo (SVG) e arquivos fixos; os artefatos do build (public/img/, public/pdf/,
                         public/catalogo.json, public/versao.json) são gerados e ignorados pelo git
docs/                    specs, operação e guia do painel
```

### 5.4 Pipeline de build (`npm run build`)

1. **Validar conteúdo:** os esquemas zod e as regras da seção 6.4. Qualquer erro **falha o build**, e a versão anterior continua no ar.
2. **Gerar imagens** em `public/img/`:
   - WebP em 400, 800 e 1200 px, para o site;
   - JPG de 1200 px sem tratamento, para o Open Graph;
   - JPG de 1200 px com o fundo pré-composto em *multiply* sobre `--fundo-foto` (este vai para uma pasta temporária, só para o PDF).
3. **Gerar PDFs** (seção 11) em `public/pdf/`.
4. **Gerar índices:**
   - `public/catalogo.json`: produtos ativos, chaves de célula válidas, referências, fotos e os metadados dos PDFs (título, bytes, data), por isso vem depois dos PDFs;
   - `public/versao.json`: `{ commit: CF_PAGES_COMMIT_SHA, geradoEm }`.
5. **`next build`** com exportação estática para `out/`. O `sitemap.xml` é gerado pelo próprio Next (`app/sitemap.ts`). Os artefatos de `public/` são servidos em `/img/*`, `/pdf/*`, `/catalogo.json` e `/versao.json`.

A variável de build `SITE_URL` (ex.: `https://realacessorios.pages.dev`) é obrigatória em produção. Ela é usada nos QR codes, nas URLs absolutas do Open Graph e no sitemap.

### 5.5 Restrições dos planos gratuitos (e como o design as respeita)

| Limite | Valor | Consequência no design |
|---|---|---|
| Builds do Cloudflare Pages | 500/mês, 1 simultâneo, ≤ 20 min | Uma publicação = um commit = um build; o painel agrupa as alterações num rascunho |
| Arquivos do Pages | ≤ 20.000 arquivos, ≤ 25 MiB cada | 4 variantes por foto; PDFs bem abaixo do limite |
| **CPU das Pages Functions** | **10 ms por requisição** | Fotos vão ao GitHub por **proxy em streaming**, sem parse do corpo; o JSON da publicação é pequeno; a senha usa PBKDF2 com iterações calibradas (seção 13) |
| Requisições das Functions | 100.000/dia | Só o painel usa a API |
| Gravações no KV | 1.000/dia | Usado apenas para contar falhas de login |
| API do GitHub | 5.000 req/h com token | Estado lido em uma consulta GraphQL; publicação com ~6 chamadas |

O plano gratuito da Vercel (Hobby) foi descartado porque proíbe uso comercial.

## 6. Modelo de dados

### 6.1 Arquivos globais

**`config.json`**
```jsonc
{
  "loja": {
    "nome": "Real Acessórios",
    "fundacao": 1988,
    "whatsapp": "554935552636",        // só dígitos, com DDI 55 + DDD (12 ou 13 dígitos)
    "telefone": "(49) 3555-2636",
    "email": "atendimento@realacessoriosloja.com.br",
    "endereco": "Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000",
    "instagram": "https://www.instagram.com/realacessorios.sc/",
    "facebook": "https://www.facebook.com/realacessorios.sc"
  },
  "catalogo": {
    "edicao": "2026",
    "titulo": "Feito para o trabalho.",
    "subtitulo": "Equipamentos em couro para quem constrói, cuida e produz. Fabricação própria em Capinzal/SC desde 1988.",
    "destaqueInicio": "cinto-para-carpinteiro-couro-cromo-e-polipropileno"   // id de produto (ref. 1727)
  }
}
```

**`linhas.json`**: `[{ "id": "profissional", "nome": "Linha Profissional", "ordem": 1, "abertura": "texto…", "fotoAbertura": "arquivo.jpg" | null, "emBreve": false }]`
- O número exibido ("01", "02"…) é derivado da ordem.
- Uma linha sem produtos ativos aparece só se `emBreve: true`: esmaecida, com o selo "em breve" e sem link.
- Sem `fotoAbertura`, usa-se a capa do primeiro produto da linha.

**`categorias.json`**: `[{ "id": "coleiras", "linha": "pet", "nome": "Coleiras", "ordem": 1 }]`

**`cores.json`**: `[{ "id": "preto", "nome": "Preto", "hex": "#1B1B1B" }]`

### 6.2 Produto (`content/produtos/<id>.json`)

```jsonc
{
  "id": "coleira-dupla-de-polipropileno",   // slug ASCII; imutável após criado (URLs compartilhadas não quebram)
  "nome": "Coleira Dupla de Polipropileno",
  "linha": "pet",
  "categoria": "coleiras",
  "ordem": 10,                               // ordem dentro da categoria
  "ativo": true,                             // inativo = oculto do site e dos PDFs, sem apagar
  "ref": null,                               // referência geral (quando não há referência por variação)
  "resumo": "Coleira em polipropileno de camada dupla, em 13 tamanhos e 8 cores.",  // ≤ 180 caracteres
  "descricao": "Parágrafos separados por linha em branco…",
  "ficha": [{ "rotulo": "Material", "valor": "Polipropileno, camada dupla" }],
  "fotos": [{
    "arquivo": "coleira-dupla-de-polipropileno-3f9a1c2e.jpg",
    "alt": "Coleiras de polipropileno em várias cores e tamanhos",
    "pontos": [{ "x": 6.0, "y": 8.0, "texto": "Fivela e argola de metal" }]   // % da largura/altura; máx. 6
  }],
  "grade": { /* seção 6.3 */ },
  "pdfPaginaInteira": false,
  "revisar": ["cores", "medidas"]           // marcadores internos (só aparecem no painel)
}
```

- `resumo` aparece nos cartões e no PDF. Se estiver vazio, usa-se o primeiro parágrafo da descrição, truncado em 180 caracteres no limite de uma palavra.
- A primeira foto é a **capa**.
- `revisar` aceita: `cores`, `medidas`, `referencia`, `grade`, `ficha`, `fotos`.

### 6.3 Grade

A grade é a matriz de variações que o lojista preenche com quantidades. Ela tem até dois eixos:

- **eixo principal** = linhas da matriz (ex.: Tamanho);
- **eixo secundário** = colunas da matriz (ex.: Cor).

```jsonc
"grade": {
  "principal": {
    "nome": "Tamanho",
    "tipo": "texto",                          // "texto" | "cor"
    "valores": [
      { "id": "n-02", "rotulo": "Nº 02", "medida": "20 cm", "ref": "1593" },
      { "id": "n-03", "rotulo": "Nº 03", "medida": "24 cm", "ref": "1594" }
    ]
  },
  "secundario": {
    "nome": "Cor",
    "tipo": "cor",
    "valores": [{ "id": "preto" }, { "id": "amarelo" }]   // em tipo "cor", id = id da paleta; o rótulo vem da paleta
  },
  "indisponiveis": ["n-02|lilas"]             // chaves de célula que não existem
}
```

**Regras:**

- **Formas válidas:**
  - sem eixos (`principal: null, secundario: null`);
  - só eixo principal;
  - eixos principal + secundário.
  - Não existe secundário sem principal.
- **`medida` e `ref` só existem no eixo principal.** A tabela de medidas e as referências por variação saem dele.
- **Ids dos valores:**
  - tipo `texto`: o id é gerado na criação como slug do rótulo ("Nº 02" → `n-02`) e não muda depois, mesmo que o rótulo seja editado; o rótulo é obrigatório;
  - tipo `cor`: id = id existente em `cores.json`.
  - Ids são únicos dentro do eixo. Se o slug colidir, recebe sufixo (`-2`, `-3`…).
- **Chave de célula:**
  - `"_"` sem eixos;
  - `"<principal>"` com um eixo;
  - `"<principal>|<secundario>"` com dois eixos.
- `indisponiveis` só se aplica com dois eixos. Com um eixo, a variação inexistente simplesmente não é cadastrada.
- **Referência de uma célula:** a `ref` do valor principal; se não houver, a `ref` geral do produto.
- **Faixa de referências** (cartões e PDF): primeira e última `ref` do eixo principal, na ordem dos valores ("REFS. 1593–1782"). Com `ref` geral, mostra-se "REF. 1690".
- **Quantidades** do pedido: inteiros de 0 a 9999 por célula.

### 6.4 Regras de validação (painel e build)

- Campos obrigatórios: `id`, `nome`, `linha`, `categoria`, `descricao` e pelo menos 1 foto.
- `linha` e `categoria` precisam existir, e a categoria precisa pertencer à linha.
- Ids de produto únicos. As fotos referenciadas precisam existir em `content/fotos/`.
- A grade segue as regras da seção 6.3. Ids de cor existem na paleta, e as chaves em `indisponiveis` apontam para valores existentes.
- `resumo` ≤ 180 caracteres; `pontos` com `x` e `y` entre 0 e 100 e no máximo 6 por foto.
- `config.loja.whatsapp` com 12–13 dígitos começando por `55`. `config.catalogo.destaqueInicio` aponta para um produto ativo.
- **Aviso (não bloqueia):** referência repetida entre produtos ou variações; produto com marcadores `revisar`.

### 6.5 Dados iniciais (importação do protótipo)

Script `scripts/importar-prototipo.ts`, executado uma vez, com o resultado commitado. Ele lê `../loja_real_acessorios/scraped-data.json` e as fotos de `../loja_real_acessorios/public/produtos/`.

- **Linhas:**
  - `profissional` (01);
  - `pet` (02);
  - `pecuaria` (03, `emBreve: true`, sem produtos).
- **Categorias:**
  - `cintos-carpinteiro`, `cintos-eletricista` e `bainhas` (Profissional);
  - `coleiras` (Pet).
- **15 produtos importados 1:1.** O id é o campo `slug` do protótipo (ex.: ref. 1727 → `cinto-para-carpinteiro-couro-cromo-e-polipropileno`). A referência geral é o SKU sem o sufixo `PAI`.
- **Guias de tamanho das descrições viram grade** (eixo principal "Tamanho", sem referência por tamanho, porque o site original não as expõe):
  - coleiras de couro sem destorcedor (refs. 1656 e 12): Nº 02 a Nº 13, com o comprimento como medida (29 a 83 cm);
  - coleiras de couro com destorcedor e a dupla (refs. 1672, 1667 e 1563): Nº 08 a Nº 13 (51 a 83 cm);
  - bainhas (refs. 15501 e 23): eixo "Tamanho do facão" com 10" a 20" (os facões compatíveis listados na descrição e estampados na foto);
  - esses produtos recebem `revisar: ["referencia"]`, e o guia sai da descrição para não duplicar a tabela de medidas.
- **Cintos de eletricista que eram `PAI` sem guia de tamanho** (refs. 16911 e 894) ficam sem grade, com `revisar: ["referencia", "grade"]`.
- **Divergências da própria fonte** viram `revisar: ["ficha"]`, sem escolher um lado: refs. 1547 e 1690 (o nome diz cinta de polipropileno, a descrição diz cinta de couro) e ref. 1667 (o nome diz cromo, as características dizem atanado).
- **As 13 "Coleira Dupla de Polipropileno nº 02–14" viram 1 produto** com id `coleira-dupla-de-polipropileno`:
  - eixo principal *Tamanho*: valores "Nº 02" a "Nº 14" (ids `n-02` a `n-14`), cada um com a `ref` do seu SKU (1593–1603, 1784, 1782) e a medida do guia de cada SKU no formato largura × comprimento (ex.: "1,5 × 33 cm");
  - eixo secundário *Cor*: 8 cores da paleta;
  - `revisar: ["cores"]`.
- **Paleta inicial** (deduzida da foto, a confirmar): Preto `#1B1B1B`, Amarelo `#F2B705`, Verde-musgo `#2F3A26`, Azul `#1447C4`, Vermelho `#D62828`, Lilás `#9B7BD8`, Rosa `#EF6FA8`, Verde `#15803D`.
- **Textos:**
  - a descrição vem limpa do site;
  - o resumo é a primeira frase;
  - a **ficha técnica é preenchida à mão a partir de fatos presentes no texto** (ex.: ref. 1727 → "3 compartimentos em couro cromo", "porta-pregos suporta +1 kg", "cinta de polipropileno 40 mm × 1,2 m, ~2 mm"). Nada é inventado.
- **Fotos:** copiadas como `content/fotos/<id>-<8hex>.jpg`. PNGs são convertidos para JPG sobre fundo branco. O texto alternativo é gerado a partir do nome.
- **`config.catalogo.destaqueInicio`:** o cinto de carpinteiro ref. 1727 (foto vestida, que recebe 3 pontos de anatomia com os fatos acima).
- **Descartados:** preços, avaliações, selos "novo/destaque" e GTIN.

## 7. Identidade visual: Oficina

**Conceito:** um catálogo com cara de **ficha técnica de fornecedor profissional**, do tipo "jeans e couro" do vestuário de trabalho.

- O **azul-marinho do logo oficial (#133163)** é a cor da marca. O protótipo usava marrom, que não corresponde ao logo.
- O **caramelo do couro** é a cor das ações.

Referência: `referencias/oficina-direcao-visual.png`.

### 7.1 Tokens de cor

| Token | Valor | Uso |
|---|---|---|
| `--marinho` | `#133163` | marca, cabeçalho, títulos, bordas fortes, etiquetas de referência |
| `--caramelo` | `#BF6429` | destaques grandes, pontos de anatomia, quantidades preenchidas |
| `--caramelo-acao` | `#A3521E` | fundo de botões com texto branco (contraste ≥ 4,5:1) |
| `--caramelo-claro` | `#FBEBDD` | células preenchidas da grade |
| `--concreto` | `#EEECE6` | fundo das páginas |
| `--grade-tecnica` | `rgba(19,49,99,.055)` | linhas da grade de fundo, a cada 32 px |
| `--tinta` | `#15171C` | texto principal |
| `--cinza` | `#5A5F6A` | texto secundário e metadados |
| `--borda` | `rgba(19,49,99,.2)` | divisórias e bordas finas |
| `--fundo-foto` | `#E3E1DB` | fundo das fotos (com *multiply*) |
| `--cartao` | `rgba(255,255,255,.6)` | fundo de cartões e fichas |

### 7.2 Tipografia

| Papel | Fonte | Ajustes |
|---|---|---|
| Display (título da página, aberturas) | Archivo | largura 62, peso 800, caixa alta, entrelinha 0,86 |
| Títulos de seção | Archivo | largura 70, peso 800, caixa alta |
| Títulos de cartão | Archivo | largura 85, peso 700 |
| Corpo | Archivo | largura 100, peso 400, base 16 px |
| Referências, ficha técnica, metadados, números | JetBrains Mono | 400/600; rótulos em caixa alta |

### 7.3 Assinatura visual

- Fundo **concreto** com **grade de desenho técnico**.
- **Réguas em cm** (decorativas) nas bordas da foto de destaque da página inicial.
- **Linhas numeradas** (01 Profissional, 02 Pet, 03 Pecuária).
- **Etiqueta de referência**: caixa marinho com texto mono branco ("REF. 1727").
- **Pontos de anatomia**: círculos caramelo com letra e halo sobre a foto, mais uma legenda em mono.
- Tabelas e seções com **borda superior marinho de 2 px**. Cantos retos (sem arredondamento).
- Movimento discreto: transições de 150–200 ms, e os pontos de anatomia pulsam uma vez ao entrar. `prefers-reduced-motion` é respeitado.

### 7.4 Fotos e logo

- **Harmonização das fotos:**
  - toda foto fica num contêiner `--fundo-foto` com `mix-blend-mode: multiply`, então o fundo branco das fotos pet vira o mesmo tom das demais;
  - cartões em 4:3 e página de produto em 1:1, ambos com `object-fit: cover`;
  - no PDF, o mesmo efeito é pré-composto no build.
- **Logo:** o SVG oficial (otimizado com SVGO) em azul sobre fundos claros. Sobre o marinho usa-se a **versão clara**: traço `#F4F1EA` e preenchimento da fivela `#133163`, gerada por troca de cores no SVG.

### 7.5 Acessibilidade

- Contraste WCAG AA em todo texto.
- Foco visível: contorno marinho de 2 px.
- Alvos de toque ≥ 44 px no celular.
- `alt` obrigatório nas fotos (campo no painel).
- Grade:
  - cada campo tem rótulo acessível ("Nº 05, Preto");
  - os totais são anunciados com `aria-live="polite"`;
  - células indisponíveis ficam fora da ordem de foco.

## 8. Vitrine (site público)

### 8.1 Páginas

| Rota | Conteúdo |
|---|---|
| `/` | Início |
| `/linha/<id>` | Produtos de uma linha |
| `/p/<id>` | Página do produto com a grade |
| `/pedido` | Revisão e envio do pedido |
| `/pdf/catalogo-completo.pdf`, `/pdf/linha-<id>.pdf` | Catálogos em PDF |
| página 404 | "Produto não encontrado", com links para as linhas |

**Cabeçalho fixo (marinho), em todas as páginas:**

- logo claro;
- linhas numeradas;
- campo de busca (atalho `/`);
- botão **"Pedido"** com o número de produtos no pedido.

No celular: logo, ícone de busca, botão do pedido e menu das linhas.

### 8.2 Início (`/`)

1. **Abertura:**
   - linha de metadados em mono: "CATÁLOGO ATACADO — ED. 2026 — 16 PRODUTOS — 2 LINHAS";
   - título e subtítulo (de `config.catalogo`);
   - botões **"Montar pedido →"** (vai para a primeira linha) e **"PDF ↓"** (menu com os PDFs, tamanho e data de atualização);
   - números: fundação 1988, nº de linhas, nº de produtos.
2. **Destaque:**
   - foto do produto `destaqueInicio` com réguas, pontos de anatomia, legenda e etiqueta REF;
   - um clique leva ao produto.
3. **Uma seção por linha:** título, contagem, "ver todos →" e até 4 cartões.
4. **Rodapé:** "Como fazer seu pedido" (3 passos), contatos, endereço, redes sociais e links dos PDFs.

### 8.3 Linha (`/linha/<id>`)

- Título da linha e texto de abertura.
- **Chips de categoria**, só quando a linha tem 2 ou mais categorias com produtos. O filtro roda no cliente e fica refletido em `?categoria=`.
- Cartões em grade: 4 colunas no computador, 2 no celular.
- **Cartão:**
  - etiqueta REF (geral ou faixa) e categoria;
  - foto 4:3;
  - nome;
  - até 2 itens da ficha técnica, ou o resumo da grade ("Nº 02 a 14" + amostras de cor);
  - botão **"+ Adicionar"** (sem eixos) ou **"+ Montar grade"** (com eixos). Os dois levam a `/p/<id>#grade`;
  - se o produto já está no pedido, um selo "No pedido · 35 un.".

### 8.4 Produto (`/p/<id>`)

- **Trilha:** linha / categoria / nome.
- **Galeria:**
  - foto principal 1:1 e miniaturas;
  - pontos de anatomia sobre a foto, se houver, com a legenda abaixo; tocar num ponto destaca o item da legenda.
- **Informações:**
  - etiqueta REF, nome, descrição;
  - **ficha técnica** (tabela mono);
  - **tabela de medidas**, quando o eixo principal tem `medida` ou `ref`, com as colunas Valor · Ref. · Medida (a mesma ordem do PDF).
- **Grade de pedido** (`#grade`): seção 8.5.
- **Mesma categoria:** até 4 produtos.
- **Busca por referência:** `?ref=1596` destaca a linha correspondente na grade e na tabela de medidas.

### 8.5 Grade de pedido (híbrida)

Referência: `referencias/grade-hibrida.png`.

**Comportamento comum:**

- A grade é um estado local, iniciado a partir do pedido se o produto já estiver nele.
- Total da grade sempre visível.
- O botão principal muda conforme a situação:
  - **"Adicionar ao pedido (35 un.)"** quando o produto não está no pedido;
  - **"Atualizar pedido"** quando já está;
  - **"Remover do pedido"** quando estava no pedido e o total foi zerado.
- Depois de adicionar ou atualizar: aviso "Adicionado ✓ · Ver pedido".
- Trocar de layout (girar o aparelho ou redimensionar) preserva o estado.

**Por forma de grade:**

- **Sem eixos:** um único controle "Quantidade" (− campo +).
- **Um eixo:** lista de valores com rótulo, medida, ref e controle − campo +.
- **Dois eixos, tela ≥ 900 px: planilha.**
  - Matriz com valores principais × secundários. O cabeçalho de coluna mostra a amostra (tipo cor) ou o rótulo; há coluna "Medida" quando existir.
  - Totais por linha, por coluna e geral.
  - Células indisponíveis hachuradas e fora da ordem de foco.
  - Teclado:
    - Tab e Shift+Tab percorrem as células em ordem de leitura;
    - as setas movem a seleção;
    - Enter desce uma linha;
    - digitar substitui o valor;
    - Delete ou Backspace zeram a célula.
  - **"Preencher linha"** aplica a quantidade da célula selecionada a todas as células disponíveis daquela linha da matriz (ex.: o mesmo número em todas as cores do Nº 05).
  - **"Limpar"** zera a grade (pede confirmação se o total for maior que 0).
  - Com mais de 10 colunas, a matriz rola na horizontal com a primeira coluna fixa.
- **Dois eixos, tela < 900 px: sanfona.**
  - Uma faixa por valor secundário, com amostra, nome e total ("20 UN." ou "—").
  - Abre inicialmente a primeira faixa que tiver itens (ou a primeira de todas).
  - Dentro da faixa: os valores principais (rótulo, medida) com − campo +, botões de 44 px e campo com `inputmode="numeric"`.
  - Células indisponíveis aparecem desabilitadas com o texto "indisponível".

### 8.6 Busca

- Abre com o atalho `/` ou com o ícone. Funciona no cliente, sobre `/catalogo.json`.
- Procura em nome, referência geral, referências das variações, categoria, linha e valores da ficha. Ignora acentos e maiúsculas.
- Um resultado de referência de variação mostra "Nº 05 · Ref. 1596" e leva a `/p/<id>?ref=1596`.

### 8.7 Pedido (`/pedido`)

**Lista de produtos** (na ordem em que foram incluídos). Cada item mostra:

- foto, nome e REF geral;
- as células preenchidas, agrupadas por valor principal ("Nº 05 (Ref. 1596): Preto 10 · Vermelho 5");
- o subtotal;
- as ações "Editar grade" (vai a `/p/<id>#grade`) e "Remover".

Abaixo da lista, os totais: número de produtos e de unidades.

**Formulário do lojista** (persistido para os próximos pedidos):

| Campo | Regra |
|---|---|
| Nome da loja / razão social | obrigatório |
| CNPJ | opcional; se preenchido, validado (formato e dígitos verificadores) |
| Cidade | obrigatória; UF em lista, obrigatória |
| Comprador | obrigatório |
| Observações | até 500 caracteres |

**Ações:** **"Enviar pelo WhatsApp"** (principal), **"Copiar pedido"** e "Limpar pedido". "Limpar pedido" pede confirmação e mantém os dados do lojista.

**Envio:**

1. Valida o formulário.
2. Monta a mensagem.
3. Se a mensagem tiver até `LIMITE_MENSAGEM_WHATSAPP` caracteres (valor inicial 3.000, a validar em aparelhos reais na fase 3), abre `https://wa.me/<whatsapp>?text=<mensagem codificada>` numa nova aba.
4. Se passar do limite, copia a mensagem para a área de transferência e abre `https://wa.me/<whatsapp>`, com a instrução "cole a mensagem na conversa".
5. Depois, um diálogo pergunta **"Conseguiu enviar?"**, com as opções **"Sim, limpar pedido"** e **"Não, manter"**.

**Formato da mensagem:**
```
*PEDIDO · Real Acessórios*
Gerado em 01/10/2026 14:32 pelo catálogo online
Loja: Pet Shop Exemplo Ltda · CNPJ 00.000.000/0001-00
Cidade: Chapecó/SC · Comprador: Maria

*1) Coleira Dupla de Polipropileno*
Nº 05 (Ref. 1596): Preto 10 · Vermelho 5
Nº 06 (Ref. 1597): Preto 10 · Azul 6
Nº 08 (Ref. 1599): Rosa 4
Subtotal: 35 un.

*2) Cinto p/ Carpinteiro Rebitado* (Ref. 1690)
Quantidade: 6 un.

*Total: 41 un. em 2 produtos*
Obs.: entregar junto com o pedido anterior
```

**Regras da mensagem:**

- Produtos numerados na ordem do pedido.
- Valores principais na ordem do eixo; células na ordem do eixo secundário.
- Com um eixo: "Nº 08 (Ref. 1599): 4 un.". Sem eixos: "Quantidade: 6 un.".
- A REF geral aparece no título do produto quando existir. A ref do valor principal aparece na linha da variação.
- A linha do CNPJ e a linha "Obs." só aparecem se preenchidas.

**Persistência e reconciliação:**

- O pedido fica no `localStorage`, na chave `ra-pedido-v1` (itens + dados do lojista), com versão de esquema.
- Ao carregar qualquer página, o pedido é comparado com `/catalogo.json`.
- Produtos inexistentes ou inativos, e células inválidas (valor removido ou combinação indisponível), são retirados.
- Um aviso informa o que saiu: "Atualizamos seu pedido: … foi removido porque saiu do catálogo".

### 8.8 SEO e compartilhamento

- Título e descrição por página.
- Open Graph com a foto JPG de 1200 px e o nome do produto, para que links enviados pelo WhatsApp mostrem prévia.
- `sitemap.xml`. Indexação permitida no site público; `/admin` com `noindex`.

## 9. Painel (`/admin`)

### 9.1 Acesso e sessão

- **Entrada:** `/admin/entrar` tem só um campo de senha, que envia para `POST /api/login`.
- **Sessão:** o cookie `ra_sessao` dura 7 dias (seção 13).
- **Sair:** `POST /api/logout`.
- **Proteção:** toda tela do painel carrega `GET /api/estado`; uma resposta 401 redireciona para `/admin/entrar`.
- **Rotas estáticas:** `/admin` (produtos), `/admin/produto?id=<id>` (editor), `/admin/linhas`, `/admin/cores`, `/admin/configuracoes`, `/admin/historico`, `/admin/entrar`.

### 9.2 Estrutura

- **Barra superior:** "N alterações não publicadas" e o botão **"Publicar"**.
- **Navegação** (lateral no computador, inferior no celular): Produtos · Linhas e categorias · Cores · Configurações · Histórico.
- **Visual:** a mesma família Oficina, numa versão mais neutra e densa.

### 9.3 Telas

**Produtos (lista)**

- Busca e filtro por linha e categoria.
- Marcador "a revisar" (a partir de `revisar`).
- Liga/desliga de `ativo` e ordenação arrastando dentro da categoria.
- Ações: **"Novo produto"**, **"Duplicar"** e **"Excluir"** (com confirmação; as fotos que ficarem órfãs são apagadas no mesmo commit).

**Editor de produto.** Salvar grava no rascunho na hora. A pré-visualização ao vivo (cartão + página do produto) fica num painel lateral no computador ou numa aba no celular. Seções do editor:

1. **Básico:** nome (o id é gerado na criação e não muda), linha, categoria, REF geral, resumo (com contador até 180) e descrição.
2. **Fotos:** seção 9.4.
3. **Ficha técnica:** pares rótulo/valor, que se adicionam, removem e reordenam.
4. **Grade (montador):**
   - **Passo 1:** escolher a forma (Sem variação · Um eixo · Dois eixos).
   - **Passo 2:** configurar o eixo principal.
     - Nome (ex.: Tamanho) e tipo (texto ou cor).
     - Valores com rótulo, medida e ref, que se adicionam, removem e reordenam.
     - Atalho **"colar lista"**: colar "02, 03, 04 … 14" cria os valores de uma vez.
   - **Passo 3:** configurar o eixo secundário.
     - Nome e tipo.
     - Para o tipo cor, seleção múltipla da paleta; para o tipo texto, valores.
   - **Passo 4:** matriz de disponibilidade, em que um clique alterna a célula entre disponível e indisponível.
5. **PDF:** "Página inteira no PDF".
6. **Revisão:** checklist dos marcadores `revisar`, que podem ser desmarcados.

**Linhas e categorias**

- **Linhas:** nome, texto de abertura, foto de abertura, ordem e "mostrar como em breve".
- **Categorias:** nome, linha e ordem. Uma categoria só pode ser excluída se estiver vazia.

**Cores**

- Lista com amostra, nome e hex (seletor de cor + campo hex).
- Uma cor só pode ser excluída se não estiver em uso; o painel lista onde ela é usada.

**Configurações**

- WhatsApp (validado), telefone, e-mail, endereço, Instagram e Facebook.
- Edição do catálogo, título e subtítulo da página inicial.
- Produto em destaque na página inicial.

### 9.4 Fotos

- **Entrada:** arrastar e soltar, escolher arquivo ou usar a câmera (no celular). Arquivos de origem de até 25 MB.
- **Redução no navegador:**
  - lado maior ≤ 2000 px, JPEG 85%; se o resultado passar de 2 MB (o envio aceita até 3 MB em base64), a qualidade cai em passos de 5% até caber;
  - orientação EXIF corrigida (`createImageBitmap` com `imageOrientation: 'from-image'`);
  - formato que o navegador não consegue decodificar (ex.: HEIC fora do Safari) gera um erro claro, com a sugestão de exportar como JPG.
- **Organização:** reordenar arrastando; a primeira foto é a capa. Campo de **texto alternativo** obrigatório.
- **Pontos de anatomia:**
  - tocar na foto cria um ponto (x, y em %) com legenda;
  - arrastar move o ponto;
  - até 6 pontos por foto.
- **Nome do arquivo:** `<id-do-produto>-<8 hex aleatórios>.jpg`. Trocar uma foto gera um nome novo, o que evita cache velho.
- **Exibição no painel:** fotos já publicadas vêm de `/img/` do site. Uma foto recém-publicada cujo build ainda não terminou aparece como "processando".

### 9.5 Rascunho e publicação

- **O rascunho fica no IndexedDB.** Ele guarda:
  - a cópia de trabalho do conteúdo;
  - as fotos novas (blobs);
  - para cada arquivo alterado, o SHA do blob original (lido em `/api/estado`), ou `null` se o arquivo é novo.
- **Contador e descarte:** o número de alterações é o número de arquivos alterados. "Descartar rascunho" pede confirmação.
- **Rascunho desatualizado:** se o painel abre com um rascunho e o commit atual do repositório é outro, aparece o aviso "o catálogo publicado mudou desde o início deste rascunho". A publicação continua possível se não houver conflito por arquivo (seção 10).
- **Publicar:**
  1. Valida todo o conteúdo com os esquemas e bloqueia se houver erro, apontando cada problema.
  2. Envia cada foto nova com `POST /api/blob`, uma por vez, mostrando "Enviando fotos 2/5".
  3. Chama `POST /api/publicar` com os arquivos alterados, os SHAs originais e a mensagem automática, e recebe o SHA do commit.
  4. Limpa o rascunho logo após o commit.
  5. Consulta `/versao.json` a cada 10 s até `commit` igualar o novo SHA. Mostra **"Publicando…"** e depois **"No ar ✓ (site e PDFs atualizados)"**.
  6. Se a versão não aparecer em 10 min, avisa "a publicação não entrou no ar" e mostra o link para as implantações na Cloudflare.
- **Mensagem automática do commit:** "Painel: altera Coleira Dupla de Polipropileno; cria Guia Reforçada (+2 alterações)".

### 9.6 Histórico e restauração

- `GET /api/historico` lista as últimas 20 publicações que alteraram `content/`: data, mensagem e origem (painel ou outra).
- **"Voltar para esta versão"** pede confirmação, avisando que isso "desfaz as publicações feitas depois desta".
  - Em seguida chama `POST /api/restaurar`, que cria um novo commit com a pasta `content/` igual à daquele commit. O código não é alterado.
  - Depois disso, o acompanhamento é o mesmo da publicação.
  - **Desfazer a última publicação** = voltar para a penúltima.
- A restauração só fica disponível sem rascunho pendente.

## 10. API (Pages Functions)

Todas as rotas, exceto `/api/login`, exigem sessão válida.

Em toda requisição `POST`, a API exige:

- o cabeçalho `Origin` igual ao host do site;
- `Content-Type: application/json`.

Só são aceitos caminhos dentro de `content/`, com extensão `.json` ou `.jpg`.

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| POST | `/api/login` | `{ senha }` | 204 + cookie · 401 · 429 (limite de tentativas) |
| POST | `/api/logout` | — | 204, apaga o cookie |
| GET | `/api/estado` | — | `{ sha, arquivos: { caminho: blobSha }, conteudo: { config, linhas, categorias, cores, produtos[] } }` |
| POST | `/api/blob` | corpo exatamente `{"content":"<base64>","encoding":"base64"}` (≤ 3 MB) | `{ sha }`; o corpo é **repassado em streaming** para `POST /git/blobs` do GitHub, sem parse |
| POST | `/api/publicar` | `{ mensagem, arquivos: [{ caminho, acao: "gravar" \| "apagar", texto?, blobSha?, shaOriginal }] }` | 200 `{ sha }` · 409 `{ conflitos: [caminho] }` · 400 caminho inválido ou JSON malformado |
| GET | `/api/historico` | — | `[{ sha, data, mensagem, origem }]` |
| POST | `/api/restaurar` | `{ sha }` | 200 `{ sha }` |

**`/api/estado`:**

- **Uma consulta GraphQL** obtém o SHA de `main` e o texto de todos os JSON de `content/`.
- Uma chamada `GET /git/trees/<sha>?recursive=1` obtém os SHAs dos blobs de `content/`.

**`/api/publicar`:**

1. `GET` da ref `heads/main` (SHA atual) e da árvore de `content/`, com os SHAs dos blobs.
2. **Concorrência por arquivo:** para cada arquivo, o SHA atual (ou `null` se não existe) deve ser igual a `shaOriginal`. Se algum diferir, responde 409 com a lista de conflitos e nada é gravado.
3. `POST /git/trees` com `base_tree` igual à árvore atual. As entradas são:
   - `content` em texto, para os JSON;
   - `sha` igual ao `blobSha`, para as fotos;
   - `sha: null`, para apagar arquivos.
4. `POST /git/commits` com o commit atual como pai.
5. `PATCH /git/refs/heads/main` com `force: false`. Se a resposta for "não é fast-forward" (o repositório mudou no meio), repete desde o passo 1, no máximo 2 vezes.
6. O servidor confere que cada `texto` é um JSON bem formado (operação barata). A validação completa dos esquemas fica com o painel (antes) e com o build (depois).

**`/api/restaurar`:** busca a árvore do commit escolhido e o SHA da subárvore `content/`, cria uma nova árvore baseada na atual com a entrada `content` (tipo `tree`) apontando para aquele SHA, e faz commit + atualização da ref, como na publicação.

`GITHUB_API_URL` é configurável (padrão `https://api.github.com`), para os testes ponta a ponta usarem um GitHub simulado.

## 11. Catálogo em PDF

Referência: `referencias/pdf-meio-a-meio.png`.

**Geração:**

- O script `scripts/gerar-pdfs.tsx` usa `@react-pdf/renderer` em Node, durante o build.
- **Arquivos gerados:**
  - `catalogo-completo.pdf`;
  - `linha-<id>.pdf` para cada linha com pelo menos 1 produto ativo.
- **Formato:** A4 retrato, margens de 14 mm.
- **Estrutura:** capa → para cada linha (abertura → páginas de produtos) → contracapa. No PDF de uma linha, só aparece aquela linha.

**Páginas fixas:**

- **Capa** (fundo marinho com grade técnica):
  - logo claro e "Edição <edicao> · <mês/ano da geração>";
  - título do catálogo;
  - subtítulo do arquivo ("Completo · Profissional + Pet" ou "Linha Pet");
  - até 3 fotos de capa de produtos. No PDF completo: o produto em destaque e o primeiro produto de cada linha, completando com os produtos seguintes. No PDF de linha: os 3 primeiros produtos da linha;
  - número de produtos no rodapé.
- **Abertura da linha:**
  - foto de abertura;
  - "SEÇÃO 0N — N PRODUTOS";
  - nome da linha e texto de abertura.
- **Contracapa "Como fazer seu pedido":**
  - 3 passos;
  - QR code: `SITE_URL` no PDF completo, `SITE_URL/linha/<id>` nos PDFs de linha;
  - link, WhatsApp, Instagram e endereço.

**Produto em meia página:**

- Foto de capa (~70 mm, quadrada) à esquerda.
- À direita:
  - etiqueta REF (geral ou faixa), nome e resumo;
  - ficha técnica (até 6 itens);
  - tabela da grade:
    - eixo principal com medida ou ref → colunas Valor · Ref. · Medida, em 2 blocos de até 7 linhas (até 14 valores);
    - eixo secundário → amostras de cor (tipo cor) ou lista de valores (tipo texto);
    - indisponíveis → nota de uma linha ("Não disponível: Nº 02 Lilás"). Se não couber, "Consulte combinações no catálogo online".

**Página inteira** (fotos maiores, até 2 fotos, ficha e tabela completas). Usada quando:

- `pdfPaginaInteira` é verdadeiro;
- o eixo principal tem mais de 14 valores; ou
- a ficha técnica tem mais de 6 itens.

**Paginação:**

- Ordem: linha → categoria → produto.
- Os produtos em meia página ocupam a metade de cima e a de baixo.
- Se um produto de página inteira vier quando só a metade de cima estiver ocupada, a metade de baixo fica vazia (a ordem é preservada).

**Cabeçalho e rodapé:**

- **Cabeçalho:** "LINHA <X>" e a categoria.
- **Rodapé:** "Real Acessórios · Edição <edicao> · atualizado em <data>" e o número da página.

**Recursos:**

- **Fotos:** JPG de 1200 px pré-tratado, qualidade 80.
- **Fontes:** TTF estáticas em `assets/fontes/` (licença OFL):
  - Archivo ExtraCondensed ExtraBold, para os títulos;
  - Archivo Regular e SemiBold;
  - JetBrains Mono Regular e SemiBold.
- **Tamanho:**
  - meta de ≤ 8 MB para o PDF completo com os 16 produtos iniciais (verificada em teste);
  - o build **avisa** se algum PDF passar de 15 MB, sem falhar.

**Download no site:** o menu "PDF ↓" lista os arquivos com título, tamanho e data, a partir de `catalogo.json`. As URLs são fixas, então o mesmo link sempre serve a versão mais recente.

## 12. Tratamento de erros

| Situação | Comportamento |
|---|---|
| Conteúdo inválido no painel | A publicação é bloqueada e o painel lista cada problema com link para o campo |
| Conteúdo inválido chegou ao repositório | O build falha e a versão anterior continua no ar; o painel mostra "a publicação não entrou no ar" após 10 min |
| Sem internet ou erro 5xx do GitHub ao publicar | O rascunho é preservado e aparece o botão "Tentar de novo" |
| Token do GitHub expirado/inválido (401/403) | Mensagem "A conexão com o GitHub expirou", com o link para o passo a passo em `docs/operacao.md` |
| Conflito por arquivo (409) | Lista dos produtos em conflito, com as opções "Descartar minhas alterações nesses itens" ou "Cancelar" |
| Foto não decodificável ou maior que 25 MB | Erro na hora do envio, com orientação |
| Senha errada | "Senha incorreta" após um atraso de 1 s; após 5 falhas em 15 min por IP, 429 com "tente novamente em 15 minutos" |
| Sessão expirada no meio do trabalho | O rascunho é preservado, o painel pede a senha de novo e volta para a mesma tela |
| Mensagem do pedido grande demais | O fluxo de "copiar e colar" da seção 8.7 |
| Pedido com itens que saíram do catálogo | Reconciliação automática com aviso (seção 8.7) |
| `localStorage`/IndexedDB indisponível (modo privado) | O site e o painel funcionam, com o aviso "o pedido não será salvo se você fechar a página" |

## 13. Segurança

- **Segredos (configurados na Cloudflare, nunca no repositório):**
  - `ADMIN_SENHA_HASH`: formato `pbkdf2$<iteracoes>$<salt-b64>$<hash-b64>`, gerado por `npm run gerar-hash-senha`;
  - `SESSAO_SEGREDO`: 32 bytes aleatórios;
  - `GITHUB_TOKEN`: token *fine-grained* com acesso **só a este repositório** e permissão *Contents: read and write*, validade de 1 ano;
  - `GITHUB_REPO` (`dono/nome`) e `GITHUB_BRANCH` (`main`);
  - binding KV `LIMITES`.
- **Senha:**
  - PBKDF2-SHA256 com 10.000 iterações como padrão. Na fase 5, o tempo de CPU é medido e as iterações são ajustadas para caber nos 10 ms do plano gratuito;
  - comparação em tempo constante;
  - a senha deve ter pelo menos 12 caracteres.
- **Sessão:**
  - cookie `ra_sessao` = `<expiraEm>.<HMAC-SHA256>`;
  - `HttpOnly; Secure; SameSite=Strict; Path=/`, por 7 dias.
- **CSRF:** `SameSite=Strict`, conferência de `Origin` e exigência de `Content-Type: application/json` nos `POST`.
- **Escopo de escrita:** só `content/**/*.json` e `content/fotos/*.jpg`.
- **Cabeçalhos (`_headers`):**
  - `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin` em tudo;
  - `X-Frame-Options: DENY` e `X-Robots-Tag: noindex` em `/admin*`;
  - `Cache-Control: no-store` em `/versao.json`;
  - `max-age=60` em `/catalogo.json`;
  - `max-age=300` em `/pdf/*`.
- **Dados pessoais:** os dados do lojista ficam só no navegador dele e na mensagem que ele mesmo envia. Nenhum servidor os recebe.

## 14. Testes

Desenvolvimento orientado a testes: o teste vem antes do código em toda a lógica.

- **Unitários (Vitest):**
  - lógica da grade (chaves, totais, indisponíveis, faixa de referências);
  - reconciliação do pedido;
  - formatador da mensagem do WhatsApp (casos sem eixo, um eixo e dois eixos, CNPJ e observações opcionais);
  - validação de CNPJ;
  - esquemas e regras da seção 6.4;
  - script de importação (sobre um *fixture* do `scraped-data.json`);
  - assinatura e validação do cookie;
  - hash de senha;
  - montagem das entradas de árvore e detecção de conflito em `/api/publicar`;
  - algoritmo de paginação do PDF.
- **Componentes (Testing Library):**
  - navegação por teclado na planilha;
  - sanfona com totais;
  - troca de layout preservando o estado;
  - montador de grade no painel.
- **Ponta a ponta (Playwright, contra `wrangler pages dev` com o GitHub simulado em `GITHUB_API_URL`):**
  - **lojista:** início → produto → grade (computador e celular) → pedido → texto da mensagem e URL do `wa.me` esperados;
  - **painel:** login → criar produto com foto e grade → publicar → conteúdo do commit correto no simulador;
  - conflito por arquivo → mensagem de conflito;
  - restauração de versão.
- **PDF:** a partir de conteúdo de teste, conferir número de páginas, títulos, referências presentes no texto extraído e o tamanho máximo. A conferência visual final é manual, na fase 4.
- **Acessibilidade:** axe sem violações sérias em início, linha, produto, pedido e painel.
- **Desempenho:** Lighthouse (celular) ≥ 90 nas páginas públicas, verificado antes da entrega.

## 15. Publicação e operação

- **Contas:**
  - repositório privado no GitHub;
  - projeto Cloudflare Pages conectado a ele. A branch `main` é produção; as outras geram prévias.
- **Build:**
  - comando `npm run build`, saída `out`;
  - Node 22 (`.nvmrc` e `NODE_VERSION`);
  - variável de build `SITE_URL`.
- **Functions:** os segredos e o KV da seção 13.
- **Endereço:**
  - começa no endereço gratuito `<projeto>.pages.dev`;
  - um domínio próprio (ex.: `catalogo.realacessoriosloja.com.br`) depende de acesso ao DNS do domínio e pode ser ligado depois sem mudar nada no código.
- **Documentos entregues:**
  - `README.md`: desenvolvimento local, scripts e testes;
  - `docs/operacao.md`: renovar o token do GitHub (anual), trocar a senha, ligar um domínio, restaurar versões, limites do plano gratuito;
  - `docs/guia-do-painel.md`: passo a passo ilustrado para a pessoa da loja (cadastrar produto, montar grade, fotos, publicar, voltar versão).
- **Opcional (R$ 0):** Cloudflare Web Analytics, só ativar, para ver visitas sem cookies.

## 16. Fases de entrega

Cada fase termina com testes passando e um build funcional. As fases 1 a 5 não dependem das contas na nuvem; a publicação (fase 6) pode ser antecipada assim que as contas existirem.

1. **Fundação:**
   - repositório, esquemas e validação;
   - importação dos dados;
   - pipeline de imagens;
   - tokens visuais, fontes e logos;
   - layout base (cabeçalho e rodapé);
   - páginas início e linha com os dados reais.
2. **Vitrine:**
   - página de produto (galeria, anatomia, ficha, medidas);
   - busca, SEO, `catalogo.json` e `sitemap.xml`.
3. **Grade e pedido:**
   - planilha e sanfona;
   - estado do pedido e reconciliação;
   - página do pedido, mensagem e fluxo do WhatsApp.
4. **PDFs:** geração no build, 3 arquivos e menu de download.
5. **Painel:**
   - API (login, estado, blob, publicar, histórico, restaurar);
   - telas, montador de grade e fotos;
   - rascunho e acompanhamento da publicação.
6. **Publicação:**
   - Cloudflare Pages, segredos e KV;
   - documentação e guia do painel;
   - verificação final dos critérios de sucesso.

## 17. Pontos em aberto (com o padrão adotado até a confirmação)

Nenhum destes itens bloqueia a implementação.

| Item | Padrão adotado | Quem confirma |
|---|---|---|
| As 8 cores reais das coleiras de polipropileno | Paleta deduzida da foto, com o marcador "a revisar" | Loja |
| Referências por tamanho das coleiras de couro e das bainhas | Só a referência geral do produto, com o marcador "a revisar" | Loja |
| Tamanhos e referências dos cintos de eletricista refs. 16911 e 894 (eram "PAI") | Sem grade, com o marcador "a revisar" | Loja |
| Cinta dos cintos refs. 1547 e 1690 (couro ou polipropileno?) e couro da coleira ref. 1667 (cromo ou atanado?) | Item fora da ficha técnica, com o marcador "a revisar" | Loja |
| O WhatsApp (49) 3555-2636 recebe mensagens (número fixo com WhatsApp Business)? | Usado como destino; configurável no painel | Loja |
| Domínio definitivo | `<projeto>.pages.dev` | João / loja |
| Titularidade das contas GitHub e Cloudflare | A definir antes da fase 6; sugestão: contas em nome da loja, com acesso do João | João / loja |
| Fotos novas | O design já suporta várias fotos por produto e foto de abertura por linha | Loja |

## 18. Glossário

- **Linha:** agrupamento comercial de produtos (Profissional, Pet, Pecuária).
- **Categoria:** subgrupo dentro de uma linha (ex.: Coleiras).
- **Grade:** matriz de variações de um produto que o lojista preenche com quantidades.
- **Eixo principal / secundário:** as dimensões da grade (linhas e colunas da matriz), ex.: Tamanho × Cor.
- **Célula:** uma combinação da grade (ex.: Nº 05 + Preto). Pode estar **indisponível**.
- **Referência (REF):** código do produto ou da variação usado pela loja.
- **Ficha técnica:** pares rótulo/valor com as especificações do produto.
- **Pontos de anatomia:** marcações numeradas sobre a foto que explicam detalhes do produto.
- **Rascunho:** alterações feitas no painel e ainda não publicadas (ficam no navegador).
- **Publicação:** envio do rascunho ao repositório (um commit), que regenera o site e os PDFs.
