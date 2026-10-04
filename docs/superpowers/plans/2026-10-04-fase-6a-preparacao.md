# Fase 6a: preparação da publicação, plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar o repositório pronto para ir ao ar sem depender de nenhuma conta. A fase entrega:
- os testes ponta a ponta sobre uma cópia fixa do conteúdo;
- a política de cache;
- o log dos erros do GitHub;
- os Minors que a revisão da 5b deixou;
- o ícone do site;
- um script que confere o site publicado;
- a documentação: README, operação com o checklist da primeira publicação e o guia ilustrado do painel.

Com isso, o João cria as contas e publica seguindo o checklist; a fase 6b, escrita depois, confere tudo com as contas reais.

**Architecture:** Nada muda na forma do sistema:
- o site continua 100% estático no Cloudflare Pages;
- a API continua nas Pages Functions (`functions/api/` → `src/lib/api/`);
- o painel continua estático, falando com a API.

A fase acrescenta:
- **Build de teste:** `diretorioConteudo()` passa a ler a pasta de `PASTA_DO_CONTEUDO` (proibida no build da Cloudflare). `npm run build:teste` faz o build da cópia fixa em `scripts/fixtures/conteudo-inicial/`, e o `globalSetup` do Playwright recusa um `out/` feito de outro conteúdo.
- **Conferência do site publicado:** `npm run conferir -- <url>` é um script só de leitura (`fetch`) que confere o que só a Cloudflare aplica: `_headers`, URLs sem `.html`, 404, `versao.json`, cache, PDF, `SITE_URL`, Functions e variáveis.
- **Documentação:** `docs/operacao.md` (com o checklist), `docs/guia-do-painel.md` (com 14 capturas geradas por `npm run guia:capturas`) e `README.md`, vigiados por um teste.
- **Ícone:** `src/app/icon.svg`, `src/app/apple-icon.png` e `public/favicon.ico`, gerados por `npm run logos`.

**Tech Stack:** as versões das fases anteriores (Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, sharp 0.35.5, tsx 4.23.15, Vitest 5.0.3, Playwright 1.63.0, `@axe-core/playwright` 4.13.0). **Nenhuma dependência nova**: nem `wrangler` (Decisão 2). O Chromium do `@playwright/test` gera as capturas do guia; o `sharp` gera os ícones.

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase cobre a parte "sem conta" da seção 16, item 6:
- §15 (os documentos entregues: `README.md`, `docs/operacao.md` e `docs/guia-do-painel.md`; build, Node 22 e `SITE_URL`);
- §13 (cabeçalhos: com uma mudança de cache justificada na Decisão 6; segredos só na Cloudflare);
- §12 (a mensagem do token expirado, que passa a mandar avisar quem cuida do site e citar `docs/operacao.md`);
- §5.5 (os limites do plano gratuito, documentados);
- §4 (os critérios de sucesso: o que dá para conferir aqui, com a prova de cada um; o resto vai para a 6b);
- §17 (as pendências de negócio: quem confirma e quando, em `docs/operacao.md`).

**Ponto de partida:** a `main` no commit `df31ed0`, mais o commit deste plano. As fases 1 a 5b estão integradas:
- 1151 testes unitários em 135 arquivos e `npm run typecheck` limpo;
- `npm run build` com 31 páginas e 3 PDFs (12, 8 e 6 páginas);
- `npx playwright test --workers=4` com 105 passando e 31 pulados.

Nesta máquina o Playwright só roda com `--workers=4`. Antes de todo ponta a ponta, as portas 4173, 4175 e 4176 têm de responder `000`.

**Como este plano foi conferido:** todo o código abaixo foi montado e rodado numa cópia descartável da `main`, e depois **refeito tarefa por tarefa, na ordem do plano**: primeiro os testes (todos falharam, com a mensagem que cada Expected cita), depois a implementação (todos passaram), o `tsc` e a suíte inteira a cada tarefa. Resultado:
- **Testes:** 1237 testes unitários em 142 arquivos (1151 + 86 novos) e `tsc` sem erros.
- **Builds:**
  - `npm run build` com **33 páginas** (as 31 de antes mais `/icon.svg` e `/apple-icon.png`) e os mesmos 3 PDFs (12, 8 e 6 páginas; o completo com 1,7 MB);
  - `npm run build:teste` igual, a partir da cópia fixa;
  - o build também passou no **Node 22.16.0** (o padrão da imagem de build da Cloudflare), com um Node portátil fora do projeto. A máquina tem Node 24.
- **Ponta a ponta:** **111 passando e 32 pulados** com `--workers=4` (105 + 6 novos; o teste novo do ícone é pulado no celular, como os outros de SEO).
- **Páginas públicas:** as 22 do build, comparadas com as da `main` (sem `<script>`, sem nomes com hash e sem os `<link>` do ícone), só diferem na data dos PDFs no menu "PDF ↓" da abertura, que é a data do build.
- **Desempenho (Lighthouse, celular):**
  - medido aqui, o desempenho foi enganado pelo antivírus da máquina (Kaspersky), que injeta um script de 114 KB e tira a compressão das páginas servidas por `http`;
  - servindo o `out/` por **HTTPS, com gzip e HTTP/2** (como a Cloudflare serve), 3 rodadas por página deram medianas de **97** (início), **98** (Linha Pet), **92** (coleira de polipropileno), **95** (bainha) e **97** (pedido);
  - acessibilidade **100** em todas;
  - por isso a 6a não tem tarefa de desempenho: o número que vale é o do PageSpeed com o endereço publicado (6b).
- **O teste lento do `gerar-hash-senha`** (estourava os 20 s com a máquina ocupada) tinha causa medida:
  - cada caso abria um Node com o `tsx`, que ainda abre o `esbuild`;
  - sem carga, cada abertura leva 0,3 s; com duas suítes rodando junto, cerca de 2,3 s, e o caso com 3 aberturas seguidas chegou a 6,9 s (o arquivo, a 16,6 s);
  - com a Tarefa 2, o arquivo caiu para 4,9 s nas mesmas condições, sem nenhum caso acima de 2,6 s.
- **As capturas do guia acharam um defeito** que os testes não viam:
  - no computador, ao lado da pré-visualização, o campo da legenda do ponto de anatomia encolhia para 28 px e os rótulos se sobrepunham;
  - a Tarefa 14 corrige, com um ponta a ponta que mede a largura.
- **Mutações de sanidade** (estragar o código e ver algum teste falhar), todas pegas:
  - o painel sem as regras do build (8 testes de paridade falham);
  - o caminho "pontos, ponto 1" de volta;
  - um link quebrado, um `npm run` inexistente e um hash de senha colado num documento;
  - o `out/` de outro conteúdo (o Playwright para antes de qualquer teste);
  - `PASTA_DO_CONTEUDO` no build da Cloudflare (o build para na validação).

A cópia foi apagada; nada disso está na `main`.

**Fora desta fase (vêm na 6b, depois que o João montar as contas):**
- criar as contas, o repositório, o token, os segredos e o KV: é o João quem faz, seguindo o checklist de `docs/operacao.md`; o agente nunca faz;
- medir o CPU real das Functions, calibrar as iterações do PBKDF2 e conferir uma publicação, um conflito e uma restauração de verdade;
- o PageSpeed com o endereço publicado, o "no ar em até 5 minutos" e o custo R$ 0 na conta;
- os testes em aparelho de verdade: Android e iOS, WhatsApp, câmera, HEIC, Safari privado e leitor de tela;
- a regra de Rate Limiting do WAF, que só existe com domínio próprio numa zona da Cloudflare (documentada; entra quando houver domínio).

## Decisões desta fase

Fechadas com o João em 04/10/2026:

1. **A fase 6 se divide em 6a (este plano) e 6b.**
   - A 6a é tudo o que não precisa de conta.
   - Depois de integrada, o João segue o checklist da primeira publicação (`docs/operacao.md`, seção 2) e anota os números pedidos.
   - O plano da 6b é escrito só então, com os números reais (CPU, tempo do build, mensagens do GitHub), como foi feito na fase 5.
2. **Nenhuma dependência nova, nem `wrangler`.**
   - O que é da Cloudflare se confere na Cloudflare real: o CPU no Functions Metrics, os logs em tempo real no painel da Cloudflare e o `npm run conferir`.
   - Se faltar algo, a 6b pode rodar `npx wrangler@<versão exata>` fora do `package.json`.
3. **Os testes ponta a ponta do site rodam sobre o build da cópia fixa** (`scripts/fixtures/conteudo-inicial/`), não sobre o `content/` de hoje.
   - `PASTA_DO_CONTEUDO` troca a pasta que o build lê; `npm run build:teste` faz esse build; o Playwright recusa um `out/` feito de outro conteúdo.
   - Depois da primeira publicação, o `content/` é do painel: `git pull` antes de mexer no código, e nunca editar `content/` à mão.
4. **Na verificação com as contas reais, o agente só lê o site publicado** (`npm run conferir`, PageSpeed). Tudo o que pede senha, token ou o painel da Cloudflare ou do GitHub é do João, com o resultado esperado de cada passo escrito no checklist.
5. **As contas ficam em nome da loja, com o João como administrador:**
   - uma organização gratuita no GitHub, com repositório privado e o João como Owner (assim ele renova o token sozinho; token de Owner não precisa de aprovação);
   - uma conta Cloudflare com o e-mail da loja;
   - o endereço `<projeto>.pages.dev` agora; o domínio próprio depois, só com configuração.
6. **Cache:**
   - `catalogo.json` e PDFs passam a `no-cache` (o navegador sempre confere a versão, com um 304 quando não mudou);
   - `/_next/static/*` e `/img/*` (nomes com hash) ficam guardados por um ano (`immutable`).

   O spec §13 pedia `max-age=60` e `max-age=300`, mas com o `max-age=60` uma página recarregada logo depois de um deploy reconciliava o pedido com o catálogo velho e **tirava do pedido um produto recém-publicado**.
7. **O site ganha ícone** a partir do logo oficial, num quadrado creme (`--color-papel`), com cantos retos. Hoje o navegador pede `/favicon.ico`, recebe 404 e registra erro no console.

Decididas neste plano, seguindo o spec e as restrições herdadas:

8. **Os erros do GitHub vão para o log, numa linha.**
   - O formato é `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`.
   - A operação sai sem o dono e o nome do repositório; a mensagem vai cortada em 300 caracteres; o token, se o GitHub um dia o repetir, vira `[token]`.
   - É por ela que a 6b calibra as mensagens; a de "branch protegida" veio de memória e nem acontece num repositório privado de organização gratuita, que não tem proteção de branch.
   - A mensagem do token expirado passa a dizer "Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md)" (spec §12).
9. **"No ar" aceita um commit mais novo que já contém a publicação.**
   - Quando o `versao.json` mostra outro commit, o painel pergunta a cabeça da branch (`/api/estado`, uma vez por commit visto).
   - Se o commit no ar for a cabeça, ele contém a publicação, porque depois dela a branch só anda para a frente.
   - Antes, um commit de outra pessoa logo depois deixava o painel em "não entrou no ar" para sempre.
10. **Minors da revisão da 5b** que esta fase corrige:
    - o armazém do rascunho só dá a gravação por feita no `oncomplete` da transação;
    - alvos de 44 px no logo, em "← Produtos", no nome na lista e nos links dos problemas;
    - o cabeçalho do painel cabe em 304 px (320 com a barra de rolagem clássica);
    - listas com `role` (axe: `list`, `listitem`, `aria-allowed-role`);
    - o contador não é mais região ao vivo;
    - o interruptor "Ativo" tem texto fixo;
    - o aviso de conflito não é mais `h2` antes do `h1`;
    - axe nos estados com diálogo, erro e conflito;
    - "Processando" na pré-visualização e nos pontos;
    - foco depois de "Remover";
    - trocar de categoria leva o produto para o fim da nova;
    - "Sair" sem rede avisa;
    - o texto do rascunho quando o navegador não guarda;
    - HEIC sem tipo recebe a mensagem certa;
    - os testes de pontos x/y e de paridade `lerBase` × `lerConteudo`;
    - o teste lento do hash.

    Ficam para a 6b, em aparelho: a câmera, o HEIC de verdade, a foto de 25 MB, o Safari privado, o leitor de tela e o `select()` do "0" no iOS.
11. **Documentação vigiada por teste.** `scripts/documentos.test.ts` confere, em cada documento:
    - que todo `npm run …` citado existe;
    - que todo link e imagem relativos apontam para um arquivo de verdade;
    - que não há token do GitHub, hash de senha completo nem endereço com o id da conta da Cloudflare.
12. **O guia é ilustrado por capturas geradas por script** (`npm run guia:capturas`), com o painel de verdade no servidor local, o GitHub de mentira e a cópia fixa. Quando as telas mudarem, refazer as imagens é um comando.

## Global Constraints

- **Windows com Git Bash:** os comandos do plano são POSIX. Armadilhas desta máquina:
  - em *heredoc* ou `node -e` com aspas, as barras invertidas se perdem e um `'` solto quebra o comando inteiro. Arquivo com regex ou barras se escreve com a ferramenta de escrita do agente (`Write`/`Edit`), nunca com `cat <<EOF`;
  - os scripts do npm rodam no `cmd.exe`: variável na frente (`NOME=valor npm run …`) só funciona no Git Bash, e é por isso que o `build:teste` é um script `.ts`;
  - não use `sleep` longo; para esperar, rode em segundo plano.
- **Checagem de tipos:** rode `npm run typecheck` sem `| head` nem outro pipe, ou o código de saída se perde. O `tsc` lê `.next/types`: se ele reclamar de `.next/types/validator.ts`, rode um build antes.
- **Ponta a ponta:**
  - antes de **todo** `npx playwright test`, rode `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done`: os três têm de dar `000`. Se algum der `200`, ache o processo com `netstat -ano | grep ':<porta>'` e encerre com `taskkill //PID <pid> //F`;
  - **depois da Tarefa 1, o ponta a ponta exige `npm run build:teste`** (o build da cópia fixa), refeito depois de qualquer mudança de tela;
  - **sempre `npx playwright test --workers=4`** (com 8 operários, o antivírus desta máquina estoura os tempos);
  - `e2e/pedido.spec.ts` ("início → grade de três produtos…") é intermitente: se falhar sozinho, rode de novo antes de investigar, e **não aumente timeouts**.
- **Chrome da extensão (conferência visual):** `localhost:4173` pode abrir outro sistema do João. Use `127.0.0.1` (4173, 4175 ou 4176), nunca `localhost`, e confira o título da aba.
- **Node ≥ 22** (`.nvmrc` = `22`). Versões fixas e exatas, com TypeScript **6.0.3 (nunca o 7)**. **Esta fase não adiciona nenhuma dependência** nem roda `npm install`. O `package.json` só ganha três scripts (`build:teste`, `conferir` e `guia:capturas`). Se uma tarefa parecer exigir uma dependência, **pare e pergunte ao João**.
- **Site 100% estático** (`output: 'export'`); o navegador **nunca** gera PDF.
- **`src/lib/api/` continua rodando nos Workers:** nada de `node:*`, `process`, `Buffer` nem `require` ali (o `independencia.test.ts` confere). `console.error` é das APIs da web e pode.
- **Nenhuma credencial, token ou conta real** no plano, nos testes, nos documentos ou nos commits; os valores dos testes são de mentira. **Nenhuma mensagem de erro, log ou documento** pode conter token, senha, hash ou segredo da sessão (há testes para isso). Os documentos usam `<projeto>`, `<organizacao>` e `catalogo.realacessoriosloja.com.br` como exemplo.
- **`PASTA_DO_CONTEUDO` nunca na Cloudflare:** o build recusa (Tarefa 1).
- **Nenhum preço** em lugar nenhum (spec §2).
- **Termos de domínio e textos em português do Brasil:** `produto`, `linha`, `categoria`, `grade`, `pedido`, `eixo principal` / `eixo secundário`, `lojista`.
- **Acessibilidade e estilo nas telas:** cores **só pelos tokens** do Tailwind (as exceções são as de antes: a amostra de uma cor do catálogo e a posição de um ponto, em `style`); **cantos retos**; contraste **WCAG AA**; alvos de **44 px**; todo campo com `<label>`; foco visível.
- **Imports:** em `src/lib`, `scripts`, `functions` e `e2e`, só relativos; `@/` só em `src/app` e `src/componentes`.
- **Testes:** `*.test.ts(x)` ao lado do código; os de componente começam com `// @vitest-environment jsdom`, usam `fireEvent` e `renderizarNoPainel`. Os ponta a ponta das telas ficam em `e2e/painel/telas/` (projeto `telas`).
- **Não altere `content/`** (nem `scripts/fixtures/conteudo-inicial/`) e **nunca invente dado de produto**. O "Guia de exemplo" das capturas só existe no repositório de mentira do servidor local.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição que a **sessão de execução** receber. Não copie as desta sessão de planejamento.

## Review Focus

Para a revisão final da branch, além do que cada tarefa testa. As armadilhas do projeto que ela também confere:
- nada do Node em `src/lib/api/`;
- nenhum segredo, token, hash ou preço no diff, nem nos documentos;
- nenhum arquivo de `content/` nem de `scripts/fixtures/` alterado;
- nenhuma dependência nova;
- as páginas públicas iguais às da `main`, a não ser pelos `<link>` do ícone e a data do build;
- `npm run typecheck` e as portas como nas restrições acima.

1. **O primeiro deploy de verdade é outro ambiente.** Esta fase não prova, e a 6b confere pelo checklist e pelo `npm run conferir`:
   - o `npm ci` e o build no Linux da Cloudflare (o lockfile tem os binários `linux-x64-gnu` do sharp, do swc, do oxide e do lightningcss);
   - o empacotamento das Functions;
   - as variáveis, que só valem para deploys novos (**Retry deployment**);
   - o `SITE_URL` cadastrado também em Preview (sem ele, o build de outra branch falha de propósito);
   - os arquivos de segmento do Next com pontos no nome (no Windows eles saem em subpastas e dão 404 localmente).

   Confira que o checklist de `docs/operacao.md` diz o que conferir depois de cada passo, e que `npm run conferir` falha com uma mensagem útil em cada caso.
2. **Cache de um ano em `/img/*`.**
   - Vale porque o nome de uma foto muda sempre que a foto muda: o painel gera `<id>-<8 hex>.jpg`, e as variantes herdam o nome.
   - Uma foto trocada **à mão com o mesmo nome** ficaria velha por até um ano para quem já visitou.
   - Confira que nenhum caminho do painel ou do build regrava uma foto com o nome antigo.
3. **"No ar" pela cabeça da branch.**
   - A regra supõe que, depois da publicação, a branch só anda para a frente (o painel nunca força; um `git push --force` do João quebraria a suposição).
   - Confira o caso de o `/api/estado` falhar (sessão vencida no meio da espera): o commit volta a ser conferido na próxima consulta, sem travar a espera.
4. **A guarda do Playwright compara os produtos do `catalogo.json`.**
   - Um `out/` feito de um conteúdo que só difere em textos de configuração ou de linha passaria pela guarda.
   - Hoje isso só acontece se alguém mudar a cópia fixa, o que as restrições proíbem.
   - Confira que a mensagem da guarda diz o comando certo (`npm run build:teste`).
5. **O foco depois de "Remover" e as listas com região ao vivo** foram conferidos no jsdom e pelo axe no Chromium. Confira à mão, só pelo teclado, onde o foco vai parar ao remover:
   - a última foto;
   - o último ponto (vai para o resumo "Pontos de anatomia (0/6)");
   - o último valor de um eixo de cores (vai para a primeira caixa da paleta).
6. **A documentação descreve telas da Cloudflare e do GitHub que mudam de nome com o tempo.** O teste dos documentos confere scripts, links e segredos, não a interface de fora. A 6b corrige o que o João achar diferente ao seguir o checklist.

---

## Estrutura de arquivos desta fase

```
src/lib/conteudo/carregar.ts                 (alterado) diretorioConteudo() lê PASTA_DO_CONTEUDO; recusa na Cloudflare
scripts/validar-conteudo.ts, gerar-imagens.ts, gerar-pdfs.tsx, gerar-indices.ts   (alterados) a pasta vem de diretorioConteudo()
scripts/teste/build-de-teste.ts              a cópia fixa e a guarda do out/ (problemaDoBuildDeTeste)
scripts/build-de-teste.ts                    npm run build:teste
e2e/preparar.ts, playwright.config.ts        globalSetup: recusa um out/ de outro conteúdo
scripts/senha/linha-do-hash.ts               o que o gerar-hash-senha imprime, testável dentro do processo
scripts/gerar-hash-senha.ts                  (alterado) só a leitura da senha e a impressão
public/_headers                              (alterado) no-cache no catálogo e nos PDFs; imutáveis /_next/static e /img
src/lib/api/github.ts                        (alterado) linhaDoErro, operação no ErroGithub, [token]; mensagem do token
src/lib/painel/central.ts                    (alterado) estaNoAr: aceita a cabeça da branch
src/lib/painel/armazem.ts                    (alterado) gravar e limpar esperam o oncomplete
src/lib/painel/fotos.ts                      (alterado) HEIC sem tipo
src/lib/painel/produtos.ts                   (alterado) mudarDeCategoria
src/lib/painel/validar.ts                    (alterado) "ponto 2", não "pontos, ponto 2"
src/componentes/painel/                      (alterados) MoldeDoPainel, EditorDeProduto, ListaDeProdutos, DialogoPublicar, Contador,
                                             AvisosDoRascunho, SecaoGrade, SecaoPdfERevisao, SecaoFotos, SecaoFicha, SecaoBasico,
                                             EditorDeEixo, EditorDePontos, PreVisualizacao, FotoDoPainel, useChavesEstaveis
src/componentes/painel/useImagemQuebrada.ts  "processando" no lugar de uma foto publicada que o site ainda não gerou
scripts/marca/icones.ts, scripts/gerar-logos.ts   o ícone (svgDoIcone) e o favicon.ico (icoDePng); npm run logos
src/app/icon.svg, src/app/apple-icon.png, public/favicon.ico   (gerados pelo npm run logos)
scripts/conferir/conferir.ts, scripts/conferir-site.ts   npm run conferir -- <url>
scripts/guia/capturar.ts                     npm run guia:capturas
docs/operacao.md, docs/guia-do-painel.md (+ docs/guia-do-painel/*.png), README.md
scripts/documentos.test.ts                   o teste dos documentos
e2e/painel/telas/acessibilidade.spec.ts      axe nos estados com diálogo, erro e foto recusada
e2e/painel/telas/layout.spec.ts, fluxo.spec.ts, e2e/seo.spec.ts   (alterados)
package.json                                 (alterado) build:teste, conferir e guia:capturas
.gitattributes                               (alterado) *.ico binary
```

## Notas para a fase 6b

Escrever o plano da 6b **depois** que o João seguir o checklist de `docs/operacao.md` (seção 2), com o que ele anotou e o código real da `main`.

- **O que só se confere com as contas reais**, e como:
  - `npm run conferir -- https://<projeto>.pages.dev` com 11 de 11;
  - o login (o cookie `Secure` no `.pages.dev`);
  - uma publicação com foto grande (o painel reduz para até 2 MB, e o envio vai com `Content-Length`). O caminho em partes, sem `Content-Length`, só se exercita com um `curl -H "Transfer-Encoding: chunked"` e o cookie de uma sessão: é opcional;
  - um conflito (uma mudança direto no GitHub, pela página do arquivo, enquanto um rascunho mexe no mesmo produto);
  - uma restauração;
  - o "no ar em até 5 minutos", contado do clique em "Publicar agora" até o "No ar ✓".
- **CPU das Functions:**
  - **Functions Metrics** → "CPU time per execution" (mediana e p99) e "Invocation Statuses" (*Exceeded Resources* = 0);
  - para separar as rotas, use uma janela de tempo só com logins (uns 10) e outra só com aberturas do painel (`/api/estado`);
  - se o login passar de uns 8 ms de mediana, gere o hash com menos iterações (`docs/operacao.md`, seção 9) e registre os números lá;
  - se o `/api/estado` for o caro, a otimização é ler a árvore só de `content/`, e não a do repositório inteiro (`lerArquivos` usa `?recursive=1` na raiz).
- **Mensagens do GitHub:**
  - os logs (Deployments → Functions → *Begin log stream*) trazem a linha `Erro do GitHub em …`;
  - num repositório privado de organização gratuita não há proteção de branch, então a mensagem de "branch protegida" só se calibra num repositório **público** de teste com regra na `main` (opcional).
- **Arquivos de segmento do Next:** `curl -s -o /dev/null -w "%{http_code}" "https://<projeto>.pages.dev/__next.\!KHNpdGUp.__PAGE__.txt"` tem de dar `200` (no Linux o export sai com pontos no nome).
- **Lighthouse:** o PageSpeed Insights (`https://pagespeed.web.dev/`, celular) com as 5 páginas públicas (início, Linha Pet, coleira de polipropileno, bainha e pedido). O critério é ≥ 90 em desempenho e acessibilidade. As medianas locais foram de 92 a 98.
- **Custo R$ 0:** a página de cobrança da conta Cloudflare no plano Free, sem cartão; o GitHub da organização no plano Free.
- **Em aparelho de verdade (Android e iPhone):**
  - a mensagem do WhatsApp até `LIMITE_MENSAGEM_WHATSAPP` (3.000) e acima dele (cópia + abertura do `wa.me` sem texto);
  - o `select()` do "0" no campo da grade no iOS;
  - a câmera (`capture`), a foto HEIC do iPhone e uma foto de 25 MB;
  - o rascunho no Safari em aba privada;
  - teclado e leitor de tela nas listas;
  - o painel em 320 px.
- **Rate Limiting:** a regra do WAF entra junto com o domínio próprio, se a zona dele estiver na Cloudflare (`docs/operacao.md`, seção 6).
- **Pendências de negócio (spec §17):**
  - **antes de divulgar aos lojistas**, a loja confirma que o WhatsApp (49) 3555-2636 recebe mensagens (ou troca o número em Configurações);
  - o resto (cores das coleiras de polipropileno, referências por tamanho, cintos 16911 e 894, as divergências das refs. 1547, 1690 e 1667, as fotos novas) a loja resolve pelo painel, sem código, quando puder. O domínio definitivo fica para quando houver acesso ao DNS.
- **Minors que ficaram de fora:**
  - os campos de medida e REF dos valores da grade ficam estreitos ao lado da pré-visualização (dá para usar);
  - o servidor estático antigo (`scripts/servidor/estatico.ts`) confere a pasta só pelo prefixo do caminho (só serve localmente).

## Notas para depois da fase 6

Com a 6b fechada, o catálogo está no ar e o projeto entra em manutenção. O que fica para depois, sem prazo:

- **Token do GitHub:** vence em um ano. A renovação está em `docs/operacao.md`, seção 4; ponha o lembrete na agenda no dia da primeira publicação.
- **Domínio próprio:** quando houver acesso ao DNS de `realacessoriosloja.com.br`, `docs/operacao.md`, seção 6. Junto vêm a regra de Rate Limiting do WAF (se a zona for para a Cloudflare) e, se quiser, o redirecionamento do `pages.dev`.
- **Cloudflare Web Analytics** (spec §15, opcional e gratuito): visitas sem cookies, ligadas no painel da Cloudflare, sem mudar código.
- **Node 22 tem fim de suporte em abril de 2027.** Antes disso, trocar `.nvmrc` e `NODE_VERSION` para 24 (a máquina de desenvolvimento já usa o 24) e rodar a suíte, o build e o ponta a ponta.
- **Atualizações do Next.js:** o export no Windows grava os arquivos de segmento em subpastas (no Linux sai certo). Numa versão nova, conferir se o defeito sumiu; o `npm run conferir` e o `curl` das Notas da 6b mostram o resultado na Cloudflare.
- **O catálogo cresce pelo painel:** a linha Pecuária (hoje "em breve") ganha produtos quando a loja cadastrar; linhas novas exigem código (o painel só edita as três existentes).
- **Fora da v1, de propósito** (spec §3): preços, estoque, várias contas no painel, login de lojistas, pedidos guardados em servidor, outros idiomas e integrações com outras lojas. Pedidos assim pedem um spec novo.

---
### Task 1: A pasta do conteúdo vem de uma variável, e o ponta a ponta roda sobre a cópia fixa

**Files:**
- Modify: `src/lib/conteudo/carregar.ts` (`diretorioConteudo`)
- Test: `src/lib/conteudo/carregar.test.ts`
- Create: `scripts/teste/build-de-teste.ts`
- Test: `scripts/teste/build-de-teste.test.ts`
- Modify: `scripts/validar-conteudo.ts`, `scripts/gerar-imagens.ts`, `scripts/gerar-pdfs.tsx`, `scripts/gerar-indices.ts`
- Create: `scripts/build-de-teste.ts`
- Create: `e2e/preparar.ts`
- Modify: `playwright.config.ts` (`globalSetup`)
- Modify: `package.json` (script `build:teste`)

**Interfaces:**
- Consumes: `obterConteudo(dir)` e `lerConteudo(dir)` de `src/lib/conteudo/carregar.ts`; `gerarCatalogo(conteudo, geradoEm, pdfs?)` de `src/lib/conteudo/indice.ts`.
- Produces:
  - `diretorioConteudo(env = process.env): string`: a pasta de `PASTA_DO_CONTEUDO` (resolvida a partir da pasta do projeto) ou `content/`. Lança `Error('PASTA_DO_CONTEUDO não vale no build da Cloudflare: …')` com `CF_PAGES === '1'`.
  - `PASTA_DA_COPIA_FIXA = 'scripts/fixtures/conteudo-inicial'` e `problemaDoBuildDeTeste(outDir, copiaFixa): string | null`, em `scripts/teste/build-de-teste.ts`. As Tarefas 18 (capturas do guia) e o `globalSetup` usam os dois.
  - `npm run build:teste`: o build de sempre, com `PASTA_DO_CONTEUDO` apontando a cópia fixa.

**Regras (Decisão 3):**
- O `obterConteudo()` sem argumento já usava `diretorioConteudo()` (as páginas do Next o chamam assim); os quatro scripts do `preparar` passam a usá-lo também. Assim **um build inteiro** (validação, imagens, PDFs, índices e páginas) lê a mesma pasta.
- `PASTA_DO_CONTEUDO` vazia ou só com espaços vale como ausente.
- **Na Cloudflare (`CF_PAGES=1`) a variável é recusada:** um projeto com ela cadastrada publicaria a cópia fixa no lugar do catálogo da loja. O build para já na validação, com a mensagem que diz para apagar a variável.
- A guarda compara os **produtos** do `out/catalogo.json` com os que a cópia fixa geraria (`gerarCatalogo(...).produtos`), sem a data do build nem os PDFs. Sem `out/catalogo.json`, ela também pede o build de teste.
- O `build-de-teste.ts` roda `npm run build` com `shell: true` numa string só: os scripts do npm usam o `cmd.exe` no Windows, onde `NOME=valor comando` não funciona.
- Hoje `content/` e a cópia fixa são idênticos (`diff -rq content scripts/fixtures/conteudo-inicial` não imprime nada): o build normal ainda passaria pela guarda, e nada muda nos testes. A guarda passa a valer quando o painel publicar.

- [ ] **Step 0: Guardar o build de referência, antes de mudar qualquer coisa**

A Tarefa 20 compara as páginas públicas do fim da fase com as de hoje. Fora do repositório:

Run: `npm run build && rm -rf /tmp/out-antes-6a && cp -r out /tmp/out-antes-6a && ls /tmp/out-antes-6a | head -3`
Expected: o build termina com `Generating static pages … (31/31)` e os 3 PDFs (12, 8 e 6 páginas); a pasta `/tmp/out-antes-6a` aparece, começando por `404.html` e os arquivos `__next.…`.

- [ ] **Step 1: Os testes de `diretorioConteudo`**

Em `src/lib/conteudo/carregar.test.ts`:
```diff
--- a/src/lib/conteudo/carregar.test.ts
+++ b/src/lib/conteudo/carregar.test.ts
@@ -1,7 +1,7 @@
 import fs from 'node:fs';
 import path from 'node:path';
 import { describe, expect, it } from 'vitest';
-import { ErroConteudo, lerConteudo, obterConteudo } from './carregar';
+import { diretorioConteudo, ErroConteudo, lerConteudo, obterConteudo } from './carregar';
 import { serializarJson } from './escrever';
 import { conteudoExemplo, produtoExemplo } from './exemplo';
 import { criarDiretorioTemporario, escreverConteudoComFotos } from './teste-disco';
@@ -76,6 +76,24 @@ describe('obterConteudo', () => {
   });
 });
 
+describe('diretorioConteudo', () => {
+  it('é o content/ da pasta do projeto quando PASTA_DO_CONTEUDO não está definida', () => {
+    expect(diretorioConteudo({})).toBe(path.resolve('content'));
+    expect(diretorioConteudo({ PASTA_DO_CONTEUDO: '  ' })).toBe(path.resolve('content'));
+  });
+
+  it('PASTA_DO_CONTEUDO troca a pasta (o build de teste usa a cópia fixa do conteúdo inicial)', () => {
+    expect(diretorioConteudo({ PASTA_DO_CONTEUDO: 'scripts/fixtures/conteudo-inicial' })).toBe(path.resolve('scripts/fixtures/conteudo-inicial'));
+  });
+
+  it('no build da Cloudflare, PASTA_DO_CONTEUDO é recusada: o site publicado sai sempre de content/', () => {
+    expect(() => diretorioConteudo({ CF_PAGES: '1', PASTA_DO_CONTEUDO: 'scripts/fixtures/conteudo-inicial' })).toThrow(
+      'PASTA_DO_CONTEUDO não vale no build da Cloudflare',
+    );
+    expect(diretorioConteudo({ CF_PAGES: '1' })).toBe(path.resolve('content'));
+  });
+});
+
 describe('serializarJson', () => {
   it('usa 2 espaços de indentação e termina com quebra de linha', () => {
     expect(serializarJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
```

- [ ] **Step 2: O teste da guarda do `out/`**

```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import { gerarCatalogo, type CatalogoIndice } from '../../src/lib/conteudo/indice';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from './build-de-teste';

const copiaFixa = path.resolve(PASTA_DA_COPIA_FIXA);

/** Um `out/` de mentira, só com o `catalogo.json` que o build da cópia fixa gravaria (com o que o teste mudar). */
function outCom(mudar: (catalogo: CatalogoIndice) => void = () => {}): string {
  const out = criarDiretorioTemporario('out-');
  const catalogo = gerarCatalogo(obterConteudo(copiaFixa), '2026-10-04T12:00:00.000Z');
  mudar(catalogo);
  fs.writeFileSync(path.join(out, 'catalogo.json'), JSON.stringify(catalogo));
  return out;
}

describe('problemaDoBuildDeTeste', () => {
  it('um out/ feito da cópia fixa passa (a data do build e os PDFs não contam)', () => {
    const out = outCom((c) => {
      c.geradoEm = '2030-01-01T00:00:00.000Z';
      c.pdfs = [{ arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1, atualizadoEm: '2030-01-01T00:00:00.000Z' }];
    });
    expect(problemaDoBuildDeTeste(out, copiaFixa)).toBeNull();
  });

  it('um out/ feito de outro conteúdo (o content/ que o painel mudou) é recusado, com o comando que resolve', () => {
    const out = outCom((c) => {
      c.produtos[0].nome = 'Produto que o painel renomeou';
    });
    expect(problemaDoBuildDeTeste(out, copiaFixa)).toBe(
      'O out/ não saiu da cópia fixa do conteúdo inicial, e os testes ponta a ponta dependem dela. Rode "npm run build:teste" e depois os testes.',
    );
  });

  it('sem build nenhum, pede o build de teste', () => {
    expect(problemaDoBuildDeTeste(criarDiretorioTemporario('vazio-'), copiaFixa)).toBe(
      'Não há catalogo.json no out/. Rode "npm run build:teste" antes dos testes ponta a ponta.',
    );
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/lib/conteudo/carregar.test.ts scripts/teste/build-de-teste.test.ts`
Expected: FAIL.
- `scripts/teste/build-de-teste.test.ts` não carrega: `Error: Cannot find module './build-de-teste' imported from …/scripts/teste/build-de-teste.test.ts`.
- Em `carregar.test.ts`, `Tests  2 failed | 9 passed (11)`:
  - "PASTA_DO_CONTEUDO troca a pasta…" recebe a pasta `content` em vez de `scripts\fixtures\conteudo-inicial`;
  - "no build da Cloudflare, PASTA_DO_CONTEUDO é recusada…" falha com `expected [Function] to throw an error`.
  - O primeiro caso novo já passa: sem a variável, a pasta já era `content/`.

- [ ] **Step 4: `diretorioConteudo` lê a variável**

Em `src/lib/conteudo/carregar.ts`:
```diff
--- a/src/lib/conteudo/carregar.ts
+++ b/src/lib/conteudo/carregar.ts
@@ -76,8 +76,16 @@ export function lerConteudo(dir: string): { conteudo: Conteudo | null; problemas
   return { conteudo, problemas };
 }
 
-export function diretorioConteudo(): string {
-  return path.join(process.cwd(), 'content');
+/**
+ * A pasta que o build lê: `content/` ou, para o build de teste, a de `PASTA_DO_CONTEUDO` (a cópia fixa do conteúdo inicial).
+ * No build da Cloudflare a variável é recusada: o site publicado sai sempre do `content/` do repositório.
+ */
+export function diretorioConteudo(env: Record<string, string | undefined> = process.env): string {
+  const pasta = env.PASTA_DO_CONTEUDO?.trim();
+  if (pasta && env.CF_PAGES === '1') {
+    throw new Error('PASTA_DO_CONTEUDO não vale no build da Cloudflare: o site publicado sai sempre de content/. Apague a variável do projeto.');
+  }
+  return path.resolve(process.cwd(), pasta || 'content');
 }
 
 const cache = new Map<string, Conteudo>();
```

- [ ] **Step 5: A cópia fixa e a guarda**

```ts
import fs from 'node:fs';
import path from 'node:path';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import { gerarCatalogo, type CatalogoIndice } from '../../src/lib/conteudo/indice';

/** A cópia fixa do conteúdo inicial: o gabarito dos testes ponta a ponta do site (o `content/` de verdade muda pelo painel). */
export const PASTA_DA_COPIA_FIXA = 'scripts/fixtures/conteudo-inicial';

/**
 * `null` se o `out/` saiu da cópia fixa; senão, o que fazer. Compara os produtos do `catalogo.json` do build com os que a
 * cópia fixa geraria (nome, linha, referências, fotos, grade), sem a data do build nem os PDFs.
 */
export function problemaDoBuildDeTeste(outDir: string, copiaFixa: string): string | null {
  const arquivo = path.join(outDir, 'catalogo.json');
  if (!fs.existsSync(arquivo)) return 'Não há catalogo.json no out/. Rode "npm run build:teste" antes dos testes ponta a ponta.';
  const doBuild = (JSON.parse(fs.readFileSync(arquivo, 'utf8')) as CatalogoIndice).produtos;
  const daCopia = gerarCatalogo(obterConteudo(copiaFixa), '').produtos;
  if (JSON.stringify(doBuild) === JSON.stringify(daCopia)) return null;
  return 'O out/ não saiu da cópia fixa do conteúdo inicial, e os testes ponta a ponta dependem dela. Rode "npm run build:teste" e depois os testes.';
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npx vitest run src/lib/conteudo/carregar.test.ts scripts/teste/build-de-teste.test.ts`
Expected: PASS, `Tests  14 passed (14)` nos 2 arquivos.

- [ ] **Step 7: Os scripts do build leem a mesma pasta**

`scripts/validar-conteudo.ts` (o arquivo inteiro):
```ts
import path from 'node:path';
import { diretorioConteudo, formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';

// Sem argumento, a pasta do build: content/ ou a de PASTA_DO_CONTEUDO (no build de teste). Na Cloudflare, a variável derruba o build aqui.
const dir = process.argv[2] ? path.resolve(process.argv[2]) : diretorioConteudo();
if (!process.argv[2] && process.env.PASTA_DO_CONTEUDO) console.log(`Build de teste: conteúdo de ${process.env.PASTA_DO_CONTEUDO}, não de content/.`);
const { conteudo, problemas } = lerConteudo(dir);
if (problemas.length > 0) console.log(formatarProblemas(problemas));
const erros = problemas.filter((p) => p.nivel === 'erro').length;
if (!conteudo || erros > 0) {
  console.error(`\n${erros} erro(s) no conteúdo. Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`Conteúdo válido: ${conteudo.produtos.length} produtos, ${problemas.length} aviso(s).`);
```

`scripts/gerar-imagens.ts` (o arquivo inteiro):
```ts
import path from 'node:path';
import { diretorioConteudo } from '../src/lib/conteudo/carregar';
import { gerarTodas } from './imagens/variantes-sharp';

const dimensoes = await gerarTodas(path.join(diretorioConteudo(), 'fotos'), path.resolve('public/img'));
console.log(`Imagens prontas: ${Object.keys(dimensoes).length} foto(s).`);
```

`scripts/gerar-pdfs.tsx`:
```diff
--- a/scripts/gerar-pdfs.tsx
+++ b/scripts/gerar-pdfs.tsx
@@ -1,5 +1,5 @@
 import path from 'node:path';
-import { obterConteudo } from '../src/lib/conteudo/carregar';
+import { diretorioConteudo, obterConteudo } from '../src/lib/conteudo/carregar';
 import { urlDoSite } from '../src/lib/site/url';
 import { tamanhoArquivo } from '../src/lib/texto/tamanho';
 import { prepararRecursosPdf } from './pdf/fotos-pdf';
@@ -9,8 +9,9 @@ import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './pdf/gerar';
 const site = urlDoSite(); // no build da Cloudflare, falha aqui se SITE_URL faltar (o QR code depende dela)
 if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: o QR code dos PDFs aponta para ${site} (só serve para uso local).`);
 
-const conteudo = obterConteudo(path.resolve('content'));
-const recursos = await prepararRecursosPdf(path.resolve('content/fotos'), path.resolve('public/marca/logo-clara.svg'), path.resolve('.cache/pdf'));
+const pasta = diretorioConteudo();
+const conteudo = obterConteudo(pasta);
+const recursos = await prepararRecursosPdf(path.join(pasta, 'fotos'), path.resolve('public/marca/logo-clara.svg'), path.resolve('.cache/pdf'));
 const gerados = await gerarPdfs(conteudo, { ...recursos, destinoDir: path.resolve('public/pdf'), geradoEm: new Date() });
 for (const pdf of gerados) {
   console.log(`  ${pdf.arquivo}: ${pdf.paginas} páginas, ${tamanhoArquivo(pdf.bytes)}`);
```

`scripts/gerar-indices.ts`:
```diff
--- a/scripts/gerar-indices.ts
+++ b/scripts/gerar-indices.ts
@@ -1,5 +1,5 @@
 import path from 'node:path';
-import { obterConteudo } from '../src/lib/conteudo/carregar';
+import { diretorioConteudo, obterConteudo } from '../src/lib/conteudo/carregar';
 import { arquivosDePdf } from '../src/lib/pdf/documento';
 import { urlDoSite } from '../src/lib/site/url';
 import { gravarIndices } from './indices/gravar';
@@ -8,7 +8,7 @@ import { gravarIndices } from './indices/gravar';
 const site = urlDoSite();
 if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: usando ${site} (só serve para uso local).`);
 
-const conteudo = obterConteudo(path.resolve('content'));
+const conteudo = obterConteudo(diretorioConteudo());
 const { catalogo } = gravarIndices(path.resolve('public'), conteudo, process.env, new Date().toISOString());
 const faltando = arquivosDePdf(conteudo).length - catalogo.pdfs.length;
 if (faltando > 0) console.warn(`${faltando} PDF(s) não encontrado(s) em public/pdf: rode "npm run pdfs" antes dos índices.`);
```

- [ ] **Step 8: `npm run build:teste` e a guarda do Playwright**

`scripts/build-de-teste.ts`:
```ts
import { spawnSync } from 'node:child_process';
import { PASTA_DA_COPIA_FIXA } from './teste/build-de-teste';

/**
 * `npm run build:teste`: o build de sempre, mas com a cópia fixa do conteúdo inicial no lugar do `content/`. É sobre ele que
 * os testes ponta a ponta rodam: o `content/` de verdade muda pelo painel e não serve de gabarito.
 */
const resultado = spawnSync('npm run build', { stdio: 'inherit', shell: true, env: { ...process.env, PASTA_DO_CONTEUDO: PASTA_DA_COPIA_FIXA } });
process.exit(resultado.status ?? 1);
```

`e2e/preparar.ts`:
```ts
import path from 'node:path';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from '../scripts/teste/build-de-teste';

/** Antes de qualquer teste: o `out/` tem de ter saído da cópia fixa do conteúdo inicial (`npm run build:teste`). */
export default function preparar(): void {
  const problema = problemaDoBuildDeTeste(path.resolve('out'), path.resolve(PASTA_DA_COPIA_FIXA));
  if (problema) throw new Error(problema);
}
```

`playwright.config.ts`:
```diff
--- a/playwright.config.ts
+++ b/playwright.config.ts
@@ -5,6 +5,8 @@ const ENV_DO_PAINEL = { PAINEL_SENHA: SENHA_DO_PAINEL, PAINEL_ROTAS_DE_TESTE: '1
 
 export default defineConfig({
   testDir: 'e2e',
+  // O out/ tem de ter saído da cópia fixa do conteúdo inicial (npm run build:teste): o content/ de verdade muda pelo painel.
+  globalSetup: './e2e/preparar.ts',
   fullyParallel: true,
   reporter: 'list',
   use: { baseURL: 'http://localhost:4173' },
```

`package.json`:
```diff
--- a/package.json
+++ b/package.json
@@ -12,6 +12,7 @@
     "indices": "tsx scripts/gerar-indices.ts",
     "dev": "npm run preparar && next dev",
     "build": "npm run preparar && next build",
+    "build:teste": "tsx scripts/build-de-teste.ts",
     "servir": "tsx scripts/servir-estatico.ts out 4173",
     "painel:local": "tsx scripts/servir-painel.ts out 4175",
     "gerar-hash-senha": "tsx scripts/gerar-hash-senha.ts",
```

- [ ] **Step 9: Provar que o build inteiro respeita a variável**

Uma cópia da cópia fixa, com a coleira de polipropileno renomeada, fora do repositório:

```bash
rm -rf /tmp/conteudo-prova && cp -r scripts/fixtures/conteudo-inicial /tmp/conteudo-prova
sed -i 's/"nome": "Coleira Dupla de Polipropileno"/"nome": "Coleira Prova da Pasta"/' /tmp/conteudo-prova/produtos/coleira-dupla-de-polipropileno.json
PASTA_DO_CONTEUDO=/tmp/conteudo-prova npm run build
```
Expected: o build termina; o log começa com `Build de teste: conteúdo de C:/Users/…/Temp/conteudo-prova, não de content/.` e traz `Conteúdo válido: 16 produtos, 12 aviso(s).`, `PDFs prontos: 3 arquivo(s).` e `Índices prontos: catalogo.json com 16 produtos e 3 PDFs, e versao.json.`

Run: `grep -c "Coleira Prova da Pasta" out/p/coleira-dupla-de-polipropileno.html out/catalogo.json`
Expected: os dois arquivos com contagem maior que 0 (a página e o índice saíram da pasta da variável).

Run: `npx tsx --eval "import fs from 'node:fs'; import { lerPdf } from './scripts/pdf/ler-pdf'; lerPdf(new Uint8Array(fs.readFileSync('out/pdf/linha-pet.pdf'))).then((p) => console.log(p.paginas.join(' ').includes('COLEIRA PROVA DA PASTA')));"`
Expected: `true` (o PDF da linha Pet também, com o nome em caixa alta).

- [ ] **Step 10: Provar a guarda e a recusa na Cloudflare**

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done && npx playwright test e2e/seo.spec.ts --workers=4`
Expected: os três `000`, e o Playwright para **antes de qualquer teste**, com `Error: O out/ não saiu da cópia fixa do conteúdo inicial, e os testes ponta a ponta dependem dela. Rode "npm run build:teste" e depois os testes.` apontando `e2e/preparar.ts:7`.

Run: `CF_PAGES=1 SITE_URL=https://exemplo.pages.dev PASTA_DO_CONTEUDO=scripts/fixtures/conteudo-inicial npm run validar`
Expected: falha com `Error: PASTA_DO_CONTEUDO não vale no build da Cloudflare: o site publicado sai sempre de content/. Apague a variável do projeto.`

- [ ] **Step 11: O build de teste e todos os ponta a ponta**

Run: `npm run build:teste`
Expected: o log traz `Build de teste: conteúdo de scripts/fixtures/conteudo-inicial, não de content/.`, os 3 PDFs (12, 8 e 6 páginas) e `Generating static pages using … (31/31)`.

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done && npx playwright test --workers=4`
Expected: três `000`; depois `105 passed` e `31 skipped`, os mesmos de antes (a guarda deixa passar).

- [ ] **Step 12: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros de tipo; `Tests  1157 passed (1157)` em `Test Files  136 passed (136)`.

- [ ] **Step 13: Commit**

```bash
git add src/lib/conteudo/carregar.ts src/lib/conteudo/carregar.test.ts scripts/teste scripts/validar-conteudo.ts scripts/gerar-imagens.ts scripts/gerar-pdfs.tsx scripts/gerar-indices.ts scripts/build-de-teste.ts e2e/preparar.ts playwright.config.ts package.json
git commit -m "test: o ponta a ponta roda sobre o build da cópia fixa (PASTA_DO_CONTEUDO e npm run build:teste)"
```

---

### Task 2: O teste do `gerar-hash-senha` deixa de abrir um processo por caso

**Files:**
- Create: `scripts/senha/linha-do-hash.ts`
- Test: `scripts/senha/linha-do-hash.test.ts`
- Modify: `scripts/gerar-hash-senha.ts`
- Modify: `scripts/gerar-hash-senha.test.ts`

**Interfaces:**
- Consumes: `erroDaSenhaNova`, `gerarHashSenha`, `ITERACOES_PADRAO`, `TAMANHO_MINIMO_SENHA` e `conferirSenha` de `src/lib/api/senha.ts`.
- Produces: `linhaDoHash(senha, argumentos): Promise<Impressao>` (`{ codigo: 0 | 1; saida; erros }`), `senhaDaEntrada(texto)` e `iteracoesPedidas(argumentos)`.

**Regras (a causa medida):**
- O teste abria 8 processos (`node` + `tsx`, que ainda abre o `esbuild.exe`).
- Medido com duas suítes inteiras rodando junto:
  - cada abertura passou de 0,3 s para cerca de 2,3 s;
  - o caso que abria 3 seguidas chegou a 6,9 s;
  - o arquivo, a 16,6 s.
- Com a suíte, o build e o antivírus juntos, passava dos 20 s.
- **Não se aumenta o timeout:** o que o script faz com a senha passa a ser testado **dentro do processo**, e só 2 casos abrem o processo de verdade (a leitura da entrada padrão e o código de saída).
- O comportamento do comando não muda: a mesma linha `ADMIN_SENHA_HASH=…` na saída, o mesmo lembrete nos erros e o código 1 com senha curta ou iterações fora de 1.000 a 100.000.
- No lugar de `process.exit()` logo depois de escrever, `process.exitCode`: a saída termina de ser escrita antes de o processo acabar.

- [ ] **Step 1: Os testes dentro do processo**

```ts
import { describe, expect, it } from 'vitest';
import { conferirSenha } from '../../src/lib/api/senha';
import { iteracoesPedidas, linhaDoHash, senhaDaEntrada } from './linha-do-hash';

const SENHA = 'uma-senha-longa-12';
const hashDa = (saida: string) => saida.trim().replace('ADMIN_SENHA_HASH=', '');

describe('linhaDoHash (o que npm run gerar-hash-senha imprime)', () => {
  it('imprime ADMIN_SENHA_HASH=pbkdf2$10000$… que confere com a senha, e o lembrete de cadastrar como segredo', async () => {
    const { codigo, saida, erros } = await linhaDoHash(SENHA, []);
    expect(codigo).toBe(0);
    expect(saida).toMatch(/^ADMIN_SENHA_HASH=pbkdf2\$10000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+\n$/);
    expect(await conferirSenha(SENHA, hashDa(saida))).toBe(true);
    expect(await conferirSenha('uma-senha-longa-13', hashDa(saida))).toBe(false);
    expect(erros).toContain('Secret');
  });

  it('nunca repete a senha na saída', async () => {
    const { saida, erros } = await linhaDoHash(SENHA, []);
    expect(saida + erros).not.toContain(SENHA);
  });

  it('recusa senha com menos de 12 caracteres, sem imprimir hash', async () => {
    expect(await linhaDoHash('curta', [])).toEqual({ codigo: 1, saida: '', erros: 'A senha precisa ter pelo menos 12 caracteres.\n' });
  });

  it('aceita --iteracoes e recusa valor fora do que os Workers aceitam', async () => {
    expect((await linhaDoHash(SENHA, ['--iteracoes', '20000'])).saida).toContain('pbkdf2$20000$');
    expect(await linhaDoHash(SENHA, ['--iteracoes', '500000'])).toEqual({ codigo: 1, saida: '', erros: 'Iterações fora de 1000 a 100000: 500000\n' });
  });
});

describe('senhaDaEntrada', () => {
  it.each(['uma-senha-longa-12\n', 'uma-senha-longa-12\r\n', 'uma-senha-longa-12'])('o fim de linha não faz parte da senha: %j', (entrada) => {
    expect(senhaDaEntrada(entrada)).toBe(SENHA);
  });

  it('só um fim de linha sai: espaços e o resto da senha ficam', () => {
    expect(senhaDaEntrada(' senha com espaço \n\n')).toBe(' senha com espaço \n');
  });
});

describe('iteracoesPedidas', () => {
  it('lê --iteracoes e, sem ele, usa as 10.000 de padrão', () => {
    expect(iteracoesPedidas(['--iteracoes', '20000'])).toBe(20000);
    expect(iteracoesPedidas([])).toBe(10000);
  });
});
```

- [ ] **Step 2: O teste do processo fica com 2 casos**

Substitua o arquivo inteiro:
```ts
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conferirSenha } from '../src/lib/api/senha';

const tsx = path.resolve('node_modules/tsx/dist/cli.mjs');

/**
 * Cada rodada abre um Node com o tsx (que ainda abre o esbuild): uns 0,3 s com a máquina parada, vários segundos com a
 * suíte inteira rodando junto. Por isso só estes dois casos abrem o processo de verdade; o resto é testado dentro do
 * processo, em `senha/linha-do-hash.test.ts`.
 */
function rodar(entrada: string) {
  const r = spawnSync(process.execPath, [tsx, 'scripts/gerar-hash-senha.ts'], { input: entrada, encoding: 'utf8', timeout: 60_000 });
  return { codigo: r.status, saida: r.stdout, erros: r.stderr };
}

describe('npm run gerar-hash-senha (o processo de verdade)', () => {
  it('lê a senha da entrada padrão, sem o fim de linha, e imprime ADMIN_SENHA_HASH=… que confere com ela', async () => {
    const { codigo, saida, erros } = rodar('uma-senha-longa-12\r\n');
    expect(codigo).toBe(0);
    expect(saida).toMatch(/^ADMIN_SENHA_HASH=pbkdf2\$10000\$/);
    expect(await conferirSenha('uma-senha-longa-12', saida.trim().replace('ADMIN_SENHA_HASH=', ''))).toBe(true);
    expect(saida + erros).not.toContain('uma-senha-longa-12');
  });

  it('com senha curta, sai com código 1 e não imprime hash', () => {
    const { codigo, saida, erros } = rodar('curta\n');
    expect(codigo).toBe(1);
    expect(saida).toBe('');
    expect(erros).toContain('pelo menos 12 caracteres');
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run scripts/senha scripts/gerar-hash-senha.test.ts`
Expected: FAIL: `scripts/senha/linha-do-hash.test.ts` não carrega (`Error: Cannot find module './linha-do-hash' imported from …`); os 2 casos do processo passam (`Test Files  1 failed | 1 passed (2)`, `Tests  2 passed (2)`).

- [ ] **Step 4: O que o script imprime, num módulo**

```ts
import { erroDaSenhaNova, gerarHashSenha, ITERACOES_PADRAO } from '../../src/lib/api/senha';

/** O que o script escreve: a saída (a linha do hash), os erros (lembretes e explicações) e o código de saída. */
export type Impressao = { codigo: 0 | 1; saida: string; erros: string };

/** O fim de linha que o Enter (ou o `echo`) deixa não faz parte da senha. Só um sai: o resto é da senha. */
export function senhaDaEntrada(texto: string): string {
  return texto.replace(/\r?\n$/, '');
}

/** `--iteracoes 20000`, ou as 10.000 de padrão. */
export function iteracoesPedidas(argumentos: readonly string[]): number {
  const posicao = argumentos.indexOf('--iteracoes');
  return posicao === -1 ? ITERACOES_PADRAO : Number(argumentos[posicao + 1]);
}

/**
 * O que `npm run gerar-hash-senha` imprime para uma senha: a linha `ADMIN_SENHA_HASH=…` e o lembrete de cadastrá-la como
 * segredo; ou, com senha curta ou iterações que os Workers não aceitam, só a explicação, com código 1. A senha nunca aparece.
 */
export async function linhaDoHash(senha: string, argumentos: readonly string[]): Promise<Impressao> {
  const erro = erroDaSenhaNova(senha);
  if (erro) return { codigo: 1, saida: '', erros: `${erro}\n` };
  try {
    const hash = await gerarHashSenha(senha, iteracoesPedidas(argumentos));
    return {
      codigo: 0,
      saida: `ADMIN_SENHA_HASH=${hash}\n`,
      erros: '\nCadastre esse valor como segredo (Secret) do projeto na Cloudflare. Não o grave no repositório.\n',
    };
  } catch (e) {
    return { codigo: 1, saida: '', erros: `${e instanceof Error ? e.message : String(e)}\n` };
  }
}
```

- [ ] **Step 5: O script só lê a senha e imprime**

Substitua o arquivo inteiro:
```ts
import readline from 'node:readline';
import { TAMANHO_MINIMO_SENHA } from '../src/lib/api/senha';
import { linhaDoHash, senhaDaEntrada } from './senha/linha-do-hash';

/**
 * Gera o valor de `ADMIN_SENHA_HASH` (spec §13) a partir da senha do painel. A senha não vai na linha de comando, para não
 * ficar no histórico do terminal: é digitada (sem aparecer na tela) ou lida da entrada padrão.
 *
 *   npm run gerar-hash-senha
 *   npm run gerar-hash-senha -- --iteracoes 20000
 */
async function lerDaEntradaPadrao(): Promise<string> {
  const pedacos: Buffer[] = [];
  for await (const pedaco of process.stdin) pedacos.push(pedaco as Buffer);
  return senhaDaEntrada(Buffer.concat(pedacos).toString('utf8'));
}

function lerDigitando(): Promise<string> {
  return new Promise((resolver) => {
    const entrada = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const saida = entrada as unknown as { _writeToOutput: (texto: string) => void };
    const escrever = saida._writeToOutput.bind(entrada);
    process.stdout.write(`Senha do painel (mínimo de ${TAMANHO_MINIMO_SENHA} caracteres): `);
    // Mostra só a quebra de linha do Enter, nunca as teclas.
    saida._writeToOutput = (texto) => {
      if (texto.includes('\n')) escrever('\n');
    };
    entrada.question('', (senha) => {
      entrada.close();
      resolver(senha);
    });
  });
}

const senha = process.stdin.isTTY ? await lerDigitando() : await lerDaEntradaPadrao();
const { codigo, saida, erros } = await linhaDoHash(senha, process.argv.slice(2));
process.stdout.write(saida);
process.stderr.write(erros);
process.exitCode = codigo;
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npx vitest run scripts/senha scripts/gerar-hash-senha.test.ts`
Expected: PASS, `Tests  11 passed (11)`.

Run: `echo "uma-senha-longa-12" | npm run gerar-hash-senha --silent 2>/dev/null | cut -c1-31`
Expected: `ADMIN_SENHA_HASH=pbkdf2$10000$`. Só confere o começo da linha; não copie o resto para lugar nenhum.

- [ ] **Step 7: Medir com a máquina ocupada (opcional, para registro)**

```bash
(npx vitest run --reporter=dot > /tmp/carga-1.log 2>&1 &) ; (npx vitest run --reporter=dot > /tmp/carga-2.log 2>&1 &) ; sleep 4
npx vitest run scripts/gerar-hash-senha.test.ts scripts/senha
```
Expected: os 11 passam. No protótipo, o arquivo do processo levou 4,9 s, com 2,3 e 2,6 s nos dois casos (antes, 16,6 s e até 6,9 s num caso). Espere as duas suítes de fundo terminarem antes de seguir.

- [ ] **Step 8: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1163 passed (1163)` em `Test Files  137 passed (137)`.

- [ ] **Step 9: Commit**

```bash
git add scripts/senha scripts/gerar-hash-senha.ts scripts/gerar-hash-senha.test.ts
git commit -m "test: gerar-hash-senha testado dentro do processo, com só 2 casos abrindo o processo de verdade"
```

---

### Task 3: Cache: o catálogo e os PDFs sempre conferem a versão; o que tem hash fica um ano

**Files:**
- Modify: `public/_headers`
- Test: `src/lib/site/cabecalhos.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: as regras do `_headers` que o `npm run conferir` (Tarefa 16) confere no site publicado.

**Regras (Decisão 6):**
- `/catalogo.json` e `/pdf/*`: `Cache-Control: no-cache`. O navegador guarda, mas sempre confere a versão com a Cloudflare; quando nada mudou, a resposta é um 304 sem corpo.
- `/_next/static/*` e `/img/*`: `public, max-age=31536000, immutable`. Os nomes têm hash: o Next põe o hash nos dele, e as fotos do painel nascem `<id>-<8 hex>.jpg`, com as variantes herdando o nome. Um conteúdo novo sempre ganha nome novo.
- `/versao.json` continua `no-store`.
- O resto (páginas, `/marca/*`, `sitemap.xml`) fica com o padrão da Cloudflare (`public, max-age=0, must-revalidate`, com ETag).
- O `_headers` **não vale para as respostas das Pages Functions**: a API já manda os dela (`no-store` e `nosniff`).
- Por que não `max-age=60` no catálogo: uma página recarregada até 60 s depois de outra ter baixado o catálogo velho reconciliava o pedido com ele e tirava do pedido um produto recém-publicado.

- [ ] **Step 1: Os testes das regras novas**

```diff
--- a/src/lib/site/cabecalhos.test.ts
+++ b/src/lib/site/cabecalhos.test.ts
@@ -29,10 +29,21 @@ describe('public/_headers (spec §13)', () => {
     }
   });
 
-  it('não guarda versao.json em cache e guarda pouco o catálogo e os PDFs', () => {
+  it('versao.json nunca vai para o cache; o catálogo e os PDFs, que mudam a cada publicação com o mesmo nome, sempre conferem a versão', () => {
     expect(r.get('/versao.json')).toEqual({ 'Cache-Control': 'no-store' });
-    expect(r.get('/catalogo.json')).toEqual({ 'Cache-Control': 'public, max-age=60' });
-    expect(r.get('/pdf/*')).toEqual({ 'Cache-Control': 'public, max-age=300' });
+    // Com max-age, uma página recarregada logo depois de um deploy reconciliava o pedido com o catálogo velho e tirava dele o produto novo.
+    expect(r.get('/catalogo.json')).toEqual({ 'Cache-Control': 'no-cache' });
+    expect(r.get('/pdf/*')).toEqual({ 'Cache-Control': 'no-cache' });
+  });
+
+  it('o que tem hash no nome (scripts, estilos e fontes do Next, e as fotos) fica guardado por um ano', () => {
+    for (const caminho of ['/_next/static/*', '/img/*']) {
+      expect(r.get(caminho), caminho).toEqual({ 'Cache-Control': 'public, max-age=31536000, immutable' });
+    }
+  });
+
+  it('só estas regras: as outras páginas e arquivos ficam com o padrão da Cloudflare (revalidar sempre)', () => {
+    expect([...r.keys()]).toEqual(['/*', '/admin', '/admin/*', '/versao.json', '/catalogo.json', '/pdf/*', '/_next/static/*', '/img/*']);
   });
 });
 
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/site/cabecalhos.test.ts`
Expected: FAIL, `Tests  3 failed | 2 passed (5)`:
- "versao.json nunca vai para o cache; o catálogo e os PDFs… sempre conferem a versão";
- "o que tem hash no nome… fica guardado por um ano";
- "só estas regras…".

- [ ] **Step 3: O `_headers`**

Substitua o arquivo inteiro:
```text
# Cabeçalhos do Cloudflare Pages (spec §13). O next build copia este arquivo para out/.
# Não valem para as respostas das Pages Functions (/api/*): a API manda os dela.
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/admin
  X-Frame-Options: DENY
  X-Robots-Tag: noindex

/admin/*
  X-Frame-Options: DENY
  X-Robots-Tag: noindex

/versao.json
  Cache-Control: no-store

# Mudam a cada publicação, com o mesmo nome: o navegador sempre confere se há versão nova (um 304 quando não há).
/catalogo.json
  Cache-Control: no-cache

/pdf/*
  Cache-Control: no-cache

# Nomes com hash: um conteúdo novo sempre ganha um nome novo, então o navegador pode guardar por um ano.
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/img/*
  Cache-Control: public, max-age=31536000, immutable
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/site/cabecalhos.test.ts`
Expected: PASS, `Tests  5 passed (5)`.

- [ ] **Step 5: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1165 passed (1165)` em `Test Files  137 passed (137)`.

- [ ] **Step 6: Commit**

```bash
git add public/_headers src/lib/site/cabecalhos.test.ts
git commit -m "fix: catálogo e PDFs sempre conferem a versão, e o que tem hash no nome fica guardado por um ano"
```

---
### Task 4: Os erros do GitHub vão para o log, e o token vencido manda avisar quem cuida do site

**Files:**
- Modify: `src/lib/api/github.ts`
- Test: `src/lib/api/github.test.ts`

**Interfaces:**
- Consumes: `ErroGithub`, `classificar`, `viaGithub` e `erroDeGithub` (fase 5a).
- Produces:
  - `ErroGithub` ganha `operacao` (quinto argumento, padrão `''`): a chamada que falhou, como `PATCH git/refs/heads/main`.
  - `linhaDoErro(erro: ErroGithub): string`.
  - `viaGithub` escreve essa linha com `console.error` antes de trocar o erro pelo da API.

**Regras (Decisão 8):**
- **Formato:** `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`.
  - Sem resposta (rede), `sem resposta` no lugar de `HTTP …`.
  - Sem mensagem, sem o travessão.
  - Sem operação, sem o "em …".
- **A operação** sai sem o endereço da API, sem o dono e o nome do repositório e sem os parâmetros da URL: `GET commits`, `POST graphql`, `GET git/ref/heads/main`.
- **A mensagem do GitHub** vai numa linha só (espaços e quebras viram um espaço) e cortada em 300 caracteres.
- **O token nunca sai:** o GitHub não repete tokens, mas se repetir, o cliente o troca por `[token]` antes de guardar a mensagem (no `detalhe` do erro, e daí no log e em tudo o mais).
- Só os erros do GitHub vão para esta linha. O "não é fast-forward" que a publicação trata sozinha não vai, porque não passa por `viaGithub`; erros de outro tipo seguem como antes (`comTratamento` loga só o nome).
- **Onde ver:** Cloudflare → projeto → Deployments → o deploy → Functions → *Begin log stream* (documentado na Tarefa 17).
- **A mensagem do token vencido** (`github-token`) passa a ser "A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md)." A pessoa da loja não tem como renovar o token; o spec §12 pedia o caminho do passo a passo, que mora em `docs/operacao.md` (seção 4).

- [ ] **Step 1: Os testes do log e a mensagem nova**

```diff
--- a/src/lib/api/github.test.ts
+++ b/src/lib/api/github.test.ts
@@ -1,7 +1,7 @@
-import { describe, expect, it } from 'vitest';
+import { describe, expect, it, vi } from 'vitest';
 import { conteudoExemplo } from '../conteudo/exemplo';
 import type { FetchApi } from './ambiente';
-import { configGithub, criarClienteGithub, ErroGithub, erroDeGithub, viaGithub, type ConfigGithub } from './github';
+import { configGithub, criarClienteGithub, ErroGithub, erroDeGithub, linhaDoErro, viaGithub, type ConfigGithub } from './github';
 import { ErroApi } from './respostas';
 import { arquivosDeConteudo, criarGithubFalso } from './teste-github';
 
@@ -247,7 +247,9 @@ describe('erros do GitHub', () => {
   });
 
   it('as mensagens para a pessoa da loja estão em português e dizem o que fazer', () => {
-    expect(erroDeGithub(new ErroGithub('autenticacao', 401, 'x')).message).toContain('A conexão com o GitHub expirou');
+    expect(erroDeGithub(new ErroGithub('autenticacao', 401, 'x')).message).toBe(
+      'A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md).',
+    );
     expect(erroDeGithub(new ErroGithub('indisponivel', 500, 'x')).message).toContain('Tente de novo');
     expect(erroDeGithub(new ErroGithub('entrada-invalida', 422, 'x')).codigo).toBe('foto-nao-enviada');
   });
@@ -258,3 +260,48 @@ describe('erros do GitHub', () => {
     await expect(viaGithub(async () => 7)).resolves.toBe(7);
   });
 });
+
+describe('o log dos erros do GitHub (o que a Cloudflare mostra em tempo real, para calibrar as mensagens)', () => {
+  /** Roda as chamadas como a API roda (por `viaGithub`) e devolve o que foi para o log. */
+  async function logDe(chamadas: () => Promise<unknown>): Promise<string[]> {
+    const espiao = vi.spyOn(console, 'error').mockImplementation(() => {});
+    try {
+      await viaGithub(chamadas).catch(() => {});
+      return espiao.mock.calls.map((argumentos) => argumentos.join(' '));
+    } finally {
+      espiao.mockRestore();
+    }
+  }
+
+  it('uma linha com a operação, o status, o tipo e o que o GitHub disse', async () => {
+    const cliente = criarClienteGithub(CONFIG, falhaComStatus(422, { message: 'Changes must be made through a pull request.' }));
+    expect(await logDe(() => cliente.atualizarRamo('a'.repeat(40)))).toEqual([
+      'Erro do GitHub em PATCH git/refs/heads/main: HTTP 422 (branch-protegida) — Changes must be made through a pull request.',
+    ]);
+  });
+
+  it('a operação sai sem o dono, o nome do repositório e os parâmetros da URL', async () => {
+    const cliente = criarClienteGithub(CONFIG, falhaComStatus(404, { message: 'Not Found' }));
+    expect(await logDe(() => cliente.historicoDoConteudo(20))).toEqual(['Erro do GitHub em GET commits: HTTP 404 (nao-encontrado) — Not Found']);
+    expect(await logDe(() => cliente.lerEstado())).toEqual(['Erro do GitHub em POST graphql: HTTP 404 (nao-encontrado) — Not Found']);
+  });
+
+  it('o token nunca vai para o log, nem quando o GitHub o repete na mensagem', async () => {
+    const cliente = criarClienteGithub(CONFIG, falhaComStatus(401, { message: 'Bad credentials token-falso-so-para-testes' }));
+    const log = await logDe(() => cliente.lerCabeca());
+    expect(log).toEqual(['Erro do GitHub em GET git/ref/heads/main: HTTP 401 (autenticacao) — Bad credentials [token]']);
+    expect(log.join('\n')).not.toContain('token-falso');
+  });
+
+  it('sem resposta (rede), a mensagem diz isso; e o que não é do GitHub não vai para este log', async () => {
+    const semRede = criarClienteGithub(CONFIG, () => Promise.reject(new TypeError('fetch failed')));
+    expect(await logDe(() => semRede.lerCabeca())).toEqual(['Erro do GitHub em GET git/ref/heads/main: sem resposta (indisponivel)']);
+    expect(await logDe(() => Promise.reject(new RangeError('outro')))).toEqual([]);
+  });
+
+  it('a mensagem do GitHub vai numa linha só, cortada em 300 caracteres', () => {
+    const linha = linhaDoErro(new ErroGithub('entrada-invalida', 422, 'x', `primeira\nsegunda ${'y'.repeat(400)}`, 'POST git/trees'));
+    expect(linha).toMatch(/^Erro do GitHub em POST git\/trees: HTTP 422 \(entrada-invalida\) — primeira segunda y+$/);
+    expect(linha.length).toBe('Erro do GitHub em POST git/trees: HTTP 422 (entrada-invalida) — '.length + 300);
+  });
+});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/api/github.test.ts`
Expected: FAIL, `Tests  6 failed | 39 passed (45)`.
- Os 5 do log falham com `TypeError: linhaDoErro is not a function` ou com o log vazio.
- "as mensagens para a pessoa da loja estão em português e dizem o que fazer" falha pela mensagem antiga do token.

- [ ] **Step 3: O log e a mensagem**

```diff
--- a/src/lib/api/github.ts
+++ b/src/lib/api/github.ts
@@ -29,8 +29,10 @@ export class ErroGithub extends Error {
     readonly tipo: TipoErroGithub,
     readonly status: number,
     mensagem: string,
-    /** O `message` que o GitHub devolveu (nunca contém o token). */
+    /** O `message` que o GitHub devolveu, com o token trocado por `[token]` se ele aparecer. */
     readonly detalhe = '',
+    /** A chamada que falhou, sem o dono e o nome do repositório (`PATCH git/refs/heads/main`). */
+    readonly operacao = '',
   ) {
     super(mensagem);
     this.name = 'ErroGithub';
@@ -41,7 +43,7 @@ export class ErroGithub extends Error {
 export function erroDeGithub(erro: ErroGithub): ErroApi {
   switch (erro.tipo) {
     case 'autenticacao':
-      return new ErroApi(502, 'github-token', 'A conexão com o GitHub expirou. Siga o passo a passo de renovação do token.');
+      return new ErroApi(502, 'github-token', 'A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md).');
     case 'limite':
       return new ErroApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.');
     case 'nao-encontrado':
@@ -57,12 +59,25 @@ export function erroDeGithub(erro: ErroGithub): ErroApi {
   }
 }
 
-/** Roda chamadas ao GitHub e troca `ErroGithub` pelo erro da API que vai para o painel. */
+/**
+ * A linha que vai para o log das Pages Functions (a Cloudflare a mostra em tempo real): a chamada, o status, o tipo e o que o
+ * GitHub disse, numa linha só e sem o token. É por ela que se calibram as mensagens com a conta de verdade.
+ */
+export function linhaDoErro(erro: ErroGithub): string {
+  const onde = erro.operacao ? ` em ${erro.operacao}` : '';
+  const status = erro.status === 0 ? 'sem resposta' : `HTTP ${erro.status}`;
+  const detalhe = erro.detalhe.replace(/\s+/g, ' ').trim().slice(0, 300);
+  return `Erro do GitHub${onde}: ${status} (${erro.tipo})${detalhe ? ` — ${detalhe}` : ''}`;
+}
+
+/** Roda chamadas ao GitHub e troca `ErroGithub` pelo erro da API que vai para o painel, deixando a linha do erro no log. */
 export async function viaGithub<T>(chamadas: () => Promise<T>): Promise<T> {
   try {
     return await chamadas();
   } catch (e) {
-    throw e instanceof ErroGithub ? erroDeGithub(e) : e;
+    if (!(e instanceof ErroGithub)) throw e;
+    console.error(linhaDoErro(e));
+    throw erroDeGithub(e);
   }
 }
 
@@ -129,9 +144,9 @@ type RespostaEstado = {
   errors?: { message: string }[];
 };
 
-function classificar(status: number, mensagem: string, cabecalhos: Headers): ErroGithub {
+function classificar(status: number, mensagem: string, cabecalhos: Headers, operacao: string): ErroGithub {
   const texto = `GitHub respondeu ${status}`;
-  const erro = (tipo: TipoErroGithub) => new ErroGithub(tipo, status, texto, mensagem);
+  const erro = (tipo: TipoErroGithub) => new ErroGithub(tipo, status, texto, mensagem, operacao);
   if (status === 401) return erro('autenticacao');
   if (status === 429) return erro('limite');
   if ((status === 403 || status === 422) && /protected branch|protected ref|required status check|branch protection|repository rule|through a pull request|approving review/i.test(mensagem)) {
@@ -157,12 +172,17 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
     'user-agent': 'catalogo-real-acessorios-painel',
   };
 
+  /** A chamada sem o endereço da API, o dono, o nome do repositório e os parâmetros da URL: `PATCH git/refs/heads/main`. */
+  const operacaoDe = (metodo: string, url: string) => `${metodo} ${url.split('?')[0].replace(`${repo}/`, '').replace(`${config.urlApi}/`, '')}`;
+  /** O GitHub não repete o token nas mensagens, mas se um dia repetir, ele não sai daqui. */
+  const semToken = (texto: string) => (config.token ? texto.split(config.token).join('[token]') : texto);
+
   async function pedir(metodo: string, url: string, corpo?: BodyInit | null, extras: Record<string, string> = {}): Promise<{ resposta: Response; texto: string }> {
     let resposta: Response;
     try {
       resposta = await buscar(url, { method: metodo, headers: { ...cabecalhosBase, ...extras }, body: corpo, ...(corpo && typeof corpo !== 'string' ? { duplex: 'half' as const } : {}) });
     } catch {
-      throw new ErroGithub('indisponivel', 0, 'Sem resposta do GitHub');
+      throw new ErroGithub('indisponivel', 0, 'Sem resposta do GitHub', '', operacaoDe(metodo, url));
     }
     const texto = await resposta.text();
     return { resposta, texto };
@@ -177,7 +197,7 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
       } catch {
         mensagem = '';
       }
-      throw classificar(resposta.status, mensagem, resposta.headers);
+      throw classificar(resposta.status, semToken(mensagem), resposta.headers, operacaoDe(metodo, url));
     }
     try {
       return { status: resposta.status, dados: JSON.parse(texto) as T };
@@ -242,7 +262,7 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
 
     async criarBlob(corpo) {
       const { resposta, texto } = await pedir('POST', `${repo}/git/blobs`, corpo as unknown as BodyInit, { 'content-type': 'application/json' });
-      if (!resposta.ok) throw classificar(resposta.status, texto, resposta.headers);
+      if (!resposta.ok) throw classificar(resposta.status, semToken(texto), resposta.headers, operacaoDe('POST', `${repo}/git/blobs`));
       try {
         return sha((JSON.parse(texto) as { sha?: string }).sha);
       } catch (e) {
@@ -270,7 +290,7 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
           if (/fast.?forward/i.test(e.detalhe)) return 'nao-fast-forward';
           // É no PATCH da ref que as regras da branch (revisão, verificações) agem: um 422 que não é fast-forward e não
           // é "objeto inexistente" (erro nosso) não tem nada a ver com fotos, e sim com a proteção da branch.
-          if (!/does not exist/i.test(e.detalhe)) throw new ErroGithub('branch-protegida', e.status, e.message, e.detalhe);
+          if (!/does not exist/i.test(e.detalhe)) throw new ErroGithub('branch-protegida', e.status, e.message, e.detalhe, e.operacao);
         }
         throw e;
       }
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/api`
Expected: PASS, os 17 arquivos da API (`Tests  264 passed (264)`). O teste `independencia.test.ts` continua passando (`console.error` é das APIs da web), e o `nenhuma mensagem de erro carrega o token` também, agora com o `[token]`.

- [ ] **Step 5: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1170 passed (1170)` em `Test Files  137 passed (137)`. Os testes de outras rotas que provocam erro do GitHub passam a mostrar a linha `Erro do GitHub em …` na saída do Vitest: é o log fazendo o seu trabalho.

- [ ] **Step 6: Commit**

```bash
git add src/lib/api/github.ts src/lib/api/github.test.ts
git commit -m "feat: erros do GitHub no log das Functions (operação, status, tipo e mensagem, sem o token) e token vencido manda avisar quem cuida do site"
```

---

### Task 5: "No ar" aceita um commit mais novo que já contém a publicação

**Files:**
- Modify: `src/lib/painel/central.ts` (`aguardarSite` e o novo `estaNoAr`)
- Test: `src/lib/painel/central-publicar.test.ts`

**Interfaces:**
- Consumes: `api.versao()` e `api.estado()` do cliente da API (fase 5b).
- Produces: nada novo para fora: só a espera pelo site fica mais esperta.

**Regras (Decisão 9):**
- O `versao.json` mostra o commit da publicação: "No ar". Mostra outro commit: o painel pergunta à API qual é a **cabeça da branch** agora (`GET /api/estado`, o `sha`). Se o commit no ar for a cabeça, ele já contém a publicação ("No ar"); senão, a espera continua.
- **Por que vale:** a publicação virou a cabeça da branch quando entrou, e depois dela a branch só anda para a frente (o painel nunca força, e o João só faz push normal). Então a cabeça de agora descende da publicação.
- **Cada commit visto é conferido uma vez só:** a pergunta custa uma consulta ao GitHub e uns milissegundos de CPU nas Functions. Se a pergunta falhar (sem rede, sessão vencida), o commit volta a ser conferido na próxima consulta.
- Um commit no ar que **não** é a cabeça pode ser de antes da publicação (o build de um commit anterior que terminou depois): não conta.
- Restaurações esperam do mesmo jeito.

- [ ] **Step 1: Os três casos novos da espera**

```diff
--- a/src/lib/painel/central-publicar.test.ts
+++ b/src/lib/painel/central-publicar.test.ts
@@ -290,6 +290,41 @@ describe('publicar', () => {
       await aguardarFase(central, 'no-ar');
     });
 
+    it('um commit mais novo no ar também serve, se for a cabeça da branch: ele já contém a publicação', async () => {
+      const { s, central } = await montar({ entrarNoSite: () => false });
+      editarColeira(central, 'Coleira Dupla');
+      const resultado = await central.publicar();
+      const nosso = resultado.tipo === 'ok' ? resultado.sha : '';
+      // Outra pessoa commita logo depois, e o build que entra no ar é o dela, que já tem o nosso commit dentro.
+      const dela = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
+      s.versaoNoAr.commit = dela;
+      await aguardarFase(central, 'no-ar');
+      expect(central.obter().publicacao).toEqual({ fase: 'no-ar', sha: nosso, tipo: 'publicacao' });
+    });
+
+    it('um commit no ar que não é a cabeça da branch não basta (pode ser de antes da publicação), e é conferido uma vez só', async () => {
+      const { s, central, esperas } = await montar({ entrarNoSite: () => false });
+      const anterior = s.github.cabeca();
+      editarColeira(central, 'Coleira Dupla');
+      await central.publicar();
+      const estado = vi.spyOn(s.api, 'estado');
+      // O build do commit de antes terminou depois da publicação: o site ainda não tem a alteração.
+      s.versaoNoAr.commit = anterior;
+      await aguardarFase(central, 'expirou');
+      expect(esperas()).toBe(60);
+      expect(estado).toHaveBeenCalledTimes(1);
+    });
+
+    it('se não der para perguntar qual é a cabeça da branch, tenta de novo na próxima consulta', async () => {
+      const { s, central } = await montar({ entrarNoSite: () => false });
+      editarColeira(central, 'Coleira Dupla');
+      await central.publicar();
+      const dela = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
+      vi.spyOn(s.api, 'estado').mockRejectedValueOnce(new ErroDaApi(0, 'rede', 'Sem conexão.'));
+      s.versaoNoAr.commit = dela;
+      await aguardarFase(central, 'no-ar');
+    });
+
     it('"No ar" e a falha podem ser dispensados', async () => {
       const { central } = await montar();
       editarColeira(central, 'Coleira Dupla');
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/central-publicar.test.ts`
Expected: FAIL, `Tests  3 failed | 29 passed (32)`:
- os dois que esperam "No ar" terminam em `Error: A fase "no-ar" não chegou (está em "expirou")`;
- o que conta as perguntas falha com `expected "estado" to be called 1 times, but got 0 times`.

- [ ] **Step 3: `estaNoAr`**

```diff
--- a/src/lib/painel/central.ts
+++ b/src/lib/painel/central.ts
@@ -260,15 +260,31 @@ export function criarCentral({
     }
   }
 
+  /**
+   * O site já mostra a publicação quando o `versao.json` tem o commit dela, ou um commit mais novo que a contém: se alguém
+   * commitar logo depois, o build que entra no ar pode ser o dessa pessoa. Depois da publicação a branch só anda para a frente,
+   * então um commit no ar que é a cabeça da branch agora (a API diz qual é) já tem a publicação dentro. Cada commit que não é o
+   * da publicação é conferido uma vez só; se a pergunta falhar, ele volta a ser conferido na próxima consulta.
+   */
+  async function estaNoAr(sha: string, conferidos: Set<string>): Promise<boolean> {
+    const { commit } = await api.versao();
+    if (commit === sha) return true;
+    if (!commit || conferidos.has(commit)) return false;
+    const cabeca = (await api.estado()).sha;
+    conferidos.add(commit);
+    return cabeca === commit;
+  }
+
   function aguardarSite(sha: string, tipo: 'publicacao' | 'restauracao', desde: number) {
     geracao += 1;
     const minha = geracao;
     memoria.gravar({ sha, tipo, desde });
     definir({ publicacao: { fase: 'aguardando', sha, tipo } });
+    const conferidos = new Set<string>();
     void (async () => {
       while (minha === geracao) {
         try {
-          if ((await api.versao()).commit === sha) {
+          if (await estaNoAr(sha, conferidos)) {
             if (minha !== geracao) return;
             memoria.limpar();
             return definir({ publicacao: { fase: 'no-ar', sha, tipo } });
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/painel`
Expected: PASS, `Tests  299 passed (299)` (os 20 arquivos da lógica do painel).

- [ ] **Step 5: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1173 passed (1173)` em `Test Files  137 passed (137)`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/painel/central.ts src/lib/painel/central-publicar.test.ts
git commit -m "fix: \"No ar\" aceita um commit mais novo que já contém a publicação (a cabeça da branch)"
```

---
### Task 6: O rascunho só é dado por gravado quando a transação termina

**Files:**
- Modify: `src/lib/painel/armazem.ts`
- Test: `src/lib/painel/armazem.test.ts`

**Interfaces:**
- Consumes: `ArmazemRascunho` (fase 5b).
- Produces: a mesma interface; só muda quando `gravar` e `limpar` resolvem.

**Regras (Minor da 5b):**
- No IndexedDB, o `onsuccess` do pedido (`put`, `delete`) vem **antes** de a transação terminar, e a transação ainda pode ser abortada depois dele (cota cheia, por exemplo). Até aqui, `gravar` resolvia no `onsuccess`: o painel dizia "guardado" sem estar.
- Agora `gravar` e `limpar` esperam o `oncomplete` da transação e rejeitam no `onabort` ou no `onerror` (com o `error` da transação). A central já trata a rejeição: mostra "Não foi possível guardar o rascunho neste navegador" (fase 5b).
- `ler` continua esperando o pedido: leitura não tem o que confirmar.
- O IndexedDB de mentira do teste ganha a transação, que termina num `setTimeout(0)` depois dos pedidos (como no navegador), e a opção `abortaAoGravar`. `eventos` registra a ordem: `put:sucesso`, `put:transação completa`.

- [ ] **Step 1: A transação no IndexedDB de mentira e os dois testes**

```diff
--- a/src/lib/painel/armazem.test.ts
+++ b/src/lib/painel/armazem.test.ts
@@ -7,32 +7,53 @@ const base = baseDeConteudo();
 const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
 const comAlteracao = definirProduto(rascunhoVazio(base, new Date('2026-10-03T12:00:00Z')), base, { ...coleira, nome: 'Coleira Nova' });
 
-/** Um IndexedDB de mentira com o mínimo que o armazém usa: uma loja, `get`, `put` e `delete` assíncronos. */
-function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean } = {}) {
+/**
+ * Um IndexedDB de mentira com o mínimo que o armazém usa: uma loja, `get`, `put` e `delete` assíncronos, e a transação, que
+ * termina (ou é abortada) só depois dos pedidos, como no navegador. `eventos` guarda a ordem em que tudo aconteceu.
+ */
+function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean; abortaAoGravar?: boolean } = {}) {
   const dados = new Map<IDBValidKey, unknown>();
-  const requisicao = <T>(fazer: () => T): IDBRequest<T> => {
-    const r = {} as IDBRequest<T>;
-    queueMicrotask(() => {
-      try {
-        (r as { result: T }).result = fazer();
-        r.onsuccess?.(new Event('success'));
-      } catch (e) {
-        (r as { error: unknown }).error = e;
-        r.onerror?.(new Event('error'));
-      }
-    });
-    return r;
-  };
-  const loja = {
-    get: (chave: IDBValidKey) =>
-      requisicao(() => {
-        if (opcoes.falhaNoGet) throw new Error('get falhou');
-        return dados.get(chave);
-      }),
-    put: (valor: unknown, chave: IDBValidKey) => requisicao(() => (dados.set(chave, valor), chave)),
-    delete: (chave: IDBValidKey) => requisicao(() => void dados.delete(chave)),
+  const eventos: string[] = [];
+  const transacao = (modo: IDBTransactionMode) => {
+    const t = { error: null } as unknown as { -readonly [K in keyof IDBTransaction]: IDBTransaction[K] };
+    const requisicao = <T>(nome: string, fazer: () => T): IDBRequest<T> => {
+      const r = {} as IDBRequest<T>;
+      queueMicrotask(() => {
+        try {
+          (r as { result: T }).result = fazer();
+          eventos.push(`${nome}:sucesso`);
+          r.onsuccess?.(new Event('success'));
+        } catch (e) {
+          (r as { error: unknown }).error = e;
+          r.onerror?.(new Event('error'));
+        }
+        // A transação só termina depois que os pedidos dela terminam; com a cota cheia, ela é abortada mesmo com o pedido aceito.
+        setTimeout(() => {
+          if (modo === 'readwrite' && opcoes.abortaAoGravar) {
+            t.error = new DOMException('Sem espaço para guardar', 'QuotaExceededError');
+            eventos.push(`${nome}:transação abortada`);
+            t.onabort?.(new Event('abort'));
+            return;
+          }
+          eventos.push(`${nome}:transação completa`);
+          t.oncomplete?.(new Event('complete'));
+        }, 0);
+      });
+      return r;
+    };
+    const loja = {
+      get: (chave: IDBValidKey) =>
+        requisicao('get', () => {
+          if (opcoes.falhaNoGet) throw new Error('get falhou');
+          return dados.get(chave);
+        }),
+      put: (valor: unknown, chave: IDBValidKey) => requisicao('put', () => (dados.set(chave, valor), chave)),
+      delete: (chave: IDBValidKey) => requisicao('delete', () => void dados.delete(chave)),
+    };
+    t.objectStore = () => loja as unknown as IDBObjectStore;
+    return t;
   };
-  const banco = { transaction: () => ({ objectStore: () => loja }), createObjectStore: () => loja };
+  const banco = { transaction: (_loja: string, modo: IDBTransactionMode) => transacao(modo), createObjectStore: () => ({}) };
   const fabrica = {
     open: () => {
       const r = {} as IDBOpenDBRequest;
@@ -49,7 +70,7 @@ function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean } =
       return r;
     },
   } as unknown as IDBFactory;
-  return { fabrica, dados };
+  return { fabrica, dados, eventos };
 }
 
 describe('rascunhoLido', () => {
@@ -119,6 +140,21 @@ describe('abrirArmazem (IndexedDB)', () => {
     }
   });
 
+  it('gravar e limpar só terminam quando a transação termina, não quando o pedido é aceito', async () => {
+    const { fabrica, eventos } = fabricaFalsa();
+    const armazem = await abrirArmazem(fabrica);
+    await armazem.gravar(comAlteracao);
+    expect(eventos.at(-1)).toBe('put:transação completa');
+    await armazem.limpar();
+    expect(eventos.at(-1)).toBe('delete:transação completa');
+  });
+
+  it('a transação abortada depois do pedido aceito (cota cheia) é uma gravação que falhou: o painel avisa que o rascunho não foi guardado', async () => {
+    const armazem = await abrirArmazem(fabricaFalsa({ abortaAoGravar: true }).fabrica);
+    await expect(armazem.gravar(comAlteracao)).rejects.toMatchObject({ name: 'QuotaExceededError' });
+    await expect(armazem.limpar()).rejects.toMatchObject({ name: 'QuotaExceededError' });
+  });
+
   it('sem IndexedDB, ou com ele falhando (modo privado), cai para a memória sem erro', async () => {
     expect((await abrirArmazem(undefined)).persistente).toBe(false);
     expect((await abrirArmazem(fabricaFalsa({ falhaAoAbrir: true }).fabrica)).persistente).toBe(false);
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/armazem.test.ts`
Expected: FAIL, `Tests  2 failed | 14 passed (16)`:
- "gravar e limpar só terminam quando a transação termina…": `expected 'put:sucesso' to be 'put:transação completa'`;
- "a transação abortada depois do pedido aceito (cota cheia)…": `promise resolved "undefined" instead of rejecting`.

- [ ] **Step 3: Esperar o `oncomplete`**

```diff
--- a/src/lib/painel/armazem.ts
+++ b/src/lib/painel/armazem.ts
@@ -56,19 +56,32 @@ function abrirBanco(fabrica: IDBFactory): Promise<IDBDatabase> {
   });
 }
 
+/**
+ * Uma escrita só está guardada quando a transação inteira termina (`oncomplete`). O `onsuccess` do pedido vem antes, e a
+ * transação ainda pode ser abortada depois dele (cota cheia, por exemplo): aí a gravação falhou, e o painel tem de saber.
+ */
+function escrever(banco: IDBDatabase, fazer: (loja: IDBObjectStore) => void): Promise<void> {
+  return new Promise((resolver, rejeitar) => {
+    const transacao = banco.transaction(LOJA, 'readwrite');
+    transacao.oncomplete = () => resolver();
+    transacao.onabort = () => rejeitar(transacao.error ?? new Error('A gravação do rascunho foi abortada'));
+    transacao.onerror = () => rejeitar(transacao.error ?? new Error('A gravação do rascunho falhou'));
+    fazer(transacao.objectStore(LOJA));
+  });
+}
+
 /** O rascunho no IndexedDB, numa chave só. As fotos novas (`Blob`) vão junto, porque o IndexedDB as guarda como são. */
 export function criarArmazemIndexedDb(banco: IDBDatabase): ArmazemRascunho {
-  const loja = (modo: IDBTransactionMode) => banco.transaction(LOJA, modo).objectStore(LOJA);
   return {
     persistente: true,
     async ler() {
-      return rascunhoLido(await esperar(loja('readonly').get(CHAVE)));
+      return rascunhoLido(await esperar(banco.transaction(LOJA, 'readonly').objectStore(LOJA).get(CHAVE)));
     },
-    async gravar(rascunho) {
-      await esperar(loja('readwrite').put(rascunho, CHAVE));
+    gravar(rascunho) {
+      return escrever(banco, (loja) => loja.put(rascunho, CHAVE));
     },
-    async limpar() {
-      await esperar(loja('readwrite').delete(CHAVE));
+    limpar() {
+      return escrever(banco, (loja) => loja.delete(CHAVE));
     },
   };
 }
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/painel/armazem.test.ts`
Expected: PASS, `Tests  16 passed (16)`.

- [ ] **Step 5: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1175 passed (1175)` em `Test Files  137 passed (137)`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/painel/armazem.ts src/lib/painel/armazem.test.ts
git commit -m "fix: o rascunho só é dado por gravado quando a transação do IndexedDB termina"
```

---

### Task 7: Alvos de 44 px e o cabeçalho do painel em 304 px

**Files:**
- Modify: `src/componentes/painel/MoldeDoPainel.tsx` (cabeçalho e logo)
- Modify: `src/componentes/painel/EditorDeProduto.tsx` ("← Produtos")
- Modify: `src/componentes/painel/ListaDeProdutos.tsx` (o nome do produto)
- Modify: `src/componentes/painel/DialogoPublicar.tsx` (os links dos problemas)
- Test: `e2e/painel/telas/layout.spec.ts`

**Interfaces:**
- Consumes: nada novo.
- Produces: nada novo; só classes do Tailwind.

**Regras (Minors da 5b; spec §7.5):**
- **Cabeçalho do painel em 304 px**, uma janela de 320 com a barra de rolagem clássica (16 px). Hoje ele precisa de 308.
  - A linha passa a quebrar (`flex-wrap`) e fica mais justa no celular: `gap-2` e `px-3`, que voltam a `gap-3` e `px-6` do `sm` para cima.
  - Mesmo com o botão no texto mais longo ("Não entrou no ar"), nada sai para os lados.
- **44 px de altura** no logo (`flex min-h-11 items-center` no link), em "← Produtos", no nome do produto na lista e nos links dos problemas do diálogo de publicar (`inline-flex min-h-11 items-center`).
- Os links de uma cor em uso, na tela de cores, ficam como estão: estão no meio de uma frase, e o WCAG 2.5.8 dispensa alvo mínimo para link dentro do texto.
- A prova é de ponta a ponta, porque o jsdom não mede.
  - Os testes de 320 px do 5b passam a 304 px.
  - Um teste novo mede os alvos em 390 px. Ele cria um problema de verdade (a descrição apagada) para o diálogo listar, e confere também o aviso "a revisar" que a coleira já tinha.

- [ ] **Step 1: Os testes de ponta a ponta**

```diff
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -1,5 +1,5 @@
 import AxeBuilder from '@axe-core/playwright';
-import { expect, test } from '@playwright/test';
+import { expect, test, type Locator } from '@playwright/test';
 import { SENHA_DO_PAINEL } from '../apoio';
 import { entrarNoPainel, ipDeTeste } from './apoio-telas';
 
@@ -83,12 +83,36 @@ test.describe('acessibilidade e celular', () => {
       expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
     });
 
-    test(`${tela.caminho}: em 320 px não rola para os lados`, async ({ page }) => {
-      await page.setViewportSize({ width: 320, height: 700 });
+    // 304 px: uma janela de 320 px com a barra de rolagem clássica (a do Windows) ocupando 16.
+    test(`${tela.caminho}: em 304 px não rola para os lados`, async ({ page }) => {
+      await page.setViewportSize({ width: 304, height: 700 });
       await entrarNoPainel(page, tela.caminho);
       await expect(page.getByRole('heading', { name: tela.titulo, level: 1 })).toBeVisible();
       const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
       expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
     });
   }
+
+  test('no celular, os alvos de toque têm pelo menos 44 px de altura: logo, nome na lista, "← Produtos" e os links dos problemas', async ({ page }) => {
+    const altura = async (alvo: Locator) => (await alvo.boundingBox())?.height ?? 0;
+    await page.setViewportSize({ width: 390, height: 844 });
+    await entrarNoPainel(page);
+    expect(await altura(page.getByRole('link', { name: 'Painel do catálogo, página inicial' }))).toBeGreaterThanOrEqual(44);
+    const nome = page.getByRole('link', { name: 'Coleira Dupla de Polipropileno', exact: true });
+    expect(await altura(nome)).toBeGreaterThanOrEqual(44);
+
+    await nome.click();
+    await expect(page.getByRole('heading', { name: 'Coleira Dupla de Polipropileno', level: 1 })).toBeVisible();
+    expect(await altura(page.getByRole('link', { name: '← Produtos' }))).toBeGreaterThanOrEqual(44);
+
+    // Sem descrição o produto não publica: o diálogo lista o erro (e o aviso "a revisar" que ele já tinha) com links para o produto.
+    await page.getByLabel(/^Descrição/).fill('');
+    await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
+    const dialogo = page.getByRole('dialog');
+    for (const lista of ['Corrija antes de publicar', 'Atenção (não impede de publicar)']) {
+      const link = dialogo.getByRole('region', { name: lista }).getByRole('link', { name: 'Coleira Dupla de Polipropileno' });
+      await expect(link).toBeVisible();
+      expect(await altura(link), lista).toBeGreaterThanOrEqual(44);
+    }
+  });
 });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run build:teste`
Expected: o build da cópia fixa termina como na Tarefa 1.

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done && npx playwright test e2e/painel/telas/layout.spec.ts --workers=4`
Expected: três `000`; depois `7 failed` e `13 passed`:
- os 6 "em 304 px não rola para os lados" falham com `Expected: <= 304`, `Received: 308`;
- o dos alvos falha com `Expected: >= 44`, `Received: 40` (o logo).

- [ ] **Step 3: O cabeçalho e o logo**

```diff
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -100,8 +100,8 @@ function Estrutura({ children }: { children: ReactNode }) {
         Pular para o conteúdo
       </a>
       <header className="sticky top-0 z-40 bg-marinho text-papel">
-        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
-          <Link href="/admin" aria-label="Painel do catálogo, página inicial" className="shrink-0">
+        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6">
+          <Link href="/admin" aria-label="Painel do catálogo, página inicial" className="flex min-h-11 shrink-0 items-center">
             <Logo variante="clara" className="h-10 w-auto" />
           </Link>
           <span className="hidden font-mono text-xs uppercase sm:inline">Painel</span>
```

- [ ] **Step 4: "← Produtos", o nome na lista e os links dos problemas**

```diff
--- a/src/componentes/painel/EditorDeProduto.tsx
+++ b/src/componentes/painel/EditorDeProduto.tsx
@@ -46,7 +46,7 @@ export function EditorDeProduto({ reduzirFoto }: { reduzirFoto?: (arquivo: Blob)
     <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
       <div className="grid min-w-0 grid-cols-1 gap-6">
         <div>
-          <Link href="/admin" className="font-mono text-xs uppercase text-marinho hover:underline">
+          <Link href="/admin" className="inline-flex min-h-11 items-center font-mono text-xs uppercase text-marinho hover:underline">
             ← Produtos
           </Link>
           <h1 className="texto-secao mt-1 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h1>
```

```diff
--- a/src/componentes/painel/ListaDeProdutos.tsx
+++ b/src/componentes/painel/ListaDeProdutos.tsx
@@ -134,7 +134,7 @@ export function ListaDeProdutos() {
                   <li key={produto.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t border-borda py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
                     {produto.fotos[0] ? <FotoDoPainel arquivo={produto.fotos[0].arquivo} alt={produto.fotos[0].alt} className="size-14" /> : <span className="grid size-14 place-items-center bg-fundo-foto font-mono text-[10px] uppercase text-cinza">Sem foto</span>}
                     <div className="min-w-0">
-                      <Link href={`/admin/produto?id=${encodeURIComponent(produto.id)}`} className="font-bold text-marinho [overflow-wrap:anywhere] hover:underline">
+                      <Link href={`/admin/produto?id=${encodeURIComponent(produto.id)}`} className="flex min-h-11 items-center font-bold text-marinho [overflow-wrap:anywhere] hover:underline">
                         {produto.nome || produto.id}
                       </Link>
                       <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase text-cinza">
```

```diff
--- a/src/componentes/painel/DialogoPublicar.tsx
+++ b/src/componentes/painel/DialogoPublicar.tsx
@@ -49,7 +49,7 @@ export function DialogoPublicar({ aberto, aoFechar }: Props) {
           <ul className="mt-2 grid gap-1">
             {erros.map((p) => (
               <li key={`${p.onde}|${p.mensagem}`}>
-                <Link href={p.href} onClick={aoFechar} className="font-semibold text-marinho underline">
+                <Link href={p.href} onClick={aoFechar} className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
                   {p.onde}
                 </Link>
                 : {p.mensagem}
@@ -66,7 +66,7 @@ export function DialogoPublicar({ aberto, aoFechar }: Props) {
           <ul className="mt-2 grid gap-1">
             {avisos.map((p) => (
               <li key={`${p.onde}|${p.mensagem}`}>
-                <Link href={p.href} onClick={aoFechar} className="font-semibold text-marinho underline">
+                <Link href={p.href} onClick={aoFechar} className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
                   {p.onde}
                 </Link>
                 : {p.mensagem}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run build:teste && npx playwright test e2e/painel/telas/layout.spec.ts --workers=4`
Expected: `20 passed`.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1175 passed (1175)` em `Test Files  137 passed (137)` (esta tarefa só tem teste de ponta a ponta).

- [ ] **Step 7: Commit**

```bash
git add src/componentes/painel/MoldeDoPainel.tsx src/componentes/painel/EditorDeProduto.tsx src/componentes/painel/ListaDeProdutos.tsx src/componentes/painel/DialogoPublicar.tsx e2e/painel/telas/layout.spec.ts
git commit -m "fix: alvos de 44 px no painel e cabeçalho que cabe em 304 px"
```

---

### Task 8: Listas com região ao vivo, contador, interruptor e o aviso de conflito; axe nos estados com diálogo e erro

**Files:**
- Modify: `src/componentes/painel/SecaoGrade.tsx`, `src/componentes/painel/SecaoPdfERevisao.tsx` (o `role="status"` sai da `ul`)
- Modify: `src/componentes/painel/SecaoFotos.tsx` (o `role` sai do `li`)
- Modify: `src/componentes/painel/Contador.tsx`
- Test: `src/componentes/painel/Contador.test.tsx`
- Modify: `src/componentes/painel/ListaDeProdutos.tsx` (o interruptor "Ativo")
- Modify: `src/componentes/painel/AvisosDoRascunho.tsx` (o título do conflito)
- Test: `src/componentes/painel/ListaDeProdutos.test.tsx`, `src/componentes/painel/AvisosDoRascunho.test.tsx`, `src/componentes/painel/EditorDePontos.test.tsx`, `src/componentes/painel/EditorDeProduto.test.tsx`
- Create: `e2e/painel/telas/acessibilidade.spec.ts`
- Modify: `e2e/painel/telas/fluxo.spec.ts`

**Interfaces:**
- Consumes: nada novo.
- Produces: `Contador` com a mesma assinatura, mais uma região ao vivo própria (`span role="status"`, vazia enquanto o texto cabe).

**Regras (Minors da 5b):**
- **`role` numa `ul` ou num `li` desmancha a lista:** uma `ul role="status"` deixa de ser lista e os `li` ficam soltos (axe `listitem`, sério); um `li role="alert"` deixa de ser item (axe `list` e `aria-allowed-role`).
  - Nos lembretes da grade e nos avisos do PDF, a região ao vivo vai para um `div` em volta da `ul`.
  - Nas tarefas das fotos, vai para um `p` ou `div` dentro do `li`.
- **O contador não é região ao vivo.** O "12/86" mudava a cada tecla e era lido o tempo todo.
  - O número fica num `p` comum, que o campo já lê pela descrição (`aria-describedby`).
  - A passagem do limite é anunciada uma vez, numa região à parte: "Passou de 86 caracteres: o PDF pode estourar a página." Voltar para dentro do limite esvazia a região.
  - No tipo "duro" (o campo já impede) não há região nenhuma.
- **O interruptor sempre diz "Ativo"** na tela, como no nome dele ("Ativo: <produto>"). Ligado ou desligado é o `aria-checked`, a aparência dele e o selo "Inativo" da linha. Antes, a tela dizia "Inativo" e o nome, "Ativo: …" (WCAG 2.5.3).
- **O aviso de conflito não é título.** Ele aparece acima do `h1` da tela, e um `h2` antes do `h1` bagunçava o mapa de títulos. Vira um `p` com a mesma cara, e a seção continua com nome (`aria-labelledby`).
- **O axe passa a varrer estados que a 5b não varria:**
  - o editor com o nome acima do limite do PDF, um lembrete da grade, uma foto recusada e os pontos de anatomia abertos;
  - o diálogo de publicar com um erro e um aviso;
  - o diálogo de excluir produto;
  - o conflito na tela e a confirmação de "Desfazer a última publicação" (estes dois dentro do `fluxo.spec.ts`, que já monta esses estados).
  - O `acessibilidade.spec.ts` só mexe no rascunho, no navegador: não publica nada no repositório de mentira que os outros arquivos usam.
- Dois testes antigos dependiam da estrutura antiga e passam a procurar pelo texto ou pela estrutura certa: `EditorDePontos.test.tsx` (o aviso dos 6 pontos) e `EditorDeProduto.test.tsx` (os avisos do PDF).

- [ ] **Step 1: Os testes de componente**

`src/componentes/painel/Contador.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Contador } from './Contador';

describe('Contador', () => {
  it('o número não é anunciado a cada tecla (não é uma região ao vivo); o campo o lê pela descrição', () => {
    render(<Contador id="contador-nome" atual={12} limite={86} />);
    const numero = screen.getByText('12/86');
    expect(numero).toHaveAttribute('id', 'contador-nome');
    expect(numero).not.toHaveAttribute('aria-live');
    expect(numero).not.toHaveAttribute('role');
  });

  it('passar do limite do PDF é anunciado uma vez, numa região à parte; voltar para dentro do limite a esvazia', () => {
    const { rerender } = render(<Contador id="c" atual={86} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
    rerender(<Contador id="c" atual={87} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent('Passou de 86 caracteres: o PDF pode estourar a página.');
    expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
    rerender(<Contador id="c" atual={80} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
  });

  it('no limite "duro" (o campo já impede com maxLength) não há aviso nem região ao vivo', () => {
    render(<Contador id="c" atual={180} limite={180} tipo="duro" />);
    expect(screen.getByText('180/180')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
```

`src/componentes/painel/ListaDeProdutos.test.tsx`:
```diff
--- a/src/componentes/painel/ListaDeProdutos.test.tsx
+++ b/src/componentes/painel/ListaDeProdutos.test.tsx
@@ -98,6 +98,14 @@ describe('ListaDeProdutos', () => {
     expect(central.obter().alteracoes).toBe(0);
   });
 
+  it('o interruptor sempre diz "Ativo" na tela, como no nome dele: ligado ou desligado é o aria-checked (e o selo "Inativo" da linha)', async () => {
+    await renderizarNoPainel(<ListaDeProdutos />);
+    const botao = screen.getByRole('switch', { name: 'Ativo: Bainha Teste' });
+    fireEvent.click(botao);
+    expect(botao).toHaveAttribute('aria-checked', 'false');
+    expect(botao).toHaveTextContent(/^Ativo$/);
+  });
+
   describe('ordem', () => {
     it('"Descer" e "Subir" trocam a posição com o vizinho, e as pontas ficam desabilitadas', async () => {
       const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await servidorComColeiras() });
```

`src/componentes/painel/AvisosDoRascunho.test.tsx`:
```diff
--- a/src/componentes/painel/AvisosDoRascunho.test.tsx
+++ b/src/componentes/painel/AvisosDoRascunho.test.tsx
@@ -101,11 +101,17 @@ describe('AvisosDoRascunho', () => {
     await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'cinto-teste', 'Cinto Novo'));
     const aviso = screen.getByText(/O catálogo publicado mudou desde o início deste rascunho/);
     expect(aviso).toBeInTheDocument();
-    expect(screen.queryByRole('heading', { name: /mudou.*no catálogo publicado/ })).toBeNull();
+    expect(screen.queryByRole('region', { name: /mudou.*no catálogo publicado/ })).toBeNull();
     fireEvent.click(screen.getByRole('button', { name: 'Entendi' }));
     expect(screen.queryByText(/O catálogo publicado mudou desde o início/)).toBeNull();
   });
 
+  it('o aviso de conflito não é um título: ele aparece acima do h1 da tela, e um h2 antes do h1 bagunça o mapa de títulos', async () => {
+    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
+    expect(screen.getByRole('region', { name: 'Um item mudou no catálogo publicado' })).toBeInTheDocument();
+    expect(screen.queryByRole('heading')).toBeNull();
+  });
+
   it('o mesmo arquivo mudou nos dois lados: lista o conflito, com as duas saídas, e "manter a minha" resolve', async () => {
     const { central } = await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
     const secao = screen.getByRole('region', { name: 'Um item mudou no catálogo publicado' });
@@ -136,7 +142,7 @@ describe('AvisosDoRascunho', () => {
     mudarProdutoPorFora(servidor, a.id, 'Dela A');
     mudarProdutoPorFora(servidor, b.id, 'Dela B');
     await act(() => central.iniciar());
-    expect(screen.getByRole('heading', { name: '2 itens mudaram no catálogo publicado' })).toBeInTheDocument();
+    expect(screen.getByRole('region', { name: '2 itens mudaram no catálogo publicado' })).toBeInTheDocument();
   });
 
   it('o que já estava publicado igual sai do rascunho e é dito', async () => {
```

`src/componentes/painel/EditorDePontos.test.tsx`:
```diff
--- a/src/componentes/painel/EditorDePontos.test.tsx
+++ b/src/componentes/painel/EditorDePontos.test.tsx
@@ -53,7 +53,8 @@ describe('EditorDePontos (spec §9.4)', () => {
     const { tocar, pontos } = await abrir();
     for (let i = 0; i < 6; i += 1) tocar(20 + i * 10, 40);
     expect(pontos()).toHaveLength(6);
-    expect(screen.getByRole('status')).toHaveTextContent('Esta foto já tem os 6 pontos permitidos. Remova um para criar outro.');
+    // Os contadores dos campos do editor também têm uma região ao vivo (vazia): por isso a busca é pelo texto.
+    expect(screen.getByText('Esta foto já tem os 6 pontos permitidos. Remova um para criar outro.')).toHaveAttribute('role', 'status');
     tocar(100, 60);
     expect(pontos()).toHaveLength(6);
   });
```

`src/componentes/painel/EditorDeProduto.test.tsx`:
```diff
--- a/src/componentes/painel/EditorDeProduto.test.tsx
+++ b/src/componentes/painel/EditorDeProduto.test.tsx
@@ -185,8 +185,11 @@ describe('EditorDeProduto', () => {
     it('lista o que pode estourar a página', async () => {
       await renderizarNoPainel(<EditorDeProduto />);
       escrever('Nome', 'a'.repeat(100));
-      const lista = screen.getAllByRole('status').find((el) => el.tagName === 'UL')!;
-      expect(within(lista).getByText('O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.')).toBeInTheDocument();
+      const aviso = screen.getByText('O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.');
+      // Um item de uma lista de verdade (a `ul` sem `role`), dentro da região ao vivo.
+      expect(aviso.tagName).toBe('LI');
+      expect(aviso.closest('ul')).not.toHaveAttribute('role');
+      expect(aviso.closest('[role="status"]')).not.toBeNull();
     });
   });
 
```

- [ ] **Step 2: Os testes de ponta a ponta com o axe**

`e2e/painel/telas/acessibilidade.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

// Estes testes só mexem no rascunho (no navegador): nada vai para o repositório de mentira, que os outros arquivos usam.
test.use({ extraHTTPHeaders: ipDeTeste(31) });

const COLEIRA = '/admin/produto?id=coleira-dupla-de-polipropileno';
const NOME_LONGO = 'Coleira Dupla de Polipropileno com um Nome Comprido Demais para Caber na Meia Página do PDF';

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test('o editor com avisos na tela: nome acima do limite do PDF, lembrete da grade, foto recusada e pontos de anatomia abertos', async ({ page }) => {
  await entrarNoPainel(page, COLEIRA);
  await page.getByLabel('Nome', { exact: true }).fill(NOME_LONGO);
  await expect(page.getByText('acima de 86 o PDF pode estourar a página').first()).toBeVisible();
  await page.getByLabel('Nome do eixo principal').fill('');
  await expect(page.getByText('Dê um nome ao eixo principal.')).toBeVisible();
  const fotos = page.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'lista.txt', mimeType: 'text/plain', buffer: Buffer.from('não é uma foto') });
  await expect(fotos.getByText('Este arquivo não é uma imagem.', { exact: false })).toBeVisible();
  await fotos.getByText(/^Pontos de anatomia/).first().click();
  await semViolacoes(page);
});

test('o diálogo de publicar com um erro (descrição vazia) e um aviso (a revisar)', async ({ page }) => {
  await entrarNoPainel(page, COLEIRA);
  await page.getByLabel(/^Descrição/).fill('');
  await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('region', { name: 'Corrija antes de publicar' })).toBeVisible();
  await semViolacoes(page);
});

test('o diálogo de excluir produto, com as fotos que saem junto', async ({ page }) => {
  await entrarNoPainel(page);
  const linha = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Coleira Dupla de Polipropileno', exact: true }) });
  await linha.getByRole('button', { name: 'Excluir' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Excluir "Coleira Dupla de Polipropileno"?' });
  await expect(dialogo).toBeVisible();
  await semViolacoes(page);
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toHaveCount(0);
});
```

`e2e/painel/telas/fluxo.spec.ts`:
```diff
--- a/e2e/painel/telas/fluxo.spec.ts
+++ b/e2e/painel/telas/fluxo.spec.ts
@@ -1,3 +1,4 @@
+import AxeBuilder from '@axe-core/playwright';
 import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
 import sharp from 'sharp';
 import { commitExterno, repositorio } from '../apoio';
@@ -151,6 +152,8 @@ test('uma alteração de outra pessoa no mesmo produto vira conflito, resolvido
   const conflitos = page.getByRole('region', { name: /mudou no catálogo publicado|mudaram no catálogo publicado/ });
   await expect(conflitos).toBeVisible();
   await expect(conflitos.getByText('Outra publicação também alterou este item.')).toBeVisible();
+  // Com o conflito na tela, acima do título dela, o axe não acha nada.
+  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
   await conflitos.getByRole('button', { name: 'Manter a minha versão' }).click();
   await expect(conflitos).toHaveCount(0);
   await publicar(page);
@@ -165,6 +168,8 @@ test('o histórico desfaz a última publicação e o catálogo volta ao que era'
   await expect(page.getByText('Versão atual')).toBeVisible();
   await page.getByRole('button', { name: 'Desfazer a última publicação' }).click();
   const dialogo = page.getByRole('dialog', { name: 'Desfazer a última publicação?' });
+  await expect(dialogo).toBeVisible();
+  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
   await dialogo.getByRole('button', { name: 'Desfazer publicação' }).click();
   await expect(page.getByRole('main').getByText('No ar ✓ (site e PDFs atualizados)')).toBeVisible({ timeout: 45_000 });
 
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/componentes/painel/Contador.test.tsx src/componentes/painel/ListaDeProdutos.test.tsx src/componentes/painel/AvisosDoRascunho.test.tsx src/componentes/painel/EditorDePontos.test.tsx src/componentes/painel/EditorDeProduto.test.tsx`
Expected: FAIL, `Tests  5 failed | 56 passed (61)` em `Test Files  4 failed | 1 passed (5)`:
- no `Contador.test.tsx`, "o número não é anunciado a cada tecla…" e "passar do limite do PDF é anunciado uma vez…";
- "o aviso de conflito não é um título…";
- o do interruptor (desligado, ele ainda mostra "Inativo");
- "lista o que pode estourar a página" (a `ul` ainda tem `role`).

O teste do editor de pontos passa: ele só troca a busca pelo texto.

Run: `npm run build:teste && npx playwright test e2e/painel/telas/acessibilidade.spec.ts e2e/painel/telas/fluxo.spec.ts --workers=4`
Expected: `1 failed` e `5 passed`. O que falha é "o editor com avisos na tela…", com as violações `aria-allowed-role`, `list` e `listitem` (impactos `serious` e `minor`). Os dois diálogos, o conflito e o "Desfazer" já passavam: o axe só confirma.

- [ ] **Step 4: As listas com região ao vivo**

```diff
--- a/src/componentes/painel/SecaoGrade.tsx
+++ b/src/componentes/painel/SecaoGrade.tsx
@@ -86,11 +86,14 @@ export function SecaoGrade({ produto, conteudo, alterar }: PropsDaSecao) {
       )}
 
       {lembretes.length > 0 && (
-        <ul role="status" className={`${AVISO} mt-6 grid list-disc gap-1 pl-8`}>
-          {lembretes.map((lembrete) => (
-            <li key={lembrete}>{lembrete}</li>
-          ))}
-        </ul>
+        // A região ao vivo fica em volta da lista: com o `role` na própria `ul`, ela deixa de ser lista e os itens ficam soltos.
+        <div role="status" className={`${AVISO} mt-6`}>
+          <ul className="grid list-disc gap-1 pl-4">
+            {lembretes.map((lembrete) => (
+              <li key={lembrete}>{lembrete}</li>
+            ))}
+          </ul>
+        </div>
       )}
 
       <DialogoConfirmacao
```

```diff
--- a/src/componentes/painel/SecaoPdfERevisao.tsx
+++ b/src/componentes/painel/SecaoPdfERevisao.tsx
@@ -40,11 +40,14 @@ export function SecaoPdf({ produto, alterar }: PropsDaSecao) {
       </p>
       <p className="mt-2 font-mono text-xs uppercase text-marinho">{inteira ? 'Neste produto, o PDF usa a página inteira.' : 'Neste produto, o PDF usa meia página.'}</p>
       {avisos.length > 0 && (
-        <ul role="status" className={`${AVISO} mt-3 grid list-disc gap-1 pl-8`}>
-          {avisos.map((aviso) => (
-            <li key={aviso.mensagem}>{aviso.mensagem}</li>
-          ))}
-        </ul>
+        // A região ao vivo fica em volta da lista: com o `role` na própria `ul`, ela deixa de ser lista e os itens ficam soltos.
+        <div role="status" className={`${AVISO} mt-3`}>
+          <ul className="grid list-disc gap-1 pl-4">
+            {avisos.map((aviso) => (
+              <li key={aviso.mensagem}>{aviso.mensagem}</li>
+            ))}
+          </ul>
+        </div>
       )}
     </section>
   );
```

```diff
--- a/src/componentes/painel/SecaoFotos.tsx
+++ b/src/componentes/painel/SecaoFotos.tsx
@@ -152,23 +152,26 @@ export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: P
         </div>
       </div>
 
+      {/* O `role` fica dentro de cada item: no próprio `li`, ele deixaria de ser item da lista. */}
       <ul className="mt-3 grid gap-2 empty:hidden">
-        {tarefas.map((t) =>
-          t.erro === null ? (
-            <li key={t.id} role="status" className={AVISO}>
-              Preparando {t.nome}…
-            </li>
-          ) : (
-            <li key={t.id} role="alert" className={`${ERRO} flex flex-wrap items-center justify-between gap-3`}>
-              <span>
-                <strong>{t.nome}:</strong> {t.erro}
-              </span>
-              <button type="button" onClick={() => setTarefas((lista) => lista.filter((x) => x.id !== t.id))} className={BOTAO_SECUNDARIO}>
-                Fechar aviso
-              </button>
-            </li>
-          ),
-        )}
+        {tarefas.map((t) => (
+          <li key={t.id}>
+            {t.erro === null ? (
+              <p role="status" className={AVISO}>
+                Preparando {t.nome}…
+              </p>
+            ) : (
+              <div role="alert" className={`${ERRO} flex flex-wrap items-center justify-between gap-3`}>
+                <span>
+                  <strong>{t.nome}:</strong> {t.erro}
+                </span>
+                <button type="button" onClick={() => setTarefas((lista) => lista.filter((x) => x.id !== t.id))} className={BOTAO_SECUNDARIO}>
+                  Fechar aviso
+                </button>
+              </div>
+            )}
+          </li>
+        ))}
       </ul>
       {ocupado && <p className="sr-only">Aguarde: as fotos estão sendo preparadas.</p>}
     </section>
```

- [ ] **Step 5: O contador**

Substitua o arquivo inteiro:
```tsx
type Props = {
  id: string;
  atual: number;
  limite: number;
  /** "aviso": passar do limite só avisa (o PDF pode estourar a página). "duro": o campo já impede (`maxLength`). */
  tipo?: 'aviso' | 'duro';
};

/**
 * O contador "12/86" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. O número não é
 * uma região ao vivo (seria lido a cada tecla): o campo o lê pela descrição, e só a passagem do limite é anunciada, à parte.
 */
export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
  const passou = tipo === 'aviso' && atual > limite;
  return (
    <>
      <p id={id} className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
        {atual}/{limite}
        {passou && ` · acima de ${limite} o PDF pode estourar a página`}
      </p>
      {tipo === 'aviso' && (
        <span role="status" className="sr-only">
          {passou ? `Passou de ${limite} caracteres: o PDF pode estourar a página.` : ''}
        </span>
      )}
    </>
  );
}
```

- [ ] **Step 6: O interruptor e o aviso de conflito**

```diff
--- a/src/componentes/painel/ListaDeProdutos.tsx
+++ b/src/componentes/painel/ListaDeProdutos.tsx
@@ -161,7 +161,7 @@ export function ListaDeProdutos() {
                         <span aria-hidden="true" className={`block h-4 w-8 border-2 border-marinho p-px ${produto.ativo ? 'bg-marinho' : 'bg-white'}`}>
                           <span className={`block size-2.5 ${produto.ativo ? 'ml-4 bg-white' : 'bg-marinho'}`} />
                         </span>
-                        {produto.ativo ? 'Ativo' : 'Inativo'}
+                        Ativo
                       </button>
                       <BotaoDeOrdem sentido="subir" rotulo={`Subir ${produto.nome || produto.id}`} desabilitado={filtrando} naPonta={i === 0} aoClicar={() => mover(produto.id, -1)} />
                       <BotaoDeOrdem sentido="descer" rotulo={`Descer ${produto.nome || produto.id}`} desabilitado={filtrando} naPonta={i === grupo.produtos.length - 1} aoClicar={() => mover(produto.id, 1)} />
```

```diff
--- a/src/componentes/painel/AvisosDoRascunho.tsx
+++ b/src/componentes/painel/AvisosDoRascunho.tsx
@@ -58,9 +58,10 @@ export function AvisosDoRascunho() {
       )}
       {painel.conflitos.length > 0 && (
         <section aria-labelledby="titulo-conflitos" className={ERRO}>
-          <h2 id="titulo-conflitos" className="texto-secao text-lg text-marinho">
+          {/* Não é um título: o aviso fica acima do h1 da tela. A seção leva o nome dele (aria-labelledby). */}
+          <p id="titulo-conflitos" className="texto-secao text-lg text-marinho">
             {plural(painel.conflitos.length, 'Um item mudou', `${painel.conflitos.length} itens mudaram`)} no catálogo publicado
-          </h2>
+          </p>
           <p className="mt-1">Resolva antes de publicar:</p>
           <ul className="mt-3 grid gap-4">
             {painel.conflitos.map((conflito) => {
```

- [ ] **Step 7: Rodar e ver passar**

Run: `npx vitest run src/componentes/painel`
Expected: PASS, `Tests  198 passed (198)` nos 18 arquivos de componentes do painel.

Run: `npm run build:teste && npx playwright test --project=telas --workers=4`
Expected: `29 passed` (os 25 da 5b, o dos alvos da Tarefa 7 e os 3 novos daqui).

- [ ] **Step 8: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1180 passed (1180)` em `Test Files  138 passed (138)`.

- [ ] **Step 9: Commit**

```bash
git add src/componentes/painel/SecaoGrade.tsx src/componentes/painel/SecaoPdfERevisao.tsx src/componentes/painel/SecaoFotos.tsx src/componentes/painel/Contador.tsx src/componentes/painel/Contador.test.tsx src/componentes/painel/ListaDeProdutos.tsx src/componentes/painel/ListaDeProdutos.test.tsx src/componentes/painel/AvisosDoRascunho.tsx src/componentes/painel/AvisosDoRascunho.test.tsx src/componentes/painel/EditorDePontos.test.tsx src/componentes/painel/EditorDeProduto.test.tsx e2e/painel/telas/acessibilidade.spec.ts e2e/painel/telas/fluxo.spec.ts
git commit -m "fix: listas com região ao vivo, contador, interruptor e aviso de conflito acessíveis, com o axe nos estados com diálogo e erro"
```

---
### Task 9: Fotos: HEIC sem tipo e "Processando" na pré-visualização e nos pontos

**Files:**
- Modify: `src/lib/painel/fotos.ts` (`conferirArquivoDeFoto`)
- Test: `src/lib/painel/fotos.test.ts`
- Create: `src/componentes/painel/useImagemQuebrada.ts`
- Modify: `src/componentes/painel/FotoDoPainel.tsx` (passa a usar o gancho)
- Modify: `src/componentes/painel/PreVisualizacao.tsx`
- Modify: `src/componentes/painel/EditorDePontos.tsx`
- Test: `src/componentes/painel/PreVisualizacao.test.tsx`, `src/componentes/painel/EditorDePontos.test.tsx`

**Interfaces:**
- Consumes: `useUrlDaFoto(arquivo, largura)` (fase 5b).
- Produces: `useImagemQuebrada(src: string | null): { quebrada: boolean; aoFalhar: () => void }`, que volta a `false` quando o endereço muda. As Tarefas 10 e 14 mexem de novo no `EditorDePontos.tsx`.

**Regras (Minors da 5b; spec §9.4):**
- **HEIC sem tipo:** o Windows não conhece o tipo do `.heic` e o entrega vazio. A foto caía em "Este arquivo não é uma imagem", que engana. Nome terminado em `.heic` ou `.heif` (qualquer caixa) leva a mesma mensagem do HEIC que o navegador não abre: "Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo."
- **Foto recém-publicada:** até o build terminar, ela não existe em `/img/`. A lista já mostrava "Processando"; a pré-visualização (o cartão e a página) e o editor de pontos mostravam a imagem quebrada.
  - Agora o cartão e a página mostram "Processando" (`role="img"`, nome "<alt> (processando)").
  - O editor de pontos troca a foto pelo aviso "A foto ainda está sendo preparada pelo site, o que leva alguns minutos depois de publicar. Até ela aparecer, ajuste os pontos pelos campos de posição." e esconde os marcadores (sem foto, não há onde tocar). A legenda e as posições continuam editáveis.
- O `FotoDoPainel` já fazia isso com estado próprio; passa a usar o mesmo gancho, sem mudar o que mostra.

- [ ] **Step 1: Os testes**

`src/lib/painel/fotos.test.ts`:
```diff
--- a/src/lib/painel/fotos.test.ts
+++ b/src/lib/painel/fotos.test.ts
@@ -69,6 +69,16 @@ describe('conferirArquivoDeFoto', () => {
     expect(() => conferirArquivoDeFoto(new Blob(['x']))).toThrow(ErroDeFoto);
   });
 
+  it('HEIC ou HEIF sem tipo (o Windows não conhece o tipo do .heic) leva a mensagem do HEIC, não a de "não é uma imagem"', () => {
+    for (const nome of ['IMG_0001.HEIC', 'foto.heif', 'retrato.heic']) {
+      const arquivo = Object.assign(new Blob(['x']), { name: nome });
+      expect(() => conferirArquivoDeFoto(arquivo), nome).toThrowError(
+        'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.',
+      );
+    }
+    expect(() => conferirArquivoDeFoto(Object.assign(new Blob(['x']), { name: 'notas.txt' }))).toThrowError('Este arquivo não é uma imagem.');
+  });
+
   it('recusa acima de 25 MB, dizendo o tamanho', () => {
     expect(() => conferirArquivoDeFoto(comTamanho(25 * 1024 * 1024 + 1))).toThrowError('A foto tem 25,0 MB e o limite é de 25 MB. Reduza a foto antes de enviar.');
   });
```

`src/componentes/painel/PreVisualizacao.test.tsx`:
```diff
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -44,6 +44,17 @@ describe('PreVisualizacao — o cartão (spec §8.3)', () => {
     expect(within(cartao).queryByText('Natural')).toBeNull();
   });
 
+  it('foto recém-publicada que o site ainda não gerou: "Processando" no lugar da imagem quebrada, no cartão e na página', async () => {
+    await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
+    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
+    fireEvent.error(within(cartao).getByRole('img', { name: 'Coleira de teste' }));
+    expect(within(cartao).getByRole('img', { name: 'Coleira de teste (processando)' })).toHaveTextContent('Processando');
+    fireEvent.click(screen.getByRole('button', { name: 'Página do produto' }));
+    const pagina = screen.getByRole('article', { name: 'Página do produto' });
+    fireEvent.error(within(pagina).getAllByRole('img', { name: 'Coleira de teste' })[0]);
+    expect(within(pagina).getByRole('img', { name: 'Coleira de teste (processando)' })).toHaveTextContent('Processando');
+  });
+
   it('sem foto e sem nome, avisa em vez de quebrar', async () => {
     await previa(produtoExemplo({ nome: '', fotos: [] }));
     const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
```

`src/componentes/painel/EditorDePontos.test.tsx`:
```diff
--- a/src/componentes/painel/EditorDePontos.test.tsx
+++ b/src/componentes/painel/EditorDePontos.test.tsx
@@ -28,6 +28,17 @@ async function abrir(id = 'coleira-teste') {
 }
 
 describe('EditorDePontos (spec §9.4)', () => {
+  it('foto recém-publicada que o site ainda não gerou: em vez da foto quebrada, o editor explica, e os pontos seguem editáveis pelos campos', async () => {
+    const { foto, detalhes } = await abrir('cinto-teste');
+    fireEvent.error(foto());
+    expect(within(detalhes).queryByRole('img', { name: /^Foto para marcar os pontos/ })).toBeNull();
+    expect(within(detalhes).queryByRole('button', { name: /^Ponto A:/ })).toBeNull();
+    expect(
+      within(detalhes).getByText('A foto ainda está sendo preparada pelo site, o que leva alguns minutos depois de publicar. Até ela aparecer, ajuste os pontos pelos campos de posição.'),
+    ).toBeInTheDocument();
+    expect(within(detalhes).getByLabelText('Legenda do ponto A')).toHaveValue('Porta-pregos');
+  });
+
   it('mostra quantos pontos a foto tem, e os pontos que já existem, na posição certa', async () => {
     const { detalhes } = await abrir('cinto-teste');
     expect(within(detalhes).getByText('Pontos de anatomia (1/6)')).toBeInTheDocument();
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/fotos.test.ts src/componentes/painel/PreVisualizacao.test.tsx src/componentes/painel/EditorDePontos.test.tsx`
Expected: FAIL, `Tests  3 failed | 37 passed (40)` em `Test Files  3 failed (3)`: o do HEIC sem tipo (a mensagem ainda é a de "não é uma imagem") e os dois de "foto recém-publicada…" (a imagem quebrada continua na tela).

- [ ] **Step 3: HEIC sem tipo**

```diff
--- a/src/lib/painel/fotos.ts
+++ b/src/lib/painel/fotos.ts
@@ -47,9 +47,15 @@ export function qualidadesDeTentativa(): number[] {
 
 const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1).replace('.', ',');
 
+const NAO_ABRE = 'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.';
+
 /** Recusa o que nem vale tentar: não é imagem, ou passa dos 25 MB (spec §9.4). */
 export function conferirArquivoDeFoto(arquivo: Blob & { name?: string }): void {
-  if (!arquivo.type.startsWith('image/')) throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
+  if (!arquivo.type.startsWith('image/')) {
+    // O Windows não conhece o tipo do .heic e o entrega vazio: é foto, só que num formato que o navegador não abre.
+    if (/\.(heic|heif)$/i.test(arquivo.name ?? '')) throw new ErroDeFoto(NAO_ABRE);
+    throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
+  }
   if (arquivo.size > LIMITE_DO_ARQUIVO_DE_ORIGEM) {
     throw new ErroDeFoto(`A foto tem ${megabytes(arquivo.size)} MB e o limite é de 25 MB. Reduza a foto antes de enviar.`);
   }
@@ -62,7 +68,7 @@ export async function reduzirFoto(arquivo: Blob, codificador: Codificador): Prom
   try {
     aberta = await codificador.abrir(arquivo);
   } catch {
-    throw new ErroDeFoto('Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.');
+    throw new ErroDeFoto(NAO_ABRE);
   }
   try {
     let tamanho = dimensoesReduzidas(aberta.largura, aberta.altura);
```

- [ ] **Step 4: O gancho e as três telas**

`src/componentes/painel/useImagemQuebrada.ts`:
```ts
'use client';

import { useEffect, useState } from 'react';

/**
 * Uma foto publicada cujo build ainda não terminou não existe em `/img/` (spec §9.4): o `<img>` falha e a tela mostra
 * "processando" no lugar dele. Trocar de foto (outro endereço) volta a tentar.
 */
export function useImagemQuebrada(src: string | null) {
  const [quebrada, setQuebrada] = useState(false);
  useEffect(() => setQuebrada(false), [src]);
  return { quebrada, aoFalhar: () => setQuebrada(true) };
}
```

`src/componentes/painel/FotoDoPainel.tsx` (o arquivo inteiro):
```tsx
'use client';

import { useImagemQuebrada } from './useImagemQuebrada';
import { useUrlDaFoto } from './useUrlDaFoto';

type Props = { arquivo: string; alt: string; className?: string };

/**
 * Uma foto do catálogo no painel, recortada no quadrado. Foto nova vem dos bytes do rascunho; foto publicada vem de
 * `/img/` (spec §9.4). Uma foto publicada cujo build ainda não terminou não tem arquivo em `/img/`: aparece como "processando".
 */
export function FotoDoPainel({ arquivo, alt, className = '' }: Props) {
  const src = useUrlDaFoto(arquivo);
  const { quebrada, aoFalhar } = useImagemQuebrada(src);

  return (
    <div className={`relative aspect-square overflow-hidden bg-fundo-foto ${className}`}>
      {quebrada ? (
        <span role="img" aria-label={`${alt} (processando)`} data-estado="processando" className="absolute inset-0 grid place-items-center p-1 text-center font-mono text-[10px] uppercase text-cinza">
          Processando
        </span>
      ) : (
        src && <img src={src} alt={alt} onError={aoFalhar} className="absolute inset-0 size-full object-cover mix-blend-multiply" />
      )}
    </div>
  );
}
```

`src/componentes/painel/PreVisualizacao.tsx`:
```diff
--- a/src/componentes/painel/PreVisualizacao.tsx
+++ b/src/componentes/painel/PreVisualizacao.tsx
@@ -12,6 +12,7 @@ import { medidasDaGrade } from '@/lib/grade/medidas';
 import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
 import { paragrafos } from '@/lib/texto/paragrafos';
 import { BOTAO_SECUNDARIO, ROTULO } from './classes';
+import { useImagemQuebrada } from './useImagemQuebrada';
 import { useUrlDaFoto } from './useUrlDaFoto';
 
 type Visao = 'cartao' | 'pagina';
@@ -21,12 +22,22 @@ const SEM_FOTO = (
   <p className="grid aspect-[4/3] place-items-center bg-fundo-foto p-3 text-center font-mono text-xs uppercase text-cinza">Sem foto ainda</p>
 );
 
+/** No lugar de uma foto publicada que o site ainda não gerou (o build não terminou). */
+function Processando({ alt }: { alt: string }) {
+  return (
+    <span role="img" aria-label={`${alt} (processando)`} className="absolute inset-0 grid place-items-center p-3 text-center font-mono text-xs uppercase text-cinza">
+      Processando
+    </span>
+  );
+}
+
 function FotoDoCartao({ foto }: { foto: Foto | undefined }) {
   const src = useUrlDaFoto(foto?.arquivo ?? '', 800);
+  const { quebrada, aoFalhar } = useImagemQuebrada(src);
   if (!foto) return SEM_FOTO;
   return (
     <div className="relative aspect-[4/3] overflow-hidden bg-fundo-foto">
-      {src && <img src={src} alt={foto.alt} className="absolute inset-0 size-full object-cover mix-blend-multiply" />}
+      {quebrada ? <Processando alt={foto.alt} /> : src && <img src={src} alt={foto.alt} onError={aoFalhar} className="absolute inset-0 size-full object-cover mix-blend-multiply" />}
     </div>
   );
 }
@@ -62,9 +73,10 @@ function Cartao({ produto, conteudo }: Props) {
 
 function FotoDaPagina({ foto }: { foto: Foto }) {
   const src = useUrlDaFoto(foto.arquivo, 800);
+  const { quebrada, aoFalhar } = useImagemQuebrada(src);
   return (
-    <div className="relative bg-fundo-foto">
-      {src && <img src={src} alt={foto.alt} className="block h-auto w-full mix-blend-multiply" />}
+    <div className={`relative bg-fundo-foto ${quebrada ? 'aspect-square' : ''}`}>
+      {quebrada ? <Processando alt={foto.alt} /> : src && <img src={src} alt={foto.alt} onError={aoFalhar} className="block h-auto w-full mix-blend-multiply" />}
       {foto.pontos.map((ponto, i) => (
         <span
           key={i}
```

`src/componentes/painel/EditorDePontos.tsx`:
```diff
--- a/src/componentes/painel/EditorDePontos.tsx
+++ b/src/componentes/painel/EditorDePontos.tsx
@@ -15,6 +15,7 @@ import {
   coordenada,
 } from '@/lib/painel/pontos';
 import { AVISO, BOTAO_PERIGO, CAMPO, ROTULO } from './classes';
+import { useImagemQuebrada } from './useImagemQuebrada';
 import { useUrlDaFoto } from './useUrlDaFoto';
 import { useChavesEstaveis } from './useChavesEstaveis';
 
@@ -30,6 +31,7 @@ type Props = {
  */
 export function EditorDePontos({ foto, mudar }: Props) {
   const src = useUrlDaFoto(foto.arquivo, 800);
+  const { quebrada, aoFalhar } = useImagemQuebrada(src);
   const pontos = foto.pontos;
   const imagem = useRef<HTMLImageElement>(null);
   const arrastando = useRef<number | null>(null);
@@ -97,11 +99,18 @@ export function EditorDePontos({ foto, mudar }: Props) {
           </p>
         )}
         <div className="relative mx-auto w-full max-w-md bg-fundo-foto">
-          {src && (
-            // Sem o recorte quadrado: a imagem aparece inteira e as coordenadas valem para ela, como na página do produto.
-            <img ref={imagem} src={src} alt={`Foto para marcar os pontos: ${foto.alt}`} onClick={criar} className="block h-auto w-full cursor-crosshair select-none mix-blend-multiply" draggable={false} />
+          {quebrada ? (
+            // Foto recém-publicada que o site ainda não gerou: sem ela não dá para tocar nem arrastar, mas os campos de posição seguem valendo.
+            <p role="status" className="p-4 text-center text-sm text-cinza">
+              A foto ainda está sendo preparada pelo site, o que leva alguns minutos depois de publicar. Até ela aparecer, ajuste os pontos pelos campos de posição.
+            </p>
+          ) : (
+            src && (
+              // Sem o recorte quadrado: a imagem aparece inteira e as coordenadas valem para ela, como na página do produto.
+              <img ref={imagem} src={src} alt={`Foto para marcar os pontos: ${foto.alt}`} onClick={criar} onError={aoFalhar} className="block h-auto w-full cursor-crosshair select-none mix-blend-multiply" draggable={false} />
+            )
           )}
-          {pontos.map((ponto, i) => (
+          {!quebrada && pontos.map((ponto, i) => (
             <button
               key={chaves[i]}
               type="button"
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/lib/painel/fotos.test.ts src/componentes/painel/PreVisualizacao.test.tsx src/componentes/painel/EditorDePontos.test.tsx`
Expected: PASS, `Tests  40 passed (40)`.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1183 passed (1183)` em `Test Files  138 passed (138)`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/painel/fotos.ts src/lib/painel/fotos.test.ts src/componentes/painel/useImagemQuebrada.ts src/componentes/painel/FotoDoPainel.tsx src/componentes/painel/PreVisualizacao.tsx src/componentes/painel/PreVisualizacao.test.tsx src/componentes/painel/EditorDePontos.tsx src/componentes/painel/EditorDePontos.test.tsx
git commit -m "fix: HEIC sem tipo leva a mensagem certa, e foto ainda não gerada aparece como \"Processando\" na pré-visualização e nos pontos"
```

---

### Task 10: O foco depois de "Remover"

**Files:**
- Modify: `src/componentes/painel/useChavesEstaveis.ts`
- Modify: `src/componentes/painel/SecaoFicha.tsx`, `src/componentes/painel/SecaoFotos.tsx`, `src/componentes/painel/EditorDePontos.tsx`, `src/componentes/painel/EditorDeEixo.tsx`
- Test: `src/componentes/painel/FocoAoRemover.test.tsx`

**Interfaces:**
- Consumes: `useChavesEstaveis(tamanho)` (fase 5b): `chaves`, `aoAdicionar`, `aoRemover`, `aoMover`.
- Produces:
  - `aoRemover(indice, moverFoco = true)`;
  - `refDoRemover(chave)`: a *ref* do botão "Remover" do item;
  - `refSeVazia`: a *ref* de onde o foco cai quando a lista fica vazia.

**Regras (Minor da 5b; WCAG 2.4.3):**
- Remover um item tira da tela o botão que tinha o foco, e o navegador o jogava para o começo da página. Agora o foco vai para:
  - o "Remover" do item que ocupou o lugar;
  - o "Remover" do anterior, se o removido era o último;
  - com a lista vazia, para o elemento marcado com `refSeVazia`:

    | Lista | Onde o foco cai com a lista vazia |
    |---|---|
    | Ficha técnica | botão "Adicionar item" |
    | Fotos | o campo de escolher fotos |
    | Pontos de anatomia | o resumo "Pontos de anatomia (0/6)", que abre e fecha o editor |
    | Valores de um eixo de texto | o campo "Novo valor do eixo …" |
    | Valores de um eixo de cores | a primeira caixa da paleta |
- **Desmarcar uma cor** (a caixa continua na tela) chama `aoRemover(indice, false)`: o foco fica na caixa.
- Remover um ponto pela tecla Delete, no marcador, leva o foco para o "Remover" do vizinho na lista de pontos, que é o lugar estável da tela.
- O foco é movido num `useEffect`, depois de a lista nova estar na tela.

- [ ] **Step 1: Os testes de foco**

```tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const regiao = (nome: string) => within(screen.getByRole('region', { name: nome }));
const remover = (dentro: ReturnType<typeof regiao>, nome: string) => fireEvent.click(dentro.getByRole('button', { name: nome }));

describe('o foco depois de "Remover" vai para um lugar que faz sentido, e não para o começo da página', () => {
  it('ficha técnica: o "Remover" do item que ocupou o lugar; do último, o do anterior; com a lista vazia, "Adicionar item"', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const ficha = regiao('Ficha técnica');
    remover(ficha, 'Remover o item 1 da ficha');
    expect(ficha.getByRole('button', { name: 'Remover o item 1 da ficha' })).toHaveFocus();
    remover(ficha, 'Remover o item 2 da ficha');
    expect(ficha.getByRole('button', { name: 'Remover o item 1 da ficha' })).toHaveFocus();
    remover(ficha, 'Remover o item 1 da ficha');
    expect(ficha.getByRole('button', { name: 'Adicionar item' })).toHaveFocus();
  });

  it('valores do eixo principal: o "Remover" do vizinho; com o eixo vazio, o campo do valor novo', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const principal = regiao('2. Eixo principal (as linhas da tabela)');
    remover(principal, 'Remover o valor 2 do eixo principal');
    expect(principal.getByRole('button', { name: 'Remover o valor 2 do eixo principal' })).toHaveFocus();
    remover(principal, 'Remover o valor 2 do eixo principal');
    expect(principal.getByRole('button', { name: 'Remover o valor 1 do eixo principal' })).toHaveFocus();
    remover(principal, 'Remover o valor 1 do eixo principal');
    expect(principal.getByLabelText('Novo valor do eixo principal')).toHaveFocus();
  });

  it('valores do eixo de cores: com o eixo vazio, a primeira caixa da paleta (não há campo de valor novo)', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const secundario = regiao('3. Eixo secundário (as colunas da tabela)');
    remover(secundario, 'Remover o valor 1 do eixo secundário');
    expect(secundario.getByRole('button', { name: 'Remover o valor 1 do eixo secundário' })).toHaveFocus();
    remover(secundario, 'Remover o valor 1 do eixo secundário');
    expect(secundario.getByRole('checkbox', { name: 'Preto' })).toHaveFocus();
  });

  it('desmarcar uma cor do eixo secundário não tira o foco da caixa que a pessoa acabou de usar', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const secundario = regiao('3. Eixo secundário (as colunas da tabela)');
    const preto = secundario.getByRole('checkbox', { name: 'Preto' });
    preto.focus();
    fireEvent.click(preto);
    expect(preto).not.toBeChecked();
    expect(preto).toHaveFocus();
  });

  it('fotos: com a lista vazia, o botão de escolher fotos', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const fotos = regiao('Fotos');
    remover(fotos, 'Remover a foto 1');
    expect(fotos.getByLabelText('Escolher fotos')).toHaveFocus();
  });

  it('pontos de anatomia: sem pontos, o resumo "Pontos de anatomia (0/6)", que abre e fecha o editor', async () => {
    busca = 'id=cinto-teste';
    await renderizarNoPainel(<EditorDeProduto />);
    const fotos = regiao('Fotos');
    remover(fotos, 'Remover o ponto A');
    expect(fotos.getByText('Pontos de anatomia (0/6)')).toHaveFocus();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/componentes/painel/FocoAoRemover.test.tsx`
Expected: FAIL, `Tests  5 failed | 1 passed (6)`: o foco não vai para lugar nenhum nos 5 casos de remoção; o da caixa de cor já passava (ele fica como guarda).

- [ ] **Step 3: O gancho**

Substitua o arquivo inteiro:
```ts
'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Chaves de React que acompanham os itens de uma lista editável quando eles sobem, descem, entram e saem. Com o índice
 * como chave, o foco ficaria no mesmo lugar enquanto o item muda de posição; com estas, ele vai junto com o item.
 *
 * Remover um item tira da tela o botão que tinha o foco, e o navegador o jogaria para o começo da página. Por isso, depois
 * de "Remover", o foco vai para o "Remover" do item que ocupou o lugar (ou do anterior, se era o último) e, com a lista
 * vazia, para o elemento marcado com `refSeVazia` (o botão ou o campo de adicionar).
 */
export function useChavesEstaveis(tamanho: number) {
  const contador = useRef(0);
  const nova = () => `k${(contador.current += 1)}`;
  const [guardadas, setGuardadas] = useState<string[]>(() => Array.from({ length: tamanho }, nova));
  const removedores = useRef(new Map<string, HTMLElement>());
  const seVazia = useRef<HTMLElement | null>(null);
  /** A chave do item que recebe o foco depois de uma remoção; `null` quando a lista ficou vazia; `undefined` sem nada pendente. */
  const [focarDepois, setFocarDepois] = useState<string | null | undefined>(undefined);

  let chaves = guardadas;
  if (guardadas.length !== tamanho) {
    // A lista mudou por fora (um conflito resolvido, outro produto aberto): recomeça.
    chaves = Array.from({ length: tamanho }, nova);
    setGuardadas(chaves);
  }

  useEffect(() => {
    if (focarDepois === undefined) return;
    (focarDepois === null ? seVazia.current : removedores.current.get(focarDepois))?.focus();
    setFocarDepois(undefined);
  }, [focarDepois]);

  return {
    chaves,
    aoAdicionar: () => setGuardadas([...chaves, nova()]),
    /** Tira a chave do item. `moverFoco: false` quando quem removeu continua na tela (desmarcar a caixa de uma cor). */
    aoRemover: (indice: number, moverFoco = true) => {
      setGuardadas(chaves.filter((_, i) => i !== indice));
      if (moverFoco) setFocarDepois(chaves[indice + 1] ?? chaves[indice - 1] ?? null);
    },
    aoMover: (indice: number, direcao: -1 | 1) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= chaves.length) return;
      const trocadas = [...chaves];
      [trocadas[indice], trocadas[destino]] = [trocadas[destino], trocadas[indice]];
      setGuardadas(trocadas);
    },
    /** Liga o botão "Remover" do item desta chave: é para ele que o foco vai quando um vizinho sai. */
    refDoRemover: (chave: string) => (elemento: HTMLElement | null) => {
      if (elemento) removedores.current.set(chave, elemento);
      else removedores.current.delete(chave);
    },
    /** Onde o foco cai quando a lista fica vazia. */
    refSeVazia: (elemento: HTMLElement | null) => {
      seVazia.current = elemento;
    },
  };
}
```

- [ ] **Step 4: As quatro listas**

```diff
--- a/src/componentes/painel/SecaoFicha.tsx
+++ b/src/componentes/painel/SecaoFicha.tsx
@@ -11,7 +11,7 @@ import { useChavesEstaveis } from './useChavesEstaveis';
 
 /** Seção "Ficha técnica" (spec §9.3): pares rótulo/valor que se adicionam, removem e reordenam. */
 export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
-  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(produto.ficha.length);
+  const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(produto.ficha.length);
   const limiteDoValor = usaPaginaInteira(produto) ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;
 
   return (
@@ -68,6 +68,7 @@ export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
               />
               <button
                 type="button"
+                ref={refDoRemover(chaves[i])}
                 aria-label={`Remover o item ${i + 1} da ficha`}
                 onClick={() => {
                   alterar((p) => ({ ...p, ficha: semItem(p.ficha, i) }));
@@ -87,6 +88,7 @@ export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
           alterar((p) => ({ ...p, ficha: [...p.ficha, { rotulo: '', valor: '' }] }));
           aoAdicionar();
         }}
+        ref={refSeVazia}
         className={`${BOTAO_SECUNDARIO} mt-4`}
       >
         Adicionar item
```

```diff
--- a/src/componentes/painel/SecaoFotos.tsx
+++ b/src/componentes/painel/SecaoFotos.tsx
@@ -23,7 +23,7 @@ const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercas
 export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: Props) {
   const central = useCentral();
   const novas = usePainel().rascunho?.fotos ?? {};
-  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(produto.fotos.length);
+  const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(produto.fotos.length);
   const [tarefas, setTarefas] = useState<Tarefa[]>([]);
   const [arrastando, setArrastando] = useState(false);
   const contador = useRef(0);
@@ -116,6 +116,7 @@ export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: P
               />
               <button
                 type="button"
+                ref={refDoRemover(chaves[i])}
                 aria-label={`Remover a foto ${i + 1}`}
                 onClick={() => {
                   alterar((p) => ({ ...p, fotos: semItem(p.fotos, i) }));
@@ -143,7 +144,7 @@ export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: P
         <div className="flex flex-wrap gap-2">
           <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
             Escolher fotos
-            <input type="file" accept="image/*" multiple onChange={aoEscolher} className="sr-only" />
+            <input ref={refSeVazia} type="file" accept="image/*" multiple onChange={aoEscolher} className="sr-only" />
           </label>
           <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
             Tirar foto
```

```diff
--- a/src/componentes/painel/EditorDePontos.tsx
+++ b/src/componentes/painel/EditorDePontos.tsx
@@ -35,7 +35,7 @@ export function EditorDePontos({ foto, mudar }: Props) {
   const pontos = foto.pontos;
   const imagem = useRef<HTMLImageElement>(null);
   const arrastando = useRef<number | null>(null);
-  const { chaves, aoAdicionar, aoRemover } = useChavesEstaveis(pontos.length);
+  const { chaves, aoAdicionar, aoRemover, refDoRemover, refSeVazia } = useChavesEstaveis(pontos.length);
   const [ativo, setAtivo] = useState<number | null>(null);
   const [focarUltimo, setFocarUltimo] = useState(false);
   const cheio = pontos.length >= LIMITE_DE_PONTOS;
@@ -88,7 +88,7 @@ export function EditorDePontos({ foto, mudar }: Props) {
 
   return (
     <details className="mt-3 border border-borda bg-white">
-      <summary className="flex min-h-11 cursor-pointer items-center px-3 font-mono text-xs uppercase text-marinho">
+      <summary ref={refSeVazia} className="flex min-h-11 cursor-pointer items-center px-3 font-mono text-xs uppercase text-marinho">
         Pontos de anatomia ({pontos.length}/{LIMITE_DE_PONTOS})
       </summary>
       <div className="grid gap-3 p-3">
@@ -173,7 +173,7 @@ export function EditorDePontos({ foto, mudar }: Props) {
                     className={`${CAMPO} font-mono`}
                   />
                 </div>
-                <button type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} px-3`}>
+                <button ref={refDoRemover(chaves[i])} type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} px-3`}>
                   Remover
                 </button>
               </li>
```

```diff
--- a/src/componentes/painel/EditorDeEixo.tsx
+++ b/src/componentes/painel/EditorDeEixo.tsx
@@ -36,7 +36,7 @@ const TITULO: Record<NomeDoEixo, string> = { principal: 'principal', secundario:
 export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
   const titulo = TITULO[nome];
   const comMedidaERef = nome === 'principal';
-  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(eixo.valores.length);
+  const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(eixo.valores.length);
   const [novo, setNovo] = useState('');
   const [lista, setLista] = useState('');
   const [tipoPendente, setTipoPendente] = useState<TipoDoEixo | null>(null);
@@ -86,18 +86,21 @@ export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
         <fieldset>
           <legend className={ROTULO}>Cores do eixo {titulo} (da paleta)</legend>
           <ul className="mt-1 grid gap-1 sm:grid-cols-2">
-            {cores.map((cor) => {
+            {cores.map((cor, posicao) => {
               const indice = eixo.valores.findIndex((v) => v.id === cor.id);
               return (
                 <li key={cor.id}>
                   <label className="flex min-h-11 items-center gap-3 text-sm">
                     <input
+                      // No eixo de cores não há campo de valor novo: com a lista vazia, o foco vai para a primeira caixa.
+                      ref={posicao === 0 ? refSeVazia : undefined}
                       type="checkbox"
                       checked={indice >= 0}
                       onChange={() => {
                         const marcada = indice >= 0;
                         mudar((g) => alternarCor(g, nome, cor.id));
-                        if (marcada) aoRemover(indice);
+                        // A caixa continua na tela: o foco fica nela.
+                        if (marcada) aoRemover(indice, false);
                         else aoAdicionar();
                       }}
                       className="size-5 accent-marinho"
@@ -177,6 +180,7 @@ export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
                   />
                   <button
                     type="button"
+                    ref={refDoRemover(chave)}
                     aria-label={`Remover o valor ${i + 1} do eixo ${titulo}`}
                     onClick={() => {
                       mudar((g) => removerValor(g, nome, i));
@@ -200,7 +204,7 @@ export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
               <label htmlFor={`eixo-${nome}-novo`} className={ROTULO}>
                 Novo valor do eixo {titulo}
               </label>
-              <input id={`eixo-${nome}-novo`} value={novo} onChange={(e) => setNovo(e.target.value)} className={CAMPO} />
+              <input ref={refSeVazia} id={`eixo-${nome}-novo`} value={novo} onChange={(e) => setNovo(e.target.value)} className={CAMPO} />
             </div>
             <button type="submit" className={BOTAO_SECUNDARIO}>
               Adicionar valor
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/componentes/painel`
Expected: PASS, `Tests  206 passed (206)` nos 19 arquivos de componentes do painel.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1189 passed (1189)` em `Test Files  139 passed (139)`.

- [ ] **Step 7: Commit**

```bash
git add src/componentes/painel/useChavesEstaveis.ts src/componentes/painel/SecaoFicha.tsx src/componentes/painel/SecaoFotos.tsx src/componentes/painel/EditorDePontos.tsx src/componentes/painel/EditorDeEixo.tsx src/componentes/painel/FocoAoRemover.test.tsx
git commit -m "fix: depois de \"Remover\", o foco vai para o vizinho ou para o botão de adicionar, e não para o começo da página"
```

---

### Task 11: Trocar a linha ou a categoria leva o produto para o fim da nova

**Files:**
- Modify: `src/lib/painel/produtos.ts` (`mudarDeCategoria`)
- Test: `src/lib/painel/produtos.test.ts`
- Modify: `src/componentes/painel/SecaoBasico.tsx`
- Test: `src/componentes/painel/EditorDeProduto.test.tsx`

**Interfaces:**
- Consumes: `proximaOrdem(conteudo, categoria)` (interna de `produtos.ts`, a mesma do produto novo e da cópia).
- Produces: `mudarDeCategoria(conteudo, produto, linha, categoria): Produto`.

**Regras (Minor da 5b):**
- A `ordem` de um produto vale dentro da categoria. Trocar de categoria mantinha a de antes e deixava o produto empatado ou no meio da nova. Agora ele vai para o fim: a maior `ordem` da categoria nova (inativos incluídos) mais 10, ou 10 numa categoria vazia.
- Escolher a mesma categoria não muda nada, nem a `ordem` (devolve o mesmo objeto).
- Trocar a **linha** leva para a primeira categoria da linha nova, como antes, e também para o fim dela.
- O valor do `select` é lido fora da função que o `alterar` recebe: a função pode rodar depois do evento.

- [ ] **Step 1: Os testes**

`src/lib/painel/produtos.test.ts`:
```diff
--- a/src/lib/painel/produtos.test.ts
+++ b/src/lib/painel/produtos.test.ts
@@ -2,7 +2,7 @@ import { describe, expect, it } from 'vitest';
 import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
 import type { Conteudo } from '../conteudo/esquemas';
 import { esquemaProduto } from '../conteudo/esquemas';
-import { agruparProdutos, duplicarProduto, efeitoDaExclusao, idParaProduto, moverProduto, novoProduto, produtosDaCategoria } from './produtos';
+import { agruparProdutos, duplicarProduto, efeitoDaExclusao, idParaProduto, moverProduto, mudarDeCategoria, novoProduto, produtosDaCategoria } from './produtos';
 
 /** Três coleiras na categoria "coleiras", com ordens 10, 20 e 30. */
 function conteudoComColeiras(ordens = [10, 20, 30]): Conteudo {
@@ -97,6 +97,26 @@ describe('moverProduto', () => {
   });
 });
 
+describe('mudarDeCategoria', () => {
+  const coleira = (c: Conteudo) => c.produtos.find((p) => p.id === 'coleira-teste')!;
+
+  it('vai para o fim da categoria nova: a ordem de antes era da outra categoria e o deixaria empatado ou no meio', () => {
+    const c = conteudoExemplo();
+    expect(mudarDeCategoria(c, coleira(c), 'profissional', 'bainhas')).toEqual({ ...coleira(c), linha: 'profissional', categoria: 'bainhas', ordem: 20 });
+  });
+
+  it('numa categoria sem produtos, começa em 10', () => {
+    const c = conteudoExemplo();
+    c.categorias.push({ id: 'guias', linha: 'pet', nome: 'Guias', ordem: 2 });
+    expect(mudarDeCategoria(c, coleira(c), 'pet', 'guias')).toMatchObject({ categoria: 'guias', ordem: 10 });
+  });
+
+  it('escolher a mesma categoria não muda nada, nem a ordem', () => {
+    const c = conteudoExemplo();
+    expect(mudarDeCategoria(c, coleira(c), 'pet', 'coleiras')).toBe(coleira(c));
+  });
+});
+
 describe('agruparProdutos', () => {
   const c = conteudoComColeiras();
   c.produtos[0].revisar = [];
```

`src/componentes/painel/EditorDeProduto.test.tsx`:
```diff
--- a/src/componentes/painel/EditorDeProduto.test.tsx
+++ b/src/componentes/painel/EditorDeProduto.test.tsx
@@ -64,6 +64,14 @@ describe('EditorDeProduto', () => {
       expect(produtoAtual(central).categoria).toBe('bainhas');
     });
 
+    it('trocar a linha ou a categoria manda o produto para o fim da categoria nova (não fica empatado com quem já estava lá)', async () => {
+      const { central } = await renderizarNoPainel(<EditorDeProduto />);
+      escrever('Linha', 'profissional');
+      expect(produtoAtual(central)).toMatchObject({ categoria: 'cintos-carpinteiro', ordem: 20 });
+      escrever('Categoria', 'bainhas');
+      expect(produtoAtual(central)).toMatchObject({ categoria: 'bainhas', ordem: 20 });
+    });
+
     it('a linha "em breve", sem categorias, não é oferecida', async () => {
       await renderizarNoPainel(<EditorDeProduto />);
       expect(within(screen.getByLabelText('Linha')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Linha Profissional', 'Linha Pet']);
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/produtos.test.ts src/componentes/painel/EditorDeProduto.test.tsx`
Expected: FAIL, `Tests  4 failed | 38 passed (42)` em `Test Files  2 failed (2)`: os 3 de `mudarDeCategoria` (`mudarDeCategoria is not a function`) e o do editor (a `ordem` continua 10).

- [ ] **Step 3: `mudarDeCategoria`**

```diff
--- a/src/lib/painel/produtos.ts
+++ b/src/lib/painel/produtos.ts
@@ -45,6 +45,15 @@ export function duplicarProduto(conteudo: Conteudo, original: Produto): Produto
   return { ...JSON.parse(JSON.stringify(original)), id: idParaProduto(nome, conteudo), nome, ordem: proximaOrdem(conteudo, original.categoria), ativo: false };
 }
 
+/**
+ * O produto troca de categoria (e talvez de linha) e vai para o fim da categoria nova: a `ordem` que ele tinha era a da
+ * categoria antiga e o deixaria empatado ou no meio da nova. Escolher a mesma categoria não muda nada.
+ */
+export function mudarDeCategoria(conteudo: Conteudo, produto: Produto, linha: string, categoria: string): Produto {
+  if (produto.linha === linha && produto.categoria === categoria) return produto;
+  return { ...produto, linha, categoria, ordem: proximaOrdem(conteudo, categoria) };
+}
+
 /** Os produtos de uma categoria na ordem do catálogo (a mesma do site: `ordem`, depois o nome). */
 export function produtosDaCategoria(conteudo: Conteudo, categoria: string): Produto[] {
   return conteudo.produtos.filter((p) => p.categoria === categoria).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
```

- [ ] **Step 4: A seção Básico usa a função**

```diff
--- a/src/componentes/painel/SecaoBasico.tsx
+++ b/src/componentes/painel/SecaoBasico.tsx
@@ -2,6 +2,7 @@
 
 import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
 import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
+import { mudarDeCategoria } from '@/lib/painel/produtos';
 import { CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
 import { Contador } from './Contador';
 
@@ -37,7 +38,7 @@ export function SecaoBasico({ produto, conteudo, alterar }: PropsDaSecao) {
               onChange={(e) => {
                 const linha = e.target.value;
                 const primeira = conteudo.categorias.find((c) => c.linha === linha);
-                alterar((p) => ({ ...p, linha, categoria: primeira?.id ?? p.categoria }));
+                alterar((p) => mudarDeCategoria(conteudo, p, linha, primeira?.id ?? p.categoria));
               }}
               className={CAMPO}
             >
@@ -54,7 +55,15 @@ export function SecaoBasico({ produto, conteudo, alterar }: PropsDaSecao) {
             <label htmlFor="campo-categoria" className={ROTULO}>
               Categoria
             </label>
-            <select id="campo-categoria" value={produto.categoria} onChange={(e) => alterar((p) => ({ ...p, categoria: e.target.value }))} className={CAMPO}>
+            <select
+              id="campo-categoria"
+              value={produto.categoria}
+              onChange={(e) => {
+                const categoria = e.target.value;
+                alterar((p) => mudarDeCategoria(conteudo, p, p.linha, categoria));
+              }}
+              className={CAMPO}
+            >
               {categorias.map((c) => (
                 <option key={c.id} value={c.id}>
                   {c.nome}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/lib/painel/produtos.test.ts src/componentes/painel/EditorDeProduto.test.tsx`
Expected: PASS, `Tests  42 passed (42)`.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1193 passed (1193)` em `Test Files  139 passed (139)`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/painel/produtos.ts src/lib/painel/produtos.test.ts src/componentes/painel/SecaoBasico.tsx src/componentes/painel/EditorDeProduto.test.tsx
git commit -m "fix: trocar a linha ou a categoria leva o produto para o fim da categoria nova"
```

---
### Task 12: "Sair" sem rede avisa, e o rascunho diz a verdade quando o navegador não guarda

**Files:**
- Modify: `src/componentes/painel/MoldeDoPainel.tsx` (`sair`)
- Test: `src/componentes/painel/MoldeDoPainel.test.tsx`
- Modify: `src/componentes/painel/AvisosDoRascunho.tsx` (a contagem)
- Test: `src/componentes/painel/AvisosDoRascunho.test.tsx`

**Interfaces:**
- Consumes: `criarClienteApi().logout()` (fase 5b), `painel.persistente`.
- Produces: nada novo.

**Regras (Minors da 5b):**
- **"Sair" sem resposta:** o cookie da sessão continua no navegador, então a pessoa precisa saber que não saiu.
  - Antes, a rejeição ficava sem tratamento (o Vitest até acusa `Unhandled Rejection` no teste novo, contra o código antigo).
  - Agora aparece, no alto da tela, "Não foi possível sair: confira a internet e tente de novo. Enquanto isso, a sessão continua aberta neste navegador." (`role="alert"`), e o painel não vai para a entrada.
  - Tentar de novo apaga o aviso.
- **Sem armazenamento** (`persistente=false`, a janela anônima ou os dados bloqueados), a contagem dizia "guardada neste navegador", o que não era verdade. Agora diz "O rascunho tem 1 alteração, que se perde se você fechar a página." (no plural, "que se perdem").

- [ ] **Step 1: Os testes**

`src/componentes/painel/MoldeDoPainel.test.tsx`:
```diff
--- a/src/componentes/painel/MoldeDoPainel.test.tsx
+++ b/src/componentes/painel/MoldeDoPainel.test.tsx
@@ -148,6 +148,18 @@ describe('MoldeDoPainel', () => {
     vi.unstubAllGlobals();
   });
 
+  it('"Sair" sem rede avisa que a sessão continua aberta, e não leva para a entrada', async () => {
+    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
+    try {
+      await renderizarNoPainel(tela);
+      fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
+      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível sair: confira a internet e tente de novo. Enquanto isso, a sessão continua aberta neste navegador.');
+      expect(substituir).not.toHaveBeenCalled();
+    } finally {
+      vi.unstubAllGlobals();
+    }
+  });
+
   it('tem o atalho para pular para o conteúdo', async () => {
     await renderizarNoPainel(tela);
     expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#conteudo-do-painel');
```

`src/componentes/painel/AvisosDoRascunho.test.tsx`:
```diff
--- a/src/componentes/painel/AvisosDoRascunho.test.tsx
+++ b/src/componentes/painel/AvisosDoRascunho.test.tsx
@@ -71,6 +71,13 @@ describe('AvisosDoRascunho', () => {
     expect(screen.getByRole('status')).toHaveTextContent('Este navegador não permite guardar o rascunho: ele se perde se você fechar a página.');
   });
 
+  it('sem armazenamento, a contagem não diz "guardada neste navegador" (não está): diz que se perde ao fechar', async () => {
+    const { central } = await renderizarNoPainel(<AvisosDoRascunho />, { armazem: criarArmazemEmMemoria() });
+    act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos[0], nome: 'Outro' })));
+    expect(screen.getByText('O rascunho tem 1 alteração, que se perde se você fechar a página.')).toBeInTheDocument();
+    expect(screen.queryByText(/guardada neste navegador/)).toBeNull();
+  });
+
   it('avisa quando a gravação do rascunho falhou', async () => {
     const armazem = { ...criarArmazemEmMemoria(), persistente: true, gravar: () => Promise.reject(new Error('cota cheia')) };
     const { central } = await renderizarNoPainel(<AvisosDoRascunho />, { armazem });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/componentes/painel/MoldeDoPainel.test.tsx src/componentes/painel/AvisosDoRascunho.test.tsx`
Expected: FAIL, `Tests  2 failed | 26 passed (28)` em `Test Files  2 failed (2)`:
- o do "Sair" sem rede: o `findByRole` não acha o alerta, e o Vitest acusa um `Unhandled Rejection` vindo do `sair` antigo;
- o da contagem sem armazenamento, que ainda diz "guardada neste navegador".

- [ ] **Step 3: O "Sair"**

```diff
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -2,7 +2,7 @@
 
 import Link from 'next/link';
 import { usePathname, useRouter, useSearchParams } from 'next/navigation';
-import { Suspense, useEffect, type ReactNode } from 'react';
+import { Suspense, useEffect, useState, type ReactNode } from 'react';
 import { Logo } from '@/componentes/marca/Logo';
 import { criarClienteApi } from '@/lib/painel/api';
 import { enderecoDeEntrada, ROTA_DE_ENTRADA, TELAS, telaDoCaminho } from '@/lib/painel/navegacao';
@@ -73,13 +73,21 @@ function Estrutura({ children }: { children: ReactNode }) {
   const parametros = useSearchParams().toString();
   const atual = parametros ? `${caminho}?${parametros}` : caminho;
   const tela = telaDoCaminho(caminho);
+  const [falhaAoSair, setFalhaAoSair] = useState(false);
 
   useEffect(() => {
     if (painel.fase === 'sem-sessao') router.replace(enderecoDeEntrada(atual));
   }, [painel.fase, atual, router]);
 
   async function sair() {
-    await criarClienteApi().logout();
+    setFalhaAoSair(false);
+    try {
+      await criarClienteApi().logout();
+    } catch {
+      // Sem resposta, o cookie da sessão continua no navegador: a pessoa precisa saber que não saiu.
+      setFalhaAoSair(true);
+      return;
+    }
     router.replace(ROTA_DE_ENTRADA);
     await central?.iniciar();
   }
@@ -137,6 +145,11 @@ function Estrutura({ children }: { children: ReactNode }) {
           </ul>
         </nav>
         <main id="conteudo-do-painel" className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 md:px-0 md:pb-10 md:pt-6">
+          {falhaAoSair && (
+            <p role="alert" className={`${ERRO} mb-3`}>
+              Não foi possível sair: confira a internet e tente de novo. Enquanto isso, a sessão continua aberta neste navegador.
+            </p>
+          )}
           {painel.fase === 'pronto' || painel.fase === 'conteudo-invalido' ? <AvisosDoRascunho /> : null}
           {conteudo}
         </main>
```

- [ ] **Step 4: A contagem do rascunho**

```diff
--- a/src/componentes/painel/AvisosDoRascunho.tsx
+++ b/src/componentes/painel/AvisosDoRascunho.tsx
@@ -18,7 +18,10 @@ export function AvisosDoRascunho() {
       {painel.alteracoes > 0 && (
         <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-marinho bg-white px-4 py-3 text-sm">
           <p>
-            O rascunho tem {painel.alteracoes} {plural(painel.alteracoes, 'alteração', 'alterações')}, guardada{painel.alteracoes === 1 ? '' : 's'} neste navegador.
+            O rascunho tem {painel.alteracoes} {plural(painel.alteracoes, 'alteração', 'alterações')},{' '}
+            {painel.persistente
+              ? `guardada${painel.alteracoes === 1 ? '' : 's'} neste navegador.`
+              : `que se ${painel.alteracoes === 1 ? 'perde' : 'perdem'} se você fechar a página.`}
           </p>
           <button type="button" onClick={() => setDescartando(true)} className={BOTAO_SECUNDARIO}>
             Descartar rascunho
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/componentes/painel/MoldeDoPainel.test.tsx src/componentes/painel/AvisosDoRascunho.test.tsx`
Expected: PASS, `Tests  28 passed (28)`, sem `Unhandled Rejection`.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1195 passed (1195)` em `Test Files  139 passed (139)`.

- [ ] **Step 7: Commit**

```bash
git add src/componentes/painel/MoldeDoPainel.tsx src/componentes/painel/MoldeDoPainel.test.tsx src/componentes/painel/AvisosDoRascunho.tsx src/componentes/painel/AvisosDoRascunho.test.tsx
git commit -m "fix: \"Sair\" sem rede avisa que a sessão continua, e o rascunho não diz \"guardado\" quando o navegador não guarda"
```

---

### Task 13: Os testes que faltavam: pontos x/y e a paridade entre painel e build

**Files:**
- Modify: `src/lib/painel/validar.ts` (`descreverCaminho`)
- Test: `src/lib/painel/validar.test.ts`, `src/lib/painel/base.test.ts`, `src/componentes/painel/EditorDePontos.test.tsx`

**Interfaces:**
- Consumes: `validarTrabalho` (fase 5b), `lerBase` (fase 5b) e `lerConteudo` (fase 1); `conteudoExemplo`, `estadoDeConteudo`, `criarDiretorioTemporario` e `escreverConteudoComFotos` (ajudantes de teste).
- Produces: nada novo.

**Regras (Minors da 5b):**
- **Pontos de anatomia na validação do painel:** x e y fora de 0 a 100, e mais de 6 pontos numa foto. As mensagens vêm do zod em português, como as outras.
  - O caminho dizia "Fotos, foto 1, pontos, ponto 1, x": o "pontos" era repetido.
  - Agora "pontos" só aparece quando o problema é da lista inteira ("Fotos, foto 1, pontos: No máximo 6 pontos por foto"); antes de "ponto 2", sai.
- **Paridade:** o painel valida o catálogo publicado com o `lerBase`, sobre o que a API entrega; o build valida com o `lerConteudo`, sobre o disco. São dois caminhos para as mesmas regras.
  - O teste novo monta o mesmo conteúdo dos dois jeitos e exige os mesmos problemas, em 8 casos: tudo certo, categoria de outra linha, cor fora da paleta, destaque inativo, resumo longo, ponto fora da foto, referência repetida (aviso) e foto citada que não existe.
  - **Mutação de sanidade:** tirar do `lerBase` a chamada a `validarConteudo` faz 8 testes falharem (Step 5).
- **O teste "o conteúdo real do projeto passa, só com avisos"** passa a ler a cópia fixa: ele exige pelo menos um aviso, e o `content/` de hoje pode ficar sem nenhum quando a loja resolver os "a revisar" pelo painel. O teste do escopo de escrita (`caminhos.test.ts`) continua lendo o `content/` real: ele vale para qualquer conteúdo que o painel publique.
- O teste do editor de pontos que cita a mensagem do ponto sem legenda acompanha o texto novo.

- [ ] **Step 1: Os testes**

`src/lib/painel/validar.test.ts`:
```diff
--- a/src/lib/painel/validar.test.ts
+++ b/src/lib/painel/validar.test.ts
@@ -52,6 +52,20 @@ describe('validarTrabalho', () => {
     expect(erros(editar({ grade })).every((p) => p.href === '/admin/produto?id=coleira-teste#campo-grade')).toBe(true);
   });
 
+  it('pontos de anatomia: x e y fora de 0 a 100, e mais de 6 pontos numa foto', () => {
+    const comPontos = (pontos: Produto['fotos'][number]['pontos']) => editar({ fotos: [{ ...coleira.fotos[0], pontos }] });
+    const href = '/admin/produto?id=coleira-teste#campo-fotos';
+    expect(erros(comPontos([{ x: 101, y: 50, texto: 'Fivela' }]))).toEqual([
+      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, ponto 1, x: Demasiado grande: esperava que o número fosse <= 100', href },
+    ]);
+    expect(erros(comPontos([{ x: 50, y: -1, texto: 'Fivela' }]))).toEqual([
+      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, ponto 1, y: Demasiado pequeno: esperava que o número fosse >= 0', href },
+    ]);
+    const sete = Array.from({ length: 7 }, (_, i) => ({ x: i * 10, y: 50, texto: `Ponto ${i + 1}` }));
+    expect(erros(comPontos(sete))).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Fotos, foto 1, pontos: No máximo 6 pontos por foto', href }]);
+    expect(erros(comPontos(sete.slice(0, 6)))).toEqual([]);
+  });
+
   it('foto citada que não existe é erro, a menos que os bytes estejam no rascunho', () => {
     const nova = { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] };
     const semBytes = editar({ fotos: [...coleira.fotos, nova] });
```

`src/lib/painel/base.test.ts`:
```diff
--- a/src/lib/painel/base.test.ts
+++ b/src/lib/painel/base.test.ts
@@ -2,7 +2,10 @@ import fs from 'node:fs';
 import path from 'node:path';
 import { describe, expect, it } from 'vitest';
 import type { EstadoApi } from '../api/tipos';
+import { lerConteudo } from '../conteudo/carregar';
+import type { Conteudo } from '../conteudo/esquemas';
 import { conteudoExemplo } from '../conteudo/exemplo';
+import { criarDiretorioTemporario, escreverConteudoComFotos } from '../conteudo/teste-disco';
 import { lerBase } from './base';
 import { estadoDeConteudo } from './teste-painel';
 
@@ -24,8 +27,9 @@ describe('lerBase', () => {
     expect(base?.arquivos['content/config.json']).toMatch(/^[0-9a-f]{40}$/);
   });
 
-  it('o conteúdo real do projeto passa, só com avisos ("a revisar", referências repetidas)', () => {
-    const dir = path.join(process.cwd(), 'content');
+  it('o conteúdo inicial (a cópia fixa da importação) passa, só com avisos ("a revisar", referências repetidas)', () => {
+    // A cópia fixa, e não o content/ de hoje: quando a loja resolver os "a revisar" pelo painel, o content/ pode ficar sem aviso nenhum.
+    const dir = path.join(process.cwd(), 'scripts/fixtures/conteudo-inicial');
     const json = (...partes: string[]) => JSON.parse(fs.readFileSync(path.join(dir, ...partes), 'utf8'));
     const nomes = fs.readdirSync(path.join(dir, 'produtos')).filter((f) => f.endsWith('.json')).sort();
     const arquivos: Record<string, string> = {};
@@ -101,3 +105,32 @@ describe('lerBase', () => {
     expect(problemas).toEqual([{ nivel: 'aviso', caminho: 'produtos/bainha-teste.json', mensagem: 'A revisar: cores' }]);
   });
 });
+
+describe('lerBase × lerConteudo: o painel julga o catálogo publicado como o build julga', () => {
+  type Estrago = { mudar?: (c: Conteudo) => void; semFoto?: string };
+  const coleira = (c: Conteudo) => c.produtos.find((p) => p.id === 'coleira-teste')!;
+  const CASOS: [string, Estrago][] = [
+    ['tudo certo', {}],
+    ['categoria de outra linha', { mudar: (c) => void (coleira(c).categoria = 'bainhas') }],
+    ['cor fora da paleta no eixo secundário', { mudar: (c) => void coleira(c).grade.secundario!.valores.push({ id: 'roxo' }) }],
+    ['produto em destaque inativo', { mudar: (c) => void (c.produtos.find((p) => p.id === c.config.catalogo.destaqueInicio)!.ativo = false) }],
+    ['resumo com 181 caracteres', { mudar: (c) => void (coleira(c).resumo = 'a'.repeat(181)) }],
+    ['ponto de anatomia fora da foto', { mudar: (c) => void (coleira(c).fotos[0].pontos = [{ x: 101, y: 50, texto: 'Fivela' }]) }],
+    ['referência repetida entre produtos (aviso)', { mudar: (c) => void (coleira(c).ref = c.produtos.find((p) => p.id === 'cinto-teste')!.ref) }],
+    ['foto citada que não existe', { semFoto: 'coleira-teste-0a1b2c3d.jpg' }],
+  ];
+  const ordenados = (problemas: { nivel: string; caminho: string; mensagem: string }[]) => problemas.map((p) => `${p.nivel} | ${p.caminho} | ${p.mensagem}`).sort();
+
+  it.each(CASOS)('%s', (_caso, { mudar, semFoto }) => {
+    const conteudo = conteudoExemplo();
+    mudar?.(conteudo);
+    // O build lê do disco...
+    const dir = criarDiretorioTemporario('paridade-');
+    escreverConteudoComFotos(dir, conteudo);
+    if (semFoto) fs.rmSync(path.join(dir, 'fotos', semFoto));
+    // ...e o painel lê o que a API entrega.
+    const estado = estadoDeConteudo(conteudo, SHA);
+    if (semFoto) delete estado.arquivos[`content/fotos/${semFoto}`];
+    expect(ordenados(lerBase(estado).problemas)).toEqual(ordenados(lerConteudo(dir).problemas));
+  });
+});
```

`src/componentes/painel/EditorDePontos.test.tsx`:
```diff
--- a/src/componentes/painel/EditorDePontos.test.tsx
+++ b/src/componentes/painel/EditorDePontos.test.tsx
@@ -131,6 +131,6 @@ describe('EditorDePontos (spec §9.4)', () => {
     tocar(110, 70);
     expect(screen.getByRole('button', { name: 'Ponto A: sem legenda, em 50% × 50%' })).toBeInTheDocument();
     const { validarTrabalho } = await import('@/lib/painel/validar');
-    expect(validarTrabalho(central.obter().base!, central.obter().rascunho!).map((p) => p.mensagem)).toContain('Fotos, foto 1, pontos, ponto 1, legenda: Campo obrigatório');
+    expect(validarTrabalho(central.obter().base!, central.obter().rascunho!).map((p) => p.mensagem)).toContain('Fotos, foto 1, ponto 1, legenda: Campo obrigatório');
   });
 });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/validar.test.ts src/lib/painel/base.test.ts src/componentes/painel/EditorDePontos.test.tsx`
Expected: FAIL, `Tests  2 failed | 43 passed (45)` em `Test Files  2 failed | 1 passed (3)`: "pontos de anatomia: x e y fora de 0 a 100…" e "um ponto sem legenda é lembrado…" recebem "Fotos, foto 1, pontos, ponto 1, …". Os 8 casos de paridade e o do conteúdo inicial já passam: eles registram o que já funciona, e o Step 5 mostra que pegariam uma divergência.

- [ ] **Step 3: "ponto 2", não "pontos, ponto 2"**

```diff
--- a/src/lib/painel/validar.ts
+++ b/src/lib/painel/validar.ts
@@ -37,7 +37,7 @@ const ROTULO_CAMPO: Record<string, string> = {
   arquivo: 'arquivo',
 };
 
-/** "ficha.0.valor" → "Ficha técnica, item 1, valor". */
+/** "ficha.0.valor" → "Ficha técnica, item 1, valor"; "fotos.0.pontos.1.x" → "Fotos, foto 1, ponto 2, x". */
 function descreverCaminho(caminho: readonly PropertyKey[]): string {
   const partes: string[] = [];
   caminho.forEach((parte, i) => {
@@ -45,7 +45,8 @@ function descreverCaminho(caminho: readonly PropertyKey[]): string {
       const anterior = caminho[i - 1];
       const nome = anterior === 'valores' ? 'valor' : anterior === 'ficha' ? 'item' : anterior === 'fotos' ? 'foto' : anterior === 'pontos' ? 'ponto' : 'item';
       partes.push(`${nome} ${parte + 1}`);
-    } else if (parte !== 'valores') {
+    } else if (parte !== 'valores' && !(parte === 'pontos' && typeof caminho[i + 1] === 'number')) {
+      // "pontos" só aparece quando o problema é da lista inteira ("No máximo 6 pontos"); antes de "ponto 2" seria repetido.
       partes.push(ROTULO_CAMPO[String(parte)] ?? String(parte));
     }
   });
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/painel/validar.test.ts src/lib/painel/base.test.ts src/componentes/painel/EditorDePontos.test.tsx`
Expected: PASS, `Tests  45 passed (45)`.

- [ ] **Step 5: Mutação de sanidade (não fica no commit)**

Run: `cp src/lib/painel/base.ts /tmp/base.ts && sed -i 's/  problemas.push(...validarConteudo(conteudo, fotos));/  void fotos;/' src/lib/painel/base.ts && npx vitest run src/lib/painel/base.test.ts; cp /tmp/base.ts src/lib/painel/base.ts && git diff --stat -- src/lib/painel/base.ts`
Expected: o Vitest falha com 8 testes (o do conteúdo inicial, o "a mesma regra do build…", o dos avisos e 5 casos de paridade: categoria, cor, destaque, referência repetida e foto). O `git diff --stat` final não imprime nada: o arquivo voltou.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1204 passed (1204)` em `Test Files  139 passed (139)`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/painel/validar.ts src/lib/painel/validar.test.ts src/lib/painel/base.test.ts src/componentes/painel/EditorDePontos.test.tsx
git commit -m "test: pontos de anatomia na validação do painel e paridade de regras entre o painel e o build"
```

---

### Task 14: A legenda do ponto de anatomia não some ao lado da pré-visualização

**Files:**
- Modify: `src/componentes/painel/EditorDePontos.tsx` (a lista de pontos)
- Test: `e2e/painel/telas/layout.spec.ts`

**Interfaces:**
- Consumes: nada novo.
- Produces: nada novo; só classes do Tailwind.

**Regras (achado nas capturas do guia):**
- No computador, o editor de produto divide a tela com a pré-visualização. O editor de pontos fica numa coluna de uns 330 px.
- A linha de cada ponto (marcador, legenda, horizontal, vertical, "Remover") virava 5 colunas a partir do `sm` (640 px de **janela**), e a legenda encolhia para **28 px**, com os rótulos sobrepostos.
- Agora as colunas dependem da largura do **editor**, com *container query* do Tailwind 4:
  - `@container` na lista, e `@md:` (28rem) nas linhas;
  - abaixo disso, a legenda ocupa a linha inteira, horizontal e vertical dividem a de baixo, e "Remover" vai embaixo, inteiro.
- Os campos de medida e REF dos valores da grade também ficam estreitos ali, mas dá para usar: ficam como estão (Notas para a 6b).

- [ ] **Step 1: O teste de ponta a ponta**

```diff
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -93,6 +93,17 @@ test.describe('acessibilidade e celular', () => {
     });
   }
 
+  test('no computador, ao lado da pré-visualização, a legenda do ponto de anatomia tem largura para escrever', async ({ page }) => {
+    await entrarNoPainel(page, '/admin/produto?id=cinto-para-carpinteiro-couro-cromo-e-polipropileno');
+    const foto = page.getByRole('region', { name: 'Fotos' }).getByRole('listitem').first();
+    await foto.getByText(/^Pontos de anatomia/).click();
+    const legenda = foto.getByLabel('Legenda do ponto A');
+    await expect(legenda).toBeVisible();
+    expect((await legenda.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(200);
+    const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
+    expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
+  });
+
   test('no celular, os alvos de toque têm pelo menos 44 px de altura: logo, nome na lista, "← Produtos" e os links dos problemas', async ({ page }) => {
     const altura = async (alvo: Locator) => (await alvo.boundingBox())?.height ?? 0;
     await page.setViewportSize({ width: 390, height: 844 });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run build:teste && npx playwright test e2e/painel/telas/layout.spec.ts --workers=4 -g "legenda do ponto"`
Expected: `1 failed`, com `Expected: >= 200` e `Received: 28`.

- [ ] **Step 3: As colunas pela largura do editor**

```diff
--- a/src/componentes/painel/EditorDePontos.tsx
+++ b/src/componentes/painel/EditorDePontos.tsx
@@ -131,13 +131,15 @@ export function EditorDePontos({ foto, mudar }: Props) {
         </div>
 
         {pontos.length > 0 && (
-          <ul className="grid gap-3">
+          // As colunas da linha dependem da largura do editor (container), não da janela: no computador, ao lado da
+          // pré-visualização, a coluna é estreita e a legenda sumia.
+          <ul className="@container grid gap-3">
             {pontos.map((ponto, i) => (
-              <li key={chaves[i]} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[auto_minmax(0,1fr)_5.5rem_5.5rem_auto] sm:items-end">
-                <span className="hidden sm:flex sm:min-h-11 sm:items-center">
+              <li key={chaves[i]} className="grid grid-cols-2 gap-2 border-t border-borda pt-3 @md:grid-cols-[auto_minmax(0,1fr)_5.5rem_5.5rem_auto] @md:items-end">
+                <span className="hidden @md:flex @md:min-h-11 @md:items-center">
                   <Marcador indice={i} tamanho="pequeno" ativo={ativo === i} />
                 </span>
-                <div>
+                <div className="col-span-2 @md:col-span-1">
                   <label htmlFor={`ponto-${chaves[i]}-texto`} className={ROTULO}>
                     Legenda do ponto {letraPonto(i)}
                   </label>
@@ -173,7 +175,7 @@ export function EditorDePontos({ foto, mudar }: Props) {
                     className={`${CAMPO} font-mono`}
                   />
                 </div>
-                <button ref={refDoRemover(chaves[i])} type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} px-3`}>
+                <button ref={refDoRemover(chaves[i])} type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} col-span-2 px-3 @md:col-span-1`}>
                   Remover
                 </button>
               </li>
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run build:teste && npx playwright test e2e/painel/telas/layout.spec.ts --workers=4`
Expected: `21 passed`.

Run: `npx vitest run src/componentes/painel/EditorDePontos.test.tsx src/componentes/painel/FocoAoRemover.test.tsx`
Expected: PASS (só classes mudaram).

- [ ] **Step 5: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1204 passed (1204)` em `Test Files  139 passed (139)` (esta tarefa só tem teste de ponta a ponta).

- [ ] **Step 6: Commit**

```bash
git add src/componentes/painel/EditorDePontos.tsx e2e/painel/telas/layout.spec.ts
git commit -m "fix: a legenda do ponto de anatomia não some ao lado da pré-visualização (colunas pela largura do editor)"
```

---
### Task 15: O ícone do site

**Files:**
- Create: `scripts/marca/icones.ts`
- Test: `scripts/marca/icones.test.ts`
- Modify: `scripts/gerar-logos.ts`
- Create (gerados pelo `npm run logos`): `src/app/icon.svg`, `src/app/apple-icon.png`, `public/favicon.ico`
- Modify: `.gitattributes` (`*.ico binary`)
- Test: `e2e/seo.spec.ts`

**Interfaces:**
- Consumes: `public/marca/logo.svg` (o logo azul otimizado, fase 1), `sharp`.
- Produces:
  - `svgDoIcone(logo: string): string`;
  - `icoDePng(png: Uint8Array, lado: number): Uint8Array`;
  - os três ícones. O Next publica os de `src/app/` com `<link rel="icon">` e `<link rel="apple-touch-icon">` em todas as páginas.

**Regras (Decisão 7):**
- **O desenho:**
  - o logo oficial azul, centrado num quadrado creme (`#F4F1EA`, o `--color-papel`), com 10% do lado maior de margem e cantos retos;
  - o logo tem 130 × 120: o quadrado fica com 156 e `viewBox="-13 -18 156 156"`;
  - o `fill` e o `stroke` da raiz do logo vão para um grupo, para nada mudar de cor.
- **Os arquivos:**
  - `src/app/icon.svg`: o SVG; o Next o serve em `/icon.svg?<hash>`;
  - `src/app/apple-icon.png`: 180 × 180, para a tela inicial do iPhone (com fundo, para o iOS não pintar de preto);
  - `public/favicon.ico`: um ICO com um PNG de 32 px dentro (o formato aceita PNG desde o Windows Vista). É o `/favicon.ico` que navegadores e buscadores pedem direto, sem olhar o `<link>`. Hoje esse pedido dá 404 e registra erro no console.
  - O ICO tem 22 bytes de cabeçalho: tipo 1, uma imagem, o lado (0 quer dizer 256), 1 plano, 32 bits, o tamanho e a posição do PNG.
- **Os três são gerados pelo `npm run logos`** e entram no repositório, como os logos.
  - Um teste confere que o `icon.svg` do repositório é o do logo atual: se alguém trocar o logo e esquecer o comando, o teste avisa.
  - O SVG tem 52 KB (o logo é detalhado). Ele vai comprimido e é pedido uma vez por visita.
- O `npm run logos` regrava `public/marca/logo.svg` e `logo-clara.svg` iguais aos de hoje (`git status` não os mostra).

- [ ] **Step 1: Os testes**

`scripts/marca/icones.test.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { icoDePng, svgDoIcone } from './icones';

describe('svgDoIcone', () => {
  it('põe o logo num quadrado creme, com margem de 10% do lado maior, guardando o fill da raiz num grupo', () => {
    const logo = '<svg xmlns="http://www.w3.org/2000/svg" width="130" height="120" fill="none" viewBox="0 0 130 120"><path fill="#133163" d="M0 0h1"/></svg>';
    expect(svgDoIcone(logo)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -18 156 156"><rect x="-13" y="-18" width="156" height="156" fill="#F4F1EA"/><g fill="none"><path fill="#133163" d="M0 0h1"/></g></svg>',
    );
  });

  it('recusa o que não é um SVG com viewBox', () => {
    expect(() => svgDoIcone('<svg><path/></svg>')).toThrow('O logo precisa ser um SVG com viewBox');
  });
});

describe('icoDePng', () => {
  it('um ICO com uma imagem: o cabeçalho, a entrada (tamanho, 32 bits, bytes e posição) e o PNG a partir do byte 22', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const ico = icoDePng(png, 32);
    const leitor = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
    expect([...ico.slice(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);
    expect([ico[6], ico[7], ico[8], ico[9]]).toEqual([32, 32, 0, 0]);
    expect([leitor.getUint16(10, true), leitor.getUint16(12, true)]).toEqual([1, 32]);
    expect([leitor.getUint32(14, true), leitor.getUint32(18, true)]).toEqual([7, 22]);
    expect([...ico.slice(22)]).toEqual([...png]);
  });

  it('256 px se escreve 0 no cabeçalho, como o formato manda', () => {
    const ico = icoDePng(new Uint8Array([1]), 256);
    expect([ico[6], ico[7]]).toEqual([0, 0]);
  });
});

describe('os ícones do repositório estão em dia com o logo (npm run logos)', () => {
  it('src/app/icon.svg é o logo de public/marca/logo.svg no quadrado', () => {
    const logo = fs.readFileSync(path.resolve('public/marca/logo.svg'), 'utf8');
    expect(fs.readFileSync(path.resolve('src/app/icon.svg'), 'utf8')).toBe(svgDoIcone(logo));
  });

  it('public/favicon.ico é um ICO com um PNG de 32 px, e src/app/apple-icon.png é um PNG', () => {
    const ico = fs.readFileSync(path.resolve('public/favicon.ico'));
    expect([...ico.subarray(0, 8)]).toEqual([0, 0, 1, 0, 1, 0, 32, 32]);
    expect([...ico.subarray(22, 26)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect([...fs.readFileSync(path.resolve('src/app/apple-icon.png')).subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });
});
```

`e2e/seo.spec.ts`:
```diff
--- a/e2e/seo.spec.ts
+++ b/e2e/seo.spec.ts
@@ -37,6 +37,21 @@ test.describe('SEO e índices', () => {
     expect(xml).not.toContain('pecuaria');
   });
 
+  test('o site tem ícone: as páginas apontam para ele, e /favicon.ico existe para quem pede direto', async ({ page, request }) => {
+    await page.goto('/');
+    const icone = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
+    expect(icone).toMatch(/^\/icon\.svg/);
+    const svg = await request.get(icone!);
+    expect(svg.status()).toBe(200);
+    expect(svg.headers()['content-type']).toBe('image/svg+xml');
+    const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
+    expect(apple).toMatch(/^\/apple-icon\.png/);
+    expect((await request.get(apple!)).headers()['content-type']).toBe('image/png');
+    const ico = await request.get('/favicon.ico');
+    expect(ico.status()).toBe(200);
+    expect(ico.headers()['content-type']).toBe('image/x-icon');
+  });
+
   test('robots.txt libera o site e aponta o sitemap', async ({ request }) => {
     const texto = await (await request.get('/robots.txt')).text();
     expect(texto).toContain('Allow: /');
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run scripts/marca`
Expected: FAIL: `scripts/marca/icones.test.ts` não carrega (`Error: Cannot find module './icones' imported from …`); os 3 de `cores-svg.test.ts` passam (`Test Files  1 failed | 1 passed (2)`).

- [ ] **Step 3: O ícone e o ICO**

```ts
/** O fundo do ícone: o creme (`--color-papel`) da versão clara do logo. Cantos retos, como o resto da marca. */
const FUNDO = '#F4F1EA';
/** Margem em volta do logo, em fração do lado maior: o desenho não encosta na borda da aba do navegador. */
const MARGEM = 0.1;

/**
 * O ícone do site (spec §7.4): o logo oficial centrado num quadrado creme. O `fill` e o `stroke` da raiz do logo vão para
 * um grupo, para os caminhos que dependem deles continuarem iguais.
 */
export function svgDoIcone(logo: string): string {
  const raiz = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(logo);
  const caixa = raiz && /\bviewBox="([-\d.]+)[ ,]+([-\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(raiz[1]);
  if (!raiz || !caixa) throw new Error('O logo precisa ser um SVG com viewBox.');
  const [x, y, largura, altura] = caixa.slice(1).map(Number);
  const lado = Math.round(Math.max(largura, altura) * (1 + 2 * MARGEM));
  const x0 = Math.round(x - (lado - largura) / 2);
  const y0 = Math.round(y - (lado - altura) / 2);
  const herdados = [...raiz[1].matchAll(/\b(fill|stroke)="[^"]*"/g)].map((m) => m[0]).join(' ');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${lado} ${lado}">` +
    `<rect x="${x0}" y="${y0}" width="${lado}" height="${lado}" fill="${FUNDO}"/>` +
    `<g${herdados ? ` ${herdados}` : ''}>${raiz[2]}</g></svg>`
  );
}

/**
 * Um `.ico` com uma imagem PNG dentro (o formato aceita PNG desde o Windows Vista): o cabeçalho de 6 bytes, uma entrada de
 * 16 e os bytes do PNG. É o `/favicon.ico` que navegadores e buscadores pedem direto, sem olhar o `<link rel="icon">`.
 */
export function icoDePng(png: Uint8Array, lado: number): Uint8Array {
  const ico = new Uint8Array(22 + png.length);
  const escritor = new DataView(ico.buffer);
  escritor.setUint16(2, 1, true); // tipo 1: ícone
  escritor.setUint16(4, 1, true); // uma imagem
  ico[6] = lado >= 256 ? 0 : lado; // 0 quer dizer 256
  ico[7] = lado >= 256 ? 0 : lado;
  escritor.setUint16(10, 1, true); // planos
  escritor.setUint16(12, 32, true); // bits por pixel
  escritor.setUint32(14, png.length, true);
  escritor.setUint32(18, 22, true); // onde o PNG começa
  ico.set(png, 22);
  return ico;
}
```

- [ ] **Step 4: O `npm run logos` grava os ícones**

Substitua o arquivo inteiro:
```ts
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from 'svgo';
import { trocarCores } from './marca/cores-svg';
import { icoDePng, svgDoIcone } from './marca/icones';

const original = fs.readFileSync(path.resolve('assets/marca/logo-original.svg'), 'utf8');
const otimizar = (svg: string) => optimize(svg, { multipass: true, floatPrecision: 2 }).data;

const destino = path.resolve('public/marca');
fs.mkdirSync(destino, { recursive: true });

// Versão clara para o cabeçalho marinho: traço creme e preenchimento da fivela marinho.
const azul = otimizar(original);
const clara = otimizar(trocarCores(original, { '#133163': '#F4F1EA', '#FEFEFE': '#133163' }));
fs.writeFileSync(path.join(destino, 'logo.svg'), azul);
fs.writeFileSync(path.join(destino, 'logo-clara.svg'), clara);
console.log(`Logos gerados: logo.svg (${Math.round(azul.length / 1024)} KB) e logo-clara.svg (${Math.round(clara.length / 1024)} KB).`);

// O ícone do site: o logo num quadrado creme. O Next publica src/app/icon.svg e src/app/apple-icon.png com os <link> certos;
// o favicon.ico fica em public/ para quem pede /favicon.ico direto.
const icone = svgDoIcone(azul);
fs.writeFileSync(path.resolve('src/app/icon.svg'), icone);
await sharp(Buffer.from(icone), { density: 300 }).resize(180, 180).png().toFile(path.resolve('src/app/apple-icon.png'));
const png32 = await sharp(Buffer.from(icone), { density: 300 }).resize(32, 32).png().toBuffer();
fs.writeFileSync(path.resolve('public/favicon.ico'), icoDePng(png32, 32));
console.log('Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).');
```

`.gitattributes`:
```diff
--- a/.gitattributes
+++ b/.gitattributes
@@ -5,3 +5,4 @@
 *.pdf binary
 *.woff2 binary
 *.ttf binary
+*.ico binary
```

Run: `npm run logos && git status --short public/marca src/app public/favicon.ico`
Expected: a saída diz `Logos gerados: logo.svg (52 KB) e logo-clara.svg (52 KB).` e `Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).`; o `git status` mostra só `?? public/favicon.ico`, `?? src/app/apple-icon.png` e `?? src/app/icon.svg` (os logos de `public/marca/` saem iguais). Os tamanhos ficam em torno de 1,5 KB (`favicon.ico`), 13 KB (`apple-icon.png`) e 52 KB (`icon.svg`).

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run scripts/marca`
Expected: PASS, `Tests  9 passed (9)`.

- [ ] **Step 6: Olhar os ícones**

Abra `src/app/apple-icon.png` (o visualizador de imagens do agente serve): o logo inteiro, azul, legível, no quadrado creme. Para o de 32 px:

Run: `node -e "const fs=require('fs');fs.writeFileSync('/tmp/favicon-32.png', fs.readFileSync('public/favicon.ico').subarray(22))"`
Expected: `/tmp/favicon-32.png` mostra a palavra "REAL" e o cinto, reconhecíveis em 32 px.

- [ ] **Step 7: O ponta a ponta do ícone**

Run: `npm run build:teste`
Expected: `Generating static pages … (33/33)`, com `○ /apple-icon.png` e `○ /icon.svg` na lista de rotas; `out/` passa a ter `icon.svg`, `apple-icon.png` e `favicon.ico`.

Run: `grep -o '<link rel="icon"[^>]*>' out/index.html`
Expected: `<link rel="icon" href="/icon.svg?icon.<hash>.svg" sizes="any" type="image/svg+xml"/>`.

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done && npx playwright test e2e/seo.spec.ts --workers=4`
Expected: três `000`; `6 passed` e `6 skipped` (o teste novo passa no computador e é pulado no celular, como os outros de SEO). Antes dos ícones, o teste novo falhava porque a página não tinha `link[rel="icon"]`.

- [ ] **Step 8: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1210 passed (1210)` em `Test Files  140 passed (140)`.

- [ ] **Step 9: Commit**

```bash
git add scripts/marca/icones.ts scripts/marca/icones.test.ts scripts/gerar-logos.ts src/app/icon.svg src/app/apple-icon.png public/favicon.ico .gitattributes e2e/seo.spec.ts
git commit -m "feat: ícone do site a partir do logo (icon.svg, apple-icon e favicon.ico)"
```

---

### Task 16: Conferir o site publicado (`npm run conferir`)

**Files:**
- Create: `scripts/conferir/conferir.ts`
- Test: `scripts/conferir/conferir.test.ts`
- Create: `scripts/conferir-site.ts`
- Modify: `package.json` (script `conferir`)

**Interfaces:**
- Consumes: `urlWebp(arquivo, largura)` (`src/lib/imagens/variantes.ts`) e `tamanhoArquivo(bytes)` (`src/lib/texto/tamanho.ts`).
- Produces:
  - `conferirSite(endereco, buscar = fetch): Promise<Conferencia[]>` e `formatarConferencias(lista): string`, com `Conferencia = { item; ok; detalhe }` e o tipo `Buscar`;
  - `npm run conferir -- <url>`, que sai com código 1 se algo falhar. A Tarefa 17 o usa no checklist.

**Regras (Decisões 4 e 8):**
- **Só leitura:** nenhum pedido com senha ou cookie; o único `POST` é o do login **sem `Origin`**, que para antes de olhar a senha e o KV. Nada é gravado.
- **Sem redirecionamento** (`redirect: 'manual'`): cada endereço tem de responder ele mesmo, com 200 ou 404. Um 308 do Pages (de `/x.html` para `/x`, por exemplo) seria um defeito.
- **As 11 conferências:**

  | Conferência | O que pede | O que tem de vir |
  |---|---|---|
  | Página inicial | `GET /` | 200, `X-Content-Type-Options: nosniff` e `Referrer-Policy` |
  | Painel fora dos buscadores | `GET /admin` | 200, `X-Robots-Tag: noindex` e `X-Frame-Options: DENY` |
  | Editor do painel | `GET /admin/produto?id=…` | 200, servido pelo `produto.html`, com `noindex` |
  | Página que não existe | `GET /p/pagina-que-nao-existe` | 404 |
  | Versão no ar | `GET /versao.json` | `commit` com 40 caracteres (o `CF_PAGES_COMMIT_SHA`) e `no-store` |
  | Catálogo | `GET /catalogo.json` | `no-cache` e pelo menos um produto |
  | PDF completo | `HEAD /pdf/catalogo-completo.pdf` | `application/pdf`, até 8 MB (spec §4) e `no-cache` |
  | Fotos | `GET /img/<a primeira foto do catálogo>-400.webp` | `public, max-age=31536000, immutable` |
  | `SITE_URL` | `GET /robots.txt` e `/sitemap.xml` | os dois com o endereço conferido |
  | API (Pages Functions) | `GET /api/estado` | 401 `nao-autenticado` em JSON, `no-store` (um 404 HTML quer dizer Functions fora do ar) |
  | Variáveis do painel | `POST /api/login` sem `Origin` | 403 `origem-invalida`; um 500 `configuracao` lista o que falta |
- **O que não dá para conferir sem senha:** a senha em si, o token do GitHub (`GITHUB_TOKEN`, `GITHUB_REPO`) e a publicação ficam para o checklist (entrar e publicar). O detalhe da última conferência diz isso.
- Cada conferência roda sozinha: uma sem resposta (rede) falha só ela, com `sem resposta (<erro>)`.

- [ ] **Step 1: Os testes, com um site de mentira**

```ts
import { describe, expect, it } from 'vitest';
import { conferirSite, formatarConferencias, type Buscar, type Conferencia } from './conferir';

const BASE = 'https://catalogo.exemplo.dev';
const SHA = '0123456789abcdef0123456789abcdef01234567';
const HTML = { 'content-type': 'text/html; charset=utf-8' };
const JSON_ = { 'content-type': 'application/json; charset=utf-8' };
const PAINEL = { ...HTML, 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' };

type Resposta = { status?: number; cabecalhos?: Record<string, string>; corpo?: string };

/** O site publicado como deve estar: a resposta de cada pedido que a conferência faz. */
function siteCerto(): Record<string, Resposta> {
  return {
    'GET /': { cabecalhos: { ...HTML, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' }, corpo: '<html></html>' },
    'GET /admin': { cabecalhos: PAINEL, corpo: '<html></html>' },
    'GET /admin/produto?id=conferencia': { cabecalhos: PAINEL, corpo: '<html></html>' },
    'GET /p/pagina-que-nao-existe': { status: 404, cabecalhos: HTML, corpo: 'Produto não encontrado' },
    'GET /versao.json': { cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ commit: SHA, geradoEm: '2026-10-05T12:00:00.000Z' }) },
    'GET /catalogo.json': {
      cabecalhos: { ...JSON_, 'cache-control': 'no-cache' },
      corpo: JSON.stringify({ produtos: [{ id: 'coleira', foto: { arquivo: 'coleira-0a1b2c3d.jpg', alt: 'Coleira' } }], pdfs: [] }),
    },
    'HEAD /pdf/catalogo-completo.pdf': { cabecalhos: { 'content-type': 'application/pdf', 'content-length': '1782579', 'cache-control': 'no-cache' } },
    'GET /img/coleira-0a1b2c3d-400.webp': { cabecalhos: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' }, corpo: 'webp' },
    'GET /robots.txt': { cabecalhos: { 'content-type': 'text/plain' }, corpo: `User-Agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n` },
    'GET /sitemap.xml': { cabecalhos: { 'content-type': 'application/xml' }, corpo: `<urlset><url><loc>${BASE}/</loc></url></urlset>` },
    'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
    'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
  };
}

/** Um `fetch` que responde com o site dado, e guarda o que foi pedido. */
function buscarDe(site: Record<string, Resposta>, pedidos: string[] = []): Buscar {
  return async (url, init) => {
    const { pathname, search } = new URL(url);
    const chave = `${init?.method ?? 'GET'} ${pathname}${search}`;
    pedidos.push(`${chave}${init?.redirect === 'manual' ? '' : ' (segue redirecionamentos)'}`);
    const resposta = site[chave];
    if (!resposta) return new Response('Não encontrado', { status: 404, headers: HTML });
    return new Response(init?.method === 'HEAD' ? null : (resposta.corpo ?? ''), { status: resposta.status ?? 200, headers: resposta.cabecalhos });
  };
}

async function conferir(mudar: (site: Record<string, Resposta>) => void = () => {}): Promise<Conferencia[]> {
  const site = siteCerto();
  mudar(site);
  return conferirSite(BASE, buscarDe(site));
}

const falhas = (lista: Conferencia[]) => lista.filter((c) => !c.ok).map((c) => `${c.item}: ${c.detalhe}`);

describe('conferirSite', () => {
  it('um site publicado certo passa em tudo, e o detalhe diz o que foi visto', async () => {
    const lista = await conferir();
    expect(falhas(lista)).toEqual([]);
    expect(lista.map((c) => c.item)).toEqual([
      'Página inicial',
      'Painel fora dos buscadores',
      'Editor do painel (/admin/produto?id=…)',
      'Página que não existe',
      'Versão no ar (versao.json)',
      'Catálogo (catalogo.json)',
      'PDF completo',
      'Fotos guardadas por um ano',
      'SITE_URL no sitemap e no robots.txt',
      'API (Pages Functions)',
      'Variáveis do painel na Cloudflare',
    ]);
    expect(lista.find((c) => c.item === 'Versão no ar (versao.json)')?.detalhe).toBe('commit 0123456 (gerado em 2026-10-05T12:00:00.000Z)');
    expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('1,7 MB (o critério é até 8 MB)');
  });

  it('não segue redirecionamentos: o endereço tem de responder ele mesmo', async () => {
    const pedidos: string[] = [];
    await conferirSite(BASE, buscarDe(siteCerto(), pedidos));
    expect(pedidos.filter((p) => p.endsWith('(segue redirecionamentos)'))).toEqual([]);
  });

  it.each<[string, (site: Record<string, Resposta>) => void, string]>([
    ['sem o X-Robots-Tag no painel', (s) => void (s['GET /admin'].cabecalhos = HTML), 'Painel fora dos buscadores: falta X-Robots-Tag: noindex; falta X-Frame-Options: DENY'],
    ['o editor que cai num redirecionamento', (s) => void (s['GET /admin/produto?id=conferencia'] = { status: 308, cabecalhos: { location: '/admin/produto' } }), 'Editor do painel (/admin/produto?id=…): respondeu 308, esperado 200'],
    ['página inexistente com 200 (sem o 404.html, o Pages trata como aplicação de uma página só)', (s) => void (s['GET /p/pagina-que-nao-existe'].status = 200), 'Página que não existe: respondeu 200, esperado 404'],
    ['versao.json sem commit (não foi o build da Cloudflare)', (s) => void (s['GET /versao.json'].corpo = JSON.stringify({ commit: null, geradoEm: 'x' })), 'Versão no ar (versao.json): sem commit: o build não rodou na Cloudflare (CF_PAGES_COMMIT_SHA)'],
    ['catálogo ainda com max-age', (s) => void (s['GET /catalogo.json'].cabecalhos = { ...JSON_, 'cache-control': 'public, max-age=60' }), 'Catálogo (catalogo.json): Cache-Control "public, max-age=60", esperado "no-cache"'],
    ['PDF completo acima de 8 MB', (s) => void (s['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'] = String(9 * 1024 * 1024)), 'PDF completo: 9,0 MB, acima dos 8 MB do critério'],
    ['fotos sem o cache longo', (s) => void (s['GET /img/coleira-0a1b2c3d-400.webp'].cabecalhos = { 'content-type': 'image/webp' }), 'Fotos guardadas por um ano: Cache-Control "(nenhum)", esperado "public, max-age=31536000, immutable"'],
    ['sitemap com o endereço de teste', (s) => void (s['GET /sitemap.xml'].corpo = '<urlset><url><loc>http://localhost:4173/</loc></url></urlset>'), `SITE_URL no sitemap e no robots.txt: o sitemap não cita ${BASE}/ (confira SITE_URL no build)`],
    ['API sem as Pages Functions (404 do site)', (s) => void delete s['GET /api/estado'], 'API (Pages Functions): respondeu 404 sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)'],
    ['variáveis faltando', (s) => void (s['POST /api/login'] = { status: 500, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.' }) }), 'Variáveis do painel na Cloudflare: Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.'],
  ])('%s', async (_caso, mudar, esperado) => {
    expect(falhas(await conferir(mudar))).toEqual([esperado]);
  });

  it('uma conferência que não tem resposta (rede) falha sozinha; as outras seguem', async () => {
    const site = siteCerto();
    const buscar = buscarDe(site);
    const lista = await conferirSite(BASE, async (url, init) => {
      if (new URL(url).pathname === '/robots.txt') throw new TypeError('fetch failed');
      return buscar(url, init);
    });
    expect(falhas(lista)).toEqual(['SITE_URL no sitemap e no robots.txt: sem resposta (fetch failed)']);
  });

  it('aceita o endereço com barra no fim', async () => {
    expect(falhas(await conferirSite(`${BASE}/`, buscarDe(siteCerto())))).toEqual([]);
  });
});

describe('formatarConferencias', () => {
  it('uma linha por conferência, com ✓ ou ✗, e a contagem no fim', () => {
    expect(
      formatarConferencias([
        { item: 'Página inicial', ok: true, detalhe: '200' },
        { item: 'PDF completo', ok: false, detalhe: '9,0 MB, acima dos 8 MB do critério' },
      ]),
    ).toBe('✓ Página inicial — 200\n✗ PDF completo — 9,0 MB, acima dos 8 MB do critério\n\n1 de 2 conferências passaram.');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run scripts/conferir`
Expected: FAIL: o arquivo não carrega (`Error: Cannot find module './conferir' imported from …`).

- [ ] **Step 3: As conferências**

```ts
import { urlWebp } from '../../src/lib/imagens/variantes';
import { tamanhoArquivo } from '../../src/lib/texto/tamanho';

/**
 * A conferência do site publicado (fase 6): só leitura, sem senha nem token. Confere o que o build e a Cloudflare têm de
 * entregar (cabeçalhos do `_headers`, URLs sem `.html`, 404, `versao.json`, cache, PDF, `SITE_URL`) e se as Pages
 * Functions estão no ar e configuradas. O que precisa de senha (entrar, publicar) fica para o checklist manual.
 */

export type Conferencia = { item: string; ok: boolean; detalhe: string };
export type Buscar = (url: string, init?: RequestInit) => Promise<Response>;

const LIMITE_DO_PDF = 8 * 1024 * 1024;
const IMUTAVEL = 'public, max-age=31536000, immutable';

type Contexto = { base: string; pedir: (caminho: string, init?: RequestInit) => Promise<Response>; catalogo: () => Promise<{ produtos?: { foto?: { arquivo?: string } }[] }> };
type Conferir = (ctx: Contexto) => Promise<string[] | string>;

const cabecalho = (r: Response, nome: string) => r.headers.get(nome) ?? '(nenhum)';
const status = (r: Response, esperado: number) => (r.status === esperado ? [] : [`respondeu ${r.status}, esperado ${esperado}`]);
const cache = (r: Response, esperado: string) => (r.headers.get('cache-control') === esperado ? [] : [`Cache-Control "${cabecalho(r, 'cache-control')}", esperado "${esperado}"`]);
const contem = (r: Response, nome: string, valor: string, texto: string) => ((r.headers.get(nome) ?? '').toLowerCase().includes(valor.toLowerCase()) ? [] : [`falta ${texto}`]);

/** Cada conferência devolve a lista do que está errado (vazia = certo) ou, quando certo, o detalhe a mostrar. */
const CONFERENCIAS: [string, Conferir][] = [
  [
    'Página inicial',
    async ({ pedir }) => {
      const r = await pedir('/');
      return [...status(r, 200), ...contem(r, 'x-content-type-options', 'nosniff', 'X-Content-Type-Options: nosniff'), ...contem(r, 'referrer-policy', 'strict-origin-when-cross-origin', 'Referrer-Policy')];
    },
  ],
  [
    'Painel fora dos buscadores',
    async ({ pedir }) => {
      const r = await pedir('/admin');
      return [...status(r, 200), ...contem(r, 'x-robots-tag', 'noindex', 'X-Robots-Tag: noindex'), ...contem(r, 'x-frame-options', 'deny', 'X-Frame-Options: DENY')];
    },
  ],
  [
    'Editor do painel (/admin/produto?id=…)',
    async ({ pedir }) => {
      const r = await pedir('/admin/produto?id=conferencia');
      return [...status(r, 200), ...(r.status === 200 ? contem(r, 'x-robots-tag', 'noindex', 'X-Robots-Tag: noindex') : [])];
    },
  ],
  ['Página que não existe', async ({ pedir }) => status(await pedir('/p/pagina-que-nao-existe'), 404)],
  [
    'Versão no ar (versao.json)',
    async ({ pedir }) => {
      const r = await pedir('/versao.json');
      if (r.status !== 200) return status(r, 200);
      const { commit, geradoEm } = (await r.json()) as { commit?: string | null; geradoEm?: string };
      if (!commit || !/^[0-9a-f]{40}$/.test(commit)) return ['sem commit: o build não rodou na Cloudflare (CF_PAGES_COMMIT_SHA)', ...cache(r, 'no-store')];
      const erros = cache(r, 'no-store');
      return erros.length > 0 ? erros : `commit ${commit.slice(0, 7)} (gerado em ${geradoEm})`;
    },
  ],
  [
    'Catálogo (catalogo.json)',
    async ({ pedir, catalogo }) => {
      const r = await pedir('/catalogo.json');
      if (r.status !== 200) return status(r, 200);
      const produtos = (await catalogo()).produtos?.length ?? 0;
      const erros = [...cache(r, 'no-cache'), ...(produtos > 0 ? [] : ['nenhum produto no catálogo'])];
      return erros.length > 0 ? erros : `${produtos} produtos ativos`;
    },
  ],
  [
    'PDF completo',
    async ({ pedir }) => {
      const r = await pedir('/pdf/catalogo-completo.pdf', { method: 'HEAD' });
      if (r.status !== 200) return status(r, 200);
      const bytes = Number(r.headers.get('content-length'));
      const erros = [
        ...(r.headers.get('content-type') === 'application/pdf' ? [] : [`tipo "${cabecalho(r, 'content-type')}", esperado "application/pdf"`]),
        ...(bytes > LIMITE_DO_PDF ? [`${tamanhoArquivo(bytes)}, acima dos 8 MB do critério`] : []),
        ...cache(r, 'no-cache'),
      ];
      return erros.length > 0 ? erros : `${tamanhoArquivo(bytes)} (o critério é até 8 MB)`;
    },
  ],
  [
    'Fotos guardadas por um ano',
    async ({ pedir, catalogo }) => {
      const arquivo = (await catalogo()).produtos?.[0]?.foto?.arquivo;
      if (!arquivo) return ['o catálogo não tem foto para conferir'];
      const r = await pedir(urlWebp(arquivo, 400));
      return [...status(r, 200), ...(r.status === 200 ? cache(r, IMUTAVEL) : [])];
    },
  ],
  [
    'SITE_URL no sitemap e no robots.txt',
    async ({ base, pedir }) => {
      const robots = await (await pedir('/robots.txt')).text();
      const sitemap = await (await pedir('/sitemap.xml')).text();
      return [
        ...(robots.includes(`Sitemap: ${base}/sitemap.xml`) ? [] : [`o robots.txt não aponta ${base}/sitemap.xml (confira SITE_URL no build)`]),
        ...(sitemap.includes(`<loc>${base}/</loc>`) ? [] : [`o sitemap não cita ${base}/ (confira SITE_URL no build)`]),
      ];
    },
  ],
  [
    'API (Pages Functions)',
    async ({ pedir }) => {
      const r = await pedir('/api/estado');
      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
      if (!corpo) return [`respondeu ${r.status} sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)`];
      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
      return cache(r, 'no-store');
    },
  ],
  [
    'Variáveis do painel na Cloudflare',
    async ({ pedir }) => {
      // Sem Origin, o login para antes de olhar a senha e o KV: 403 se as variáveis existem, 500 dizendo quais faltam se não.
      const r = await pedir('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const corpo = (await r.json().catch(() => null)) as { erro?: string; mensagem?: string } | null;
      if (corpo?.erro === 'configuracao') return [corpo.mensagem ?? 'falta configurar variáveis'];
      if (r.status !== 403 || corpo?.erro !== 'origem-invalida') return [`respondeu ${r.status} (${corpo?.erro ?? 'sem JSON'}), esperado 403 origem-invalida`];
      return 'ADMIN_SENHA_HASH, SESSAO_SEGREDO e o KV LIMITES estão cadastrados (a senha e o token só se conferem entrando no painel)';
    },
  ],
];

/** Roda todas as conferências contra o endereço publicado. Sem redirecionamento: cada endereço tem de responder ele mesmo. */
export async function conferirSite(endereco: string, buscar: Buscar = (url, init) => fetch(url, init)): Promise<Conferencia[]> {
  const base = endereco.replace(/\/+$/, '');
  const pedir = (caminho: string, init: RequestInit = {}) => buscar(`${base}${caminho}`, { ...init, redirect: 'manual' });
  let catalogo: Promise<{ produtos?: { foto?: { arquivo?: string } }[] }> | null = null;
  const ctx: Contexto = { base, pedir, catalogo: () => (catalogo ??= pedir('/catalogo.json').then((r) => r.json()).catch(() => ({}))) };
  const resultado: Conferencia[] = [];
  for (const [item, conferir] of CONFERENCIAS) {
    try {
      const saida = await conferir(ctx);
      resultado.push(typeof saida === 'string' ? { item, ok: true, detalhe: saida } : { item, ok: saida.length === 0, detalhe: saida.length === 0 ? 'certo' : saida.join('; ') });
    } catch (e) {
      resultado.push({ item, ok: false, detalhe: `sem resposta (${e instanceof Error ? e.message : String(e)})` });
    }
  }
  return resultado;
}

export function formatarConferencias(lista: Conferencia[]): string {
  const linhas = lista.map((c) => `${c.ok ? '✓' : '✗'} ${c.item} — ${c.detalhe}`);
  return `${linhas.join('\n')}\n\n${lista.filter((c) => c.ok).length} de ${lista.length} conferências passaram.`;
}
```

- [ ] **Step 4: O comando**

`scripts/conferir-site.ts`:
```ts
import { conferirSite, formatarConferencias } from './conferir/conferir';

/**
 * Confere o site publicado, só lendo (sem senha nem token): `npm run conferir -- https://<projeto>.pages.dev`.
 * Sai com código 1 se alguma conferência falhar. O passo a passo da primeira publicação (docs/operacao.md) diz quando rodar.
 */
const endereco = process.argv[2];
if (!endereco || !/^https?:\/\//.test(endereco)) {
  console.error('Uso: npm run conferir -- https://<projeto>.pages.dev');
  process.exit(2);
}
const lista = await conferirSite(endereco);
console.log(formatarConferencias(lista));
process.exitCode = lista.every((c) => c.ok) ? 0 : 1;
```

`package.json`:
```diff
--- a/package.json
+++ b/package.json
@@ -16,6 +16,7 @@
     "servir": "tsx scripts/servir-estatico.ts out 4173",
     "painel:local": "tsx scripts/servir-painel.ts out 4175",
     "gerar-hash-senha": "tsx scripts/gerar-hash-senha.ts",
+    "conferir": "tsx scripts/conferir-site.ts",
     "test": "vitest run",
     "test:watch": "vitest",
     "test:e2e": "playwright test",
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run scripts/conferir`
Expected: PASS, `Tests  15 passed (15)`.

- [ ] **Step 6: Contra o servidor local (fumaça)**

O servidor local não aplica o `_headers` e o build local não tem `SITE_URL` de verdade: as conferências disso **têm de falhar** aqui, e as da API, passar.

Run (em segundo plano): `PAINEL_SENHA=senha-de-teste-do-painel PAINEL_CONTEUDO=scripts/fixtures/conteudo-inicial npm run painel:local`

Run: `npx tsx scripts/conferir-site.ts http://127.0.0.1:4175; echo "código: $?"`
Expected: `4 de 11 conferências passaram.` e `código: 1`, com:
- ✓ em "Página que não existe", "Versão no ar (versao.json)" (o commit do repositório de mentira), "API (Pages Functions)" e "Variáveis do painel na Cloudflare";
- ✗ nas de cabeçalho e cache (que só a Cloudflare aplica) e na do `SITE_URL` (o build local usa `http://localhost:4173`).

Encerre o servidor depois (`netstat -ano | grep ':4175'` e `taskkill //PID <pid> //F`).

- [ ] **Step 7: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1225 passed (1225)` em `Test Files  141 passed (141)`.

- [ ] **Step 8: Commit**

```bash
git add scripts/conferir scripts/conferir-site.ts package.json
git commit -m "feat: npm run conferir confere o site publicado (cabeçalhos, páginas, versão, PDF, SITE_URL e Functions), só lendo"
```

---
### Task 17: `docs/operacao.md`, com o checklist da primeira publicação

**Files:**
- Create: `docs/operacao.md`
- Create: `scripts/documentos.test.ts`

**Interfaces:**
- Consumes: os scripts `gerar-hash-senha`, `conferir` e `build:teste` do `package.json`.
- Produces:
  - o documento de operação;
  - o teste dos documentos (`DOCUMENTOS`, a lista que as Tarefas 18 e 19 aumentam).

**Regras (spec §15; Decisões 4, 5 e 11):**
- **Para quem cuida do site.** O guia da loja é outro documento (Tarefa 18).
- **O checklist da primeira publicação** (seção 2) separa contas, repositório, token, senha, projeto do Pages, segredos e KV, primeiro acesso e uma publicação de ponta a ponta.
  - Cada passo termina com um **Confira**, que diz o que tem de aparecer.
  - O passo dos segredos termina com `npm run conferir` dando 11 de 11.
  - A publicação de ponta a ponta pede para anotar os tempos (a 6b usa).
  - É também o roteiro para remontar o projeto.
- **As outras seções**, como pede o spec §15:
  - a rotina do painel e do repositório: o rascunho **neste navegador**, as fotos novas no navegador até publicar, o conflito item por item, o `git pull` antes de mexer no código e os logs da API;
  - renovar o token (todo ano);
  - trocar a senha, com o `$` do hash e o limite de tentativas;
  - ligar um domínio, com a regra de Rate Limiting do WAF: 1 regra, 10 s, só com a zona na Cloudflare;
  - voltar uma versão (conteúdo pelo painel, código pela Cloudflare ou pelo `git revert`);
  - os limites do plano gratuito e o custo R$ 0;
  - o CPU das Functions e as iterações da senha;
  - os problemas comuns.
- **As pendências de negócio** (spec §17) estão no passo 2.9: o WhatsApp é a única que bloqueia a divulgação; o resto a loja resolve pelo painel.
- **Os nomes das telas da Cloudflare e do GitHub** ficam em inglês, como aparecem no painel delas, conferidos na documentação de outubro de 2026. Se mudarem, a 6b corrige.
- **Nenhum dado real:** `<projeto>`, `<organizacao>`, nenhum token, hash ou id de conta. É o que o teste confere, junto com os scripts citados e os links.

- [ ] **Step 1: O teste dos documentos**

```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Os documentos entregues (spec §15). Cada tarefa de documentação acrescenta o seu. */
const DOCUMENTOS = ['docs/operacao.md'];

const ler = (arquivo: string) => fs.readFileSync(path.resolve(arquivo), 'utf8');
const scripts = Object.keys((JSON.parse(ler('package.json')) as { scripts: Record<string, string> }).scripts);

describe.each(DOCUMENTOS)('%s', (arquivo) => {
  it('existe', () => {
    expect(fs.existsSync(path.resolve(arquivo))).toBe(true);
  });

  it('todo "npm run <script>" citado existe no package.json', () => {
    const citados = [...ler(arquivo).matchAll(/npm run ([a-z0-9:-]+)/g)].map((m) => m[1]);
    expect(citados.filter((script) => !scripts.includes(script))).toEqual([]);
  });

  it('todo link e toda imagem relativos apontam para um arquivo que existe', () => {
    const alvos = [...ler(arquivo).matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((alvo) => !/^(https?:|mailto:|#)/.test(alvo))
      .map((alvo) => alvo.split('#')[0]);
    expect(alvos.filter((alvo) => !fs.existsSync(path.join(path.dirname(path.resolve(arquivo)), alvo)))).toEqual([]);
  });

  it('nenhum segredo de verdade: token do GitHub, hash de senha completo ou endereço com o id da conta da Cloudflare', () => {
    const texto = ler(arquivo);
    expect(texto).not.toMatch(/github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{30,}/);
    expect(texto).not.toMatch(/pbkdf2\$\d+\$[A-Za-z0-9+/=]{16,}\$[A-Za-z0-9+/=]{20,}/);
    expect(texto).not.toMatch(/dash\.cloudflare\.com\/[0-9a-f]{32}/);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: FAIL, `Tests  4 failed (4)`: "existe" e os outros três (o arquivo não existe).

- [ ] **Step 3: O documento**

`docs/operacao.md`:
````markdown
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
````

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: PASS, `Tests  4 passed (4)`.

- [ ] **Step 5: Mutação de sanidade (não fica no commit)**

```bash
cp docs/operacao.md /tmp/operacao.md
printf '\n[guia](guia-que-nao-existe.md) npm run publicar-tudo\nADMIN_SENHA_HASH=pbkdf2$10000$c2FsLWRlLXRlc3RlLTE2$aGFzaC1kZS10ZXN0ZS1jb20tMzItYnl0ZXM=\n' >> docs/operacao.md
npx vitest run scripts/documentos.test.ts
cp /tmp/operacao.md docs/operacao.md
```
Expected: o Vitest falha com `Tests  3 failed | 1 passed (4)`: o `npm run` que não existe, o link quebrado e o hash. O `cp` final devolve o documento: confira com `git status --short docs`, que mostra só `?? docs/operacao.md`.

- [ ] **Step 6: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1229 passed (1229)` em `Test Files  142 passed (142)`.

- [ ] **Step 7: Commit**

```bash
git add docs/operacao.md scripts/documentos.test.ts
git commit -m "docs: operação do catálogo, com o checklist da primeira publicação"
```

---

### Task 18: O guia do painel, com as capturas

**Files:**
- Create: `scripts/guia/capturar.ts`
- Modify: `package.json` (script `guia:capturas`)
- Create (gerados pelo `npm run guia:capturas`): `docs/guia-do-painel/01-entrar.png` … `14-celular.png`
- Create: `docs/guia-do-painel.md`
- Modify: `scripts/documentos.test.ts`

**Interfaces:**
- Consumes:
  - `iniciarServidorDoPainel` (`scripts/painel/servidor.ts`) e `arquivosDoDisco` (`src/lib/api/teste-github.ts`);
  - `PASTA_DA_COPIA_FIXA` e `problemaDoBuildDeTeste` (Tarefa 1);
  - `chromium` do `@playwright/test`;
  - `sharp`.
- Produces: `npm run guia:capturas`, que refaz as 14 imagens depois de `npm run build:teste`.

**Regras (spec §15; Decisão 12):**
- **Para a pessoa da loja.** Linguagem simples, um passo por seção:
  1. entrar;
  2. a lista;
  3. cadastrar;
  4. fotos;
  5. pontos;
  6. ficha;
  7. grade;
  8. ver como vai ficar;
  9. publicar;
  10. voltar versão;
  11. linhas, cores e configurações;
  12. conflito;
  13. mensagens;
  14. celular.

  As mensagens citadas são as que o painel mostra de verdade.
- **As capturas são do painel de verdade:**
  - no servidor local, com o GitHub de mentira e a cópia fixa, num Chromium do Playwright; nada vai para fora;
  - o exemplo é um produto inventado de propósito, "Guia de exemplo", que só existe no repositório de mentira (o guia diz isso no começo);
  - a foto usada é a da coleira de couro natural da cópia fixa;
  - o script recusa um `out/` que não seja o da cópia fixa (`npm run build:teste` antes).
- **No computador, o cabeçalho fixo deixa de ser fixo** só durante as capturas (um estilo injetado pelo script), senão ele cobre parte das seções. O celular fica como é, com o menu de baixo.
- PNG com paleta: as 14 imagens somam uns 290 KB.
- **Foi aqui que o defeito da legenda do ponto apareceu** (corrigido na Tarefa 14): confira a imagem `06-pontos.png` depois de gerar.

- [ ] **Step 1: O teste dos documentos passa a exigir o guia**

```diff
--- a/scripts/documentos.test.ts
+++ b/scripts/documentos.test.ts
@@ -3,7 +3,7 @@ import path from 'node:path';
 import { describe, expect, it } from 'vitest';
 
 /** Os documentos entregues (spec §15). Cada tarefa de documentação acrescenta o seu. */
-const DOCUMENTOS = ['docs/operacao.md'];
+const DOCUMENTOS = ['docs/operacao.md', 'docs/guia-do-painel.md'];
 
 const ler = (arquivo: string) => fs.readFileSync(path.resolve(arquivo), 'utf8');
 const scripts = Object.keys((JSON.parse(ler('package.json')) as { scripts: Record<string, string> }).scripts);
```

Run: `npx vitest run scripts/documentos.test.ts`
Expected: FAIL, `Tests  4 failed | 4 passed (8)`: os 4 do guia.

- [ ] **Step 2: O script das capturas**

`scripts/guia/capturar.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { arquivosDoDisco } from '../../src/lib/api/teste-github';
import { iniciarServidorDoPainel } from '../painel/servidor';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from '../teste/build-de-teste';

/**
 * As capturas de tela do guia do painel (docs/guia-do-painel.md): o painel de verdade, no servidor local com o GitHub de
 * mentira e a cópia fixa do conteúdo, num Chromium do Playwright. Nada vai para fora. Rode depois de `npm run build:teste`:
 *
 *   npm run guia:capturas
 */
const DESTINO = path.resolve('docs/guia-do-painel');
const SENHA = 'senha-das-capturas-do-guia';
const FOTO = path.resolve(PASTA_DA_COPIA_FIXA, 'fotos/coleira-de-couro-natural-sem-destorcedor-ef0e1926.jpg');
const NOME = 'Guia de exemplo';
const CAMINHO = 'content/produtos/guia-de-exemplo.json';

const problema = problemaDoBuildDeTeste(path.resolve('out'), path.resolve(PASTA_DA_COPIA_FIXA));
if (problema) {
  console.error(problema);
  process.exit(1);
}
fs.mkdirSync(DESTINO, { recursive: true });

/** PNG com paleta: as telas do painel têm poucas cores, e cada arquivo fica pequeno no repositório. */
async function salvar(nome: string, alvo: Page | Locator): Promise<void> {
  const png = await alvo.screenshot({ animations: 'disabled' });
  await sharp(png).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(DESTINO, `${nome}.png`));
  console.log(`  ${nome}.png`);
}

async function entrar(pagina: Page, destino = '/admin'): Promise<void> {
  await pagina.goto(`/admin/entrar?voltar=${encodeURIComponent(destino)}`);
  await pagina.getByLabel('Senha').fill(SENHA);
  await pagina.getByRole('button', { name: 'Entrar' }).click();
  await pagina.getByRole('navigation', { name: 'Telas do painel' }).waitFor();
}

const servidor = await iniciarServidorDoPainel({
  raiz: path.resolve('out'),
  porta: 0,
  senha: SENHA,
  arquivos: arquivosDoDisco(path.resolve(PASTA_DA_COPIA_FIXA)),
  atrasoDoBuildMs: 1500,
  rotasDeTeste: true,
});
const navegador = await chromium.launch();
console.log(`Capturas em ${path.relative(process.cwd(), DESTINO)}:`);

try {
  const celular = await (await navegador.newContext({ baseURL: servidor.url, viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  await celular.goto('/admin/entrar');
  await celular.getByLabel('Senha').waitFor();
  await salvar('01-entrar', celular);

  const computador = await navegador.newContext({ baseURL: servidor.url, viewport: { width: 1280, height: 800 } });
  // Nas capturas de uma seção, o cabeçalho fixo cobriria parte dela: aqui ele rola junto com a página.
  await computador.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const estilo = document.createElement('style');
      estilo.textContent = 'header.sticky { position: static !important; }';
      document.head.append(estilo);
    });
  });
  const pagina = await computador.newPage();
  await entrar(pagina);
  await pagina.getByRole('heading', { name: 'Produtos', level: 1 }).waitFor();
  await salvar('02-produtos', pagina);

  // Produto novo
  await pagina.getByRole('button', { name: 'Novo produto' }).click();
  const novo = pagina.getByRole('dialog', { name: 'Novo produto' });
  await novo.getByLabel('Nome do produto').fill(NOME);
  await novo.getByLabel('Linha', { exact: true }).selectOption({ label: 'Linha Pet' });
  await novo.getByLabel('Categoria').selectOption({ label: 'Coleiras' });
  await salvar('03-novo-produto', novo);
  await novo.getByRole('button', { name: 'Criar produto' }).click();
  await pagina.getByRole('heading', { name: NOME, level: 1 }).waitFor();

  // Dados básicos
  await pagina.getByLabel('Resumo (aparece nos cartões e no PDF)').fill('Guia de couro com costura dupla nas pontas.');
  await pagina.getByLabel(/^Descrição/).fill('Guia de couro para cães de porte médio.\n\nCostura dupla e argola de metal.');
  await salvar('04-dados-basicos', pagina.getByRole('region', { name: 'Básico' }));

  // Fotos
  const fotos = pagina.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles(FOTO);
  await fotos.getByLabel('Texto alternativo da foto 1').waitFor();
  await fotos.getByLabel('Texto alternativo da foto 1').fill('Guia de exemplo vista de frente');
  await salvar('05-fotos', fotos);

  // Pontos de anatomia
  const foto1 = fotos.getByRole('listitem').first();
  await foto1.getByText('Pontos de anatomia (0/6)').click();
  const imagem = foto1.getByRole('img', { name: /^Foto para marcar os pontos/ });
  await imagem.waitFor();
  const caixa = (await imagem.boundingBox())!;
  await imagem.click({ position: { x: caixa.width * 0.35, y: caixa.height * 0.45 } });
  await foto1.getByLabel('Legenda do ponto A').fill('Costura dupla');
  await salvar('06-pontos', foto1);

  // Ficha técnica
  const ficha = pagina.getByRole('region', { name: 'Ficha técnica' });
  await ficha.getByRole('button', { name: 'Adicionar item' }).click();
  await ficha.getByLabel('Rótulo do item 1').fill('Material');
  await ficha.getByLabel('Valor do item 1').fill('Couro');
  await ficha.getByRole('button', { name: 'Adicionar item' }).click();
  await ficha.getByLabel('Rótulo do item 2').fill('Comprimento');
  await ficha.getByLabel('Valor do item 2').fill('1,20 m');
  await salvar('07-ficha', ficha);

  // Grade
  const grade = pagina.getByRole('region', { name: 'Grade' });
  await grade.getByLabel('Um eixo').check();
  await grade.getByLabel(/^Nome do eixo principal/).fill('Tamanho');
  await grade.getByLabel(/^Colar lista de valores do eixo principal/).fill('P, M, G');
  await grade.getByRole('button', { name: 'Criar valores da lista' }).click();
  await grade.getByRole('button', { name: 'Remover o valor 3 do eixo principal' }).waitFor();
  await salvar('08-grade', grade);

  // Pré-visualização
  await salvar('09-previa', pagina.getByRole('complementary', { name: 'Pré-visualização' }));

  // Publicar
  await pagina.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  const dialogo = pagina.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Publicar agora' }).waitFor();
  await salvar('10-publicar', dialogo);
  await dialogo.getByRole('button', { name: 'Publicar agora' }).click();
  await dialogo.getByText('No ar ✓ (site e PDFs atualizados)').waitFor({ timeout: 45_000 });
  await salvar('11-no-ar', dialogo);
  await dialogo.getByRole('button', { name: 'Fechar' }).click();

  // Histórico
  await pagina.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: 'Histórico' }).click();
  await pagina.getByRole('heading', { name: 'Histórico', level: 1 }).waitFor();
  await pagina.getByText('Versão atual').waitFor();
  await salvar('12-historico', pagina);

  // Conflito: o rascunho mexe no produto, e uma publicação de outro lugar mexe no mesmo produto antes.
  await pagina.goto('/admin/produto?id=guia-de-exemplo');
  await pagina.getByLabel('Nome', { exact: true }).fill('Guia de exemplo reforçada');
  await pagina.waitForTimeout(400);
  const repositorio = (await (await pagina.request.get('/__teste/arquivos')).json()) as { arquivos: Record<string, string> };
  const publicado = JSON.parse(repositorio.arquivos[CAMINHO]) as Record<string, unknown>;
  await pagina.request.post('/__teste/commit-externo', {
    data: { alteracoes: { [CAMINHO]: `${JSON.stringify({ ...publicado, resumo: 'Resumo mudado em outra publicação.' }, null, 2)}\n` }, mensagem: 'Painel: altera Guia de exemplo' },
  });
  await pagina.reload();
  const conflitos = pagina.getByRole('region', { name: /mudou no catálogo publicado/ });
  await conflitos.waitFor();
  await salvar('13-conflito', conflitos);
  await conflitos.getByRole('button', { name: 'Descartar minhas alterações neste item' }).click();

  // O editor no celular
  await entrar(celular, '/admin/produto?id=guia-de-exemplo');
  await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
  await salvar('14-celular', celular);
} finally {
  await navegador.close();
  await servidor.fechar();
}
```

`package.json`:
```diff
--- a/package.json
+++ b/package.json
@@ -17,6 +17,7 @@
     "painel:local": "tsx scripts/servir-painel.ts out 4175",
     "gerar-hash-senha": "tsx scripts/gerar-hash-senha.ts",
     "conferir": "tsx scripts/conferir-site.ts",
+    "guia:capturas": "tsx scripts/guia/capturar.ts",
     "test": "vitest run",
     "test:watch": "vitest",
     "test:e2e": "playwright test",
```

- [ ] **Step 3: Gerar as capturas**

Run: `npm run build:teste && npm run guia:capturas`
Expected: a saída lista `Capturas em docs\guia-do-painel:` e as 14, de `01-entrar.png` a `14-celular.png`; `du -sh docs/guia-do-painel` dá uns 290 KB.

- [ ] **Step 4: Olhar as capturas**

Abra cada imagem (o visualizador de imagens do agente serve). Confira principalmente:
- `06-pontos.png`: a legenda "Costura dupla" num campo largo, com horizontal e vertical embaixo;
- `08-grade.png`: os três cartões da forma inteiros, sem uma faixa azul por cima;
- `14-celular.png`: o editor no celular, com "Ver como vai ficar" e o menu de baixo.

Se uma tela mudou de texto e o script parou (um `waitFor` sem achar), ajuste o script, não o painel.

- [ ] **Step 5: O guia**

`docs/guia-do-painel.md`:
```markdown
# Guia do painel do catálogo

O painel é onde a loja cuida do catálogo: produtos, fotos, grades, linhas, cores e os dados de contato. Tudo o que você muda fica num **rascunho** até você clicar em **Publicar**. Aí o site e os PDFs se atualizam sozinhos em alguns minutos.

As imagens deste guia usam um produto de exemplo ("Guia de exemplo"), que não existe no catálogo.

## 1. Entrar

Abra o endereço do painel (o site com `/admin` no fim) e digite a senha.

![A tela de entrada do painel, com o campo de senha](guia-do-painel/01-entrar.png)

- Errou a senha? Aparece "Senha incorreta". Depois de 5 tentativas erradas, o painel pede para esperar alguns minutos.
- Você continua dentro por 7 dias, mesmo fechando o navegador. Para sair, use **Sair** no alto da tela.

## 2. A lista de produtos

A primeira tela mostra todos os produtos, separados por linha e categoria.

![A lista de produtos, com busca, filtros e os botões de cada produto](guia-do-painel/02-produtos.png)

- **Buscar:** por nome, REF ou algo da ficha técnica.
- **Ativo:** desligado, o produto some do site e dos PDFs, mas continua guardado aqui.
- **↑ e ↓:** mudam a ordem do produto dentro da categoria (é a ordem do site e do PDF).
- **Duplicar:** cria uma cópia desligada, boa para cadastrar um produto parecido.
- **Excluir:** pede confirmação e diz quais fotos saem junto.
- **A revisar:** marca o que ainda precisa ser conferido (aparece só aqui, nunca no site).

## 3. Cadastrar um produto

Clique em **Novo produto**, escreva o nome e escolha a linha e a categoria.

![A janela de produto novo, com nome, linha e categoria](guia-do-painel/03-novo-produto.png)

Depois, preencha os dados básicos. O **resumo** aparece nos cartões do site e no PDF (até 180 caracteres); a **descrição** aparece na página do produto (deixe uma linha em branco entre os parágrafos).

![A seção Básico do editor, com nome, linha, categoria, REF, resumo e descrição](guia-do-painel/04-dados-basicos.png)

Os contadores ao lado dos campos ("15/86") avisam quando um texto pode não caber na página do PDF. É só um aviso: dá para publicar mesmo assim.

## 4. Fotos

Clique em **Escolher fotos** (ou, no celular, **Tirar foto**). O painel diminui as fotos sozinho antes de guardá-las.

![A seção de fotos, com a foto nova, o texto alternativo e os botões de ordem](guia-do-painel/05-fotos.png)

- A **primeira foto é a capa** (a do cartão e do PDF). Use ↑ e ↓ para mudar a ordem.
- O **texto alternativo** descreve a foto para quem não consegue vê-la. É obrigatório.
- Fotos de até 25 MB. Foto do iPhone em HEIC que o navegador não abre: exporte como JPG e envie de novo.
- Uma foto nova fica marcada como "Nova, ainda não publicada" até você publicar. Logo depois de publicar, ela aparece como "Processando" por alguns minutos.

## 5. Pontos de anatomia

Os pontos explicam detalhes do produto sobre a foto (até 6 por foto). Abra **Pontos de anatomia**, toque na foto onde quer o ponto e escreva a legenda.

![O editor de pontos, com um ponto A sobre a foto e a legenda "Costura dupla"](guia-do-painel/06-pontos.png)

Para mudar um ponto de lugar, arraste-o, use as setas do teclado com ele selecionado, ou mude os números de posição.

## 6. Ficha técnica

Pares de rótulo e valor, como "Material: Couro". Use **Adicionar item**, e ↑ e ↓ para a ordem.

![A ficha técnica com dois itens: Material e Comprimento](guia-do-painel/07-ficha.png)

## 7. Grade

A grade é a tabela que o lojista preenche com as quantidades.

![A grade com um eixo "Tamanho" e os valores P, M e G](guia-do-painel/08-grade.png)

1. **Forma:** *Sem variação* (o lojista só escolhe a quantidade), *Um eixo* (por exemplo, só os tamanhos) ou *Dois eixos* (por exemplo, tamanho × cor).
2. **Eixo principal:** dê o nome (por exemplo, "Tamanho") e crie os valores. **Colar lista** cria vários de uma vez: escreva "P, M, G" e clique em **Criar valores da lista**. Cada valor pode ter medida e REF própria.
3. **Eixo secundário:** quando é de cor, marque as cores da paleta.
4. **Combinações que não existem:** clique numa combinação para dizer que ela não é fabricada (por exemplo, Nº 02 em lilás).

## 8. Ver como vai ficar

No computador, a pré-visualização fica ao lado do editor e acompanha o que você digita. No celular, use **Ver como vai ficar**.

![A pré-visualização do cartão do produto](guia-do-painel/09-previa.png)

## 9. Publicar

O alto da tela diz quantas alterações estão no rascunho. Quando terminar, clique em **Publicar**: a janela mostra o que vai e se falta corrigir algo.

![A janela de publicar, com a lista do que muda](guia-do-painel/10-publicar.png)

Clique em **Publicar agora**. Em alguns minutos aparece **No ar ✓**: o site e os PDFs já têm as alterações.

![A mensagem "No ar ✓ (site e PDFs atualizados)"](guia-do-painel/11-no-ar.png)

- Pode fechar a janela e seguir trabalhando enquanto o site atualiza: o andamento aparece no botão do alto da tela.
- **O rascunho fica neste navegador.** Outro computador ou o celular não veem o que você não publicou. Não limpe os dados do navegador antes de publicar.
- Junte as alterações e publique de uma vez: cada publicação atualiza o site inteiro.

## 10. Voltar uma versão

Em **Histórico** estão as últimas 20 publicações.

![O histórico, com "Desfazer a última publicação" e "Voltar para esta versão"](guia-do-painel/12-historico.png)

- **Desfazer a última publicação:** volta o catálogo para como estava antes dela.
- **Voltar para esta versão:** volta o catálogo para uma publicação mais antiga.

As duas pedem confirmação e só funcionam sem rascunho pendente: publique ou descarte o rascunho antes.

## 11. Linhas, cores e configurações

- **Linhas e categorias:** o texto de abertura e a foto de cada linha, a ordem e as categorias. Uma categoria só sai quando está vazia.
- **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está.
- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais, os textos da página inicial e o produto em destaque.

## 12. Se aparecer um conflito

Se alguém publicou o mesmo produto depois de você começar o rascunho, o painel mostra o item em conflito.

![O aviso de conflito com as opções de manter a sua versão ou descartar as suas alterações](guia-do-painel/13-conflito.png)

- **Manter a minha versão:** a sua alteração vale.
- **Descartar minhas alterações neste item:** fica o que a outra publicação fez.

## 13. Mensagens e o que fazer

| Mensagem | O que fazer |
|---|---|
| "Sem conexão com o servidor. Confira a internet e tente de novo." | Confira a internet e use **Tentar de novo**. O rascunho continua guardado. |
| "Este navegador não permite guardar o rascunho" | O navegador está em janela anônima ou bloqueando dados: publique antes de fechar a página, ou use uma janela normal. |
| "A publicação não entrou no ar" | O site continua na versão anterior. Avise quem cuida do site. |
| "A conexão com o GitHub expirou" | Avise quem cuida do site: é uma renovação anual. |
| O painel pede a senha no meio do trabalho | A sessão terminou. Entre de novo: o rascunho continua lá. |

## 14. No celular

O painel funciona no celular: o menu fica embaixo, e a pré-visualização abre pelo botão **Ver como vai ficar**.

![O editor de produto no celular, com o menu embaixo](guia-do-painel/14-celular.png)
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: PASS, `Tests  8 passed (8)`; as 14 imagens que o guia cita existem.

- [ ] **Step 7: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1233 passed (1233)` em `Test Files  142 passed (142)`.

- [ ] **Step 8: Commit**

```bash
git add scripts/guia package.json docs/guia-do-painel.md docs/guia-do-painel scripts/documentos.test.ts
git commit -m "docs: guia ilustrado do painel, com as capturas geradas por npm run guia:capturas"
```

---

### Task 19: `README.md`

**Files:**
- Create: `README.md`
- Modify: `scripts/documentos.test.ts`

**Interfaces:**
- Consumes: os documentos das Tarefas 17 e 18, o spec e os planos.
- Produces: o `README.md` (spec §15: desenvolvimento local, scripts e testes).

**Regras:**
- Para quem mexe no código: o que é o projeto, as pastas, o Node 22, o desenvolvimento local, o painel local sem conta, a tabela de **todos** os scripts, os testes (com o build de teste, as portas e os 4 operários), as variáveis de ambiente e as notas do Windows: os segmentos do Next, o Lighthouse com o antivírus e o `NOME=valor` só no Git Bash.
- O README aponta a operação e o guia; os segredos ficam só na Cloudflare.

- [ ] **Step 1: O teste dos documentos passa a exigir o README**

```diff
--- a/scripts/documentos.test.ts
+++ b/scripts/documentos.test.ts
@@ -3,7 +3,7 @@ import path from 'node:path';
 import { describe, expect, it } from 'vitest';
 
 /** Os documentos entregues (spec §15). Cada tarefa de documentação acrescenta o seu. */
-const DOCUMENTOS = ['docs/operacao.md', 'docs/guia-do-painel.md'];
+const DOCUMENTOS = ['docs/operacao.md', 'docs/guia-do-painel.md', 'README.md'];
 
 const ler = (arquivo: string) => fs.readFileSync(path.resolve(arquivo), 'utf8');
 const scripts = Object.keys((JSON.parse(ler('package.json')) as { scripts: Record<string, string> }).scripts);
```

Run: `npx vitest run scripts/documentos.test.ts`
Expected: FAIL, `Tests  4 failed | 8 passed (12)`: os 4 do README.

- [ ] **Step 2: O README**

````markdown
# Catálogo Real Acessórios

Catálogo virtual de atacado da Real Acessórios: o lojista navega pelos produtos, monta o pedido com grade de tamanho × cor e o envia pelo WhatsApp da loja. A loja mantém o catálogo por um painel em `/admin`, e o build gera também os catálogos em PDF.

- **Site:** 100% estático (Next.js com `output: 'export'`), publicado no Cloudflare Pages.
- **Conteúdo:** arquivos JSON e fotos em `content/`, no próprio repositório. Cada publicação do painel é um commit.
- **Painel:** telas estáticas que falam com uma API nas Pages Functions (`functions/api/`), que grava no GitHub com um token que nunca sai do servidor.
- **PDFs:** gerados no build (`@react-pdf/renderer`), nunca no navegador.

O desenho completo está no [spec](docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md); os planos de cada fase, em [docs/superpowers/plans](docs/superpowers/plans).

## Documentos

- [Operação](docs/operacao.md): pôr no ar, token, senha, domínio, voltar versões, limites e problemas comuns.
- [Guia do painel](docs/guia-do-painel.md): o passo a passo ilustrado para a pessoa da loja.

## Pastas

```
content/            o catálogo: config, linhas, categorias, cores, produtos/*.json e fotos/*.jpg
src/app/            páginas do site, em (site)/, e do painel, em admin/
src/componentes/    telas (vitrine, grade, pedido, painel)
src/lib/            regras sem tela: conteúdo, grade, pedido, PDF, painel e a API (src/lib/api roda nos Workers)
functions/api/      as Pages Functions: um arquivo por rota, que chama src/lib/api
scripts/            build (validar, imagens, PDFs, índices), servidores locais, conferência e capturas do guia
scripts/fixtures/   a cópia fixa do conteúdo inicial, gabarito dos testes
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
| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, versão, PDF, API) |
| `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
| `npm run logos` | refaz os logos, o ícone do site e o `favicon.ico` a partir do logo original |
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
| `GITHUB_REPO`, `GITHUB_BRANCH` | Functions | `organizacao/catalogo` e `main` |
| `LIMITES` | Functions (KV) | contagem de senhas erradas |
| `PAINEL_SENHA`, `PAINEL_CONTEUDO`, `PAINEL_ATRASO_BUILD_MS`, `PAINEL_ROTAS_DE_TESTE` | painel local | só para `npm run painel:local` e os testes |

Segredos nunca entram no repositório: vão direto para a Cloudflare ([Operação](docs/operacao.md#26-segredos-variáveis-e-kv-das-functions)).

## Notas do Windows

- **Segmentos do Next:** no Windows, o export grava alguns arquivos de pré-carregamento (`__next.….txt`) em subpastas, e o navegador os pede com pontos no nome. Localmente esses pedidos dão 404 e a navegação continua normal; no build da Cloudflare (Linux) os nomes saem certos.
- **Lighthouse local:** o antivírus injeta um script e tira a compressão das páginas servidas por `http`. Para medir aqui, sirva por HTTPS; o número que vale é o do PageSpeed com o endereço publicado.
- **Comandos com variável na frente** (`NOME=valor npm run …`) funcionam no Git Bash, não no `cmd`.
````

- [ ] **Step 3: Rodar e ver passar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: PASS, `Tests  12 passed (12)`.

- [ ] **Step 4: Tipos e suíte inteira**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1237 passed (1237)` em `Test Files  142 passed (142)`.

- [ ] **Step 5: Commit**

```bash
git add README.md scripts/documentos.test.ts
git commit -m "docs: README com desenvolvimento local, scripts, testes e variáveis"
```

---
### Task 20: Conferência final da branch

**Files:** nenhum (só conferências; nada a commitar).

**Interfaces:**
- Consumes: tudo o que as Tarefas 1 a 19 entregaram e o build de referência da Tarefa 1 (`/tmp/out-antes-6a`).
- Produces: os números para o fechamento da branch e para o João.

- [ ] **Step 1: Suíte e tipos**

Run: `npm run typecheck && npm test`
Expected: sem erros; `Tests  1237 passed (1237)` em `Test Files  142 passed (142)`.

- [ ] **Step 2: O build de produção (a partir de `content/`)**

Run: `npm run build`
Expected:
- `Conteúdo válido: 16 produtos, 12 aviso(s).`;
- os 3 PDFs (`catalogo-completo.pdf: 12 páginas, 1,7 MB`, `linha-profissional.pdf: 8 páginas, 1,4 MB` e `linha-pet.pdf: 6 páginas, 421 KB`);
- `Generating static pages … (33/33)`, com `○ /apple-icon.png` e `○ /icon.svg` entre as rotas.

`find out -type f | wc -l` dá uns 305 arquivos (o limite do plano gratuito é 20.000).

- [ ] **Step 3: As páginas públicas não mudaram**

Salve este script em `/tmp/comparar-out.mjs` com a ferramenta de escrita de arquivos do agente, **não** com *heredoc* (as barras invertidas das expressões regulares se perderiam):

```js
// Compara o HTML público de dois builds (`node comparar-out.mjs <antes> <depois>`), ignorando scripts, nomes com hash e
// os <link> do ícone do site (que a 6a acrescenta de propósito).
import fs from 'node:fs';
import path from 'node:path';

const [antes, depois] = process.argv.slice(2).map((p) => path.resolve(p));

function normalizar(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/\/_next\/static\/[^"' )]+/g, '/_next/static/X')
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/<link rel="icon"[^>]*>/g, '')
    .replace(/<link rel="apple-touch-icon"[^>]*>/g, '')
    .replace(/"buildId":"[^"]*"/g, '')
    .replace(/_R_[a-z0-9]+_/g, '_R_')
    .replace(/<!--\$-->|<!--\/\$-->/g, '')
    .replace(/<meta name="next-size-adjust"[^>]*>/g, '')
    .replace(/\s+/g, ' ');
}

const listar = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]));

const arquivos = listar(antes).filter((a) => a.endsWith('.html') && !a.startsWith('admin'));
let diferentes = 0;
for (const arquivo of arquivos) {
  const a = normalizar(fs.readFileSync(path.join(antes, arquivo), 'utf8'));
  const b = normalizar(fs.readFileSync(path.join(depois, arquivo), 'utf8'));
  if (a !== b) {
    diferentes += 1;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    console.log(`DIFERE ${arquivo} na posição ${i}:\n  antes : ${a.slice(Math.max(0, i - 60), i + 120)}\n  depois: ${b.slice(Math.max(0, i - 60), i + 120)}`);
  }
}
console.log(`${arquivos.length} páginas HTML comparadas, ${diferentes} diferentes`);
process.exit(diferentes === 0 ? 0 : 1);
```

Run: `node /tmp/comparar-out.mjs /tmp/out-antes-6a out`
Expected: `22 páginas HTML comparadas`. As diferenças, se houver, só podem ser a **data dos PDFs** no menu "PDF ↓" da abertura (`1,7 MB · <data do build>`), quando o build de referência foi feito noutro dia; no protótipo foi `1 diferentes` (a `index.html`, por esse motivo). Qualquer outra diferença quer dizer que uma tarefa mexeu no site público sem querer: ache a mudança antes de seguir.

- [ ] **Step 4: O build de teste e todos os ponta a ponta**

Run: `npm run build:teste`
Expected: o mesmo resultado do Step 2, a partir de `scripts/fixtures/conteudo-inicial`.

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done && npx playwright test --workers=4`
Expected: três `000`; depois `111 passed` e `32 skipped` (105 + 6 novos: o do ícone, os 3 do axe, o dos alvos e o da legenda do ponto; o do ícone é pulado no celular). Se o `pedido.spec.ts` ("início → grade de três produtos…") falhar sozinho, rode de novo antes de investigar.

- [ ] **Step 5: O build no Node 22 (o da Cloudflare)**

A máquina tem Node 24; a imagem de build da Cloudflare usa o 22 (`.nvmrc` = 22; o padrão da imagem v3 é o 22.16.0). Um Node portátil, fora do projeto:

```bash
curl -sSfL -o /tmp/node22.zip https://nodejs.org/dist/v22.16.0/node-v22.16.0-win-x64.zip
rm -rf /tmp/node22 && mkdir -p /tmp/node22 && unzip -q /tmp/node22.zip -d /tmp/node22
(export PATH="/tmp/node22/node-v22.16.0-win-x64:$PATH" && hash -r && node -v && npm run build)
```
Expected: `v22.16.0`, e o build termina como no Step 2 (33 páginas e os 3 PDFs). Depois, `rm -rf /tmp/node22 /tmp/node22.zip`.

- [ ] **Step 6: O que não pode ter mudado**

Run: `git diff --stat df31ed0 -- content scripts/fixtures package-lock.json functions`
Expected: nada (nenhuma mudança no conteúdo, na cópia fixa, nas dependências instaladas nem nos adaptadores das Functions).

Run: `git diff df31ed0 -- package.json`
Expected: só três linhas novas em `scripts` (`build:teste`, `conferir` e `guia:capturas`); `dependencies` e `devDependencies` iguais.

Run: `git diff df31ed0 -U0 -- src scripts e2e docs README.md ':!scripts/fixtures' ':!docs/superpowers' | grep '^+' | grep -i -E 'R\$ ?[1-9]|preço|price'`
Expected: nenhuma linha (o `grep` final sai com código 1). O "R$ 0" do custo, em `docs/operacao.md`, não é preço; o próprio plano (`docs/superpowers`) fica de fora, porque cita a regra.

Run: `git diff df31ed0 -- . ':!scripts/fixtures' ':!docs/superpowers' | grep '^+' | grep -E 'github_pat_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|pbkdf2\$[0-9]+\$[A-Za-z0-9+/=]{16,}|dash\.cloudflare\.com/[0-9a-f]{32}'`
Expected: nenhuma linha: nenhum token, hash de senha ou id de conta entrou na branch. As expressões regulares do `documentos.test.ts` e dos testes do hash não casam, porque têm `[` ou `\` logo depois do prefixo.

- [ ] **Step 7: Conferência manual (anote para o João; não corrija sem avisar)**

Suba o painel local com a cópia fixa e a senha de teste (nada vai para fora):

Run: `PAINEL_SENHA=senha-de-teste-do-painel PAINEL_CONTEUDO=scripts/fixtures/conteudo-inicial PAINEL_ATRASO_BUILD_MS=3000 npm run painel:local`

No Chrome da extensão (`http://127.0.0.1:4175/admin`, conferindo o título da aba):
- [ ] **só pelo teclado**, remova a última foto de um produto, o último ponto de anatomia e o último valor de um eixo de cores: o foco vai para o campo de escolher fotos, para o resumo "Pontos de anatomia (0/6)" e para a primeira caixa da paleta (Review Focus 5);
- [ ] numa janela de 320 px de largura **com a barra de rolagem visível**, nenhuma tela do painel rola para os lados;
- [ ] desligue a rede e clique em **Sair**: o aviso "Não foi possível sair…" aparece, e o painel continua;
- [ ] o editor de um produto com pontos, no computador: a legenda tem largura para escrever.

Encerre o servidor depois.

- [ ] **Step 8: Nada a commitar**

Run: `git status --short`
Expected: vazio. A revisão independente da branch inteira (Review Focus) e o fechamento da branch vêm depois, por quem executa o plano.

---

## Ao final da fase

- **Ponta a ponta:** os testes do site rodam sobre o build da cópia fixa (`npm run build:teste`). O `content/` fica livre para o painel, e o Playwright recusa um `out/` de outro conteúdo; a Cloudflare recusa `PASTA_DO_CONTEUDO`.
- **Cache:** o catálogo e os PDFs sempre conferem a versão, e o que tem hash no nome fica um ano no navegador.
- **API e painel:**
  - os erros do GitHub aparecem no log das Functions numa linha, sem o token;
  - o "No ar" aceita um commit mais novo que contém a publicação.
- **Minors da 5b:** corrigidos, com os ponta a ponta do axe nos estados com diálogo e erro; mais o defeito da legenda do ponto que as capturas acharam.
- **Ícone:** o site tem ícone e `/favicon.ico`.
- **Conferência:** `npm run conferir -- <url>` confere o site publicado, só lendo.
- **Documentos:** `docs/operacao.md` traz o checklist da primeira publicação; `docs/guia-do-painel.md` ilustra o painel com 14 capturas geradas por script; o `README.md` cobre o desenvolvimento, os scripts e os testes. Um teste vigia scripts, links e segredos dos três.
- **Números:**
  - 1237 testes unitários em 142 arquivos e `tsc` limpo;
  - `npm run build` com 33 páginas e os 3 PDFs de sempre, também no Node 22.16.0;
  - 111 ponta a ponta passando e 32 pulados;
  - nenhuma dependência nova; `content/` intocado.
- **Próximo passo, do João:** seguir `docs/operacao.md`, seção 2, anotando os tempos e o que estranhar.
- **Depois, o plano da 6b:** a verificação com as contas reais. Veja as "Notas para a fase 6b" no topo deste plano.
