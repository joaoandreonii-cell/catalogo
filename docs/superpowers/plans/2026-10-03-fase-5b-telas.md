# Fase 5b: telas do painel (`/admin`), plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar as telas do painel `/admin`: entrar, lista de produtos, editor de produto (dados, ficha, fotos com pontos de anatomia, montador de grade, PDF, revisão e pré-visualização), linhas e categorias, cores, configurações, publicação com acompanhamento até o site entrar no ar, e histórico com restauração. O rascunho fica no navegador e só vira commit quando a pessoa publica. A API que as telas usam já existe (fase 5a).

**Architecture:** O site continua 100% estático (`output: 'export'`); o painel é um conjunto de páginas estáticas que só funcionam no navegador, falando com a API da 5a.
- **Molde.** O `src/app/layout.tsx` fica só com `<html>`, as fontes e o fundo. As páginas públicas passam para o grupo de rotas `src/app/(site)/`, com o layout que traz `Cabecalho`, `AvisoPedido` e `Rodape` (`MoldeDoSite`); a `not-found` usa o mesmo molde. `src/app/admin/` tem o layout dele (`noindex`, sem nada do site) e as telas ficam em `admin/(painel)/`. Como o `output: 'export'` não aceita segmento dinâmico sem `generateStaticParams`, o editor é `/admin/produto?id=<id>`, lido com `useSearchParams` (daí o `Suspense` no molde do painel).
- **`src/lib/painel/`** é a lógica, sem React: o cliente da API, a `Base` (o catálogo publicado, já validado), o `Rascunho` (só o que mudou, sobreposto à base, com o SHA original de cada arquivo e as fotos novas como `Blob`), a reconciliação com um catálogo publicado mais novo, a validação antes de publicar, o armazém do rascunho (IndexedDB atrás de uma interface, com versão em memória) e a **central**: um *store* sem framework que abre o painel, aplica edições, guarda o rascunho, publica, espera o site e restaura versões.
- **`src/componentes/painel/`** são as telas. O `ProvedorDoPainel` cria a central uma vez (no layout de `/admin`, então ela sobrevive à troca de tela) e `usePainel()` lê o estado dela com `useSyncExternalStore`.
- **Publicar** é: validar (esquemas, regras do spec §6.4 e limites da API: erro bloqueia; limites do PDF só avisam) → enviar as fotos novas uma a uma (`/api/blob`) → `POST /api/publicar` → limpar o rascunho → consultar `/versao.json` a cada 10 s, por até 10 minutos, até mostrar o commit ("No ar ✓") ou desistir ("não entrou no ar").

**Tech Stack:** as versões das fases anteriores (Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, sharp 0.35.5, Vitest 5.0.3 com Testing Library e jsdom, Playwright 1.63.0 com `@axe-core/playwright`). **Nenhuma dependência nova**, por decisão do João: nem `@dnd-kit`, nem `idb-keyval`, nem `fake-indexeddb`, nem biblioteca de formulário.

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase cobre a parte de telas da seção 16, item 5:
- §9 inteira: login e sessão (§9.1), as telas e a barra de cima (§9.2), lista e editor de produto com o montador de grade (§9.3), fotos no navegador e pontos de anatomia (§9.4), rascunho, validação, publicação e acompanhamento (§9.5), histórico e restauração (§9.6);
- §6.4 (as regras do build, repetidas no painel antes de enviar) e §11 (limites do PDF, como avisos);
- §12 (as mensagens de erro e de conflito que a pessoa lê) e §13 (`noindex` do `/admin`);
- §14 (testes de componente, do rascunho e do montador de grade; ponta a ponta com axe e em 320 px).

**Ponto de partida:** a `main` no commit `0191117`, mais o commit deste plano. As fases 1 a 5a estão integradas, com 660 testes unitários em 98 arquivos, typecheck, build (3 PDFs, com 12, 8 e 6 páginas) e 80 testes ponta a ponta passando (31 pulados, os de um aparelho só). Um ponta a ponta (`e2e/pedido.spec.ts`, "início → grade de três produtos…") é intermitente: se falhar, rode de novo antes de investigar, e **não aumente timeouts por causa dele**. Nesta máquina o Playwright só roda com `npx playwright test --workers=4`: com 8 operários o antivírus estoura timeouts.

**Como este plano foi conferido:** todo o código abaixo foi montado e rodado numa cópia descartável da `main`, **tarefa por tarefa e na ordem do plano**: primeiro os testes (todos falharam, com a mensagem que cada Expected cita), depois a implementação (todos passaram), o `tsc` e a suíte inteira a cada tarefa. Resultado:
- 1138 testes unitários em 134 arquivos (660 + 478 novos), `tsc` sem erros e `npm run build` completo, com os mesmos 3 PDFs;
- as 22 páginas públicas do build, comparadas com as do build da `main` (sem `<script>`, sem nomes com hash), **idênticas**: o molde novo não muda uma linha do site;
- o JavaScript das páginas públicas ficou praticamente igual (593.178 → 593.668 bytes na página inicial, com um arquivo a mais, porque o Turbopack reparte os pacotes de outro jeito) e **nenhum pacote público cita o painel**;
- 105 testes ponta a ponta passando (80 + 25 novos) e 31 pulados, com `--workers=4`;
- o Chromium de verdade conferiu o que o jsdom não consegue: a redução da foto (3000 × 1500 com EXIF 6 saiu 1000 × 2000, em pé, sem EXIF, vermelho em cima e azul embaixo), o arrasto de um ponto de anatomia com o mouse, o rascunho que volta depois de recarregar a página (com e sem foto nova), o axe nas 7 telas, a rolagem em 320 px, o conflito resolvido ao abrir e o "Desfazer a última publicação";
- **os ponta a ponta acharam dois defeitos que os testes de componente não viam**, ambos já corrigidos no código do plano: o editor de produto rolava para os lados em 320 px (515 px de largura), e **recarregar a página logo depois de editar perdia o rascunho**, porque o IndexedDB não conclui uma escrita começada durante o `pagehide` (Decisão 14 e Review Focus 2);
- 10 mutações no código (conflito ignorado, limite de arquivos, limite de pontos, categoria excluída com produto, cor em uso só no eixo principal, gravação do rascunho que espera a fila, atraso do rascunho leve, exclusão de cor em uso, botão de publicar com erro e foto nova sem texto alternativo) fizeram testes falharem, e uma mutação no navegador (a foto girada de cabeça para baixo) fez o ponta a ponta falhar. **Uma mutação (o limite de 300 arquivos) não falhou nenhum teste, e por isso a Tarefa 6 tem dois testes a mais** (300 arquivos passam, 301 não; textos de 1127 KB, com cada arquivo abaixo de 256 KB, não passam);
- o `tsc` lê `.next/types`: depois de mover as páginas para `(site)/`, ele falha até o próximo build (Tarefa 1, passo 4).

A cópia foi apagada; nada disso está na `main`.

**Fora desta fase (vêm nos próximos planos):**
- configurar a Cloudflare e o GitHub de verdade, medir o CPU da API, conferir tudo contra o runtime real e os documentos de operação (**fase 6**);
- criar ou excluir **linhas** (são as três do site; o painel só as edita), mexer no código do site e ordenar arrastando (só os pontos de anatomia são arrastados);
- trocar os testes ponta a ponta **do site público** (`e2e/seo.spec.ts` e outros) para um conteúdo fixo: eles leem o `content/` real do build e podem quebrar quando o painel passar a editá-lo (Notas para a fase 6);
- qualquer dependência nova, ou qualquer mudança em `content/` (o painel só o altera quando o João publica).

## Decisões desta fase

Fechadas com o João em 03/10/2026, porque o spec deixava em aberto:

1. **Os limites do PDF só avisam, nunca bloqueiam.** Nome, resumo, medida, valores de ficha e a soma da página inteira mostram um contador (`72/86`) e, passando do limite, um aviso com o que pode estourar a página. Na publicação os avisos aparecem numa lista à parte, sem impedir o botão. Quem bloqueia são os **erros**: o que o esquema recusa, as regras do spec §6.4 (as do build) e os limites da API. Os números vêm do `limites-pdf.ts` (medidos com o gerador real na 5a).
2. **Rascunho mais novo que o catálogo publicado: ao abrir, item por item.** Se o catálogo publicado mudou desde que o rascunho foi iniciado, o que a pessoa não mexeu já aparece atualizado. Cada arquivo que ela mexeu **e** que também mudou lá vira um conflito, com duas saídas: "Manter a minha versão" ou "Descartar minhas alterações neste item" (os textos mudam para exclusão, criação e item apagado por outra pessoa). Publicar fica bloqueado enquanto houver conflito. O que o rascunho queria e o catálogo publicado já tem, igual, sai do rascunho com o aviso "Este item já estava publicado".
3. **Excluir produto: um diálogo com a lista do que sai, e o bloqueio explicado.** O diálogo mostra as fotos que saem junto (só as que nenhuma outra parte cita) e as que ficam. O produto em destaque da página inicial **não se exclui**: em vez do pedido de confirmação, o diálogo diz por quê e leva à tela de configurações (e, se ele for só desativado, as configurações avisam e a publicação é recusada até escolherem outro). Excluir uma foto do produto só a tira do produto; o arquivo sai do repositório na publicação, se ninguém mais a citar.
4. **"Desfazer a última publicação": um botão próprio no topo do histórico, mais "Voltar para esta versão" em cada linha.** Os dois chamam a mesma restauração (a API da 5a: cria um commit novo com o `content/` daquela versão, sem criar commit se já for igual), pedem confirmação e só funcionam **sem rascunho pendente** (senão o painel manda publicar ou descartar antes).
5. **Depois de um 409 ou de um 5xx na publicação, o painel reconsulta o catálogo publicado e reconhece o que já está lá.** Um 5xx pode ter acontecido depois de o commit entrar; reenviar às cegas daria um conflito falso consigo mesmo. A central recarrega o estado, reconcilia o rascunho (o que ficou igual ao publicado sai dele) e: com conflito de verdade, mostra os conflitos; sem nenhuma alteração sobrando, trata como publicado e passa a esperar o site; senão repete, até 3 tentativas.
6. **Um plano só, com tarefas em fatias verticais.** Cada tarefa entrega algo que dá para exercitar (uma tela, o editor de uma parte, a publicação), com testes de lógica e de componente; os ponta a ponta fecham o plano.

Decididas neste plano, seguindo o spec e as restrições herdadas:

7. **Molde.** Grupos de rotas: `(site)` com `MoldeDoSite` (cabeçalho, aviso do pedido, rodapé) e `admin` com layout próprio. O layout de `/admin` leva `robots: { index: false, follow: false }` na metadata, além do `X-Robots-Tag` do `_headers`. Um teste ponta a ponta confere que o `/admin` não tem banner, rodapé nem aviso do pedido, e que as páginas públicas e a `not-found` continuam com o molde.
8. **Rotas do painel.** `/admin` (produtos), `/admin/produto?id=<id>`, `/admin/linhas`, `/admin/cores`, `/admin/configuracoes`, `/admin/historico` e `/admin/entrar`. Sem sessão, qualquer tela leva a `/admin/entrar?voltar=<caminho>` e volta para a mesma tela depois de entrar; `voltar` só vale para um caminho dentro de `/admin` (nada de `//outro.com`, `https://…` nem barra invertida).
9. **O rascunho guarda só o que mudou.** `Rascunho = { produtos (null = excluído), globais (config, linhas, categorias, cores), fotos (Blob), shaOriginal por arquivo }`, sobre a `Base` publicada. O contador da barra é o número de arquivos que a publicação mexe (como o pedido da API): produtos, arquivos globais, fotos novas citadas e fotos que ficaram órfãs. O SHA original de cada arquivo é o que o painel viu na primeira alteração dele, e é o que a API confere.
10. **Gravação do rascunho.** IndexedDB numa chave só, atrás de `ArmazemRascunho` (a memória nos testes); se o IndexedDB não funcionar, o painel avisa que o rascunho se perde ao fechar a página. As duas edições seguidas no mesmo instante não se perdem: cada edição se aplica ao estado de agora, não ao que a tela mostrava.
11. **Fotos no navegador (spec §9.4).** Lado maior até 2000 px, JPEG a 85% e, se passar de 2 MB, a qualidade cai de 5 em 5% até 40% (e depois a imagem encolhe 20%, até 4 vezes). Aceita até 25 MB de origem. A orientação do EXIF é aplicada ao abrir (`createImageBitmap` com `imageOrientation: 'from-image'`), sobre fundo branco (PNG transparente não vira preto). O nome é `<id>-<8 hex>.jpg`, então trocar uma foto nunca deixa cache velho. HEIC e afins que o navegador não abre dão a mensagem "exporte como JPG". O texto alternativo de partida é o nome do produto (com "foto 2" a partir da segunda) e é obrigatório.
12. **Ordenar com botões ↑ ↓** (alvos de 44 px, por teclado e no celular) em produtos, categorias, linhas, fotos, valores da grade e itens da ficha. As chaves de React acompanham o item (`useChavesEstaveis`), então o foco vai junto com o item que sobe ou desce. **Só os pontos de anatomia são arrastados**, com eventos de ponteiro, e têm alternativa sem arrastar: setas do teclado (1%, ou 5% com Shift), campos numéricos de posição e "Remover".
13. **Publicação e acompanhamento (spec §9.5).** Validar → enviar fotos uma a uma → publicar → limpar o rascunho → consultar `/versao.json` a cada 10 s, até 10 minutos. A publicação em espera fica no `localStorage` (separada do rascunho, que já foi limpo), então recarregar a página no meio retoma a espera. "No ar ✓ (site e PDFs atualizados)" depende **só** do `versao.json`. Depois de 10 minutos: "não entrou no ar", com o link das implantações da Cloudflare (`NEXT_PUBLIC_URL_DAS_IMPLANTACOES`, que a fase 6 define). Sessão que acaba no meio leva à tela de entrada e volta com o rascunho intacto.
14. **A gravação do rascunho não pode depender do `pagehide`.** O Chromium não conclui uma escrita no IndexedDB começada durante o descarregamento da página (verificado: o `put` é chamado e a transação nunca termina), então recarregar logo depois de editar perdia a edição. Por isso:
    - o rascunho **sem fotos novas** é gravado 50 ms depois da última edição (`ATRASO_DO_RASCUNHO_LEVE_MS`; o atraso configurado vale como teto);
    - com fotos novas, cada gravação reescreve os bytes delas, e vale o atraso inteiro (300 ms);
    - `salvarAgora()` começa a escrever **na hora** quando não há outra gravação em curso, e na fila quando há (a última palavra é sempre a mais nova);
    - o que resta é uma janela de dezenas de milissegundos (Review Focus 2).
15. **Linhas e categorias.** As linhas são as do site: edita-se nome, texto de abertura, "em breve", foto de abertura (entre as fotos dos produtos da linha, ou uma nova) e posição; **não se criam nem se excluem**. Categorias: criar, renomear, ordenar (só dentro da linha), e **excluir ou trocar de linha só enquanto estiverem vazias**, dizendo por quê. O id de linha, categoria e cor nasce do nome (ou já existe) e nunca muda.
16. **Cores.** Nome e código `#RRGGBB` (aceita com ou sem `#`, 3 ou 6 dígitos; vale ao sair do campo, não a cada letra); uma cor que algum produto usa na grade **não se exclui**, e a tela lista os produtos com link para a grade deles.
17. **Configurações.** Os campos do `config.json`, cada um com o erro do esquema na hora (WhatsApp só com dígitos `55` + DDD + número, e-mail, links). O produto em destaque só pode ser um **ativo**; se ele ficou inativo, a tela avisa antes de a publicação recusar.
18. **Pré-visualização.** O cartão e a página do produto com o que está no rascunho, fotos novas incluídas (por `URL.createObjectURL`), reusando `FichaTecnica`, `TabelaMedidas`, `AmostrasCor`, `EtiquetaRef`, `LegendaPontos` e `informacoesDoCartao`. É uma aproximação, sem links nem pedido, e a tela diz isso. No computador fica numa coluna ao lado do editor; no celular, acima do formulário, fechada, com um botão.
19. **O `content/` de hoje não é gabarito de teste.** Os testes que liam o `content/` real (`gerar.test.ts` e o da curadoria) passam a ler uma **cópia fixa do conteúdo inicial** em `scripts/fixtures/conteudo-inicial/`, extraída do commit da importação (`fc37cea`). O painel pode mudar o `content/` quando o João publicar sem quebrar esses testes.
20. **Um segundo servidor local para os testes das telas.** Os ponta a ponta de `e2e/painel/telas/` rodam em `127.0.0.1:4176` (o `projeto "telas"`), separados dos da API (porta 4175): publicar muda o repositório de mentira, e "No ar" só vale se nenhuma outra publicação vier depois. Os dois partem de `scripts/fixtures/conteudo-inicial/` (variável `PAINEL_CONTEUDO`). O servidor ganhou `/__teste/arquivo?caminho=…`, que entrega os bytes de um arquivo do repositório de mentira, para o teste abrir a foto publicada.

## Global Constraints

- **Windows com Git Bash:** os comandos do plano são POSIX. Armadilhas desta máquina:
  - em *heredoc* ou `node -e` com aspas, as barras invertidas se perdem (`/^\d+$/` vira `/^d+$/`) e um `'` solto quebra o comando inteiro, sem rodar nada. Para arquivo com regex ou barras, use o `Write`/`Edit` do agente, nunca `cat <<EOF`;
  - o `node_modules` **não** pode ser uma junção (*junction*) para outro lugar: o Turbopack se perde. Numa cópia do projeto, copie de verdade (`robocopy`);
  - não use `sleep` longo; para esperar, rode o comando em segundo plano.
- **Checagem de tipos:** rode `npm run typecheck` sem `| head` nem outro pipe, ou o código de saída se perde. **O `tsc` lê `.next/types`:** depois de mover ou renomear páginas de `src/app/`, ele reclama de `.next/types/validator.ts` até o próximo `npm run build` (ou apague `.next`). Na Tarefa 1 o build vem antes do typecheck por isso.
- **E2E:**
  - um servidor antigo na porta 4173 é reaproveitado pelo Playwright (`reuseExistingServer`), que então testa o build velho. Antes de **todo** `npx playwright test`, rode `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done`: os três têm de dar `000`. Se algum der `200`, ache o processo com `netstat -ano | grep ':<porta>'` e encerre com `taskkill //PID <pid> //F`;
  - os servidores do painel (4175 e 4176) **nunca** são reaproveitados: guardam estado. Se a porta estiver ocupada, o Playwright para com erro; se um teste falhar no meio, confira os `node` que sobraram;
  - **o e2e usa o `out/` do último `npm run build`:** depois de mudar código de tela, refaça o build antes de rodar;
  - **rode sempre com `npx playwright test --workers=4`** (com 8 operários, o antivírus desta máquina estoura timeouts);
  - `e2e/pedido.spec.ts` ("início → grade de três produtos…") é intermitente: se falhar, rode de novo antes de investigar, e **não aumente timeouts**.
- **Chrome da extensão (conferência visual):** `localhost:4173` pode abrir outro sistema do João. Use `127.0.0.1` (4173, 4175 ou 4176), nunca `localhost`, e confira o título da aba.
- **Node ≥ 22** (`.nvmrc` = `22`). Versões fixas e exatas, com TypeScript **6.0.3 (nunca o 7)**: as do `package.json` atual. **Esta fase não adiciona nenhuma dependência**, nem instala nada no projeto: nenhum `npm install` no meio das tarefas. Se uma tarefa parecer exigir uma dependência, **pare e pergunte ao João**.
- **Site 100% estático** (`output: 'export'`). O navegador **nunca** gera PDF (os PDFs são do build). O painel é estático: tudo o que precisa de servidor passa pela API da 5a, sem mexer nela além do que a Tarefa 2 diz (só tipos e constantes).
- **Contrato da API (fase 5a), que as telas respeitam:** `POST /api/login`, `/api/logout`, `GET /api/estado`, `POST /api/blob`, `POST /api/publicar`, `GET /api/historico`, `POST /api/restaurar`; os códigos de erro de `src/lib/api/tipos.ts`; os limites de **300 arquivos** por publicação, **256 KB** por JSON, **1 MB** de texto no total, **1,25 MB** de corpo, **3 MB** por foto (Base64 com envelope) e **300 caracteres** de mensagem de commit. As mensagens de erro da API já vêm em português: as telas as mostram como estão.
- **`src/lib/api/` continua rodando nos Workers:** nada de `node:*`, `process`, `Buffer` nem `require` ali (o teste `independencia.test.ts` da 5a confere). Esta fase só mexe em `src/lib/api/` na Tarefa 2 (tipos e constantes).
- **Nenhuma credencial, token ou conta real** no plano, nos testes ou nos commits; os valores dos testes (`senha-de-teste-do-painel`, `token-falso-do-servidor-local`) são de mentira. **Nenhuma mensagem de erro, aviso ou log** pode conter token, senha ou segredo da sessão.
- **Nenhum preço** em nenhum lugar: código, testes, textos (spec §2).
- **Termos de domínio e textos visíveis em português do Brasil:** `produto`, `linha`, `categoria`, `grade`, `pedido`, `eixo principal` / `eixo secundário`, `lojista`. Nada de "SKU", "item de pedido" em inglês, nem "dashboard".
- **Acessibilidade e estilo:** cores **só pelos tokens** do Tailwind do projeto (`marinho`, `caramelo-acao`, `concreto`, `borda`, `cinza`, `papel`, `tinta`…), nunca hexadecimal solto no código das telas (as únicas exceções são o `style` que pinta a amostra de uma cor do catálogo e o que posiciona um ponto de anatomia, em %); **cantos retos** (sem `rounded`, exceto o círculo do marcador de ponto, que já existe); contraste **WCAG AA**; todo alvo de toque com **44 px** (`min-h-11`, `size-11`); todo campo com `<label>`; todo erro associado ao campo (`aria-invalid`, `aria-describedby`); foco visível.
- **Imports:** em `src/lib`, `scripts`, `functions` e `e2e`, só relativos; `@/` só em `src/app` e `src/componentes`.
- **Testes:**
  - `*.test.ts(x)` ao lado do código; testes de componente começam com `// @vitest-environment jsdom`, usam `fireEvent` (não há `user-event`) e `renderizarNoPainel` (`teste-central.tsx`), que monta uma central de verdade sobre o GitHub de mentira;
  - os ponta a ponta das telas ficam em `e2e/painel/telas/` e só rodam no projeto `telas` do Playwright; os da API, em `e2e/painel/`, no projeto `painel`.
- **Não altere `content/`** (nem os arquivos que `content/` guarda) sem avisar o João. O painel só o muda quando ele publicar, e nenhum teste desta fase escreve nele. **Nunca invente dado de produto**: os testes usam `conteudoExemplo()` (`src/lib/conteudo/exemplo.ts`) e, nos ponta a ponta, a cópia fixa do conteúdo inicial.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição que a **sessão de execução** receber. Não copie as desta sessão de planejamento.

## Review Focus

Para a revisão final da branch, além do que cada tarefa testa. As armadilhas do projeto que ela também confere: nada do Node em `src/lib/api/`; nenhum segredo, token ou preço no diff; nenhum arquivo de `content/` alterado (a cópia em `scripts/fixtures/conteudo-inicial/` é nova, não é `content/`); as páginas públicas do build iguais às da `main`; nenhuma dependência nova no `package.json`; `npm run typecheck` e as portas como nas restrições acima.

1. **Um catálogo publicado quebrado só se conserta pelo histórico.** Se o `content/` publicado não passar nas regras do build, o painel não abre o editor (`conteudo-invalido`): mostra os problemas e leva ao histórico, onde "Voltar para esta versão" ainda funciona. Confira que nenhuma tela de edição abre nesse estado e que o histórico abre.
2. **Perda de rascunho.**
   - O rascunho leve é gravado 50 ms depois da última edição; com foto nova, 300 ms. Recarregar ou fechar a página **dentro** dessa janela perde a última edição (o `pagehide` não grava no IndexedDB: Decisão 14). Se isso incomodar, a saída é um aviso no `beforeunload` só enquanto houver gravação pendente, não voltar ao `pagehide`.
   - Cada gravação reescreve **todas** as fotos novas no IndexedDB (os `Blob` ainda não estão no banco). Com 20 fotos de 2 MB isso pesa; se ficar lento, o caminho é guardar as fotos em chaves próprias e gravar só as que mudaram.
   - O IndexedDB em modo privado do Safari pode recusar a gravação: o painel avisa ("não permite guardar o rascunho"), mas confira no aparelho.
3. **Corridas de publicação.**
   - Editar nos milissegundos entre o commit e o recarregamento da base (`concluir` limpa o rascunho, grava e só então chama `recarregar()`): a edição nasce com o SHA da base velha. Confira se isso pode gerar um falso conflito da pessoa consigo mesma ao reconciliar, e o que a tela mostra nesse caso.
   - `versao.json` precisa ser **igual** ao commit da publicação: se outra pessoa commitar logo depois, o painel nunca vê o dele e termina em "não entrou no ar", mesmo com tudo certo. Conferir se vale aceitar "o commit da publicação é ancestral do atual".
   - Duas abas do painel com rascunhos diferentes no mesmo navegador **compartilham** o IndexedDB: a última a gravar vence. Não há trava entre abas.
4. **Foto: o navegador do João não é o Chromium dos testes.** Câmera do celular (`capture="environment"`), HEIC/HEIF do iPhone (a mensagem manda exportar como JPG), `createImageBitmap` com orientação no Safari e a memória de uma foto de 25 MB no celular só se conferem num aparelho de verdade (fase 6).
5. **Nomes de foto repetidos entre produtos duplicados.** "Duplicar" cria um produto inativo com as **mesmas** fotos. Uma foto só sai do repositório quando nenhum produto (nem linha) a cita; confira que excluir o original não apaga a foto da cópia, e que excluir as duas apaga uma vez só.
6. **A API aceita o que o build recusa.** A validação do painel espelha o build (`validarConteudo` + esquemas), mas é código separado do que roda lá: uma regra nova do build precisa entrar em `validar.ts`. Confira que `validar.test.ts` cobre cada regra do spec §6.4.
7. **Sessão que acaba no meio do trabalho.** Qualquer chamada com 401 leva à tela de entrada com `voltar=` e o rascunho (no navegador) sobrevive. Confira o caso de uma publicação em andamento: a fase volta para "ociosa" e o rascunho continua lá.
8. **Teclado e foco nas listas.** O foco acompanha o item que sobe ou desce (`useChavesEstaveis` mantém a chave do item), mas quando o item chega a uma ponta o botão que a pessoa acabou de acionar fica desabilitado. Confira no navegador onde o foco vai parar; se for para o `body`, passe-o para o botão do sentido oposto.
9. **Todo o painel depende do JavaScript.** Sem JavaScript, `/admin/*` mostra só "Carregando o painel…". É intencional (o painel é de uso interno), mas confira que o site público **não** carrega o código do painel (a Tarefa 24 mede: nenhum pacote público cita o painel).
10. **O axe cobre 7 telas no estado inicial.** Diálogos abertos, estados de erro e o editor com pontos de anatomia não foram varridos pelo axe; a conferência visual e por teclado desses estados é manual (lista na última tarefa).

---

## Estrutura de arquivos desta fase

```
src/app/
  layout.tsx                                 (alterado) só <html>, fontes e fundo
  not-found.tsx                              (alterado) traz o MoldeDoSite por conta própria
  (site)/layout.tsx                          o molde das páginas públicas
  (site)/page.tsx, linha/[linha]/, p/[id]/, pedido/   (movidos, sem mudar uma linha)
  admin/layout.tsx                           noindex + ProvedorDoPainel
  admin/entrar/page.tsx                      tela de entrada
  admin/(painel)/layout.tsx                  MoldeDoPainel (barra, menu, avisos, Suspense)
  admin/(painel)/page.tsx, produto/, linhas/, cores/, configuracoes/, historico/   as telas
src/componentes/
  layout/MoldeDoSite.tsx                     cabeçalho, aviso do pedido e rodapé do site
  comum/Dialogo.tsx                          <dialog> modal sem botões fixos (a publicação)
  vitrine/CartaoProduto.tsx                  (alterado) exporta informacoesDoCartao
  painel/                                    as telas do painel
    ProvedorDoPainel.tsx, MoldeDoPainel.tsx, FormularioDeEntrada.tsx, AvisosDoRascunho.tsx
    BarraDePublicacao.tsx, DialogoPublicar.tsx
    ListaDeProdutos.tsx, DialogoNovoProduto.tsx, FotoDoPainel.tsx
    EditorDeProduto.tsx, SecaoBasico.tsx, SecaoFicha.tsx, SecaoFotos.tsx, EditorDePontos.tsx
    SecaoGrade.tsx, EditorDeEixo.tsx, MatrizDeDisponibilidade.tsx, SecaoPdfERevisao.tsx, PreVisualizacao.tsx
    TelaDeLinhas.tsx, CartaoDeLinha.tsx, CategoriasDaLinha.tsx, TelaDeCores.tsx, TelaDeConfiguracoes.tsx
    TelaDeHistorico.tsx
    classes.ts, Contador.tsx, useChavesEstaveis.ts, useUrlDaFoto.ts, teste-central.tsx
src/lib/
  api/                                       (alterado, só tipos e constantes) ConteudoBruto, limites.ts
  conteudo/serializar.ts                     serializarJson, sem o fs (o painel roda no navegador)
  painel/                                    a lógica, sem React
    api.ts, bytes.ts                         cliente da API (ErroDaApi em português) e Base64 de um Blob
    base.ts, rascunho.ts, reconciliar.ts     o catálogo publicado, o rascunho e a reconciliação
    armazem.ts, memoria.ts                   IndexedDB do rascunho e localStorage da publicação em espera
    limites-pdf.ts, pedido.ts, validar.ts    avisos do PDF, o pedido de /api/publicar e a validação
    central.ts                               o store: abrir, editar, guardar, publicar, esperar, restaurar
    navegacao.ts, links.ts                   telas do menu, retorno depois de entrar, textos de conflito
    listas.ts, produtos.ts, estrutura.ts, globais.ts   ordenar, produtos, linhas e categorias, cores e config
    fotos.ts, fotos-navegador.ts, pontos.ts, grade-editor.ts
    teste-painel.ts                          servidor de mentira ligado a um "navegador" (testes)
scripts/
  fixtures/conteudo-inicial/                 cópia fixa dos 16 produtos importados (commit fc37cea)
  painel/servidor.ts, servir-painel.ts       (alterados) /__teste/arquivo e PAINEL_CONTEUDO
e2e/painel/apoio.ts                          (alterado) URL_DAS_TELAS e conteudoDe
e2e/painel/telas/                            apoio-telas.ts, layout, rascunho e fluxo (projeto "telas")
playwright.config.ts                         (alterado) segundo servidor (4176) e projeto "telas"
vitest.setup.ts                              (alterado) URL.createObjectURL e PointerEvent no jsdom
```

## Notas para as próximas fases

- **Fase 6 (publicação):**
  - **O que os testes daqui não provam**, e que se confere na Cloudflare e no GitHub de teste: o `/admin/produto?id=…` sendo servido pelo `produto.html` exportado (URLs sem `.html` no Cloudflare Pages) e o `X-Robots-Tag: noindex` do `_headers` (o servidor local não aplica o `_headers`; só a metadata `noindex` foi testada); o cookie `Secure` no domínio `.pages.dev`; uma publicação, um conflito e uma restauração de verdade; o tempo de espera do build real (o painel espera até 10 minutos pelo `versao.json`).
  - **Variável do build `NEXT_PUBLIC_URL_DAS_IMPLANTACOES`:** o link "ver as implantações" da mensagem "não entrou no ar" (`src/lib/painel/links.ts`) cai no painel geral da Cloudflare enquanto ela não existir. Defina-a no build, com o endereço das implantações do projeto.
  - **Os testes ponta a ponta do site público** (`e2e/seo.spec.ts`, `vitrine`, `produto`…) leem o `content/` real que o build gera. Quando o painel passar a editar o `content/`, eles podem quebrar (nomes de produto, "16 produtos", a descrição da coleira). Decida com o João: um build de teste com `scripts/fixtures/conteudo-inicial/` (o `obterConteudo()` já aceita uma pasta) ou testes que não citem produto.
  - **Em aparelho de verdade:** câmera do celular (`capture`), foto HEIC do iPhone, foto de 25 MB, rascunho no Safari em aba privada, teclado e leitor de tela nas listas, e o painel em 320 px (só o Chromium foi conferido).
  - **Guia de operação** (`docs/operacao.md`): além do que a 5a listou (renovar o token, trocar a senha, restaurar versões, limites do plano gratuito), a ordem de trabalho do painel: o rascunho fica **neste navegador** (outro computador não o vê), fotos novas ficam no navegador até publicar, e um conflito se resolve item por item.
- **Pendências de negócio (spec §17):** nenhuma bloqueia esta fase.

---

### Task 1: O painel deixa de herdar o molde do site

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/componentes/layout/MoldeDoSite.tsx`
- Create: `src/app/(site)/layout.tsx`
- Modify: `src/app/not-found.tsx`
- Move (`git mv`, sem mudar uma linha): `src/app/page.tsx`, `src/app/linha/[linha]/page.tsx`, `src/app/p/[id]/page.tsx`, `src/app/pedido/page.tsx`, todos para dentro de `src/app/(site)/`

**Interfaces:**
- Consumes: `Cabecalho`, `Rodape`, `AvisoPedido`, `obterConteudo`, `linhasVisiveis` e `lerPdfsPublicados`, que o layout raiz usava.
- Produces: `MoldeDoSite({ children })` (cabeçalho, aviso do pedido, `<main id="conteudo">` e rodapé) e o layout raiz reduzido a `<html>`, fontes e fundo.

**Regras:**
- **As páginas públicas não podem mudar.** Esta tarefa não tem teste novo: quem confere é a comparação do HTML do `out/` antes e depois (passo 5), sem os `<script>` e sem os nomes com hash.
- O `(site)` é um grupo de rotas: não aparece na URL. `/robots.txt` e `/sitemap.xml` ficam onde estão (não são páginas).
- A `not-found.tsx` fica **fora** do `(site)` (o Next só a aceita na raiz), então ela mesma embrulha o conteúdo em `MoldeDoSite`. O 404 do `/admin/...` também cai nela, e isso é aceitável (o painel não a usa).
- O texto do link "Pular para o conteúdo" e o `id="conteudo"` vão para o molde, iguais.

- [ ] **Step 1: Guardar o build de referência e o script de comparação**

Fora do repositório (o `out/` e o script não vão para o commit). Salve este script em `/tmp/comparar-out.mjs` com a ferramenta de escrita de arquivos do agente, **não** com *heredoc* (as barras invertidas das expressões regulares se perderiam). No Git Bash, `/tmp` é a pasta temporária do usuário e `node /tmp/…` funciona:

```js
// Compara o HTML público de dois builds (`node comparar-out.mjs <pasta antes> <pasta depois>`), ignorando scripts e nomes com hash.
import fs from 'node:fs';
import path from 'node:path';

const [antes, depois] = process.argv.slice(2).map((p) => path.resolve(p));
if (!antes || !depois) {
  console.error('Uso: node comparar-out.mjs <pasta antes> <pasta depois>');
  process.exit(2);
}

function normalizar(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/\/_next\/static\/[^"' )]+/g, '/_next/static/X')
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/"buildId":"[^"]*"/g, '')
    .replace(/_R_[a-z0-9]+_/g, '_R_')
    .replace(/<!--\$-->|<!--\/\$-->/g, '')
    .replace(/<meta name="next-size-adjust"[^>]*>/g, '')
    .replace(/\s+/g, ' ');
}

const listar = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]));

// Só as páginas públicas: as do painel (`admin/`) não existiam no build de antes.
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

Run: `npm run build && rm -rf /tmp/out-antes-5b && cp -r out /tmp/out-antes-5b && ls /tmp/out-antes-5b | head -3`
Expected: o build termina com `Generating static pages … (24/24)` e a pasta `/tmp/out-antes-5b` aparece com `index.html` entre os arquivos.

- [ ] **Step 2: Mover as páginas públicas para o grupo `(site)`**

```bash
mkdir -p "src/app/(site)/linha/[linha]" "src/app/(site)/p/[id]" "src/app/(site)/pedido"
git mv src/app/page.tsx "src/app/(site)/page.tsx"
git mv "src/app/linha/[linha]/page.tsx" "src/app/(site)/linha/[linha]/page.tsx"
git mv "src/app/p/[id]/page.tsx" "src/app/(site)/p/[id]/page.tsx"
git mv src/app/pedido/page.tsx "src/app/(site)/pedido/page.tsx"
```

- [ ] **Step 3: Implementar o molde**

`src/componentes/layout/MoldeDoSite.tsx`:
```tsx
import type { ReactNode } from 'react';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { lerPdfsPublicados } from '@/lib/pdf/publicados';
import { AvisoPedido } from '@/componentes/pedido/AvisoPedido';
import { Cabecalho } from './Cabecalho';
import { Rodape } from './Rodape';

/** O molde das páginas públicas: cabeçalho, aviso do pedido e rodapé. O painel (`/admin`) não usa nada disto. */
export function MoldeDoSite({ children }: { children: ReactNode }) {
  const conteudo = obterConteudo();
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
      >
        Pular para o conteúdo
      </a>
      <Cabecalho linhas={linhasVisiveis(conteudo)} />
      <AvisoPedido />
      <main id="conteudo">{children}</main>
      <Rodape config={conteudo.config} pdfs={lerPdfsPublicados()} />
    </>
  );
}
```

`src/app/(site)/layout.tsx`:
```tsx
import type { ReactNode } from 'react';
import { MoldeDoSite } from '@/componentes/layout/MoldeDoSite';

export default function LayoutDoSite({ children }: { children: ReactNode }) {
  return <MoldeDoSite>{children}</MoldeDoSite>;
}
```

`src/app/layout.tsx` (substitui o arquivo inteiro):
```tsx
import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { DESCRICAO_PADRAO, TITULO_PADRAO } from '@/lib/site/metadados';
import { urlDoSite } from '@/lib/site/url';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: TITULO_PADRAO, template: '%s | Real Acessórios' },
  description: DESCRICAO_PADRAO,
};

/** Só o `<html>`, as fontes e o fundo. O cabeçalho e o rodapé do site ficam em `(site)/layout.tsx`; o painel tem o dele. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">{children}</body>
    </html>
  );
}
```

`src/app/not-found.tsx` (substitui o arquivo inteiro):
```tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { MoldeDoSite } from '@/componentes/layout/MoldeDoSite';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';

export const metadata: Metadata = { title: 'Produto não encontrado' };

/** Fica fora do grupo `(site)`, então traz o molde do site por conta própria. */
export default function NaoEncontrado() {
  const linhas = linhasVisiveis(obterConteudo()).filter((l) => !l.emBreve);
  return (
    <MoldeDoSite>
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase text-cinza">Erro 404</p>
        <h1 className="texto-display mt-3 text-6xl text-marinho">Produto não encontrado</h1>
        <p className="mt-4 text-lg">O endereço pode ter mudado ou o produto saiu do catálogo.</p>
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {linhas.map(({ linha }) => (
            <li key={linha.id}>
              <Link
                href={`/linha/${linha.id}`}
                className="inline-flex min-h-11 items-center bg-marinho px-5 text-sm font-bold uppercase text-white [font-stretch:80%]"
              >
                {linha.nome}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </MoldeDoSite>
  );
}
```

- [ ] **Step 4: Fazer o build e comparar o HTML público**

O `tsc` lê `.next/types`, e eles ainda apontam para os caminhos antigos das páginas: o build vem **antes** do typecheck.

Run: `npm run build && node /tmp/comparar-out.mjs /tmp/out-antes-5b out`
Expected: o build termina como antes (`(24/24)` páginas) e a comparação imprime `22 páginas HTML comparadas, 0 diferentes`. Se alguma diferir, o script mostra o ponto e o trecho antes e depois: corrija o molde, não o script.

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm run typecheck && npm test`
Expected: sem erros de tipo e 660 testes passando em 98 arquivos (660 como antes: nenhum teste novo).

- [ ] **Step 6: Commit**

```bash
git add src/app src/componentes/layout
git commit -m "refactor: o painel deixa de herdar o molde do site (grupos de rotas)"
```

---

### Task 2: Contrato do cliente, limites e serialização

**Files:**
- Modify: `src/lib/api/tipos.ts` (`ConteudoBruto`)
- Modify: `src/lib/api/estado.ts`
- Create: `src/lib/api/limites.ts`
- Modify: `src/lib/api/blob.ts`
- Modify: `src/lib/api/publicar.ts`
- Create: `src/lib/conteudo/serializar.ts`
- Modify: `src/lib/conteudo/escrever.ts`
- Modify: `e2e/painel/apoio.ts` (`conteudoDe`)
- Modify: `e2e/painel/api.spec.ts`

**Interfaces:**
- Consumes: nada novo.
- Produces:
  - `ConteudoBruto = { config: unknown; linhas: unknown; categorias: unknown; cores: unknown; produtos: unknown[] }`, e `EstadoApi.conteudo` passa a ser `ConteudoBruto`;
  - `limites.ts`: `LIMITE_ARQUIVOS`, `LIMITE_TEXTO_JSON`, `LIMITE_TOTAL_TEXTO`, `LIMITE_CORPO`, `LIMITE_MENSAGEM` e `LIMITE_BLOB_BYTES`;
  - `serializar.ts`: `serializarJson(valor)` (2 espaços e uma quebra de linha no fim).

**Regras:**
- **Só tipos e constantes mudam; nenhum comportamento.** O `/api/estado` devolvia o conteúdo "como está no repositório", sem validar, mas o tipo dizia `Conteudo`: o painel valida com `lerBase` (Tarefa 3), então o tipo honesto é `ConteudoBruto`.
- Os limites saem de `publicar.ts` e `blob.ts` para um arquivo que **o navegador também importa** (o painel confere antes de enviar). `publicar.ts` e `blob.ts` reexportam os mesmos nomes, então nenhum teste da 5a muda.
- `serializarJson` sai de `escrever.ts` (que usa `node:fs`) para um arquivo sem `fs`: o painel roda no navegador e escreve o JSON igual ao importador. `escrever.ts` reexporta.
- `src/lib/api/` continua sem Node.
- Os ponta a ponta da API (`api.spec.ts`) passam a usar `conteudoDe(estado)` no lugar de `estado.conteudo`.
- Esta tarefa não tem teste novo: o que ela garante é que **nada** quebra (suíte inteira e `tsc`).

- [ ] **Step 1: Alterar os tipos e o estado**

`src/lib/api/tipos.ts` (o que muda):
```diff
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -1,5 +1,3 @@
-import type { Conteudo } from '../conteudo/esquemas';
-
 /** Contratos da API do painel (spec §10), compartilhados entre as Pages Functions e o painel. */
 
 export type CodigoErro =
@@ -30,13 +28,16 @@
 /** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
 export type CorpoErro = { erro: CodigoErro; mensagem: string; conflitos?: string[] };
 
-/** `GET /api/estado`. O conteúdo vem como está no repositório: quem valida é o painel (antes) e o build (depois). */
+/** O conteúdo como veio do repositório: ainda não passou pelos esquemas (o painel valida com `lerBase`; o build, depois). */
+export type ConteudoBruto = { config: unknown; linhas: unknown; categorias: unknown; cores: unknown; produtos: unknown[] };
+
+/** `GET /api/estado`. */
 export type EstadoApi = {
   /** Commit atual da branch. */
   sha: string;
   /** Caminho (`content/…`) → SHA do blob, de todos os arquivos de `content/`, fotos incluídas. */
   arquivos: Record<string, string>;
-  conteudo: Conteudo;
+  conteudo: ConteudoBruto;
 };
 
 /**
```

`src/lib/api/estado.ts` (o que muda):
```diff
--- a/src/lib/api/estado.ts
+++ b/src/lib/api/estado.ts
@@ -1,9 +1,8 @@
-import type { Conteudo } from '../conteudo/esquemas';
 import type { Dependencias } from './ambiente';
 import { configGithub, criarClienteGithub, viaGithub } from './github';
 import { exigirSessao } from './protecao';
 import { comTratamento, ErroApi, respostaJson } from './respostas';
-import type { EstadoApi } from './tipos';
+import type { ConteudoBruto, EstadoApi } from './tipos';
 
 function lerJsonDoRepositorio(textos: Record<string, string>, caminho: string): unknown {
   const texto = textos[caminho];
@@ -15,8 +14,8 @@
   }
 }
 
-/** Junta os JSON de `content/` no formato `Conteudo`. Sem validar os esquemas: isso é do painel (antes) e do build (depois). */
-export function montarConteudo(textos: Record<string, string>): Conteudo {
+/** Junta os JSON de `content/`. Sem validar os esquemas: isso é do painel (antes) e do build (depois). */
+export function montarConteudo(textos: Record<string, string>): ConteudoBruto {
   const produtos = Object.keys(textos)
     .filter((caminho) => caminho.startsWith('content/produtos/'))
     .sort()
@@ -27,7 +26,7 @@
     categorias: lerJsonDoRepositorio(textos, 'content/categorias.json'),
     cores: lerJsonDoRepositorio(textos, 'content/cores.json'),
     produtos,
-  } as Conteudo;
+  };
 }
 
 /** `GET /api/estado`: o commit atual, o SHA de cada arquivo de `content/` e o conteúdo (spec §10). Também confere a sessão do painel. */
```

- [ ] **Step 2: Mover os limites e a serialização**

`src/lib/api/limites.ts` (novo):
```ts
/** Os limites da API (spec §9.4 e §10). O painel os confere antes de enviar; o servidor, de novo ao receber. */
export const LIMITE_ARQUIVOS = 300;
export const LIMITE_TEXTO_JSON = 256 * 1024;
export const LIMITE_TOTAL_TEXTO = 1024 * 1024;
export const LIMITE_CORPO = LIMITE_TOTAL_TEXTO + 256 * 1024;
export const LIMITE_MENSAGEM = 300;
/** Foto reduzida no navegador (≤ 2 MB) em Base64, mais o envelope JSON: o envio aceita até 3 MB (spec §9.4). */
export const LIMITE_BLOB_BYTES = 3 * 1024 * 1024;
```

`src/lib/api/blob.ts` (o que muda):
```diff
--- a/src/lib/api/blob.ts
+++ b/src/lib/api/blob.ts
@@ -1,12 +1,12 @@
 import type { Dependencias } from './ambiente';
 import { tamanhoDeclarado } from './corpo';
+import { LIMITE_BLOB_BYTES } from './limites';
 import { configGithub, criarClienteGithub, viaGithub } from './github';
 import { exigirJson, exigirOrigem, exigirSessao } from './protecao';
 import { comTratamento, ErroApi, respostaJson } from './respostas';
 import type { RespostaSha } from './tipos';
 
-/** Foto reduzida no navegador (≤ 2 MB) em Base64, mais o envelope JSON: o envio aceita até 3 MB (spec §9.4). */
-export const LIMITE_BLOB_BYTES = 3 * 1024 * 1024;
+export { LIMITE_BLOB_BYTES };
 
 /** Conta os bytes que passam e derruba o fluxo se passar do limite. `estado.excedeu` diz por que o fluxo caiu. */
 function limitar(corpo: ReadableStream<Uint8Array>, limite: number) {
```

`src/lib/api/publicar.ts` (o que muda):
```diff
--- a/src/lib/api/publicar.ts
+++ b/src/lib/api/publicar.ts
@@ -1,17 +1,14 @@
 import type { Dependencias } from './ambiente';
 import { caminhoPermitido, ehFoto, SHA_GIT } from './caminhos';
 import { lerJson } from './corpo';
+import { LIMITE_ARQUIVOS, LIMITE_CORPO, LIMITE_MENSAGEM, LIMITE_TEXTO_JSON, LIMITE_TOTAL_TEXTO } from './limites';
 import { configGithub, criarClienteGithub, viaGithub, type ClienteGithub, type EntradaArvore } from './github';
 import { PREFIXO_DO_PAINEL } from './historico';
 import { exigirJson, exigirOrigem, exigirSessao } from './protecao';
 import { comTratamento, ErroApi, respostaJson } from './respostas';
 import type { ArquivoPublicacao, RespostaSha } from './tipos';
 
-export const LIMITE_ARQUIVOS = 300;
-export const LIMITE_TEXTO_JSON = 256 * 1024;
-export const LIMITE_TOTAL_TEXTO = 1024 * 1024;
-export const LIMITE_CORPO = LIMITE_TOTAL_TEXTO + 256 * 1024;
-export const LIMITE_MENSAGEM = 300;
+export { LIMITE_ARQUIVOS, LIMITE_CORPO, LIMITE_MENSAGEM, LIMITE_TEXTO_JSON, LIMITE_TOTAL_TEXTO };
 /** A primeira tentativa e até 2 repetições quando alguém commita no meio (spec §10). */
 export const MAXIMO_DE_TENTATIVAS = 3;
 
```

`src/lib/conteudo/serializar.ts` (novo):
```ts
/** O texto de um arquivo JSON de `content/`: 2 espaços e uma quebra de linha no fim (o painel e o importador escrevem igual). */
export function serializarJson(valor: unknown): string {
  return `${JSON.stringify(valor, null, 2)}\n`;
}
```

`src/lib/conteudo/escrever.ts` (o que muda):
```diff
--- a/src/lib/conteudo/escrever.ts
+++ b/src/lib/conteudo/escrever.ts
@@ -1,10 +1,9 @@
 import fs from 'node:fs';
 import path from 'node:path';
 import type { Conteudo } from './esquemas';
+import { serializarJson } from './serializar';
 
-export function serializarJson(valor: unknown): string {
-  return `${JSON.stringify(valor, null, 2)}\n`;
-}
+export { serializarJson };
 
 /** Grava os JSON de `content/` (não mexe nas fotos). */
 export function escreverConteudo(dir: string, conteudo: Conteudo): void {
```

- [ ] **Step 3: Ajustar os ponta a ponta da API**

`e2e/painel/apoio.ts` (o que muda; as outras constantes ficam):
```diff
--- a/e2e/painel/apoio.ts
+++ b/e2e/painel/apoio.ts
@@ -1,5 +1,6 @@
 import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
 import type { EstadoApi, ItemHistorico } from '../../src/lib/api/tipos';
+import type { Conteudo } from '../../src/lib/conteudo/esquemas';
 
 /** Valores de mentira do servidor local do painel (`npm run painel:local`), usados só nos testes. */
 export const SENHA_DO_PAINEL = 'senha-de-teste-do-painel';
@@ -43,3 +44,8 @@
   const r = await request.post('/__teste/commit-externo', { data: { alteracoes, mensagem } });
   return (await r.json()).sha;
 }
+
+/** O conteúdo de um `/api/estado` do repositório simulado, que é válido: pode ser tratado como `Conteudo`. */
+export function conteudoDe(e: EstadoApi): Conteudo {
+  return e.conteudo as Conteudo;
+}
```

`e2e/painel/api.spec.ts` (o que muda):
```diff
--- a/e2e/painel/api.spec.ts
+++ b/e2e/painel/api.spec.ts
@@ -1,7 +1,7 @@
 import { expect, test } from '@playwright/test';
 import { esquemaProduto, type Produto } from '../../src/lib/conteudo/esquemas';
 import { serializarJson } from '../../src/lib/conteudo/escrever';
-import { cabecalhosDe, commitExterno, entrar, estado, historico, postar, repositorio, SENHA_DO_PAINEL } from './apoio';
+import { cabecalhosDe, commitExterno, conteudoDe, entrar, estado, historico, postar, repositorio, SENHA_DO_PAINEL } from './apoio';
 
 // Todos os testes mexem no mesmo repositório de mentira, então rodam um depois do outro.
 test.describe.configure({ mode: 'serial' });
@@ -18,7 +18,7 @@
     const cookie = await entrar(request, ip);
     const e = await estado(request, cookie);
     expect(e.sha).toMatch(/^[0-9a-f]{40}$/);
-    expect(e.conteudo.produtos.length).toBeGreaterThan(10);
+    expect(conteudoDe(e).produtos.length).toBeGreaterThan(10);
     expect(Object.keys(e.arquivos)).toContain('content/config.json');
     expect(Object.keys(e.arquivos).some((c) => c.startsWith('content/fotos/'))).toBe(true);
 
@@ -43,7 +43,7 @@
     const ip = '10.0.0.3';
     const cookie = await entrar(request, ip);
     const antes = await estado(request, cookie);
-    const modelo = antes.conteudo.produtos[0];
+    const modelo = conteudoDe(antes).produtos[0];
     const arquivoFoto = 'produto-do-teste-e2e-1a2b3c4d.jpg';
 
     const blob = await postar(request, '/api/blob', cookie, { content: Buffer.from('bytes de uma foto de teste').toString('base64'), encoding: 'base64' }, ip);
@@ -52,7 +52,7 @@
 
     const novo: Produto = { ...modelo, id: 'produto-do-teste-e2e', nome: 'Produto do teste e2e', ordem: 999, fotos: [{ arquivo: arquivoFoto, alt: 'Foto de teste', pontos: [] }] };
     expect(esquemaProduto.safeParse(novo).success).toBe(true);
-    const config = { ...antes.conteudo.config, catalogo: { ...antes.conteudo.config.catalogo, edicao: '2027' } };
+    const config = { ...conteudoDe(antes).config, catalogo: { ...conteudoDe(antes).config.catalogo, edicao: '2027' } };
 
     const publicado = await postar(
       request,
@@ -86,7 +86,7 @@
     const restaurado = await repositorio(request);
     expect(restaurado.arquivos['content/produtos/produto-do-teste-e2e.json']).toBeUndefined();
     expect(restaurado.arquivos[`content/fotos/${arquivoFoto}`]).toBeUndefined();
-    expect(JSON.parse(restaurado.arquivos['content/config.json']).catalogo.edicao).toBe(antes.conteudo.config.catalogo.edicao);
+    expect(JSON.parse(restaurado.arquivos['content/config.json']).catalogo.edicao).toBe(conteudoDe(antes).config.catalogo.edicao);
     expect((await historico(request, cookie))[0].mensagem).toMatch(/^Painel: volta o catálogo para a versão de \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(/);
   });
 
@@ -94,7 +94,7 @@
     const ip = '10.0.0.4';
     const cookie = await entrar(request, ip);
     const antes = await estado(request, cookie);
-    const [a, b] = antes.conteudo.produtos;
+    const [a, b] = conteudoDe(antes).produtos;
     const externo = await commitExterno(request, { [`content/produtos/${a.id}.json`]: serializarJson({ ...a, nome: 'Mudado por outra pessoa' }) }, 'Ajuste direto no repositório');
 
     const r = await postar(
@@ -122,7 +122,7 @@
     const ip = '10.0.0.5';
     const cookie = await entrar(request, ip);
     const antes = await estado(request, cookie);
-    const r = await postar(request, '/api/publicar', cookie, { mensagem: 'Painel: muda a edição', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: serializarJson({ ...antes.conteudo.config, catalogo: { ...antes.conteudo.config.catalogo, edicao: '2028' } }), shaOriginal: antes.arquivos['content/config.json'] }] }, ip);
+    const r = await postar(request, '/api/publicar', cookie, { mensagem: 'Painel: muda a edição', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: serializarJson({ ...conteudoDe(antes).config, catalogo: { ...conteudoDe(antes).config.catalogo, edicao: '2028' } }), shaOriginal: antes.arquivos['content/config.json'] }] }, ip);
     const { sha } = await r.json();
     const versao = async () => ((await (await request.get('/versao.json')).json()) as { commit: string }).commit;
     await expect.poll(versao, { timeout: 5000 }).toBe(sha);
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm run typecheck && npm test`
Expected: sem erros de tipo e 660 testes passando em 98 arquivos (os mesmos 660: nenhum teste novo). Se o `tsc` reclamar de `estado.conteudo` em algum outro lugar, ele estava assumindo `Conteudo`: troque por `lerBase` ou por `conteudoDe`, nunca por um `as Conteudo` solto.

- [ ] **Step 5: Commit**

```bash
git add src/lib e2e/painel
git commit -m "refactor: o estado da API é conteúdo bruto, e limites e serialização saem do Node"
```

---

### Task 3: Cliente da API e a base publicada

**Files:**
- Create: `src/lib/painel/api.ts`
- Test: `src/lib/painel/api.test.ts`
- Create: `src/lib/painel/bytes.ts`
- Test: `src/lib/painel/bytes.test.ts`
- Create: `src/lib/painel/base.ts`
- Test: `src/lib/painel/base.test.ts`
- Create: `src/lib/painel/teste-painel.ts`

**Interfaces:**
- Consumes: `EstadoApi`, `PedidoPublicar`, `ItemHistorico`, `CodigoErro` (`src/lib/api/tipos.ts`), os esquemas de `src/lib/conteudo/esquemas.ts` e `validarConteudo` (`src/lib/conteudo/validar.ts`).
- Produces:
  - `api.ts`: `ErroDaApi(status, codigo, mensagem, conflitos?, esperarS?)` com `sessaoExpirada` (401 `nao-autenticado`) e `repetivel` (sem internet ou 5xx); `ClienteApi` (`login`, `logout`, `estado`, `enviarFoto(base64)`, `publicar(pedido)`, `historico`, `restaurar(sha)` e `versao()`, que lê `/versao.json`); `criarClienteApi(buscar = fetch)`.
  - `bytes.ts`: `blobParaBase64(blob)`.
  - `base.ts`: `Base = { sha, arquivos, conteudo }` e `lerBase(estado): { base: Base | null, problemas }`.
  - `teste-painel.ts` (só testes): `criarServidorDeTeste`, `baseDeConteudo`, `estadoDeConteudo`, `evoluirBase`, `SENHA_DE_TESTE`.

**Regras:**
- `ErroDaApi.message` já é a mensagem em português da API (a tela a mostra como está). Dois códigos nascem no navegador: `rede` (sem resposta: "Sem conexão com o servidor. Confira a internet e tente de novo.") e `resposta` (a resposta não era da API).
- **Toda chamada vai com `cache: 'no-store'` e `credentials: 'same-origin'`**; `versao()` leva `?t=<agora>` para o navegador nunca servir a versão de cache do `/versao.json`.
- `lerBase` passa o conteúdo bruto pelos mesmos esquemas e pelas mesmas regras do build (§6.4: `validarConteudo`) e confere que **o id de cada produto é o nome do arquivo**. `base` é `null` se houver **qualquer erro**: o painel não edita um catálogo que o build recusaria (a central mostra os problemas e o histórico). Avisos (referência repetida, "a revisar") não impedem.
- `blobParaBase64` converte em pedaços: uma foto de 2 MB estoura a pilha com `String.fromCharCode(...bytes)`.
- `teste-painel.ts` põe a API de verdade (`tratarApi`) sobre o GitHub simulado da 5a, com um "navegador" que guarda o cookie e um `/versao.json` que o teste controla. Pode usar o Node (só os testes o importam).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/api.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { criarClienteApi, ErroDaApi } from './api';
import { criarServidorDeTeste } from './teste-painel';

async function falha(promessa: Promise<unknown>): Promise<ErroDaApi> {
  try {
    await promessa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErroDaApi);
    return e as ErroDaApi;
  }
  throw new Error('não falhou');
}

describe('cliente da API do painel, contra a API de verdade', () => {
  it('sem sessão, o estado dá 401 "sessão expirada"; com a senha certa, abre e devolve o estado', async () => {
    const s = await criarServidorDeTeste();
    const erro = await falha(s.api.estado());
    expect([erro.status, erro.codigo, erro.sessaoExpirada, erro.repetivel]).toEqual([401, 'nao-autenticado', true, false]);

    await s.entrar();
    const estado = await s.api.estado();
    expect(estado.sha).toBe(s.github.cabeca());
    expect(estado.arquivos['content/config.json']).toMatch(/^[0-9a-f]{40}$/);
    expect(estado.conteudo.produtos).toHaveLength(3);
  });

  it('senha errada é 401 "senha-incorreta" e não conta como sessão expirada', async () => {
    const s = await criarServidorDeTeste();
    const erro = await falha(criarClienteApi(s.buscar).login('senha-errada-123'));
    expect([erro.status, erro.codigo, erro.sessaoExpirada]).toEqual([401, 'senha-incorreta', false]);
    expect(erro.message).toBe('Senha incorreta.');
  });

  it('o limite de tentativas traz o tempo de espera', async () => {
    const s = await criarServidorDeTeste();
    for (let i = 0; i < 5; i += 1) await falha(s.api.login('senha-errada-123'));
    const erro = await falha(s.api.login('senha-errada-123'));
    expect([erro.status, erro.codigo]).toEqual([429, 'limite-de-tentativas']);
    expect(erro.esperarS).toBeGreaterThan(0);
  });

  it('o logout encerra a sessão', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    await s.api.logout();
    expect((await falha(s.api.estado())).sessaoExpirada).toBe(true);
  });

  it('envia uma foto e publica com ela, devolvendo os SHAs', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const estado = await s.api.estado();
    const blobSha = await s.api.enviarFoto(btoa('bytes de uma foto'));
    expect(blobSha).toMatch(/^[0-9a-f]{40}$/);
    const sha = await s.api.publicar({
      mensagem: 'Painel: cria Guia',
      arquivos: [
        { caminho: 'content/fotos/guia-1a2b3c4d.jpg', acao: 'gravar', blobSha, shaOriginal: null },
        { caminho: 'content/config.json', acao: 'gravar', texto: serializarJson({ ...conteudoExemplo().config, catalogo: { ...conteudoExemplo().config.catalogo, edicao: '2027' } }), shaOriginal: estado.arquivos['content/config.json'] },
      ],
    });
    expect(sha).toBe(s.github.cabeca());
    expect(s.github.texto('content/config.json')).toContain('2027');
    expect((await s.api.historico())[0]).toMatchObject({ sha, origem: 'painel', mensagem: 'Painel: cria Guia' });
  });

  it('o 409 traz a lista de conflitos', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const estado = await s.api.estado();
    s.github.commitExterno({ 'content/config.json': '{"por":"fora"}' });
    const erro = await falha(s.api.publicar({ mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] }));
    expect([erro.status, erro.codigo, erro.conflitos]).toEqual([409, 'conflito', ['content/config.json']]);
  });

  it('restaura uma versão e devolve o SHA do commit novo', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const inicial = s.github.cabeca();
    s.github.commitExterno({ 'content/config.json': '{"muda":1}' }, 'Painel: muda');
    const sha = await s.api.restaurar(inicial);
    expect(sha).toBe(s.github.cabeca());
    expect(s.github.texto('content/config.json')).toContain('Real Acessórios');
  });

  it('lê o versao.json do site publicado', async () => {
    const s = await criarServidorDeTeste();
    s.versaoNoAr.commit = 'a'.repeat(40);
    expect((await s.api.versao()).commit).toBe('a'.repeat(40));
  });
});

describe('erros que não vêm da API', () => {
  it('sem rede: status 0, código "rede", vale tentar de novo', async () => {
    const api = criarClienteApi(() => Promise.reject(new TypeError('Failed to fetch')));
    const erro = await falha(api.estado());
    expect([erro.status, erro.codigo, erro.repetivel]).toEqual([0, 'rede', true]);
    expect(erro.message).toBe('Sem conexão com o servidor. Confira a internet e tente de novo.');
  });

  it('um 502 em HTML (a Cloudflare no meio) vira "resposta", e vale tentar de novo', async () => {
    const api = criarClienteApi(async () => new Response('<html>Bad gateway</html>', { status: 502 }));
    const erro = await falha(api.publicar({ mensagem: 'x', arquivos: [] }));
    expect([erro.status, erro.codigo, erro.repetivel]).toEqual([502, 'resposta', true]);
    expect(erro.message).toBe('O servidor respondeu algo inesperado. Tente de novo.');
  });

  it('um 200 que não é JSON também é "resposta"', async () => {
    const api = criarClienteApi(async () => new Response('ok', { status: 200 }));
    expect((await falha(api.estado())).codigo).toBe('resposta');
    expect((await falha(api.publicar({ mensagem: 'x', arquivos: [] }))).codigo).toBe('resposta');
    expect((await falha(api.historico())).codigo).toBe('resposta');
  });

  it('um publicar que responde 200 sem "sha" não é aceito', async () => {
    const api = criarClienteApi(async () => Response.json({ outro: 1 }));
    expect((await falha(api.publicar({ mensagem: 'x', arquivos: [] }))).codigo).toBe('resposta');
  });

  it('erros da API com a mensagem em português chegam como estão, e 4xx não é repetível', async () => {
    const api = criarClienteApi(async () => Response.json({ erro: 'foto-nao-enviada', mensagem: 'Uma das fotos não chegou ao servidor.' }, { status: 400 }));
    const erro = await falha(api.enviarFoto('x'));
    expect([erro.status, erro.codigo, erro.message, erro.repetivel]).toEqual([400, 'foto-nao-enviada', 'Uma das fotos não chegou ao servidor.', false]);
  });

  it('o logout sai sem corpo e sem Content-Type; o resto manda JSON', async () => {
    const vistos: { caminho: string; metodo?: string; corpo: unknown; tipo: string | null }[] = [];
    const api = criarClienteApi(async (caminho, init) => {
      vistos.push({ caminho, metodo: init?.method, corpo: init?.body, tipo: new Headers(init?.headers).get('content-type') });
      return caminho === '/api/logout' ? new Response(null, { status: 204 }) : Response.json({ sha: 'a'.repeat(40) });
    });
    await api.logout();
    await api.restaurar('b'.repeat(40));
    expect(vistos).toEqual([
      { caminho: '/api/logout', metodo: 'POST', corpo: undefined, tipo: null },
      { caminho: '/api/restaurar', metodo: 'POST', corpo: JSON.stringify({ sha: 'b'.repeat(40) }), tipo: 'application/json' },
    ]);
  });
});
```

`src/lib/painel/bytes.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { blobParaBase64 } from './bytes';

describe('blobParaBase64', () => {
  it('codifica os bytes do arquivo em Base64', async () => {
    expect(await blobParaBase64(new Blob(['foto de teste']))).toBe(btoa('foto de teste'));
    expect(await blobParaBase64(new Blob([]))).toBe('');
  });

  it('aguenta um arquivo de 2 MB com todos os valores de byte, sem estourar a pilha', async () => {
    const bytes = new Uint8Array(2 * 1024 * 1024).map((_, i) => i % 256);
    const base64 = await blobParaBase64(new Blob([bytes]));
    expect(base64.length).toBe(Math.ceil(bytes.length / 3) * 4);
    const volta = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    expect(volta.length).toBe(bytes.length);
    expect(volta[255]).toBe(255);
    expect(volta[256]).toBe(0);
    expect(volta[volta.length - 1]).toBe(bytes[bytes.length - 1]);
  });
});
```

`src/lib/painel/base.test.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { EstadoApi } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { lerBase } from './base';
import { estadoDeConteudo } from './teste-painel';

const SHA = 'a'.repeat(40);

/** Uma cópia do estado que o teste pode estragar à vontade. */
function estadoExemplo(): EstadoApi {
  return JSON.parse(JSON.stringify(estadoDeConteudo(conteudoExemplo(), SHA)));
}

const erros = <T extends { nivel: string }>(problemas: T[]) => problemas.filter((p) => p.nivel === 'erro');

describe('lerBase', () => {
  it('um catálogo válido vira a Base: commit, SHA dos arquivos e conteúdo', () => {
    const { base, problemas } = lerBase(estadoExemplo());
    expect(problemas).toEqual([]);
    expect(base?.sha).toBe(SHA);
    expect(base?.conteudo.produtos.map((p) => p.id).sort()).toEqual(['bainha-teste', 'cinto-teste', 'coleira-teste']);
    expect(base?.arquivos['content/config.json']).toMatch(/^[0-9a-f]{40}$/);
  });

  it('o conteúdo real do projeto passa, só com avisos ("a revisar", referências repetidas)', () => {
    const dir = path.join(process.cwd(), 'content');
    const json = (...partes: string[]) => JSON.parse(fs.readFileSync(path.join(dir, ...partes), 'utf8'));
    const nomes = fs.readdirSync(path.join(dir, 'produtos')).filter((f) => f.endsWith('.json')).sort();
    const arquivos: Record<string, string> = {};
    for (const n of ['config', 'linhas', 'categorias', 'cores']) arquivos[`content/${n}.json`] = 'b'.repeat(40);
    for (const n of nomes) arquivos[`content/produtos/${n}`] = 'c'.repeat(40);
    for (const f of fs.readdirSync(path.join(dir, 'fotos'))) arquivos[`content/fotos/${f}`] = 'd'.repeat(40);
    const estado: EstadoApi = {
      sha: SHA,
      arquivos,
      conteudo: {
        config: json('config.json'),
        linhas: json('linhas.json'),
        categorias: json('categorias.json'),
        cores: json('cores.json'),
        produtos: nomes.map((n) => json('produtos', n)),
      },
    };
    const { base, problemas } = lerBase(estado);
    expect(base?.conteudo.produtos).toHaveLength(nomes.length);
    expect(erros(problemas)).toEqual([]);
    expect(problemas.length).toBeGreaterThan(0);
  });

  it('um produto que não passa nos esquemas derruba a base, com o arquivo e o campo', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { nome: string }).nome = '';
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/bainha-teste.json → nome', mensagem: 'Campo obrigatório' });
  });

  it('um arquivo global com a forma errada derruba a base', () => {
    const estado = estadoExemplo();
    estado.conteudo.linhas = { nao: 'é uma lista' };
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(erros(problemas).map((p) => p.caminho)).toEqual(['linhas.json']);
  });

  it('a mesma regra do build: foto citada que não existe, categoria de outra linha e destaque inativo', () => {
    const semFoto = estadoExemplo();
    delete semFoto.arquivos['content/fotos/cinto-teste-11111111.jpg'];
    expect(lerBase(semFoto).problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/cinto-teste.json', mensagem: 'Foto não encontrada: cinto-teste-11111111.jpg' });

    const categoriaErrada = estadoExemplo();
    (categoriaErrada.conteudo.produtos[2] as { linha: string }).linha = 'profissional';
    expect(erros(lerBase(categoriaErrada).problemas).map((p) => p.mensagem)).toContain('A categoria Coleiras não pertence à linha profissional');

    const destaqueInativo = estadoExemplo();
    (destaqueInativo.conteudo.produtos[1] as { ativo: boolean }).ativo = false;
    expect(lerBase(destaqueInativo).base).toBeNull();
  });

  it('o id do produto tem de ser o nome do arquivo', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { id: string }).id = 'outro-id';
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/bainha-teste.json', mensagem: 'O id do produto (outro-id) deve ser igual ao nome do arquivo' });
  });

  it('um produto que sobra no conteúdo, sem arquivo no mapa de SHAs, também é recusado', () => {
    const estado = estadoExemplo();
    delete estado.arquivos['content/produtos/coleira-teste.json'];
    expect(lerBase(estado).base).toBeNull();
  });

  it('os avisos (a revisar) não derrubam a base', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { revisar: string[] }).revisar = ['cores'];
    const { base, problemas } = lerBase(estado);
    expect(base).not.toBeNull();
    expect(problemas).toEqual([{ nivel: 'aviso', caminho: 'produtos/bainha-teste.json', mensagem: 'A revisar: cores' }]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/api.test.ts src/lib/painel/bytes.test.ts src/lib/painel/base.test.ts`
Expected: FAIL nos três arquivos, com `Cannot find module './api'`, `'./bytes'` e `'./base'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/api.ts`:
```ts
import type { CodigoErro, CorpoErro, EstadoApi, ItemHistorico, PedidoPublicar, RespostaSha } from '../api/tipos';

/** Os códigos da API, mais dois que nascem no navegador: `rede` (sem resposta) e `resposta` (algo que não é da API). */
export type CodigoDoCliente = CodigoErro | 'rede' | 'resposta';

/** Um erro da API do painel, já com a mensagem em português que a tela mostra como está. */
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: CodigoDoCliente,
    mensagem: string,
    /** Só no 409 de `/api/publicar`. */
    readonly conflitos: string[] = [],
    /** Segundos até poder tentar de novo (`Retry-After` do 429). */
    readonly esperarS: number | null = null,
  ) {
    super(mensagem);
    this.name = 'ErroDaApi';
  }

  /** A sessão acabou (e não foi uma senha errada): a tela volta para `/admin/entrar` e o rascunho fica guardado. */
  get sessaoExpirada(): boolean {
    return this.status === 401 && this.codigo === 'nao-autenticado';
  }

  /** Sem internet ou erro do servidor: vale oferecer "Tentar de novo". */
  get repetivel(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

export type VersaoNoAr = { commit: string | null; geradoEm: string };

export type ClienteApi = {
  login(senha: string): Promise<void>;
  logout(): Promise<void>;
  estado(): Promise<EstadoApi>;
  /** Envia uma foto já reduzida, em Base64, e devolve o SHA do blob no GitHub. */
  enviarFoto(base64: string): Promise<string>;
  publicar(pedido: PedidoPublicar): Promise<string>;
  historico(): Promise<ItemHistorico[]>;
  restaurar(sha: string): Promise<string>;
  /** O `/versao.json` do site publicado: o commit que está no ar. */
  versao(): Promise<VersaoNoAr>;
};

type Buscar = (entrada: string, init?: RequestInit) => Promise<Response>;

const MENSAGEM_REDE = 'Sem conexão com o servidor. Confira a internet e tente de novo.';
const MENSAGEM_RESPOSTA = 'O servidor respondeu algo inesperado. Tente de novo.';

export function criarClienteApi(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ClienteApi {
  async function pedir(metodo: 'GET' | 'POST', caminho: string, corpo?: unknown): Promise<Response> {
    const init: RequestInit = { method: metodo, credentials: 'same-origin', cache: 'no-store' };
    if (corpo !== undefined) {
      init.headers = { 'content-type': 'application/json' };
      init.body = JSON.stringify(corpo);
    }
    let resposta: Response;
    try {
      resposta = await buscar(caminho, init);
    } catch {
      throw new ErroDaApi(0, 'rede', MENSAGEM_REDE);
    }
    if (resposta.ok) return resposta;
    let erro: Partial<CorpoErro> = {};
    try {
      erro = (await resposta.json()) as Partial<CorpoErro>;
    } catch {
      erro = {};
    }
    const esperar = Number(resposta.headers.get('retry-after'));
    throw new ErroDaApi(
      resposta.status,
      erro.erro ?? 'resposta',
      erro.mensagem ?? MENSAGEM_RESPOSTA,
      Array.isArray(erro.conflitos) ? erro.conflitos : [],
      Number.isFinite(esperar) && esperar > 0 ? esperar : null,
    );
  }

  async function lerJson<T>(resposta: Response): Promise<T> {
    try {
      return (await resposta.json()) as T;
    } catch {
      throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
    }
  }

  const sha = async (resposta: Response): Promise<string> => {
    const { sha: valor } = await lerJson<Partial<RespostaSha>>(resposta);
    if (typeof valor !== 'string') throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
    return valor;
  };

  return {
    async login(senha) {
      await pedir('POST', '/api/login', { senha });
    },
    async logout() {
      await pedir('POST', '/api/logout');
    },
    async estado() {
      return lerJson<EstadoApi>(await pedir('GET', '/api/estado'));
    },
    async enviarFoto(base64) {
      return sha(await pedir('POST', '/api/blob', { content: base64, encoding: 'base64' }));
    },
    async publicar(pedido) {
      return sha(await pedir('POST', '/api/publicar', pedido));
    },
    async historico() {
      return lerJson<ItemHistorico[]>(await pedir('GET', '/api/historico'));
    },
    async restaurar(alvo) {
      return sha(await pedir('POST', '/api/restaurar', { sha: alvo }));
    },
    async versao() {
      return lerJson<VersaoNoAr>(await pedir('GET', `/versao.json?t=${Date.now()}`));
    },
  };
}
```

`src/lib/painel/bytes.ts`:
```ts
/** Os bytes de um arquivo em Base64, o formato do `POST /api/blob` (spec §10). Em pedaços, para não estourar a pilha com fotos de 2 MB. */
export async function blobParaBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const PEDACO = 0x8000;
  let texto = '';
  for (let i = 0; i < bytes.length; i += PEDACO) texto += String.fromCharCode(...bytes.subarray(i, i + PEDACO));
  return btoa(texto);
}
```

`src/lib/painel/base.ts`:
```ts
import { z } from 'zod';
import type { EstadoApi } from '../api/tipos';
import {
  esquemaCategoria,
  esquemaConfig,
  esquemaCor,
  esquemaLinha,
  esquemaProduto,
  type Conteudo,
} from '../conteudo/esquemas';
import { validarConteudo, type Problema } from '../conteudo/validar';

/** O catálogo publicado como o painel o enxerga: o commit, o SHA de cada arquivo e o conteúdo já validado. */
export type Base = { sha: string; arquivos: Record<string, string>; conteudo: Conteudo };

const PASTA_PRODUTOS = 'content/produtos/';
const PASTA_FOTOS = 'content/fotos/';

function ler<T>(dado: unknown, caminho: string, esquema: z.ZodType<T>, problemas: Problema[]): T | null {
  const resultado = esquema.safeParse(dado);
  if (resultado.success) return resultado.data;
  for (const issue of resultado.error.issues) {
    const campo = issue.path.join('.');
    problemas.push({ nivel: 'erro', caminho: campo ? `${caminho} → ${campo}` : caminho, mensagem: issue.message });
  }
  return null;
}

/**
 * Passa o conteúdo bruto de `/api/estado` pelos esquemas e pelas regras do spec §6.4 (as mesmas do build).
 * `base` é `null` quando há qualquer erro: o painel não edita um catálogo que o build recusaria. Os avisos
 * (referência repetida, "a revisar") vêm em `problemas` e não impedem nada.
 */
export function lerBase(estado: EstadoApi): { base: Base | null; problemas: Problema[] } {
  const problemas: Problema[] = [];
  const bruto = estado.conteudo;
  const config = ler(bruto.config, 'config.json', esquemaConfig, problemas);
  const linhas = ler(bruto.linhas, 'linhas.json', z.array(esquemaLinha), problemas);
  const categorias = ler(bruto.categorias, 'categorias.json', z.array(esquemaCategoria), problemas);
  const cores = ler(bruto.cores, 'cores.json', z.array(esquemaCor), problemas);

  const nomesDosArquivos = Object.keys(estado.arquivos)
    .filter((caminho) => caminho.startsWith(PASTA_PRODUTOS) && caminho.endsWith('.json'))
    .sort();
  const produtos = bruto.produtos.flatMap((dado, i) => {
    const nome = nomesDosArquivos[i]?.slice(PASTA_PRODUTOS.length) ?? `produto-${i + 1}.json`;
    const produto = ler(dado, `produtos/${nome}`, esquemaProduto, problemas);
    if (!produto) return [];
    if (`${produto.id}.json` !== nome) {
      problemas.push({ nivel: 'erro', caminho: `produtos/${nome}`, mensagem: `O id do produto (${produto.id}) deve ser igual ao nome do arquivo` });
      return [];
    }
    return [produto];
  });

  if (!config || !linhas || !categorias || !cores) return { base: null, problemas };
  const conteudo: Conteudo = { config, linhas, categorias, cores, produtos };
  const fotos = new Set(Object.keys(estado.arquivos).filter((c) => c.startsWith(PASTA_FOTOS)).map((c) => c.slice(PASTA_FOTOS.length)));
  problemas.push(...validarConteudo(conteudo, fotos));
  if (problemas.some((p) => p.nivel === 'erro')) return { base: null, problemas };
  return { base: { sha: estado.sha, arquivos: estado.arquivos, conteudo }, problemas };
}
```

`src/lib/painel/teste-painel.ts`:
```ts
import { createHash } from 'node:crypto';
import type { EstadoApi } from '../api/tipos';
import type { ArquivosIniciais } from '../api/teste-github';
import type { Conteudo } from '../conteudo/esquemas';
import { conteudoExemplo } from '../conteudo/exemplo';
import { tratarApi } from '../api/roteador';
import { criarAmbienteComGithub, ORIGEM_DE_TESTE, SENHA_DE_TESTE } from '../api/teste-api';
import type { Ambiente } from '../api/ambiente';
import { criarClienteApi, type ClienteApi } from './api';
import { lerBase, type Base } from './base';

export { SENHA_DE_TESTE };

type AmbienteComGithub = Awaited<ReturnType<typeof criarAmbienteComGithub>>;

export type ServidorDeTeste = AmbienteComGithub & {
  /** O `fetch` do navegador: fala com a API de verdade (`tratarApi`) sobre o GitHub simulado, com o cookie de sessão guardado. */
  buscar: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** Um cliente da API ligado a `buscar`. */
  api: ClienteApi;
  /** O commit que o `/versao.json` mostra (começa igual à cabeça do repositório; os testes o mudam para simular o build). */
  versaoNoAr: { commit: string | null };
  /** O cookie de sessão que o "navegador" guardou, ou `''`. */
  cookie(): string;
  /** Faz o login com a senha de teste. */
  entrar(): Promise<void>;
};

/** Um navegador e um servidor de mentira ligados: só para os testes do painel (pode usar o Node). */
export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras: Partial<Ambiente> = {}): Promise<ServidorDeTeste> {
  const ambiente = await criarAmbienteComGithub(arquivos, extras);
  let cookie = '';
  const versaoNoAr: { commit: string | null } = { commit: ambiente.github.cabeca() };
  const buscar: ServidorDeTeste['buscar'] = async (entrada, init) => {
    const url = new URL(entrada, ORIGEM_DE_TESTE);
    if (url.pathname === '/versao.json') return Response.json({ commit: versaoNoAr.commit, geradoEm: new Date(ambiente.deps.agora()).toISOString() });
    const cabecalhos = new Headers(init?.headers);
    cabecalhos.set('origin', ORIGEM_DE_TESTE);
    if (cookie) cabecalhos.set('cookie', cookie);
    const resposta = await tratarApi(new Request(url, { method: init?.method, headers: cabecalhos, body: init?.body }), ambiente.deps);
    const definido = resposta.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('ra_sessao=;') ? '' : definido.split(';')[0];
    return resposta;
  };
  const api = criarClienteApi(buscar);
  return {
    ...ambiente,
    buscar,
    api,
    versaoNoAr,
    cookie: () => cookie,
    entrar: () => api.login(SENHA_DE_TESTE),
  };
}

const shaDeMentira = (texto: string) => createHash('sha1').update(texto).digest('hex');

/** Um `EstadoApi` montado à mão a partir de um conteúdo (SHAs de mentira, um por arquivo), para os testes que não precisam de servidor. */
export function estadoDeConteudo(conteudo: Conteudo, sha = 'a'.repeat(40)): EstadoApi {
  const arquivos: Record<string, string> = {};
  for (const caminho of ['config', 'linhas', 'categorias', 'cores']) arquivos[`content/${caminho}.json`] = shaDeMentira(caminho);
  for (const produto of conteudo.produtos) {
    arquivos[`content/produtos/${produto.id}.json`] = shaDeMentira(`produto:${produto.id}`);
    for (const foto of produto.fotos) arquivos[`content/fotos/${foto.arquivo}`] = shaDeMentira(`foto:${foto.arquivo}`);
  }
  for (const linha of conteudo.linhas) if (linha.fotoAbertura) arquivos[`content/fotos/${linha.fotoAbertura}`] = shaDeMentira(`foto:${linha.fotoAbertura}`);
  return {
    sha,
    arquivos,
    conteudo: {
      config: conteudo.config,
      linhas: conteudo.linhas,
      categorias: conteudo.categorias,
      cores: conteudo.cores,
      // Na ordem dos nomes de arquivo, como a API monta (`montarConteudo`).
      produtos: [...conteudo.produtos].sort((a, b) => (`${a.id}.json` < `${b.id}.json` ? -1 : 1)),
    },
  };
}

/** A `Base` do conteúdo de exemplo (ou de outro conteúdo), já validada. */
export function baseDeConteudo(conteudo: Conteudo = conteudoExemplo(), sha = 'a'.repeat(40)): Base {
  const { base, problemas } = lerBase(estadoDeConteudo(conteudo, sha));
  if (!base) throw new Error(`Conteúdo de teste inválido: ${JSON.stringify(problemas)}`);
  return base;
}

/** O catálogo publicado depois de alguém mexer nele: o conteúdo muda, e cada arquivo alterado ou removido ganha (ou perde) o SHA. */
export function evoluirBase(
  base: Base,
  { mudar, alterados = [], removidos = [], sha = 'b'.repeat(40) }: { mudar: (c: Conteudo) => void; alterados?: string[]; removidos?: string[]; sha?: string },
): Base {
  const conteudo: Conteudo = JSON.parse(JSON.stringify(base.conteudo));
  mudar(conteudo);
  const arquivos = { ...base.arquivos };
  for (const caminho of alterados) arquivos[caminho] = shaDeMentira(`novo:${caminho}:${sha}`);
  for (const caminho of removidos) delete arquivos[caminho];
  return { sha, arquivos, conteudo };
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 684 testes passando em 101 arquivos (660 + 24 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: cliente da API do painel e a base publicada validada"
```

---

### Task 4: O rascunho e a reconciliação

**Files:**
- Create: `src/lib/painel/rascunho.ts`
- Test: `src/lib/painel/rascunho.test.ts`
- Create: `src/lib/painel/reconciliar.ts`
- Test: `src/lib/painel/reconciliar.test.ts`

**Interfaces:**
- Consumes: `Base` e `lerBase` (Tarefa 3), os tipos de `esquemas.ts`.
- Produces:
  - `rascunho.ts`: `Rascunho = { versao: 1, baseSha, iniciadoEm, produtos, globais, fotos, shaOriginal }`; `rascunhoVazio(base, agora?)`; `conteudoDeTrabalho(base, r)` (a base com o rascunho por cima); `definirProduto`, `excluirProduto`, `definirGlobal`, `guardarFoto`, `descartarItem`, `manterMinha`; `produtoAtual(base, r, id)`; `normalizar`; `fotosEmUso`, `fotosOrfas`; `itensAlterados(base, r)` e `contarAlteracoes`; `caminhoDoProduto`, `caminhoDaFoto`, `caminhoGlobal`; `igualJson`; `estaVazio`.
  - `reconciliar.ts`: `reconciliar(r, base): { rascunho, conflitos, jaPublicados, desatualizado }` e `Conflito = { caminho, tipo, rotulo, motivo, minha }`.

**Regras:**
- **O rascunho guarda só o que mudou**, sobre a base publicada (Decisão 9). Um produto `null` é produto excluído. O `shaOriginal` de um arquivo é gravado na **primeira** alteração dele e não muda nas seguintes; `null` quer dizer "o arquivo é novo".
- **`normalizar` roda a cada alteração** e tira do rascunho: o produto ou arquivo global que voltou a ser igual ao publicado (comparação de dados JSON, sem depender da ordem das chaves), as fotos novas que nenhum produto ou linha cita, as fotos cujo nome já existe no repositório (um envio que deu 5xx) e os SHAs de arquivos que já não estão alterados.
- **`itensAlterados` é o que o `/api/publicar` vai receber:** produtos, arquivos globais, fotos novas citadas e fotos órfãs a apagar, nessa ordem. Uma foto só é "órfã" se o catálogo **publicado** a usava e o de trabalho já não usa (nunca apaga outras do repositório). O contador de alterações é o tamanho dessa lista.
- **`reconciliar` confere cada arquivo mexido:**
  - o SHA no catálogo publicado agora é o que o painel viu → segue normal;
  - mudou lá, e o que o rascunho quer é **igual** ao publicado → sai do rascunho e entra em `jaPublicados`;
  - mudou lá e é diferente → `Conflito`, com `motivo` `alterado`, `apagado-por-outro` (o rascunho grava o que o outro apagou) ou `criado-por-outro` (o rascunho cria o que já existe);
  - `desatualizado` é verdadeiro quando o `baseSha` do rascunho não é o do catálogo publicado e o rascunho não está vazio. O `baseSha` do rascunho devolvido é sempre o novo.
- Funções puras: nada de React, de IndexedDB nem de rede.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/rascunho.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo, Produto } from '../conteudo/esquemas';
import {
  caminhoDaFoto,
  caminhoDoProduto,
  caminhoGlobal,
  conteudoDeTrabalho,
  contarAlteracoes,
  definirGlobal,
  definirProduto,
  descartarItem,
  estaVazio,
  excluirProduto,
  fotosEmUso,
  fotosOrfas,
  guardarFoto,
  igualJson,
  produtoAtual,
  itensAlterados,
  manterMinha,
  rascunhoVazio,
} from './rascunho';
import { baseDeConteudo } from './teste-painel';

const AGORA = new Date('2026-10-03T12:00:00Z');
const foto = (arquivo: string) => ({ arquivo, alt: `Foto ${arquivo}`, pontos: [] });
const bytes = (texto = 'foto') => new Blob([texto]);

function cenario() {
  const base = baseDeConteudo();
  return { base, vazio: rascunhoVazio(base, AGORA), coleira: base.conteudo.produtos.find((p) => p.id === 'coleira-teste')! };
}

describe('rascunho', () => {
  it('começa vazio, ligado ao commit da base', () => {
    const { base, vazio } = cenario();
    expect(vazio).toEqual({ versao: 1, baseSha: base.sha, iniciadoEm: '2026-10-03T12:00:00.000Z', produtos: {}, globais: {}, fotos: {}, shaOriginal: {} });
    expect(estaVazio(vazio)).toBe(true);
    expect(contarAlteracoes(base, vazio)).toBe(0);
    expect(conteudoDeTrabalho(base, vazio)).toEqual(base.conteudo);
  });

  it('alterar um produto guarda só ele, com o SHA que o painel viu, e não mexe na base', () => {
    const { base, vazio, coleira } = cenario();
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Coleira Nova' });
    expect(Object.keys(r.produtos)).toEqual(['coleira-teste']);
    expect(r.shaOriginal).toEqual({ [caminhoDoProduto('coleira-teste')]: base.arquivos[caminhoDoProduto('coleira-teste')] });
    expect(conteudoDeTrabalho(base, r).produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Nova');
    expect(base.conteudo.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
    expect(vazio.produtos).toEqual({});
    expect(contarAlteracoes(base, r)).toBe(1);
  });

  it('voltar a ficar igual ao publicado tira o arquivo do rascunho, mesmo com as chaves em outra ordem', () => {
    const { base, vazio, coleira } = cenario();
    const alterado = definirProduto(vazio, base, { ...coleira, nome: 'Outro' });
    const reordenado = Object.fromEntries(Object.entries(coleira).reverse()) as Produto;
    expect(Object.keys(reordenado)[0]).toBe('revisar');
    const r = definirProduto(alterado, base, reordenado);
    expect(estaVazio(r)).toBe(true);
    expect(r.shaOriginal).toEqual({});
  });

  it('o SHA original é o da primeira alteração; "manter a minha" o troca pelo do catálogo novo', () => {
    const { base, vazio, coleira } = cenario();
    const um = definirProduto(vazio, base, { ...coleira, nome: 'Um' });
    const novaBase = { ...base, arquivos: { ...base.arquivos, [caminhoDoProduto('coleira-teste')]: 'f'.repeat(40) } };
    const dois = definirProduto(um, novaBase, { ...coleira, nome: 'Dois' });
    expect(dois.shaOriginal[caminhoDoProduto('coleira-teste')]).toBe(base.arquivos[caminhoDoProduto('coleira-teste')]);
    const mantida = manterMinha(dois, novaBase, caminhoDoProduto('coleira-teste'));
    expect(mantida.shaOriginal[caminhoDoProduto('coleira-teste')]).toBe('f'.repeat(40));
    expect(mantida.produtos['coleira-teste']?.nome).toBe('Dois');
  });

  it('um produto novo leva shaOriginal null; excluí-lo antes de publicar apaga todo vestígio', () => {
    const { base, vazio } = cenario();
    const novo = produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [foto('guia-nova-1a2b3c4d.jpg')] });
    const r = definirProduto(vazio, base, novo);
    expect(r.shaOriginal).toEqual({ [caminhoDoProduto('guia-nova')]: null });
    expect(itensAlterados(base, r)).toEqual([{ caminho: caminhoDoProduto('guia-nova'), tipo: 'produto', acao: 'gravar', rotulo: 'Guia Nova', novo: true }]);
    expect(conteudoDeTrabalho(base, r).produtos.map((p) => p.id)).toContain('guia-nova');
    expect(estaVazio(excluirProduto(r, base, 'guia-nova'))).toBe(true);
  });

  it('excluir um produto publicado vira "apagar", some do conteúdo de trabalho e leva suas fotos exclusivas', () => {
    const { base, vazio } = cenario();
    const r = excluirProduto(vazio, base, 'bainha-teste');
    expect(r.produtos).toEqual({ 'bainha-teste': null });
    expect(conteudoDeTrabalho(base, r).produtos.map((p) => p.id)).not.toContain('bainha-teste');
    expect(itensAlterados(base, r)).toEqual([
      { caminho: caminhoDoProduto('bainha-teste'), tipo: 'produto', acao: 'apagar', rotulo: 'Bainha Teste', novo: false },
      { caminho: caminhoDaFoto('bainha-teste-22222222.jpg'), tipo: 'foto', acao: 'apagar', rotulo: 'bainha-teste-22222222.jpg', novo: false },
    ]);
  });

  it('as alterações dos arquivos globais entram e saem do rascunho como as dos produtos', () => {
    const { base, vazio } = cenario();
    const r = definirGlobal(vazio, base, 'cores', [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }]);
    expect(itensAlterados(base, r)).toEqual([{ caminho: caminhoGlobal('cores'), tipo: 'global', acao: 'gravar', rotulo: 'Cores', novo: false }]);
    expect(r.shaOriginal).toEqual({ [caminhoGlobal('cores')]: base.arquivos[caminhoGlobal('cores')] });
    expect(estaVazio(definirGlobal(r, base, 'cores', base.conteudo.cores))).toBe(true);
    const config = definirGlobal(vazio, base, 'config', { ...base.conteudo.config, loja: { ...base.conteudo.config.loja, telefone: '(49) 0000-0000' } });
    expect(itensAlterados(base, config)[0].rotulo).toBe('Configurações');
  });

  describe('fotos', () => {
    it('uma foto nova conta como alteração enquanto algum produto a cita', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const r = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [...coleira.fotos, nova] });
      expect(Object.keys(r.fotos)).toEqual(['coleira-teste-99999999.jpg']);
      expect(itensAlterados(base, r).map((i) => [i.tipo, i.acao, i.rotulo])).toEqual([
        ['produto', 'gravar', 'Coleira Teste'],
        ['foto', 'gravar', 'coleira-teste-99999999.jpg'],
      ]);
      expect(contarAlteracoes(base, r)).toBe(2);
    });

    it('tirar a foto do produto joga fora os bytes dela, e o rascunho volta a ficar vazio', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const comFoto = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [...coleira.fotos, nova] });
      const sem = definirProduto(comFoto, base, coleira);
      expect(sem.fotos).toEqual({});
      expect(estaVazio(sem)).toBe(true);
    });

    it('trocar a foto de um produto manda a antiga para apagar (órfã) e a nova para gravar', () => {
      const { base, vazio, coleira } = cenario();
      const nova = foto('coleira-teste-99999999.jpg');
      const r = definirProduto(guardarFoto(vazio, nova.arquivo, bytes()), base, { ...coleira, fotos: [nova] });
      expect(fotosOrfas(base, r)).toEqual(['coleira-teste-0a1b2c3d.jpg']);
      expect(itensAlterados(base, r).map((i) => `${i.acao} ${i.rotulo}`)).toEqual([
        'gravar Coleira Teste',
        'gravar coleira-teste-99999999.jpg',
        'apagar coleira-teste-0a1b2c3d.jpg',
      ]);
    });

    it('uma foto que outro produto, ou a abertura de uma linha, ainda cita nunca é órfã', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[1].fotos = [foto('cinto-teste-11111111.jpg')]; // o "bainha" passa a usar a foto do cinto
      conteudo.linhas[2].fotoAbertura = 'coleira-teste-0a1b2c3d.jpg';
      const base = baseDeConteudo(conteudo);
      const vazio = rascunhoVazio(base, AGORA);
      const semCinto = excluirProduto(vazio, base, 'cinto-teste');
      expect(fotosOrfas(base, semCinto)).toEqual([]);
      const semColeira = excluirProduto(vazio, base, 'coleira-teste');
      expect(fotosOrfas(base, semColeira)).toEqual([]);
    });

    it('só apaga o que existe no repositório: foto que já não está no mapa de SHAs fica de fora', () => {
      const { base, vazio } = cenario();
      const semArquivo = { ...base, arquivos: Object.fromEntries(Object.entries(base.arquivos).filter(([c]) => !c.endsWith('bainha-teste-22222222.jpg'))) };
      expect(fotosOrfas(semArquivo, excluirProduto(vazio, semArquivo, 'bainha-teste'))).toEqual([]);
    });

    it('fotosEmUso junta as fotos dos produtos e as de abertura das linhas', () => {
      const conteudo = conteudoExemplo();
      conteudo.linhas[0].fotoAbertura = 'abertura-1.jpg';
      expect([...fotosEmUso(conteudo)].sort()).toEqual(['abertura-1.jpg', 'bainha-teste-22222222.jpg', 'cinto-teste-11111111.jpg', 'coleira-teste-0a1b2c3d.jpg']);
    });
  });

  describe('catálogo publicado que mudou', () => {
    it('o que não foi mexido vem do catálogo novo; o que foi mexido, do rascunho', () => {
      const { base, vazio, coleira } = cenario();
      const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });
      const outro: Conteudo = JSON.parse(JSON.stringify(base.conteudo));
      outro.produtos.find((p) => p.id === 'cinto-teste')!.nome = 'Cinto Mudado Por Outra Pessoa';
      outro.produtos.find((p) => p.id === 'coleira-teste')!.nome = 'Coleira Mudada Por Outra Pessoa';
      const novaBase = { ...base, sha: 'b'.repeat(40), conteudo: outro };
      const trabalho = conteudoDeTrabalho(novaBase, r);
      expect(trabalho.produtos.find((p) => p.id === 'cinto-teste')?.nome).toBe('Cinto Mudado Por Outra Pessoa');
      expect(trabalho.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');
    });
  });

  it('descartar um item tira só aquele arquivo', () => {
    const { base, vazio, coleira } = cenario();
    const r = definirGlobal(definirProduto(vazio, base, { ...coleira, nome: 'X' }), base, 'cores', []);
    const sem = descartarItem(r, base, caminhoDoProduto('coleira-teste'));
    expect(Object.keys(sem.produtos)).toEqual([]);
    expect(Object.keys(sem.globais)).toEqual(['cores']);
    expect(Object.keys(descartarItem(sem, base, caminhoGlobal('cores')).globais)).toEqual([]);
  });

  it('a ordem dos itens: produtos, arquivos globais, fotos novas, fotos apagadas', () => {
    const { base, vazio, coleira } = cenario();
    const nova = foto('coleira-teste-99999999.jpg');
    let r = excluirProduto(vazio, base, 'bainha-teste');
    r = definirGlobal(r, base, 'cores', []);
    r = definirProduto(guardarFoto(r, nova.arquivo, bytes()), base, { ...coleira, fotos: [nova] });
    expect(itensAlterados(base, r).map((i) => i.tipo)).toEqual(['produto', 'produto', 'global', 'foto', 'foto', 'foto']);
    expect(itensAlterados(base, r).map((i) => `${i.acao}:${i.rotulo}`)).toEqual([
      'apagar:Bainha Teste',
      'gravar:Coleira Teste',
      'gravar:Cores',
      'gravar:coleira-teste-99999999.jpg',
      'apagar:bainha-teste-22222222.jpg',
      'apagar:coleira-teste-0a1b2c3d.jpg',
    ]);
  });
});

describe('produtoAtual', () => {
  it('o do rascunho quando foi mexido, o publicado quando não, e nada se foi excluído ou não existe', () => {
    const base = baseDeConteudo();
    const vazio = rascunhoVazio(base);
    const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    expect(produtoAtual(base, vazio, 'coleira-teste')).toBe(coleira);
    expect(produtoAtual(base, definirProduto(vazio, base, { ...coleira, nome: 'Outro' }), 'coleira-teste')?.nome).toBe('Outro');
    expect(produtoAtual(base, excluirProduto(vazio, base, 'coleira-teste'), 'coleira-teste')).toBeUndefined();
    expect(produtoAtual(base, vazio, 'x')).toBeUndefined();
  });
});

describe('igualJson', () => {
  it('compara dados JSON sem se importar com a ordem das chaves', () => {
    expect(igualJson({ a: 1, b: [1, { c: null }] }, { b: [1, { c: null }], a: 1 })).toBe(true);
    expect(igualJson({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(igualJson([1, 2], [2, 1])).toBe(false);
    expect(igualJson(null, null)).toBe(true);
    expect(igualJson(null, {})).toBe(false);
    expect(igualJson([], {})).toBe(false);
    expect(igualJson('a', 'a')).toBe(true);
    expect(igualJson(1, '1')).toBe(false);
  });
});
```

`src/lib/painel/reconciliar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import { reconciliar } from './reconciliar';
import {
  caminhoDaFoto,
  caminhoDoProduto,
  caminhoGlobal,
  conteudoDeTrabalho,
  definirGlobal,
  definirProduto,
  descartarItem,
  estaVazio,
  excluirProduto,
  guardarFoto,
  itensAlterados,
  manterMinha,
  rascunhoVazio,
} from './rascunho';
import { baseDeConteudo, evoluirBase } from './teste-painel';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const CAMINHO_COLEIRA = caminhoDoProduto('coleira-teste');
const nomeDe = (c: ReturnType<typeof conteudoDeTrabalho>, id: string) => c.produtos.find((p) => p.id === id)?.nome;

describe('reconciliar', () => {
  it('com o mesmo catálogo publicado, nada muda', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha' });
    const resultado = reconciliar(r, base);
    expect(resultado).toEqual({ rascunho: r, conflitos: [], jaPublicados: [], desatualizado: false });
  });

  it('um rascunho vazio nunca está "desatualizado"', () => {
    const nova = evoluirBase(base, { mudar: () => {}, alterados: ['content/config.json'] });
    expect(reconciliar(vazio, nova).desatualizado).toBe(false);
  });

  it('outra pessoa mexeu em OUTRO arquivo: o rascunho segue, o outro arquivo vem atualizado e o aviso aparece', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.find((p) => p.id === 'cinto-teste')!.nome = 'Cinto da Outra Pessoa';
      },
      alterados: [caminhoDoProduto('cinto-teste')],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.conflitos).toEqual([]);
    expect(resultado.desatualizado).toBe(true);
    expect(resultado.rascunho.baseSha).toBe(nova.sha);
    const trabalho = conteudoDeTrabalho(nova, resultado.rascunho);
    expect([nomeDe(trabalho, 'cinto-teste'), nomeDe(trabalho, 'coleira-teste')]).toEqual(['Cinto da Outra Pessoa', 'Minha Coleira']);
  });

  describe('o mesmo arquivo mudou nos dois lados', () => {
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.find((p) => p.id === 'coleira-teste')!.nome = 'Coleira da Outra Pessoa';
      },
      alterados: [CAMINHO_COLEIRA],
    });
    const meu = definirProduto(vazio, base, { ...coleira, nome: 'Minha Coleira' });

    it('vira conflito, com o nome do produto e o que cada lado queria', () => {
      const { conflitos, rascunho } = reconciliar(meu, nova);
      expect(conflitos).toEqual([{ caminho: CAMINHO_COLEIRA, tipo: 'produto', rotulo: 'Minha Coleira', motivo: 'alterado', minha: 'gravar' }]);
      expect(rascunho.produtos['coleira-teste']?.nome).toBe('Minha Coleira');
    });

    it('"manter a minha versão" resolve: o próximo confere sem conflito, com o SHA novo', () => {
      const { rascunho } = reconciliar(meu, nova);
      const mantida = manterMinha(rascunho, nova, CAMINHO_COLEIRA);
      expect(reconciliar(mantida, nova).conflitos).toEqual([]);
      expect(mantida.shaOriginal[CAMINHO_COLEIRA]).toBe(nova.arquivos[CAMINHO_COLEIRA]);
    });

    it('"descartar minhas alterações neste item" resolve: o produto volta a ser o publicado', () => {
      const { rascunho } = reconciliar(meu, nova);
      const descartada = descartarItem(rascunho, nova, CAMINHO_COLEIRA);
      expect(estaVazio(descartada)).toBe(true);
      expect(nomeDe(conteudoDeTrabalho(nova, descartada), 'coleira-teste')).toBe('Coleira da Outra Pessoa');
    });
  });

  it('o que o rascunho queria já está publicado igual (um envio que deu 5xx): sai do rascunho, e a foto nova some junto', () => {
    const arquivo = 'guia-nova-1a2b3c4d.jpg';
    const guia = produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo, alt: 'Guia', pontos: [] }] });
    const r = definirProduto(guardarFoto(vazio, arquivo, new Blob(['x'])), base, guia);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.push(JSON.parse(JSON.stringify(guia)));
      },
      alterados: [caminhoDoProduto('guia-nova'), caminhoDaFoto(arquivo)],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.jaPublicados).toEqual(['Guia Nova']);
    expect(resultado.conflitos).toEqual([]);
    expect(estaVazio(resultado.rascunho)).toBe(true);
  });

  it('a mesma alteração publicada em arquivo global também sai do rascunho', () => {
    const cores = [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }];
    const r = definirGlobal(vazio, base, 'cores', cores);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.cores = JSON.parse(JSON.stringify(cores));
      },
      alterados: [caminhoGlobal('cores')],
    });
    const resultado = reconciliar(r, nova);
    expect(resultado.jaPublicados).toEqual(['Cores']);
    expect(estaVazio(resultado.rascunho)).toBe(true);
  });

  it('arquivo global diferente nos dois lados é conflito, chamado pelo nome da tela', () => {
    const r = definirGlobal(vazio, base, 'cores', []);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.cores = c.cores.slice(0, 1);
      },
      alterados: [caminhoGlobal('cores')],
    });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: 'content/cores.json', tipo: 'global', rotulo: 'Cores', motivo: 'alterado', minha: 'gravar' }]);
  });

  describe('exclusões', () => {
    const CAMINHO_BAINHA = caminhoDoProduto('bainha-teste');

    it('eu excluí e outra pessoa também: já está feito', () => {
      const r = excluirProduto(vazio, base, 'bainha-teste');
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos = c.produtos.filter((p) => p.id !== 'bainha-teste');
        },
        removidos: [CAMINHO_BAINHA, caminhoDaFoto('bainha-teste-22222222.jpg')],
      });
      const resultado = reconciliar(r, nova);
      // Sem o produto no catálogo novo, o nome já não está à mão: o rótulo é o id.
      expect(resultado.jaPublicados).toEqual(['bainha-teste']);
      expect(estaVazio(resultado.rascunho)).toBe(true);
    });

    it('eu excluí e outra pessoa mexeu no produto: conflito (minha ação: apagar)', () => {
      const r = excluirProduto(vazio, base, 'bainha-teste');
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos.find((p) => p.id === 'bainha-teste')!.resumo = 'Mudou.';
        },
        alterados: [CAMINHO_BAINHA],
      });
      expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_BAINHA, tipo: 'produto', rotulo: 'Bainha Teste', motivo: 'alterado', minha: 'apagar' }]);
    });

    it('eu mexi e outra pessoa excluiu: conflito "apagado por outro"', () => {
      const r = definirProduto(vazio, base, { ...base.conteudo.produtos.find((p) => p.id === 'bainha-teste')!, resumo: 'Meu resumo.' });
      const nova = evoluirBase(base, {
        mudar: (c) => {
          c.produtos = c.produtos.filter((p) => p.id !== 'bainha-teste');
        },
        removidos: [CAMINHO_BAINHA],
      });
      expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_BAINHA, tipo: 'produto', rotulo: 'Bainha Teste', motivo: 'apagado-por-outro', minha: 'gravar' }]);
    });
  });

  it('eu criei um produto e outra pessoa criou outro com o mesmo id: conflito "criado por outro"', () => {
    const meu = produtoExemplo({ id: 'guia-nova', nome: 'Guia Minha', fotos: [{ arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'x', pontos: [] }] });
    const r = definirProduto(guardarFoto(vazio, 'guia-nova-1a2b3c4d.jpg', new Blob(['x'])), base, meu);
    const nova = evoluirBase(base, {
      mudar: (c) => {
        c.produtos.push({ ...meu, nome: 'Guia da Outra Pessoa' });
      },
      alterados: [caminhoDoProduto('guia-nova')],
    });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: caminhoDoProduto('guia-nova'), tipo: 'produto', rotulo: 'Guia Minha', motivo: 'criado-por-outro', minha: 'gravar' }]);
  });

  it('uma foto nova cujo nome já está no repositório não vai de novo na publicação', () => {
    const arquivo = 'coleira-teste-99999999.jpg';
    const r = definirProduto(guardarFoto(vazio, arquivo, new Blob(['x'])), base, { ...coleira, fotos: [...coleira.fotos, { arquivo, alt: 'Nova', pontos: [] }] });
    expect(itensAlterados(base, r).map((i) => i.rotulo)).toContain(arquivo);
    const comArquivo = { ...base, arquivos: { ...base.arquivos, [caminhoDaFoto(arquivo)]: 'c'.repeat(40) } };
    expect(itensAlterados(comArquivo, r).map((i) => i.rotulo)).not.toContain(arquivo);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/rascunho.test.ts src/lib/painel/reconciliar.test.ts`
Expected: FAIL nos dois arquivos, com `Cannot find module './rascunho'` e `'./reconciliar'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/rascunho.ts`:
```ts
import type { Categoria, Config, Conteudo, Cor, Linha, Produto } from '../conteudo/esquemas';
import type { Base } from './base';

/**
 * O rascunho do painel (spec §9.5): só o que mudou, sobreposto ao catálogo publicado (a `Base`).
 * Assim, ao abrir com um catálogo publicado mais novo, o que não foi mexido já vem atualizado.
 */
export type ChaveGlobal = 'config' | 'linhas' | 'categorias' | 'cores';
export type GlobaisDoRascunho = { config?: Config; linhas?: Linha[]; categorias?: Categoria[]; cores?: Cor[] };

export type Rascunho = {
  versao: 1;
  /** O commit do catálogo publicado em que o rascunho foi atualizado pela última vez. */
  baseSha: string;
  iniciadoEm: string;
  /** Produto alterado ou criado; `null` é produto excluído. */
  produtos: Record<string, Produto | null>;
  globais: GlobaisDoRascunho;
  /** Fotos novas (já reduzidas), pelo nome do arquivo. */
  fotos: Record<string, Blob>;
  /** SHA do blob que o painel viu de cada arquivo alterado (`null` se o arquivo é novo): é o `shaOriginal` da publicação. */
  shaOriginal: Record<string, string | null>;
};

export const caminhoDoProduto = (id: string) => `content/produtos/${id}.json`;
export const caminhoDaFoto = (arquivo: string) => `content/fotos/${arquivo}`;
export const caminhoGlobal = (chave: ChaveGlobal) => `content/${chave}.json`;
export const CHAVES_GLOBAIS: readonly ChaveGlobal[] = ['config', 'linhas', 'categorias', 'cores'];

export function rascunhoVazio(base: Base, agora: Date = new Date()): Rascunho {
  return { versao: 1, baseSha: base.sha, iniciadoEm: agora.toISOString(), produtos: {}, globais: {}, fotos: {}, shaOriginal: {} };
}

/** Igualdade de dados JSON, sem depender da ordem das chaves. */
export function igualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => igualJson(item, b[i]));
  const ca = Object.keys(a as object);
  const cb = Object.keys(b as object);
  if (ca.length !== cb.length) return false;
  return ca.every((chave) => chave in (b as object) && igualJson((a as Record<string, unknown>)[chave], (b as Record<string, unknown>)[chave]));
}

/** Os nomes das fotos que o conteúdo cita: as dos produtos e as de abertura das linhas. */
export function fotosEmUso(conteudo: Conteudo): Set<string> {
  const usadas = new Set<string>();
  for (const produto of conteudo.produtos) for (const foto of produto.fotos) usadas.add(foto.arquivo);
  for (const linha of conteudo.linhas) if (linha.fotoAbertura) usadas.add(linha.fotoAbertura);
  return usadas;
}

/** O catálogo como o painel o mostra: a base publicada com as alterações do rascunho por cima. */
export function conteudoDeTrabalho(base: Base, r: Rascunho): Conteudo {
  const { conteudo } = base;
  const produtos = conteudo.produtos.filter((p) => r.produtos[p.id] !== null).map((p) => r.produtos[p.id] ?? p);
  const novos = Object.values(r.produtos).filter((p): p is Produto => p !== null && !conteudo.produtos.some((b) => b.id === p.id));
  return {
    config: r.globais.config ?? conteudo.config,
    linhas: r.globais.linhas ?? conteudo.linhas,
    categorias: r.globais.categorias ?? conteudo.categorias,
    cores: r.globais.cores ?? conteudo.cores,
    produtos: [...produtos, ...novos],
  };
}

/** Tira do rascunho o que voltou a ser igual ao publicado, as fotos novas que ninguém cita (ou que já estão publicadas) e os SHAs que sobraram. */
export function normalizar(r: Rascunho, base: Base): Rascunho {
  const produtos: Rascunho['produtos'] = {};
  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    if (produto === null ? !publicado : publicado && igualJson(produto, publicado)) continue;
    produtos[id] = produto;
  }
  const globais: GlobaisDoRascunho = {};
  for (const chave of CHAVES_GLOBAIS) {
    const valor = r.globais[chave];
    if (valor !== undefined && !igualJson(valor, base.conteudo[chave])) (globais as Record<string, unknown>)[chave] = valor;
  }
  const semFotos: Rascunho = { ...r, produtos, globais };
  const usadas = fotosEmUso(conteudoDeTrabalho(base, semFotos));
  // Os bytes de uma foto só ficam enquanto alguém a cita e ela ainda não está no repositório.
  const fotos = Object.fromEntries(Object.entries(r.fotos).filter(([arquivo]) => usadas.has(arquivo) && !(caminhoDaFoto(arquivo) in base.arquivos)));
  const alterados = new Set([...Object.keys(produtos).map(caminhoDoProduto), ...Object.keys(globais).map((c) => caminhoGlobal(c as ChaveGlobal))]);
  const shaOriginal = Object.fromEntries(Object.entries(r.shaOriginal).filter(([caminho]) => alterados.has(caminho)));
  return { ...r, produtos, globais, fotos, shaOriginal };
}

/** Guarda o SHA original na primeira vez que o arquivo é alterado (e não o troca nas seguintes). */
function comShaOriginal(r: Rascunho, base: Base, caminho: string): Rascunho['shaOriginal'] {
  return caminho in r.shaOriginal ? r.shaOriginal : { ...r.shaOriginal, [caminho]: base.arquivos[caminho] ?? null };
}

export function definirProduto(r: Rascunho, base: Base, produto: Produto): Rascunho {
  const caminho = caminhoDoProduto(produto.id);
  return normalizar({ ...r, produtos: { ...r.produtos, [produto.id]: produto }, shaOriginal: comShaOriginal(r, base, caminho) }, base);
}

/** Exclui um produto publicado (vira `null`) ou esquece um produto que só existia no rascunho. */
export function excluirProduto(r: Rascunho, base: Base, id: string): Rascunho {
  const publicado = base.conteudo.produtos.some((p) => p.id === id);
  const produtos = { ...r.produtos };
  if (publicado) produtos[id] = null;
  else delete produtos[id];
  return normalizar({ ...r, produtos, shaOriginal: publicado ? comShaOriginal(r, base, caminhoDoProduto(id)) : r.shaOriginal }, base);
}

export function definirGlobal<K extends ChaveGlobal>(r: Rascunho, base: Base, chave: K, valor: Conteudo[K]): Rascunho {
  return normalizar({ ...r, globais: { ...r.globais, [chave]: valor }, shaOriginal: comShaOriginal(r, base, caminhoGlobal(chave)) }, base);
}

/** Guarda os bytes de uma foto nova. Quem a cita (`definirProduto` ou `definirGlobal`) vem logo depois; sem citação, ela some na próxima alteração. */
export function guardarFoto(r: Rascunho, arquivo: string, bytes: Blob): Rascunho {
  return { ...r, fotos: { ...r.fotos, [arquivo]: bytes } };
}

/** Desiste das alterações de um arquivo (produto ou arquivo global): "Descartar minhas alterações neste item". */
export function descartarItem(r: Rascunho, base: Base, caminho: string): Rascunho {
  const produtos = { ...r.produtos };
  const globais = { ...r.globais };
  for (const id of Object.keys(produtos)) if (caminhoDoProduto(id) === caminho) delete produtos[id];
  for (const chave of CHAVES_GLOBAIS) if (caminhoGlobal(chave) === caminho) delete globais[chave];
  return normalizar({ ...r, produtos, globais }, base);
}

/** Aceita o catálogo publicado mais novo como ponto de partida de um arquivo e mantém a minha versão dele: "Manter a minha versão". */
export function manterMinha(r: Rascunho, base: Base, caminho: string): Rascunho {
  return { ...r, shaOriginal: { ...r.shaOriginal, [caminho]: base.arquivos[caminho] ?? null } };
}

/** O produto como o painel o mostra agora (o do rascunho ou, se não foi mexido, o publicado). */
export function produtoAtual(base: Base, r: Rascunho, id: string): Produto | undefined {
  const mexido = r.produtos[id];
  if (mexido !== undefined) return mexido ?? undefined;
  return base.conteudo.produtos.find((p) => p.id === id);
}

export function estaVazio(r: Rascunho): boolean {
  return Object.keys(r.produtos).length === 0 && Object.keys(r.globais).length === 0 && Object.keys(r.fotos).length === 0;
}

/** As fotos que o catálogo publicado usava e o de trabalho já não usa: saem no mesmo commit (spec §9.3). */
export function fotosOrfas(base: Base, r: Rascunho): string[] {
  const usadasAgora = fotosEmUso(conteudoDeTrabalho(base, r));
  return [...fotosEmUso(base.conteudo)].filter((arquivo) => !usadasAgora.has(arquivo) && caminhoDaFoto(arquivo) in base.arquivos).sort();
}

export type ItemAlterado = {
  caminho: string;
  tipo: 'produto' | 'global' | 'foto';
  acao: 'gravar' | 'apagar';
  /** Para a pessoa: o nome do produto, "Cores", o nome do arquivo da foto. */
  rotulo: string;
  /** O arquivo ainda não existe no catálogo publicado. */
  novo: boolean;
};

export const ROTULO_GLOBAL: Record<ChaveGlobal, string> = {
  config: 'Configurações',
  linhas: 'Linhas',
  categorias: 'Categorias',
  cores: 'Cores',
};

/** Cada arquivo que a publicação mexe, na ordem: produtos, arquivos globais, fotos novas e fotos apagadas. */
export function itensAlterados(base: Base, r: Rascunho): ItemAlterado[] {
  const itens: ItemAlterado[] = [];
  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    itens.push({
      caminho: caminhoDoProduto(id),
      tipo: 'produto',
      acao: produto === null ? 'apagar' : 'gravar',
      rotulo: (produto ?? publicado)?.nome || id,
      novo: !publicado,
    });
  }
  for (const chave of CHAVES_GLOBAIS) {
    if (r.globais[chave] !== undefined) itens.push({ caminho: caminhoGlobal(chave), tipo: 'global', acao: 'gravar', rotulo: ROTULO_GLOBAL[chave], novo: false });
  }
  const usadas = fotosEmUso(conteudoDeTrabalho(base, r));
  // Uma foto com esse nome que já está no repositório já foi publicada (um envio que deu 5xx, por exemplo): não vai de novo.
  for (const arquivo of Object.keys(r.fotos).filter((a) => usadas.has(a) && !(caminhoDaFoto(a) in base.arquivos)).sort()) {
    itens.push({ caminho: caminhoDaFoto(arquivo), tipo: 'foto', acao: 'gravar', rotulo: arquivo, novo: true });
  }
  for (const arquivo of fotosOrfas(base, r)) {
    itens.push({ caminho: caminhoDaFoto(arquivo), tipo: 'foto', acao: 'apagar', rotulo: arquivo, novo: false });
  }
  return itens;
}

export const contarAlteracoes = (base: Base, r: Rascunho): number => itensAlterados(base, r).length;
```

`src/lib/painel/reconciliar.ts`:
```ts
import type { Base } from './base';
import {
  CHAVES_GLOBAIS,
  ROTULO_GLOBAL,
  caminhoDoProduto,
  caminhoGlobal,
  descartarItem,
  estaVazio,
  igualJson,
  normalizar,
  type Rascunho,
} from './rascunho';

export type Conflito = {
  caminho: string;
  tipo: 'produto' | 'global';
  /** O nome do produto ou "Cores", "Linhas"…: o que a pessoa reconhece. */
  rotulo: string;
  motivo: 'alterado' | 'apagado-por-outro' | 'criado-por-outro';
  /** O que o rascunho queria fazer com o arquivo. */
  minha: 'gravar' | 'apagar';
};

export type Reconciliacao = {
  rascunho: Rascunho;
  /** Arquivos mexidos no rascunho que também mudaram no catálogo publicado e ainda pedem uma decisão. */
  conflitos: Conflito[];
  /** O que o rascunho queria e o catálogo publicado já tem (uma publicação que deu 5xx, ou outro aparelho): saiu do rascunho. */
  jaPublicados: string[];
  /** O catálogo publicado mudou desde a última vez que o rascunho foi atualizado. */
  desatualizado: boolean;
};

/**
 * Confere cada arquivo do rascunho com o catálogo publicado agora (spec §9.5 e §10). O arquivo que não mudou lá
 * segue normal. O que mudou lá e é igual ao meu já está publicado e sai do rascunho. O que mudou lá e é diferente
 * é um conflito, para a pessoa resolver com `manterMinha` ou `descartarItem` antes de publicar.
 */
export function reconciliar(r: Rascunho, base: Base): Reconciliacao {
  let atual = r;
  const conflitos: Conflito[] = [];
  const jaPublicados: string[] = [];
  const desatualizado = r.baseSha !== base.sha && !estaVazio(r);

  function conferir<T>(caminho: string, rotulo: string, tipo: Conflito['tipo'], minha: T | null, publicado: T | undefined) {
    const original = r.shaOriginal[caminho] ?? null;
    if ((base.arquivos[caminho] ?? null) === original) return;
    if (minha === null ? publicado === undefined : publicado !== undefined && igualJson(minha, publicado)) {
      jaPublicados.push(rotulo);
      atual = descartarItem(atual, base, caminho);
      return;
    }
    let motivo: Conflito['motivo'] = 'alterado';
    if (minha !== null && publicado === undefined) motivo = 'apagado-por-outro';
    else if (minha !== null && original === null) motivo = 'criado-por-outro';
    conflitos.push({ caminho, tipo, rotulo, motivo, minha: minha === null ? 'apagar' : 'gravar' });
  }

  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    conferir(caminhoDoProduto(id), produto?.nome || publicado?.nome || id, 'produto', produto, publicado);
  }
  for (const chave of CHAVES_GLOBAIS) {
    const minha = r.globais[chave];
    if (minha !== undefined) conferir(caminhoGlobal(chave), ROTULO_GLOBAL[chave], 'global', minha, base.conteudo[chave]);
  }
  return { rascunho: normalizar({ ...atual, baseSha: base.sha }, base), conflitos, jaPublicados, desatualizado };
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 716 testes passando em 103 arquivos (684 + 32 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: o rascunho do painel (só o que mudou) e a reconciliação com o publicado"
```

---

### Task 5: Guardar o rascunho no navegador e lembrar a publicação em andamento

**Files:**
- Create: `src/lib/painel/armazem.ts`
- Test: `src/lib/painel/armazem.test.ts`
- Create: `src/lib/painel/memoria.ts`
- Test: `src/lib/painel/memoria.test.ts`

**Interfaces:**
- Consumes: `Rascunho` (Tarefa 4).
- Produces:
  - `armazem.ts`: `ArmazemRascunho` (`persistente`, `ler()`, `gravar(r)`, `limpar()`); `criarArmazemEmMemoria(inicial?)`; `criarArmazemIndexedDb(banco)`; `abrirArmazem(fabrica?)`; `rascunhoLido(valor)`.
  - `memoria.ts`: `PublicacaoEmCurso = { sha, tipo: 'publicacao' | 'restauracao', desde }`; `MemoriaDaPublicacao` (`ler`, `gravar`, `limpar`); `criarMemoriaEmMemoria(inicial?)`; `criarMemoriaDoNavegador(armazenamento?)`.

**Regras:**
- **O rascunho vive atrás de uma interface** (Decisão 10): `ArmazemRascunho`. Nos testes de lógica e de componente, a versão em memória (que se declara `persistente: false`); no navegador, o IndexedDB. **Sem `idb-keyval` nem `fake-indexeddb`:** o teste do IndexedDB usa uma fábrica falsa, escrita no próprio arquivo de teste.
- O IndexedDB guarda **uma chave só** (`atual`, no banco `ra-painel`, loja `rascunho`), com as fotos novas (`Blob`) dentro, porque ele as guarda como são.
- `abrirArmazem` só devolve o IndexedDB se ele abrir **e** aceitar uma leitura de teste; senão cai para a memória, sem erro (modo privado de alguns navegadores). A central avisa a pessoa quando `persistente` é falso.
- `rascunhoLido`: o que vem do disco só vale com a forma de um rascunho desta `versao` (1); qualquer outra coisa é "não há rascunho". Isso protege contra um rascunho de uma versão futura ou lixo.
- **A publicação em espera fica à parte** (`localStorage`, chave `ra-painel-publicando`): o rascunho já foi limpo no commit, então é essa memória que deixa recarregar a página no meio da espera e continuar no "Publicando…". Só vale com `sha` de 40 hexadecimais, `tipo` conhecido e `desde` numérico. Sem `localStorage` (ou ele lançando erro), nada quebra: a espera só vale enquanto a página estiver aberta.
- Nenhum dos dois grava credencial nem dado da sessão.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/armazem.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { abrirArmazem, criarArmazemEmMemoria, rascunhoLido } from './armazem';
import { definirProduto, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

const base = baseDeConteudo();
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const comAlteracao = definirProduto(rascunhoVazio(base, new Date('2026-10-03T12:00:00Z')), base, { ...coleira, nome: 'Coleira Nova' });

/** Um IndexedDB de mentira com o mínimo que o armazém usa: uma loja, `get`, `put` e `delete` assíncronos. */
function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean } = {}) {
  const dados = new Map<IDBValidKey, unknown>();
  const requisicao = <T>(fazer: () => T): IDBRequest<T> => {
    const r = {} as IDBRequest<T>;
    queueMicrotask(() => {
      try {
        (r as { result: T }).result = fazer();
        r.onsuccess?.(new Event('success'));
      } catch (e) {
        (r as { error: unknown }).error = e;
        r.onerror?.(new Event('error'));
      }
    });
    return r;
  };
  const loja = {
    get: (chave: IDBValidKey) =>
      requisicao(() => {
        if (opcoes.falhaNoGet) throw new Error('get falhou');
        return dados.get(chave);
      }),
    put: (valor: unknown, chave: IDBValidKey) => requisicao(() => (dados.set(chave, valor), chave)),
    delete: (chave: IDBValidKey) => requisicao(() => void dados.delete(chave)),
  };
  const banco = { transaction: () => ({ objectStore: () => loja }), createObjectStore: () => loja };
  const fabrica = {
    open: () => {
      const r = {} as IDBOpenDBRequest;
      queueMicrotask(() => {
        if (opcoes.falhaAoAbrir) {
          (r as { error: unknown }).error = new Error('modo privado');
          r.onerror?.(new Event('error'));
          return;
        }
        (r as { result: unknown }).result = banco;
        r.onupgradeneeded?.({} as IDBVersionChangeEvent);
        r.onsuccess?.(new Event('success'));
      });
      return r;
    },
  } as unknown as IDBFactory;
  return { fabrica, dados };
}

describe('rascunhoLido', () => {
  it('aceita um rascunho desta versão', () => {
    expect(rascunhoLido(comAlteracao)).toBe(comAlteracao);
  });

  it.each([
    ['nada', undefined],
    ['null', null],
    ['texto', 'rascunho'],
    ['versão antiga', { ...comAlteracao, versao: 0 }],
    ['sem baseSha', { ...comAlteracao, baseSha: undefined }],
    ['produtos que não é objeto', { ...comAlteracao, produtos: [] }],
    ['fotos ausentes', { ...comAlteracao, fotos: undefined }],
    ['shaOriginal nulo', { ...comAlteracao, shaOriginal: null }],
  ])('descarta o que não é um rascunho: %s', (_motivo, valor) => {
    expect(rascunhoLido(valor)).toBeNull();
  });
});

describe('armazém em memória', () => {
  it('guarda, devolve e limpa; avisa que não é persistente', async () => {
    const armazem = criarArmazemEmMemoria();
    expect(armazem.persistente).toBe(false);
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    expect(await armazem.ler()).toBe(comAlteracao);
    await armazem.limpar();
    expect(await armazem.ler()).toBeNull();
  });

  it('pode começar com um rascunho', async () => {
    expect(await criarArmazemEmMemoria(comAlteracao).ler()).toBe(comAlteracao);
  });
});

describe('abrirArmazem (IndexedDB)', () => {
  it('com IndexedDB: persistente, numa chave só, e ignora o que não parece um rascunho', async () => {
    const { fabrica, dados } = fabricaFalsa();
    const armazem = await abrirArmazem(fabrica);
    expect(armazem.persistente).toBe(true);
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    expect([...dados.keys()]).toEqual(['atual']);
    expect(await armazem.ler()).toBe(comAlteracao);
    dados.set('atual', { lixo: true });
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    await armazem.limpar();
    expect(await armazem.ler()).toBeNull();
  });

  it('sem IndexedDB, ou com ele falhando (modo privado), cai para a memória sem erro', async () => {
    expect((await abrirArmazem(undefined)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaAoAbrir: true }).fabrica)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaNoGet: true }).fabrica)).persistente).toBe(false);
  });
});
```

`src/lib/painel/memoria.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { criarMemoriaDoNavegador, criarMemoriaEmMemoria } from './memoria';

const EM_CURSO = { sha: 'a'.repeat(40), tipo: 'publicacao' as const, desde: 1_000 };

function armazenamentoFalso(): Storage & { itens: Map<string, string> } {
  const itens = new Map<string, string>();
  return {
    itens,
    getItem: (k: string) => itens.get(k) ?? null,
    setItem: (k: string, v: string) => void itens.set(k, v),
    removeItem: (k: string) => void itens.delete(k),
  } as unknown as Storage & { itens: Map<string, string> };
}

describe('memória da publicação em curso', () => {
  it('em memória: guarda, devolve e limpa', () => {
    const memoria = criarMemoriaEmMemoria();
    expect(memoria.ler()).toBeNull();
    memoria.gravar(EM_CURSO);
    expect(memoria.ler()).toEqual(EM_CURSO);
    memoria.limpar();
    expect(memoria.ler()).toBeNull();
  });

  it('no navegador: grava no localStorage numa chave só e lê de volta', () => {
    const armazenamento = armazenamentoFalso();
    const memoria = criarMemoriaDoNavegador(armazenamento);
    memoria.gravar({ ...EM_CURSO, tipo: 'restauracao' });
    expect([...armazenamento.itens.keys()]).toEqual(['ra-painel-publicando']);
    expect(memoria.ler()).toEqual({ ...EM_CURSO, tipo: 'restauracao' });
    memoria.limpar();
    expect(memoria.ler()).toBeNull();
  });

  it.each([
    ['texto que não é JSON', 'não é json'],
    ['sha curto', JSON.stringify({ ...EM_CURSO, sha: 'abc' })],
    ['sha com maiúsculas', JSON.stringify({ ...EM_CURSO, sha: 'A'.repeat(40) })],
    ['tipo desconhecido', JSON.stringify({ ...EM_CURSO, tipo: 'outra' })],
    ['sem data', JSON.stringify({ sha: EM_CURSO.sha, tipo: 'publicacao' })],
    ['um número', '7'],
  ])('ignora o que está guardado de forma estranha: %s', (_motivo, texto) => {
    const armazenamento = armazenamentoFalso();
    armazenamento.itens.set('ra-painel-publicando', texto);
    expect(criarMemoriaDoNavegador(armazenamento).ler()).toBeNull();
  });

  it('sem localStorage, ou com ele lançando erro (modo privado), não quebra nada', () => {
    const semArmazenamento = criarMemoriaDoNavegador(undefined);
    expect(() => semArmazenamento.gravar(EM_CURSO)).not.toThrow();
    expect(semArmazenamento.ler()).toBeNull();
    const quebrado = {
      getItem: () => {
        throw new Error('negado');
      },
      setItem: () => {
        throw new Error('cota');
      },
      removeItem: () => {
        throw new Error('negado');
      },
    } as unknown as Storage;
    const memoria = criarMemoriaDoNavegador(quebrado);
    expect(() => memoria.gravar(EM_CURSO)).not.toThrow();
    expect(() => memoria.limpar()).not.toThrow();
    expect(memoria.ler()).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/armazem.test.ts src/lib/painel/memoria.test.ts`
Expected: FAIL nos dois arquivos, com `Cannot find module './armazem'` e `Cannot find module './memoria'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/armazem.ts`:
```ts
import type { Rascunho } from './rascunho';

/** Onde o rascunho fica entre uma visita e outra (spec §9.5). A interface deixa os testes usarem a memória. */
export interface ArmazemRascunho {
  /** `false` quando o rascunho só existe até fechar a página (IndexedDB indisponível, como no modo privado). */
  readonly persistente: boolean;
  ler(): Promise<Rascunho | null>;
  gravar(rascunho: Rascunho): Promise<void>;
  limpar(): Promise<void>;
}

/** O que se lê do disco só vale se tiver a forma de um rascunho desta versão: senão, é como se não houvesse rascunho. */
export function rascunhoLido(valor: unknown): Rascunho | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const r = valor as Partial<Rascunho>;
  const objeto = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (r.versao !== 1 || typeof r.baseSha !== 'string' || typeof r.iniciadoEm !== 'string') return null;
  if (!objeto(r.produtos) || !objeto(r.globais) || !objeto(r.fotos) || !objeto(r.shaOriginal)) return null;
  return r as Rascunho;
}

export function criarArmazemEmMemoria(inicial: Rascunho | null = null): ArmazemRascunho {
  let guardado = inicial;
  return {
    persistente: false,
    async ler() {
      return guardado;
    },
    async gravar(rascunho) {
      guardado = rascunho;
    },
    async limpar() {
      guardado = null;
    },
  };
}

const BANCO = 'ra-painel';
const LOJA = 'rascunho';
const CHAVE = 'atual';

function esperar<T>(pedido: IDBRequest<T>): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
  });
}

function abrirBanco(fabrica: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = fabrica.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA);
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
    pedido.onblocked = () => rejeitar(new Error('IndexedDB bloqueado'));
  });
}

/** O rascunho no IndexedDB, numa chave só. As fotos novas (`Blob`) vão junto, porque o IndexedDB as guarda como são. */
export function criarArmazemIndexedDb(banco: IDBDatabase): ArmazemRascunho {
  const loja = (modo: IDBTransactionMode) => banco.transaction(LOJA, modo).objectStore(LOJA);
  return {
    persistente: true,
    async ler() {
      return rascunhoLido(await esperar(loja('readonly').get(CHAVE)));
    },
    async gravar(rascunho) {
      await esperar(loja('readwrite').put(rascunho, CHAVE));
    },
    async limpar() {
      await esperar(loja('readwrite').delete(CHAVE));
    },
  };
}

/** O armazém do navegador: IndexedDB se funcionar (e se aceitar uma gravação de teste), senão a memória. */
export async function abrirArmazem(fabrica: IDBFactory | undefined = globalThis.indexedDB): Promise<ArmazemRascunho> {
  if (!fabrica) return criarArmazemEmMemoria();
  try {
    const armazem = criarArmazemIndexedDb(await abrirBanco(fabrica));
    await armazem.ler();
    return armazem;
  } catch {
    return criarArmazemEmMemoria();
  }
}
```

`src/lib/painel/memoria.ts`:
```ts
/**
 * A publicação que está esperando o site (spec §9.5, passo 5): guardada à parte do rascunho, porque o rascunho já foi
 * limpo no commit. Assim, recarregar a página no meio da espera retoma o "Publicando…" de onde estava.
 */
export type PublicacaoEmCurso = { sha: string; tipo: 'publicacao' | 'restauracao'; desde: number };

export interface MemoriaDaPublicacao {
  ler(): PublicacaoEmCurso | null;
  gravar(emCurso: PublicacaoEmCurso): void;
  limpar(): void;
}

const CHAVE = 'ra-painel-publicando';

export function criarMemoriaEmMemoria(inicial: PublicacaoEmCurso | null = null): MemoriaDaPublicacao {
  let guardada = inicial;
  return {
    ler: () => guardada,
    gravar: (emCurso) => {
      guardada = emCurso;
    },
    limpar: () => {
      guardada = null;
    },
  };
}

function valida(valor: unknown): PublicacaoEmCurso | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { sha, tipo, desde } = valor as Partial<PublicacaoEmCurso>;
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) return null;
  if (tipo !== 'publicacao' && tipo !== 'restauracao') return null;
  if (typeof desde !== 'number' || !Number.isFinite(desde)) return null;
  return { sha, tipo, desde };
}

/** No `localStorage`. Se ele não funcionar (modo privado), a memória some ao recarregar e o painel segue sem ela. */
export function criarMemoriaDoNavegador(armazenamento: Storage | undefined = globalThis.localStorage): MemoriaDaPublicacao {
  return {
    ler() {
      try {
        return valida(JSON.parse(armazenamento?.getItem(CHAVE) ?? 'null'));
      } catch {
        return null;
      }
    },
    gravar(emCurso) {
      try {
        armazenamento?.setItem(CHAVE, JSON.stringify(emCurso));
      } catch {
        /* sem localStorage: a espera só vale enquanto a página estiver aberta */
      }
    },
    limpar() {
      try {
        armazenamento?.removeItem(CHAVE);
      } catch {
        /* idem */
      }
    },
  };
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 738 testes passando em 105 arquivos (716 + 22 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: armazém do rascunho (IndexedDB atrás de interface) e memória da publicação"
```

---

### Task 6: Validar antes de publicar

**Files:**
- Create: `src/lib/painel/limites-pdf.ts`
- Test: `src/lib/painel/limites-pdf.test.ts`
- Create: `src/lib/painel/pedido.ts`
- Test: `src/lib/painel/pedido.test.ts`
- Create: `src/lib/painel/validar.ts`
- Test: `src/lib/painel/validar.test.ts`

**Interfaces:**
- Consumes: `Base`, `Rascunho`, `itensAlterados`, `conteudoDeTrabalho` (Tarefas 3 e 4); `validarConteudo` e os esquemas; os limites de `src/lib/api/limites.ts` (Tarefa 2); `LIMITE_FICHA_MEIA_PAGINA`, `LIMITE_VALORES_MEIA_PAGINA` e `usaPaginaInteira` (`src/lib/pdf/paginacao.ts`), `LIMITE_VALORES_PAGINA_INTEIRA` (`src/lib/pdf/produto.ts`).
- Produces:
  - `limites-pdf.ts`: `LIMITES_PDF` (`nome` 86, `medida` 18, `medidaComMuitosValores` 15, `valorDaFicha` 59, `valorDaFichaPaginaInteira` 128, `valores` 60), `AJUDA_PAGINA_INTEIRA`, `maximoDeItensDeFicha(valores)` e `avisosDePdf(produto): { campo, mensagem }[]`.
  - `pedido.ts`: `mensagemAutomatica(base, r)`, `montarPedido(base, r, blobShas): PedidoPublicar` e `descricaoDoItem(item)`.
  - `validar.ts`: `validarTrabalho(base, r): ProblemaDoPainel[]` (`{ nivel: 'erro' | 'aviso', onde, mensagem, href }`) e `temErro(problemas)`.

**Regras:**
- **Erros bloqueiam; avisos nunca** (Decisão 1). São **erros**: o que os esquemas recusam (a mensagem diz o campo em português, "Nome: Campo obrigatório", "Fotos, foto 1, pontos, ponto 1, legenda: …"), as regras do spec §6.4 que o build aplica (`validarConteudo`: foto citada que não existe, categoria de outra linha, cor fora da paleta, produto em destaque excluído ou inativo…) e os limites da API (mais de **300** arquivos, um JSON de mais de **256 KB**, textos que somam mais de **1 MB**). São **avisos**: "a revisar" (só dos produtos que o rascunho mexeu), referência repetida entre produtos e o que pode estourar a página do PDF (só dos produtos mexidos).
- **Cada problema leva o `href` da tela onde se corrige**: `/admin/produto?id=<id>#campo-<campo>` (`nome`, `descricao`, `resumo`, `categoria`, `fotos`, `grade`, `ref`…), `/admin/configuracoes`, `/admin/linhas` (linhas e categorias), `/admin/cores`, ou `/admin` para a publicação como um todo. O mesmo problema não aparece duas vezes.
- Uma foto citada que não está no repositório **mas cujos bytes estão no rascunho** não é erro (ela vai nesta publicação).
- **A API só confere a forma do pedido**; esta validação é a defesa contra um conteúdo que o build recusaria e deixaria o site sem atualizar.
- `mensagemAutomatica`: "Painel: altera Coleira Dupla; cria Guia Reforçada (+2 alterações)": cita até 3 produtos ou arquivos globais pelo nome e conta o resto (fotos incluídas); sem nada nomeado, "Painel: altera as fotos". Sempre menos de 300 caracteres no uso normal (a API ainda corta).
- `montarPedido`: o `shaOriginal` de um produto ou arquivo global vem do rascunho (`null` se é novo); uma foto nova leva `blobSha` (o SHA devolvido por `/api/blob`; sem ele, lança erro) e `shaOriginal: null`; uma foto órfã vai como `apagar` com o SHA que o repositório tem. O texto de cada JSON sai de `serializarJson`.
- Os avisos do PDF usam os números medidos na 5a (a tabela da fase anterior): nome até 86 caracteres (53 só com letras largas), medida até 18, valor de ficha até 59 na meia página e 128 na inteira, até 60 valores e, na página inteira, `maximoDeItensDeFicha(valores)` itens (20 até 14 valores, 15 até 30, 12 até 40, 6 acima).
- **Dois testes desta tarefa existem porque uma mutação do código sobreviveu:** "mais de 300 arquivos" (300 passam, 301 não) e "textos de mais de 1 MB com cada arquivo abaixo de 256 KB". Sem eles, trocar `itens.length > LIMITE_ARQUIVOS` por `false` não falhava nenhum teste.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/limites-pdf.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import type { Grade, Produto } from '../conteudo/esquemas';
import { AJUDA_PAGINA_INTEIRA, avisosDePdf, LIMITES_PDF, maximoDeItensDeFicha } from './limites-pdf';

function comValores(n: number, medida = '2 × 40 cm'): Grade {
  return {
    principal: { nome: 'Tamanho', tipo: 'texto', valores: Array.from({ length: n }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${i + 1}`, medida })) },
    secundario: null,
    indisponiveis: [],
  };
}
const ficha = (n: number, valor = 'Couro') => Array.from({ length: n }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor }));
const produto = (sobrescrever: Partial<Produto> = {}) => produtoExemplo({ ficha: ficha(3), grade: comValores(5), ...sobrescrever });
const campos = (p: Produto) => avisosDePdf(p).map((a) => a.campo);

describe('limites do PDF (medidos na fase 5a)', () => {
  it('são os números medidos com o gerador de verdade', () => {
    expect(LIMITES_PDF).toEqual({ nome: 86, medida: 18, medidaComMuitosValores: 15, valorDaFicha: 59, valorDaFichaPaginaInteira: 128, valores: 60 });
  });

  it('um produto dentro dos limites não tem aviso', () => {
    expect(avisosDePdf(produto())).toEqual([]);
  });

  it('o texto de ajuda diz quando o produto vai sozinho para a página inteira', () => {
    expect(AJUDA_PAGINA_INTEIRA).toBe('O produto já vai para a página inteira do PDF com mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica.');
  });

  describe('nome', () => {
    it('86 caracteres cabem; 87 avisam', () => {
      expect(avisosDePdf(produto({ nome: 'a'.repeat(86) }))).toEqual([]);
      expect(avisosDePdf(produto({ nome: 'a'.repeat(87) }))).toEqual([{ campo: 'nome', mensagem: 'O nome tem 87 caracteres. Acima de 86, o PDF pode estourar a página.' }]);
    });
  });

  describe('medida', () => {
    it('18 caracteres cabem; 19 avisam, citando a primeira e contando as outras', () => {
      expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(18)) }))).toEqual([]);
      const [aviso] = avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(19)) }));
      expect(aviso.campo).toBe('grade');
      expect(aviso.mensagem).toBe(`A medida "${'x'.repeat(19)}" tem 19 caracteres (e mais 4 valores com medida longa). Acima de 18, a tabela do PDF pode estourar a página.`);
    });

    it('na página inteira com mais de 40 valores o limite cai para 15', () => {
      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(15)) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(16)) }))).toEqual(['grade']);
      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(30, 'x'.repeat(18)), pdfPaginaInteira: true }))).toEqual([]);
    });
  });

  describe('ficha técnica', () => {
    it('na meia página, 59 caracteres cabem e 60 avisam', () => {
      expect(avisosDePdf(produto({ ficha: ficha(6, 'x'.repeat(59)) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(6, 'x'.repeat(60)) }))).toEqual(['ficha']);
    });

    it('na página inteira o limite do valor sobe para 128', () => {
      expect(avisosDePdf(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(128)) }))).toEqual([]);
      expect(campos(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(129)) }))).toEqual(['ficha']);
    });

    it('mais de 6 itens leva o produto para a página inteira, onde o limite do valor é outro', () => {
      expect(avisosDePdf(produto({ ficha: ficha(7, 'x'.repeat(100)) }))).toEqual([]);
    });

    it('quantos itens cabem depende do tamanho da tabela: 20, 15, 12 ou 6', () => {
      expect([5, 14, 15, 30, 31, 40, 41, 60].map(maximoDeItensDeFicha)).toEqual([20, 20, 15, 15, 12, 12, 6, 6]);
      expect(avisosDePdf(produto({ ficha: ficha(6), grade: comValores(60) }))).toEqual([]);
      const [aviso] = avisosDePdf(produto({ ficha: ficha(7), grade: comValores(60) }));
      expect(aviso).toEqual({ campo: 'ficha', mensagem: 'Com 60 valores na grade, cabem até 6 itens de ficha técnica no PDF (são 7).' });
      expect(avisosDePdf(produto({ ficha: ficha(12), grade: comValores(40) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(13), grade: comValores(40) }))).toEqual(['ficha']);
    });
  });

  it('mais de 60 valores: o PDF mostra os 60 primeiros', () => {
    const [aviso] = avisosDePdf(produto({ ficha: ficha(2), grade: comValores(64) }));
    expect(aviso).toEqual({ campo: 'grade', mensagem: 'São 64 valores no eixo principal. O PDF mostra os 60 primeiros e avisa "+ 4 valores no catálogo online".' });
  });

  it('produto sem grade só confere nome e ficha', () => {
    expect(avisosDePdf(produto({ grade: { principal: null, secundario: null, indisponiveis: [] } }))).toEqual([]);
  });
});
```

`src/lib/painel/pedido.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { validarPedido } from '../api/publicar';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { descricaoDoItem, mensagemAutomatica, montarPedido } from './pedido';
import { caminhoDaFoto, caminhoDoProduto, definirGlobal, definirProduto, excluirProduto, guardarFoto, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = base.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
const nova = { arquivo: 'guia-reforcada-1a2b3c4d.jpg', alt: 'Guia', pontos: [] };
const SHA_FOTO = 'e'.repeat(40);

describe('mensagemAutomatica (spec §9.5)', () => {
  it('altera um produto', () => {
    expect(mensagemAutomatica(base, definirProduto(vazio, base, { ...coleira, nome: 'Coleira Dupla' }))).toBe('Painel: altera Coleira Dupla');
  });

  it('o exemplo do spec: altera um, cria outro e conta o resto', () => {
    let r = definirProduto(vazio, base, { ...coleira, nome: 'Coleira Dupla de Polipropileno' });
    r = definirProduto(guardarFoto(r, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    expect(mensagemAutomatica(base, r)).toBe('Painel: altera Coleira Dupla de Polipropileno; cria Guia Reforçada (+1 alteração)');
  });

  it('exclui, e conta as fotos órfãs no "+N"', () => {
    const r = excluirProduto(vazio, base, 'bainha-teste');
    expect(mensagemAutomatica(base, r)).toBe('Painel: exclui Bainha Teste (+1 alteração)');
  });

  it('cita só 3 nomes e conta os outros', () => {
    const conteudo = conteudoExemplo();
    conteudo.produtos.push(produtoExemplo({ id: 'p4', nome: 'Quarto', ref: '4', fotos: [{ arquivo: 'p4-aaaaaaaa.jpg', alt: 'p4', pontos: [] }] }));
    const b = baseDeConteudo(conteudo);
    let r = rascunhoVazio(b);
    for (const p of b.conteudo.produtos) r = definirProduto(r, b, { ...p, resumo: 'Mudou.' });
    expect(mensagemAutomatica(b, r)).toBe('Painel: altera Bainha Teste, Cinto Teste, Coleira Teste (+1 alteração)');
  });

  it('arquivos globais aparecem pelo nome', () => {
    const r = definirGlobal(vazio, base, 'cores', []);
    expect(mensagemAutomatica(base, r)).toBe('Painel: altera Cores');
  });

  it('o servidor aceita a mensagem (começa com "Painel:" e cabe nos 300 caracteres)', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'x'.repeat(100) });
    expect(mensagemAutomatica(base, r).length).toBeLessThanOrEqual(300);
    expect(mensagemAutomatica(base, r).startsWith('Painel: ')).toBe(true);
  });
});

describe('montarPedido', () => {
  it('um produto alterado leva o texto serializado e o SHA que o painel viu', () => {
    const alterado = { ...coleira, nome: 'Coleira Dupla' };
    const pedido = montarPedido(base, definirProduto(vazio, base, alterado), {});
    expect(pedido.arquivos).toEqual([
      { caminho: caminhoDoProduto('coleira-teste'), acao: 'gravar', texto: serializarJson(alterado), shaOriginal: base.arquivos[caminhoDoProduto('coleira-teste')] },
    ]);
    expect(pedido.mensagem).toBe('Painel: altera Coleira Dupla');
  });

  it('produto novo: shaOriginal null; foto nova: o blobSha do envio; foto órfã e produto excluído: apagar com o SHA publicado', () => {
    let r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    r = excluirProduto(r, base, 'bainha-teste');
    const pedido = montarPedido(base, r, { [nova.arquivo]: SHA_FOTO });
    expect(pedido.arquivos.map((a) => [a.caminho, a.acao, a.shaOriginal ? 'sha' : null, a.blobSha ? 'blob' : a.texto ? 'texto' : '-'])).toEqual([
      [caminhoDoProduto('guia-reforcada'), 'gravar', null, 'texto'],
      [caminhoDoProduto('bainha-teste'), 'apagar', 'sha', '-'],
      [caminhoDaFoto(nova.arquivo), 'gravar', null, 'blob'],
      [caminhoDaFoto('bainha-teste-22222222.jpg'), 'apagar', 'sha', '-'],
    ]);
    expect(pedido.arquivos.find((a) => a.blobSha)?.blobSha).toBe(SHA_FOTO);
    expect(pedido.arquivos.find((a) => a.caminho === caminhoDaFoto('bainha-teste-22222222.jpg'))?.shaOriginal).toBe(base.arquivos[caminhoDaFoto('bainha-teste-22222222.jpg')]);
  });

  it('arquivo global: o texto do que está no rascunho', () => {
    const cores = [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }];
    const pedido = montarPedido(base, definirGlobal(vazio, base, 'cores', cores), {});
    expect(pedido.arquivos).toEqual([{ caminho: 'content/cores.json', acao: 'gravar', texto: serializarJson(cores), shaOriginal: base.arquivos['content/cores.json'] }]);
  });

  it('falta o envio de uma foto: erro claro, nunca um pedido sem ela', () => {
    const r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, { ...cinto, fotos: [...cinto.fotos, nova] });
    expect(() => montarPedido(base, r, {})).toThrowError('A foto guia-reforcada-1a2b3c4d.jpg ainda não foi enviada.');
  });

  it('o servidor da 5a aceita o pedido que o painel monta', () => {
    let r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    r = excluirProduto(definirGlobal(r, base, 'cores', []), base, 'bainha-teste');
    const pedido = montarPedido(base, r, { [nova.arquivo]: SHA_FOTO });
    expect(() => validarPedido(pedido)).not.toThrow();
  });
});

describe('descricaoDoItem', () => {
  it('uma frase para cada tipo de item', () => {
    const base = { caminho: 'x', novo: false };
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'gravar', rotulo: 'Coleira' })).toBe('Altera o produto Coleira');
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'gravar', rotulo: 'Guia', novo: true })).toBe('Cria o produto Guia');
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'apagar', rotulo: 'Bainha' })).toBe('Exclui o produto Bainha');
    expect(descricaoDoItem({ ...base, tipo: 'global', acao: 'gravar', rotulo: 'Cores' })).toBe('Altera Cores');
    expect(descricaoDoItem({ ...base, tipo: 'foto', acao: 'gravar', rotulo: 'a-1.jpg', novo: true })).toBe('Envia a foto a-1.jpg');
    expect(descricaoDoItem({ ...base, tipo: 'foto', acao: 'apagar', rotulo: 'a-1.jpg' })).toBe('Apaga a foto a-1.jpg');
  });
});
```

`src/lib/painel/validar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Produto } from '../conteudo/esquemas';
import { definirGlobal, definirProduto, excluirProduto, guardarFoto, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';
import { temErro, validarTrabalho } from './validar';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const editar = (sobrescrever: Partial<Produto>) => definirProduto(vazio, base, { ...coleira, ...sobrescrever });
const erros = (r: ReturnType<typeof editar>) => validarTrabalho(base, r).filter((p) => p.nivel === 'erro');
const avisos = (r: ReturnType<typeof editar>) => validarTrabalho(base, r).filter((p) => p.nivel === 'aviso');

describe('validarTrabalho', () => {
  it('um rascunho vazio, ou uma alteração boa, não tem problema', () => {
    expect(validarTrabalho(base, vazio)).toEqual([]);
    expect(validarTrabalho(base, editar({ nome: 'Coleira Nova' }))).toEqual([]);
    expect(temErro([])).toBe(false);
  });

  it('campo obrigatório vazio: o nome do produto, a mensagem com o campo e o link para ele', () => {
    expect(erros(editar({ nome: '' }))).toEqual([
      { nivel: 'erro', onde: 'coleira-teste', mensagem: 'Nome: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-nome' },
    ]);
    expect(erros(editar({ descricao: '   ' }))[0]).toMatchObject({ onde: 'Coleira Teste', mensagem: 'Descrição: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-descricao' });
  });

  it('o resumo passa de 180 caracteres', () => {
    expect(erros(editar({ resumo: 'a'.repeat(181) }))[0]).toMatchObject({ mensagem: 'Resumo: O resumo pode ter no máximo 180 caracteres', href: '/admin/produto?id=coleira-teste#campo-resumo' });
  });

  it('um item da ficha vazio diz qual é', () => {
    const r = editar({ ficha: [{ rotulo: 'Material', valor: 'Couro' }, { rotulo: 'Cor', valor: '' }] });
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Ficha técnica, item 2, valor: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-ficha' }]);
  });

  it('produto sem foto, e foto sem texto alternativo', () => {
    expect(erros(editar({ fotos: [] }))[0]).toMatchObject({ mensagem: 'Fotos: Cadastre pelo menos uma foto', href: '/admin/produto?id=coleira-teste#campo-fotos' });
    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], alt: '' }] }))[0]).toMatchObject({ mensagem: 'Fotos, foto 1, texto alternativo: Campo obrigatório' });
  });

  it('valor da grade sem rótulo e cor fora da paleta', () => {
    const grade = {
      principal: { nome: 'Tamanho', tipo: 'texto' as const, valores: [{ id: 'n-01', rotulo: 'Nº 01' }, { id: 'n-02' }] },
      secundario: { nome: 'Cor', tipo: 'cor' as const, valores: [{ id: 'preto' }, { id: 'lilas' }] },
      indisponiveis: [],
    };
    const mensagens = erros(editar({ grade })).map((p) => p.mensagem);
    expect(mensagens).toContain('Valor n-02 do eixo Tamanho sem rótulo');
    expect(mensagens).toContain('Cor inexistente na paleta: lilas');
    expect(erros(editar({ grade })).every((p) => p.href === '/admin/produto?id=coleira-teste#campo-grade')).toBe(true);
  });

  it('foto citada que não existe é erro, a menos que os bytes estejam no rascunho', () => {
    const nova = { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] };
    const semBytes = editar({ fotos: [...coleira.fotos, nova] });
    expect(erros(semBytes)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Foto não encontrada: coleira-teste-99999999.jpg', href: '/admin/produto?id=coleira-teste#campo-fotos' },
    ]);
    const comBytes = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, { ...coleira, fotos: [...coleira.fotos, nova] });
    expect(erros(comBytes)).toEqual([]);
  });

  it('categoria de outra linha aponta para o campo da categoria', () => {
    const r = editar({ linha: 'profissional' });
    expect(erros(r)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'A categoria Coleiras não pertence à linha profissional', href: '/admin/produto?id=coleira-teste#campo-categoria' },
    ]);
  });

  it('arquivos globais: cada um leva para a sua tela', () => {
    const cores = definirGlobal(vazio, base, 'cores', [{ id: 'preto', nome: 'Preto', hex: 'preto' }, { id: 'azul', nome: 'Azul', hex: '#1447C4' }]);
    expect(erros(cores)).toEqual([{ nivel: 'erro', onde: 'Cores', mensagem: 'Cores, item 1, hex: Use o formato #RRGGBB', href: '/admin/cores' }]);
    const config = definirGlobal(vazio, base, 'config', { ...base.conteudo.config, loja: { ...base.conteudo.config.loja, whatsapp: '123' } });
    expect(erros(config)[0]).toMatchObject({ onde: 'Configurações', href: '/admin/configuracoes' });
    const linhas = definirGlobal(vazio, base, 'linhas', base.conteudo.linhas.map((l) => (l.id === 'pet' ? { ...l, nome: '' } : l)));
    expect(erros(linhas)[0]).toMatchObject({ onde: 'Linhas', href: '/admin/linhas' });
    const categorias = definirGlobal(vazio, base, 'categorias', base.conteudo.categorias.filter((c) => c.id !== 'coleiras'));
    expect(erros(categorias)).toEqual([
      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Categoria inexistente: coleiras', href: '/admin/produto?id=coleira-teste#campo-categoria' },
    ]);
  });

  it('excluir o produto em destaque da página inicial é erro, com link para as configurações', () => {
    expect(erros(excluirProduto(vazio, base, 'cinto-teste'))).toEqual([
      { nivel: 'erro', onde: 'Configurações', mensagem: 'Produto em destaque inexistente ou inativo: cinto-teste', href: '/admin/configuracoes' },
    ]);
  });

  it('um JSON grande demais para a API é erro', () => {
    const r = editar({ descricao: 'x'.repeat(260 * 1024) });
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Coleira Teste', mensagem: 'O arquivo tem 262 KB; o máximo é 256 KB.', href: '/admin' }]);
  });

  it('mais de 300 arquivos de uma vez é erro, e 300 ainda passa', () => {
    const novos = (quantos: number) => {
      let r = vazio;
      for (let i = 0; i < quantos; i += 1) r = definirProduto(r, base, produtoExemplo({ id: `produto-${i}`, nome: `Produto ${i}`, ref: null }));
      return r;
    };
    const demais = erros(novos(301)).filter((p) => p.onde === 'Publicação');
    expect(demais).toEqual([{ nivel: 'erro', onde: 'Publicação', mensagem: 'São 301 arquivos de uma vez; o máximo é 300. Publique em partes.', href: '/admin' }]);
    expect(erros(novos(300))).toEqual([]);
  });

  it('textos que somam mais de 1 MB são erro, mesmo com cada arquivo abaixo de 256 KB', () => {
    let r = vazio;
    for (let i = 0; i < 5; i += 1) r = definirProduto(r, base, produtoExemplo({ id: `produto-grande-${i}`, nome: `Grande ${i}`, ref: null, descricao: 'x'.repeat(230_000) }));
    expect(erros(r)).toEqual([{ nivel: 'erro', onde: 'Publicação', mensagem: 'Os textos somam 1127 KB; o máximo é 1024 KB. Publique em partes.', href: '/admin' }]);
  });

  describe('avisos (não bloqueiam)', () => {
    it('"a revisar" só aparece para o produto que o rascunho mexeu', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[0].revisar = ['cores'];
      conteudo.produtos[1].revisar = ['medidas'];
      const b = baseDeConteudo(conteudo);
      const cinto = b.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
      const r = definirProduto(rascunhoVazio(b), b, { ...cinto, nome: 'Cinto Mudado' });
      expect(validarTrabalho(b, r)).toEqual([{ nivel: 'aviso', onde: 'Cinto Mudado', mensagem: 'A revisar: cores', href: '/admin/produto?id=cinto-teste' }]);
      expect(temErro(validarTrabalho(b, r))).toBe(false);
    });

    it('referência repetida entre produtos', () => {
      const r = definirProduto(vazio, base, { ...coleira, ref: '1727' });
      expect(avisos(r).map((p) => p.mensagem)).toEqual(['Referência 1727 usada mais de uma vez: cinto-teste, coleira-teste']);
    });

    it('o que pode estourar a página do PDF, com link para o campo', () => {
      const r = editar({ nome: 'a'.repeat(100) });
      expect(avisos(r)).toEqual([
        { nivel: 'aviso', onde: 'a'.repeat(100), mensagem: 'O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.', href: '/admin/produto?id=coleira-teste#campo-nome' },
      ]);
      expect(temErro(validarTrabalho(base, r))).toBe(false);
    });

    it('avisos do PDF só dos produtos que o rascunho mexeu', () => {
      const conteudo = conteudoExemplo();
      conteudo.produtos[0].nome = 'a'.repeat(100);
      const b = baseDeConteudo(conteudo);
      expect(validarTrabalho(b, rascunhoVazio(b))).toEqual([]);
    });
  });

  it('não repete a mesma mensagem', () => {
    const r = definirProduto(vazio, base, produtoExemplo({ id: 'guia-nova', nome: '', fotos: [] }));
    const mensagens = validarTrabalho(base, r).map((p) => `${p.onde}|${p.mensagem}`);
    expect(new Set(mensagens).size).toBe(mensagens.length);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/limites-pdf.test.ts src/lib/painel/pedido.test.ts src/lib/painel/validar.test.ts`
Expected: FAIL nos três arquivos, com `Cannot find module './limites-pdf'`, `Cannot find module './pedido'` e `Cannot find module './validar'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/limites-pdf.ts`:
```ts
import type { Produto } from '../conteudo/esquemas';
import { LIMITE_FICHA_MEIA_PAGINA, LIMITE_VALORES_MEIA_PAGINA, usaPaginaInteira } from '../pdf/paginacao';
import { LIMITE_VALORES_PAGINA_INTEIRA } from '../pdf/produto';

/**
 * O que cabe numa página do PDF (spec §11), medido com o gerador de verdade na fase 5a. O build só AVISA quando uma
 * página transborda, e o painel faz o mesmo: contadores com aviso, nunca bloqueio. Os limites não são independentes
 * (é a soma das alturas que estoura), então cada número vale com o resto do produto no pior caso.
 */
export const LIMITES_PDF = {
  /** O nome do produto, em 2 linhas da meia página (53 com um nome só de letras largas, como W e M). */
  nome: 86,
  /** A medida de um valor do eixo principal, na meia página. */
  medida: 18,
  /** A medida, na página inteira com muitos valores. */
  medidaComMuitosValores: 15,
  /** O valor de um item da ficha técnica, na meia página com 6 itens. */
  valorDaFicha: 59,
  /** O valor de um item da ficha técnica, na página inteira. */
  valorDaFichaPaginaInteira: 128,
  /** A tabela da página inteira mostra até 60 valores. */
  valores: LIMITE_VALORES_PAGINA_INTEIRA,
} as const;

export const AJUDA_PAGINA_INTEIRA = `O produto já vai para a página inteira do PDF com mais de ${LIMITE_VALORES_MEIA_PAGINA} valores no eixo principal ou mais de ${LIMITE_FICHA_MEIA_PAGINA} itens de ficha técnica.`;

/** Quantos itens de ficha cabem na página inteira, conforme o tamanho da tabela da grade. */
export function maximoDeItensDeFicha(valores: number): number {
  if (valores <= 14) return 20;
  if (valores <= 30) return 15;
  if (valores <= 40) return 12;
  return 6;
}

export type AvisoDePdf = { campo: 'nome' | 'ficha' | 'grade'; mensagem: string };

/** O que o produto tem a mais para o PDF. Só avisa: quem decide se publica assim é a pessoa. */
export function avisosDePdf(produto: Produto): AvisoDePdf[] {
  const avisos: AvisoDePdf[] = [];
  const valores = produto.grade.principal?.valores ?? [];
  const inteira = usaPaginaInteira(produto);

  if (produto.nome.length > LIMITES_PDF.nome) {
    avisos.push({ campo: 'nome', mensagem: `O nome tem ${produto.nome.length} caracteres. Acima de ${LIMITES_PDF.nome}, o PDF pode estourar a página.` });
  }

  const limiteDaMedida = inteira && valores.length > 40 ? LIMITES_PDF.medidaComMuitosValores : LIMITES_PDF.medida;
  const medidaLonga = valores.filter((v) => (v.medida ?? '').length > limiteDaMedida);
  if (medidaLonga.length > 0) {
    avisos.push({
      campo: 'grade',
      mensagem: `A medida "${medidaLonga[0].medida}" tem ${medidaLonga[0].medida?.length} caracteres${medidaLonga.length > 1 ? ` (e mais ${medidaLonga.length - 1} valores com medida longa)` : ''}. Acima de ${limiteDaMedida}, a tabela do PDF pode estourar a página.`,
    });
  }

  if (inteira && valores.length > LIMITES_PDF.valores) {
    avisos.push({
      campo: 'grade',
      mensagem: `São ${valores.length} valores no eixo principal. O PDF mostra os ${LIMITES_PDF.valores} primeiros e avisa "+ ${valores.length - LIMITES_PDF.valores} valores no catálogo online".`,
    });
  }

  const limiteDaFicha = inteira ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;
  const fichaLonga = produto.ficha.filter((item) => item.valor.length > limiteDaFicha);
  if (fichaLonga.length > 0) {
    avisos.push({
      campo: 'ficha',
      mensagem: `O valor de "${fichaLonga[0].rotulo}" tem ${fichaLonga[0].valor.length} caracteres${fichaLonga.length > 1 ? ` (e mais ${fichaLonga.length - 1} itens longos)` : ''}. Acima de ${limiteDaFicha}, o PDF pode estourar a página.`,
    });
  }

  if (inteira && produto.ficha.length > maximoDeItensDeFicha(valores.length)) {
    avisos.push({
      campo: 'ficha',
      mensagem: `Com ${valores.length} valores na grade, cabem até ${maximoDeItensDeFicha(valores.length)} itens de ficha técnica no PDF (são ${produto.ficha.length}).`,
    });
  }
  return avisos;
}
```

`src/lib/painel/pedido.ts`:
```ts
import type { ArquivoPublicacao, PedidoPublicar } from '../api/tipos';
import { serializarJson } from '../conteudo/serializar';
import type { Base } from './base';
import { CHAVES_GLOBAIS, caminhoDaFoto, caminhoGlobal, itensAlterados, type ChaveGlobal, type ItemAlterado, type Rascunho } from './rascunho';

const VERBOS = ['altera', 'cria', 'exclui'] as const;
const MAXIMO_DE_NOMES = 3;

function verboDe(item: ItemAlterado): (typeof VERBOS)[number] {
  if (item.acao === 'apagar') return 'exclui';
  return item.novo ? 'cria' : 'altera';
}

/**
 * A mensagem do commit (spec §9.5): "Painel: altera Coleira Dupla; cria Guia Reforçada (+2 alterações)".
 * Cita até 3 produtos ou arquivos globais pelo nome e conta o resto (fotos incluídas) em "+N alterações".
 */
export function mensagemAutomatica(base: Base, r: Rascunho): string {
  const itens = itensAlterados(base, r);
  const nomeados = itens.filter((i) => i.tipo !== 'foto').map((i) => ({ verbo: verboDe(i), nome: i.rotulo }));
  nomeados.sort((a, b) => VERBOS.indexOf(a.verbo) - VERBOS.indexOf(b.verbo));
  const citados = nomeados.slice(0, MAXIMO_DE_NOMES);
  const grupos = VERBOS.flatMap((verbo) => {
    const nomes = citados.filter((c) => c.verbo === verbo).map((c) => c.nome);
    return nomes.length > 0 ? [`${verbo} ${nomes.join(', ')}`] : [];
  });
  const resto = itens.length - citados.length;
  const sufixo = resto > 0 ? ` (+${resto} ${resto === 1 ? 'alteração' : 'alterações'})` : '';
  return `Painel: ${grupos.length > 0 ? grupos.join('; ') : 'altera as fotos'}${sufixo}`;
}

/**
 * O pedido de `/api/publicar` com tudo o que o rascunho muda. `blobShas` traz o SHA de cada foto nova já enviada
 * (por `/api/blob`), pelo nome do arquivo.
 */
export function montarPedido(base: Base, r: Rascunho, blobShas: Record<string, string>): PedidoPublicar {
  const arquivos: ArquivoPublicacao[] = [];
  for (const item of itensAlterados(base, r)) {
    const shaOriginal = item.tipo === 'foto' ? (item.novo ? null : (base.arquivos[item.caminho] ?? null)) : (r.shaOriginal[item.caminho] ?? null);
    if (item.acao === 'apagar') {
      if (shaOriginal) arquivos.push({ caminho: item.caminho, acao: 'apagar', shaOriginal });
      continue;
    }
    if (item.tipo === 'foto') {
      const arquivo = item.rotulo;
      const blobSha = blobShas[arquivo];
      if (!blobSha) throw new Error(`A foto ${arquivo} ainda não foi enviada.`);
      arquivos.push({ caminho: caminhoDaFoto(arquivo), acao: 'gravar', blobSha, shaOriginal: null });
    } else if (item.tipo === 'produto') {
      const id = item.caminho.slice('content/produtos/'.length, -'.json'.length);
      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(r.produtos[id]), shaOriginal });
    } else {
      const chave = CHAVES_GLOBAIS.find((c) => caminhoGlobal(c) === item.caminho) as ChaveGlobal;
      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(r.globais[chave]), shaOriginal });
    }
  }
  return { mensagem: mensagemAutomatica(base, r), arquivos };
}

/** O que a publicação faz com um arquivo, em uma frase para a pessoa ("Cria o produto Guia Reforçada"). */
export function descricaoDoItem(item: ItemAlterado): string {
  if (item.tipo === 'foto') return item.acao === 'apagar' ? `Apaga a foto ${item.rotulo}` : `Envia a foto ${item.rotulo}`;
  if (item.tipo === 'global') return `Altera ${item.rotulo}`;
  const verbo = item.acao === 'apagar' ? 'Exclui' : item.novo ? 'Cria' : 'Altera';
  return `${verbo} o produto ${item.rotulo}`;
}
```

`src/lib/painel/validar.ts`:
```ts
import { z } from 'zod';
import { LIMITE_ARQUIVOS, LIMITE_TEXTO_JSON, LIMITE_TOTAL_TEXTO } from '../api/limites';
import { esquemaCategoria, esquemaConfig, esquemaCor, esquemaLinha, esquemaProduto, type Conteudo } from '../conteudo/esquemas';
import { serializarJson } from '../conteudo/serializar';
import { validarConteudo, type Problema } from '../conteudo/validar';
import type { Base } from './base';
import { avisosDePdf } from './limites-pdf';
import { caminhoDaFoto, conteudoDeTrabalho, itensAlterados, type ItemAlterado, type Rascunho } from './rascunho';

/** Um problema do que vai ser publicado, escrito para a pessoa e com o link da tela onde se corrige (spec §12). */
export type ProblemaDoPainel = { nivel: 'erro' | 'aviso'; onde: string; mensagem: string; href: string };

const ROTULO_CAMPO: Record<string, string> = {
  id: 'Id',
  nome: 'Nome',
  linha: 'Linha',
  categoria: 'Categoria',
  ordem: 'Ordem',
  ativo: 'Ativo',
  ref: 'REF geral',
  resumo: 'Resumo',
  descricao: 'Descrição',
  ficha: 'Ficha técnica',
  fotos: 'Fotos',
  grade: 'Grade',
  pdfPaginaInteira: 'Página inteira no PDF',
  revisar: 'Revisão',
  principal: 'eixo principal',
  secundario: 'eixo secundário',
  indisponiveis: 'combinações indisponíveis',
  tipo: 'tipo',
  rotulo: 'rótulo',
  medida: 'medida',
  alt: 'texto alternativo',
  texto: 'legenda',
  pontos: 'pontos',
  arquivo: 'arquivo',
};

/** "ficha.0.valor" → "Ficha técnica, item 1, valor". */
function descreverCaminho(caminho: readonly PropertyKey[]): string {
  const partes: string[] = [];
  caminho.forEach((parte, i) => {
    if (typeof parte === 'number') {
      const anterior = caminho[i - 1];
      const nome = anterior === 'valores' ? 'valor' : anterior === 'ficha' ? 'item' : anterior === 'fotos' ? 'foto' : anterior === 'pontos' ? 'ponto' : 'item';
      partes.push(`${nome} ${parte + 1}`);
    } else if (parte !== 'valores') {
      partes.push(ROTULO_CAMPO[String(parte)] ?? String(parte));
    }
  });
  return partes.join(', ');
}

const ROTULO_ARQUIVO = { 'config.json': 'Configurações', 'linhas.json': 'Linhas', 'categorias.json': 'Categorias', 'cores.json': 'Cores' } as const;
const TELA_ARQUIVO = { 'config.json': '/admin/configuracoes', 'linhas.json': '/admin/linhas', 'categorias.json': '/admin/linhas', 'cores.json': '/admin/cores' } as const;

const hrefDoProduto = (id: string, campo?: string) => `/admin/produto?id=${encodeURIComponent(id)}${campo ? `#campo-${campo}` : ''}`;

/** O campo do editor que a mensagem de uma regra do spec §6.4 menciona. */
function campoDaMensagem(mensagem: string): string | undefined {
  if (/^Foto/.test(mensagem)) return 'fotos';
  if (/^(Linha|Categoria|A categoria)/.test(mensagem)) return 'categoria';
  if (/eixo|Valor |Cor inexistente|Combinaç|Medida e referência/.test(mensagem)) return 'grade';
  if (/^Referência/.test(mensagem)) return 'ref';
  return undefined;
}

function deProblemaDoConteudo(p: Problema, c: Conteudo): ProblemaDoPainel {
  const [arquivo, campoZod] = p.caminho.split(' → ');
  const produto = /^produtos\/(.+)\.json$/.exec(arquivo);
  if (produto) {
    const id = produto[1];
    const nome = c.produtos.find((x) => x.id === id)?.nome || id;
    const topo = campoZod?.split('.')[0];
    return { nivel: p.nivel, onde: nome, mensagem: p.mensagem, href: hrefDoProduto(id, topo ?? campoDaMensagem(p.mensagem)) };
  }
  if (arquivo in ROTULO_ARQUIVO) {
    const chave = arquivo as keyof typeof ROTULO_ARQUIVO;
    return { nivel: p.nivel, onde: ROTULO_ARQUIVO[chave], mensagem: p.mensagem, href: TELA_ARQUIVO[chave] };
  }
  return { nivel: p.nivel, onde: 'Catálogo', mensagem: p.mensagem, href: '/admin' };
}

function problemasDeEsquema(c: Conteudo): ProblemaDoPainel[] {
  const achados: ProblemaDoPainel[] = [];
  for (const produto of c.produtos) {
    const resultado = esquemaProduto.safeParse(produto);
    if (resultado.success) continue;
    for (const issue of resultado.error.issues) {
      const campo = String(issue.path[0] ?? '');
      achados.push({
        nivel: 'erro',
        onde: produto.nome || produto.id,
        mensagem: `${descreverCaminho(issue.path)}: ${issue.message}`,
        href: hrefDoProduto(produto.id, campo || undefined),
      });
    }
  }
  const globais: [keyof typeof ROTULO_ARQUIVO, z.ZodType, unknown][] = [
    ['config.json', esquemaConfig, c.config],
    ['linhas.json', z.array(esquemaLinha), c.linhas],
    ['categorias.json', z.array(esquemaCategoria), c.categorias],
    ['cores.json', z.array(esquemaCor), c.cores],
  ];
  for (const [arquivo, esquema, dado] of globais) {
    const resultado = esquema.safeParse(dado);
    if (resultado.success) continue;
    for (const issue of resultado.error.issues) {
      const onde = issue.path.length > 0 ? `, ${descreverCaminho(issue.path)}` : '';
      achados.push({ nivel: 'erro', onde: ROTULO_ARQUIVO[arquivo], mensagem: `${ROTULO_ARQUIVO[arquivo]}${onde}: ${issue.message}`, href: TELA_ARQUIVO[arquivo] });
    }
  }
  return achados;
}

function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo): ProblemaDoPainel[] {
  const achados: ProblemaDoPainel[] = [];
  const href = '/admin';
  if (itens.length > LIMITE_ARQUIVOS) {
    achados.push({ nivel: 'erro', onde: 'Publicação', mensagem: `São ${itens.length} arquivos de uma vez; o máximo é ${LIMITE_ARQUIVOS}. Publique em partes.`, href });
  }
  let total = 0;
  for (const item of itens) {
    if (item.tipo === 'foto' || item.acao === 'apagar') continue;
    const dado = item.tipo === 'produto' ? r.produtos[item.caminho.slice('content/produtos/'.length, -'.json'.length)] : c[item.caminho.slice('content/'.length, -'.json'.length) as 'cores'];
    const bytes = new TextEncoder().encode(serializarJson(dado)).length;
    total += bytes;
    if (bytes > LIMITE_TEXTO_JSON) achados.push({ nivel: 'erro', onde: item.rotulo, mensagem: `O arquivo tem ${Math.ceil(bytes / 1024)} KB; o máximo é ${LIMITE_TEXTO_JSON / 1024} KB.`, href });
  }
  if (total > LIMITE_TOTAL_TEXTO) {
    achados.push({ nivel: 'erro', onde: 'Publicação', mensagem: `Os textos somam ${Math.ceil(total / 1024)} KB; o máximo é ${LIMITE_TOTAL_TEXTO / 1024} KB. Publique em partes.`, href });
  }
  return achados;
}

/**
 * Tudo o que impede (erro) ou merece atenção (aviso) no que o rascunho vai publicar: os esquemas e as regras do spec §6.4,
 * as mesmas do build, e os limites da API. A API só confere a forma do pedido, então esta é a defesa contra um conteúdo
 * que o build recusaria (e deixaria o site sem atualizar). Os avisos só cobrem o que o rascunho mexeu, para não repetir
 * o que já está publicado: "a revisar", referências repetidas e o que pode estourar a página do PDF.
 */
export function validarTrabalho(base: Base, r: Rascunho): ProblemaDoPainel[] {
  const c = conteudoDeTrabalho(base, r);
  const itens = itensAlterados(base, r);
  const fotos = new Set([
    ...Object.keys(base.arquivos).filter((caminho) => caminho.startsWith('content/fotos/')).map((caminho) => caminho.slice('content/fotos/'.length)),
    ...Object.keys(r.fotos).filter((arquivo) => !(caminhoDaFoto(arquivo) in base.arquivos)),
  ]);

  const mexidos = new Set(itens.filter((i) => i.tipo === 'produto' && i.acao === 'gravar').map((i) => i.caminho.slice('content/produtos/'.length, -'.json'.length)));
  const regras = validarConteudo(c, fotos).filter((p) => {
    if (p.nivel === 'erro') return true;
    const arquivo = /^produtos\/(.+)\.json$/.exec(p.caminho)?.[1];
    if (arquivo) return mexidos.has(arquivo);
    return p.caminho === 'produtos' && [...mexidos].some((id) => p.mensagem.includes(id));
  });

  const doPdf: ProblemaDoPainel[] = c.produtos
    .filter((p) => mexidos.has(p.id))
    .flatMap((p) => avisosDePdf(p).map((a) => ({ nivel: 'aviso' as const, onde: p.nome || p.id, mensagem: a.mensagem, href: hrefDoProduto(p.id, a.campo === 'grade' ? 'grade' : a.campo) })));

  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c), ...doPdf];
  const vistos = new Set<string>();
  return todos.filter((p) => {
    const chave = `${p.nivel}|${p.onde}|${p.mensagem}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

export const temErro = (problemas: ProblemaDoPainel[]): boolean => problemas.some((p) => p.nivel === 'erro');
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 780 testes passando em 108 arquivos (738 + 42 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: validação antes de publicar, pedido da API e avisos do PDF"
```

---

### Task 7: A central do painel (abrir, editar, publicar, esperar e restaurar)

**Files:**
- Create: `src/lib/painel/central.ts`
- Test: `src/lib/painel/central.test.ts`
- Test: `src/lib/painel/central-publicar.test.ts`

**Interfaces:**
- Consumes: `ClienteApi` e `ErroDaApi` (Tarefa 3), `lerBase`, `reconciliar`, o rascunho e o `ArmazemRascunho` (Tarefas 4 e 5), `montarPedido` e `validarTrabalho` (Tarefa 6), `blobParaBase64`.
- Produces: `criarCentral(deps): Central` e `INSTANTANEO_INICIAL`, com
  - `Instantaneo = { fase, mensagemDeErro, repetivel, problemasDoCatalogo, base, rascunho, conteudo, alteracoes, conflitos, desatualizado, jaPublicados, persistente, salvo, publicacao }`;
  - `Central = { assinar, obter, iniciar, editar, resolverConflito, dispensarAvisos, descartarRascunho, publicar, restaurar, dispensarPublicacao, salvarAgora }`;
  - `ResultadoDaPublicacao` (`ok`, `invalido`, `conflitos`, `sessao`, `erro`, `nada`) e `ResultadoDaRestauracao` (`ok`, `rascunho-pendente`, `sessao`, `erro`, `nada`);
  - `EstadoPublicacao`: `ociosa` → `validando` → `enviando-fotos` (`enviadas/total`) → `publicando` → `aguardando` → `no-ar` | `expirou`, ou `falhou`.

**Regras:**
- **A central é um *store* sem framework.** `assinar`/`obter` servem ao `useSyncExternalStore` (Tarefa 8); nada aqui importa React. `obter()` devolve o mesmo objeto até algo mudar.
- **`iniciar()` abre o painel:** consulta `/api/estado`; 401 → fase `sem-sessao`; erro de rede ou do servidor → `erro` com a mensagem e `repetivel`; conteúdo que não passa nas regras do build → `conteudo-invalido` com os problemas (o painel não edita um catálogo que o site recusaria); senão lê o rascunho guardado, **reconcilia** com o catálogo publicado de agora (Tarefa 4) e fica `pronto`. Se havia uma publicação em espera na memória, retoma a espera.
- **`editar(alterar)` aplica a edição ao rascunho de agora** (não ao que a tela mostrava) e agenda a gravação. Duas edições no mesmo instante não se perdem.
- **Gravação do rascunho (Decisão 14):** rascunho sem fotos novas, 50 ms depois da última edição (o atraso configurado vale como teto); com fotos novas, o atraso inteiro (300 ms). **`salvarAgora()` começa a escrever na hora quando não há outra gravação em curso** (o `pagehide` não espera um `.then`) e entra na fila quando há, e a última palavra é sempre a mais nova. Se a gravação falha, o painel segue em memória e `salvo` vira `false`.
- **`publicar()`** (Decisões 1, 5 e 13): sem painel aberto, sem alterações ou com outra publicação em andamento → `nada`; com conflitos → `conflitos`; valida (`invalido` se há erro, e o rascunho continua intacto); envia as fotos novas **uma de cada vez** (guardando o SHA de cada uma, para uma nova tentativa não reenviar); monta o pedido e publica; no `ok`, limpa o rascunho, grava a espera na memória, passa a `aguardando` e **recarrega a base** (o conteúdo mostrado já é o publicado).
  - 401 → `sem-sessao` e a fase volta a `ociosa` (o rascunho fica).
  - **409, ou 5xx** (o commit pode ter entrado mesmo assim): reconsulta o catálogo publicado e reconcilia. Conflito de verdade → `conflitos`; nada sobrando no rascunho → trata como publicado e espera o site; senão tenta de novo, até 3 vezes.
  - Outro erro → fase `falhou` com a mensagem da API (em português) e `repetivel`.
- **A espera pelo site:** consulta `/versao.json` a cada 10 s, por até 10 minutos; `no-ar` quando o commit é **igual** ao da publicação; `expirou` depois do limite. Começar outra publicação encerra a espera anterior. Só o `versao.json` decide.
- **`restaurar(sha)`** (Decisão 4): só com o painel aberto (ou `conteudo-invalido`, que é quando mais serve) e **sem rascunho pendente** (`rascunho-pendente`); chama a API, passa a `aguardando` com `tipo: 'restauracao'` e recarrega.
- **`descartarRascunho()`** volta ao publicado e limpa o armazém; `resolverConflito(caminho, 'minha' | 'publicada')` mantém a minha versão do item ou descarta as minhas alterações dele; `dispensarAvisos()` some com "o catálogo publicado mudou" e "já estava publicado"; `dispensarPublicacao()` fecha o "No ar ✓", o "não entrou no ar" e a falha.
- **Os testes usam a API de verdade sobre o GitHub simulado** (`criarServidorDeTeste`): um commit externo, um 409 de verdade, um 5xx simulado (`falharProxima`), um `versao.json` controlado e uma espera que o teste solta quando quer (`esperar` injetado). Nenhum teste usa temporizador real nem passa de 1 s.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/central.test.ts`:
```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarArmazemEmMemoria, type ArmazemRascunho } from './armazem';
import { ErroDaApi } from './api';
import { criarCentral } from './central';
import { caminhoDoProduto, definirGlobal, definirProduto, guardarFoto, rascunhoVazio, type Rascunho } from './rascunho';
import { arquivosDoRepositorioDeTeste } from '../api/teste-api';
import { baseDeConteudo, criarServidorDeTeste } from './teste-painel';

async function montar(opcoes: { arquivos?: ReturnType<typeof arquivosDoRepositorioDeTeste>; guardado?: Rascunho | null; entrar?: boolean } = {}) {
  const s = await criarServidorDeTeste(opcoes.arquivos);
  if (opcoes.entrar !== false) await s.entrar();
  const armazem = criarArmazemEmMemoria(opcoes.guardado ?? null);
  const gravar = vi.spyOn(armazem, 'gravar');
  const limpar = vi.spyOn(armazem, 'limpar');
  const central = criarCentral({ api: s.api, armazem, atrasoDaGravacaoMs: 0, agora: () => new Date('2026-10-03T12:00:00Z') });
  return { s, armazem, central, gravar, limpar };
}

const coleiraDe = (c: ReturnType<ReturnType<typeof criarCentral>['obter']>) => c.base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;

describe('central do painel', () => {
  describe('abrir', () => {
    it('sem sessão a fase é "sem-sessao" (a tela leva para /admin/entrar)', async () => {
      const { central } = await montar({ entrar: false });
      await central.iniciar();
      expect(central.obter().fase).toBe('sem-sessao');
    });

    it('com sessão: a base, o conteúdo e um rascunho vazio', async () => {
      const { central, s } = await montar();
      expect(central.obter().fase).toBe('carregando');
      await central.iniciar();
      const e = central.obter();
      expect(e.fase).toBe('pronto');
      expect(e.base?.sha).toBe(s.github.cabeca());
      expect(e.conteudo).toEqual(e.base?.conteudo);
      expect(e.alteracoes).toBe(0);
      expect(e.rascunho?.baseSha).toBe(s.github.cabeca());
      expect(e.conflitos).toEqual([]);
    });

    it('erro de rede: mensagem em português, vale tentar de novo, e tentar de novo funciona', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      let falhar = true;
      const api = { ...s.api, estado: () => (falhar ? Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) : s.api.estado()) };
      const central = criarCentral({ api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'erro', repetivel: true, mensagemDeErro: 'Sem conexão com o servidor. Confira a internet e tente de novo.' });
      falhar = false;
      await central.iniciar();
      expect(central.obter().fase).toBe('pronto');
    });

    it('um catálogo publicado inválido não abre o editor: lista os problemas', async () => {
      const arquivos = arquivosDoRepositorioDeTeste();
      arquivos['content/produtos/coleira-teste.json'] = JSON.stringify({ id: 'coleira-teste', nome: '' });
      const { central } = await montar({ arquivos });
      await central.iniciar();
      const e = central.obter();
      expect(e.fase).toBe('conteudo-invalido');
      expect(e.base).toBeNull();
      expect(e.problemasDoCatalogo.some((p) => p.caminho.startsWith('produtos/coleira-teste.json'))).toBe(true);
    });
  });

  describe('editar e guardar', () => {
    it('cada edição atualiza o conteúdo e o contador, e o rascunho vai para o armazém numa gravação só', async () => {
      const { central, armazem, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'A' }));
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'AB' }));
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'ABC' }));
      expect(central.obter().alteracoes).toBe(1);
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('ABC');
      expect(gravar).not.toHaveBeenCalled();
      await central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('ABC');
    });

    it('salvarAgora começa a gravar na hora, sem esperar uma volta da fila (é o que a página que vai embora consegue fazer)', async () => {
      const { central, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'A' }));
      const pronto = central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      await pronto;
    });

    describe('o atraso da gravação', () => {
      async function comRelogioFalso(atraso: number) {
        const s = await criarServidorDeTeste();
        await s.entrar();
        const armazem = criarArmazemEmMemoria();
        const gravar = vi.spyOn(armazem, 'gravar');
        const central = criarCentral({ api: s.api, armazem, atrasoDaGravacaoMs: atraso });
        await central.iniciar();
        vi.useFakeTimers();
        return { central, gravar };
      }
      afterEach(() => vi.useRealTimers());

      it('um rascunho sem fotos novas é gravado em 50 ms: recarregar a página logo depois de editar não o perde', async () => {
        const { central, gravar } = await comRelogioFalso(300);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Novo nome' }));
        vi.advanceTimersByTime(49);
        expect(gravar).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(gravar).toHaveBeenCalledTimes(1);
      });

      it('com fotos novas, que a cada gravação são escritas de novo, espera o atraso inteiro', async () => {
        const { central, gravar } = await comRelogioFalso(300);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', new Blob(['nova'])), base, { ...coleira, fotos: [...coleira.fotos, { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] }));
        vi.advanceTimersByTime(299);
        expect(gravar).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(gravar).toHaveBeenCalledTimes(1);
      });

      it('o atraso configurado vale como teto também para o rascunho leve', async () => {
        const { central, gravar } = await comRelogioFalso(10);
        const coleira = coleiraDe(central.obter());
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Novo nome' }));
        vi.advanceTimersByTime(10);
        expect(gravar).toHaveBeenCalledTimes(1);
      });
    });

    it('uma gravação que chega com outra em curso espera a anterior, e a última palavra é a mais nova', async () => {
      const { central, armazem, gravar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      let liberar!: () => void;
      gravar.mockImplementationOnce(async () => {
        await new Promise<void>((resolver) => (liberar = resolver));
      });
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Primeiro' }));
      const primeira = central.salvarAgora();
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Segundo' }));
      const segunda = central.salvarAgora();
      expect(gravar).toHaveBeenCalledTimes(1);
      liberar();
      await Promise.all([primeira, segunda]);
      expect(gravar).toHaveBeenCalledTimes(2);
      expect(gravar.mock.calls.map(([r]) => r.produtos['coleira-teste']?.nome)).toEqual(['Primeiro', 'Segundo']);
      expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('Segundo');
    });

    it('voltar ao que está publicado esvazia o rascunho e apaga o que estava guardado', async () => {
      const { central, armazem, limpar } = await montar();
      await central.iniciar();
      const coleira = coleiraDe(central.obter());
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro' }));
      await central.salvarAgora();
      expect(await armazem.ler()).not.toBeNull();
      central.editar((r, base) => definirProduto(r, base, coleira));
      await central.salvarAgora();
      expect(central.obter().alteracoes).toBe(0);
      expect(limpar).toHaveBeenCalled();
      expect(await armazem.ler()).toBeNull();
    });

    it('descartar o rascunho limpa tudo e o armazém', async () => {
      const { central, armazem } = await montar();
      await central.iniciar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await central.salvarAgora();
      await central.descartarRascunho();
      expect(central.obter().alteracoes).toBe(0);
      expect(await armazem.ler()).toBeNull();
    });

    it('se a gravação falha, o painel segue em memória e avisa (salvo: false)', async () => {
      const { central, armazem } = await montar();
      vi.spyOn(armazem, 'gravar').mockRejectedValue(new Error('cota cheia'));
      await central.iniciar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await central.salvarAgora();
      expect(central.obter()).toMatchObject({ salvo: false, alteracoes: 1 });
    });

    it('edição antes de abrir não faz nada', async () => {
      const { central } = await montar();
      central.editar((r) => r);
      expect(central.obter().rascunho).toBeNull();
    });

    it('avisa quem assinou a cada mudança, e para depois de cancelar', async () => {
      const { central } = await montar();
      const ouvinte = vi.fn();
      const cancelar = central.assinar(ouvinte);
      await central.iniciar();
      expect(ouvinte).toHaveBeenCalled();
      const chamadas = ouvinte.mock.calls.length;
      cancelar();
      central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      expect(ouvinte.mock.calls.length).toBe(chamadas);
    });
  });

  describe('abrir com um rascunho guardado', () => {
    async function comRascunho(mudarPorFora?: (s: Awaited<ReturnType<typeof criarServidorDeTeste>>) => void) {
      const primeira = await montar();
      await primeira.central.iniciar();
      const coleira = coleiraDe(primeira.central.obter());
      primeira.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Minha Coleira' }));
      await primeira.central.salvarAgora();
      const guardado = (await primeira.armazem.ler())!;
      mudarPorFora?.(primeira.s);
      const central = criarCentral({ api: primeira.s.api, armazem: criarArmazemEmMemoria(guardado), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      return { central, guardado, s: primeira.s };
    }

    it('o mesmo catálogo: o rascunho volta como estava, sem aviso', async () => {
      const { central } = await comRascunho();
      expect(central.obter()).toMatchObject({ fase: 'pronto', alteracoes: 1, desatualizado: false, conflitos: [] });
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');
    });

    it('outra pessoa mexeu em outro arquivo: aviso de "mudou desde o início", sem conflito, e o outro arquivo atualizado', async () => {
      const { central } = await comRascunho((s) => s.github.commitExterno({ 'content/produtos/cinto-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/cinto-teste.json')!), nome: 'Cinto Novo' }) }));
      const e = central.obter();
      expect(e).toMatchObject({ desatualizado: true, conflitos: [], alteracoes: 1 });
      expect(e.conteudo?.produtos.find((p) => p.id === 'cinto-teste')?.nome).toBe('Cinto Novo');
      expect(e.rascunho?.baseSha).toBe(e.base?.sha);
      central.dispensarAvisos();
      expect(central.obter().desatualizado).toBe(false);
    });

    it('outra pessoa mexeu no mesmo arquivo: conflito ao abrir, resolvido "mantendo a minha" ou "descartando"', async () => {
      const mudar = (s: Awaited<ReturnType<typeof criarServidorDeTeste>>) =>
        s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Coleira da Outra Pessoa' }) });
      const um = await comRascunho(mudar);
      expect(um.central.obter().conflitos).toEqual([{ caminho: caminhoDoProduto('coleira-teste'), tipo: 'produto', rotulo: 'Minha Coleira', motivo: 'alterado', minha: 'gravar' }]);
      um.central.resolverConflito(caminhoDoProduto('coleira-teste'), 'minha');
      expect(um.central.obter()).toMatchObject({ conflitos: [], alteracoes: 1 });
      expect(um.central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Minha Coleira');

      const dois = await comRascunho(mudar);
      dois.central.resolverConflito(caminhoDoProduto('coleira-teste'), 'publicada');
      expect(dois.central.obter()).toMatchObject({ conflitos: [], alteracoes: 0 });
      expect(dois.central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira da Outra Pessoa');
    });

    it('o que já estava publicado igual sai do rascunho e é avisado', async () => {
      const { central } = await comRascunho((servidor) => {
        const texto = JSON.parse(servidor.github.texto('content/produtos/coleira-teste.json')!);
        servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': `${JSON.stringify({ ...texto, nome: 'Minha Coleira' }, null, 2)}\n` });
      });
      expect(central.obter()).toMatchObject({ alteracoes: 0, jaPublicados: ['Minha Coleira'], conflitos: [] });
    });

    it('o rascunho reconciliado volta para o armazém com o SHA novo', async () => {
      const primeira = await montar();
      await primeira.central.iniciar();
      primeira.central.editar((r, base) => definirGlobal(r, base, 'cores', []));
      await primeira.central.salvarAgora();
      const guardado = (await primeira.armazem.ler())!;
      primeira.s.github.commitExterno({ 'content/linhas.json': primeira.s.github.texto('content/linhas.json')! + ' ' });
      const armazem = criarArmazemEmMemoria(guardado);
      const central = criarCentral({ api: primeira.s.api, armazem, atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      await central.salvarAgora();
      expect((await armazem.ler())?.baseSha).toBe(primeira.s.github.cabeca());
    });

    it('um rascunho guardado e vazio de alterações não vira "desatualizado"', async () => {
      const { s } = await montar();
      const antigo = rascunhoVazio(baseDeConteudo(undefined, 'f'.repeat(40)));
      const central = criarCentral({ api: s.api, armazem: criarArmazemEmMemoria(antigo), atrasoDaGravacaoMs: 0 });
      await central.iniciar();
      expect(central.obter()).toMatchObject({ fase: 'pronto', desatualizado: false, alteracoes: 0 });
    });
  });
});

describe('armazém que falha ao ler', () => {
  it('abre sem rascunho em vez de travar', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const quebrado: ArmazemRascunho = { persistente: true, ler: () => Promise.reject(new Error('banco corrompido')), gravar: async () => {}, limpar: async () => {} };
    const central = criarCentral({ api: s.api, armazem: quebrado, atrasoDaGravacaoMs: 0 });
    await central.iniciar();
    expect(central.obter()).toMatchObject({ fase: 'pronto', alteracoes: 0 });
  });
});
```

`src/lib/painel/central-publicar.test.ts`:
```ts
import { describe, expect, it, vi } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import { ErroDaApi } from './api';
import { criarArmazemEmMemoria } from './armazem';
import { criarCentral, type Central, type EstadoPublicacao } from './central';
import { criarMemoriaEmMemoria, type PublicacaoEmCurso } from './memoria';
import { caminhoDoProduto, definirGlobal, definirProduto, guardarFoto } from './rascunho';
import { criarServidorDeTeste } from './teste-painel';

async function montar(opcoes: { memoria?: PublicacaoEmCurso | null; entrarNoSite?: (esperas: number) => boolean; segurarEspera?: (liberar: () => void) => void } = {}) {
  const s = await criarServidorDeTeste();
  await s.entrar();
  const armazem = criarArmazemEmMemoria();
  const memoria = criarMemoriaEmMemoria(opcoes.memoria ?? null);
  let relogio = 1_000_000;
  let esperas = 0;
  const central = criarCentral({
    api: s.api,
    armazem,
    memoria,
    atrasoDaGravacaoMs: 0,
    acompanhamento: {
      intervaloMs: 10_000,
      limiteMs: 600_000,
      relogioMs: () => relogio,
      // O site "fica no ar" quando o teste manda: por padrão, na terceira consulta.
      esperar: async (ms) => {
        relogio += ms;
        esperas += 1;
        // Com `segurarEspera`, a espera só termina quando o teste manda.
        if (opcoes.segurarEspera) await new Promise<void>((liberar) => opcoes.segurarEspera!(liberar));
        if ((opcoes.entrarNoSite ?? ((n) => n >= 2))(esperas)) s.versaoNoAr.commit = s.github.cabeca();
      },
    },
  });
  await central.iniciar();
  return { s, armazem, memoria, central, esperas: () => esperas };
}

function fases(central: Central): EstadoPublicacao['fase'][] {
  const vistas: EstadoPublicacao['fase'][] = [central.obter().publicacao.fase];
  central.assinar(() => {
    const fase = central.obter().publicacao.fase;
    if (vistas[vistas.length - 1] !== fase) vistas.push(fase);
  });
  return vistas;
}

function aguardarFase(central: Central, fase: EstadoPublicacao['fase']): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    const limite = setTimeout(() => rejeitar(new Error(`A fase "${fase}" não chegou (está em "${central.obter().publicacao.fase}")`)), 3000);
    const verificar = () => {
      if (central.obter().publicacao.fase !== fase) return;
      clearTimeout(limite);
      cancelar();
      resolver();
    };
    const cancelar = central.assinar(verificar);
    verificar();
  });
}

/** Uma alteração válida feita direto no repositório por outra pessoa. */
function mudarForaDoPainel(s: Awaited<ReturnType<typeof criarServidorDeTeste>>, id: string, nome: string): string {
  const caminho = `content/produtos/${id}.json`;
  return s.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(s.github.texto(caminho)!), nome }, null, 2)}
` }, 'Painel: altera por fora');
}

const editarColeira = (central: Central, nome: string) => {
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  central.editar((r, base) => definirProduto(r, base, { ...coleira, nome }));
};

describe('publicar', () => {
  it('publica, limpa o rascunho, espera o site e chega a "No ar"', async () => {
    const { s, armazem, central } = await montar();
    const vistas = fases(central);
    editarColeira(central, 'Coleira Dupla');
    await central.salvarAgora();
    const resultado = await central.publicar();
    expect(resultado).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Dupla"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: altera Coleira Dupla');
    expect(central.obter()).toMatchObject({ alteracoes: 0, conflitos: [] });
    expect(await armazem.ler()).toBeNull();
    await aguardarFase(central, 'no-ar');
    expect(vistas).toEqual(['ociosa', 'validando', 'publicando', 'aguardando', 'no-ar']);
    expect(central.obter().publicacao).toEqual({ fase: 'no-ar', sha: s.github.cabeca(), tipo: 'publicacao' });
  });

  it('depois de publicar, a base é a nova: o conteúdo mostrado é o publicado', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    await central.publicar();
    await vi.waitFor(() => expect(central.obter().base?.sha).toBe(s.github.cabeca()));
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Dupla');
  });

  it('manda as fotos novas uma de cada vez, com o progresso, e depois o commit com elas', async () => {
    const { s, central } = await montar();
    const enviar = vi.spyOn(s.api, 'enviarFoto');
    const vistas: string[] = [];
    central.assinar(() => {
      const p = central.obter().publicacao;
      const texto = p.fase === 'enviando-fotos' ? `${p.enviadas}/${p.total}` : null;
      if (texto && vistas[vistas.length - 1] !== texto) vistas.push(texto);
    });
    const fotos = [
      { arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'Guia', pontos: [] },
      { arquivo: 'guia-nova-5e6f7a8b.jpg', alt: 'Guia de lado', pontos: [] },
    ];
    central.editar((r, base) => {
      let atual = r;
      for (const f of fotos) atual = guardarFoto(atual, f.arquivo, new Blob([`bytes de ${f.arquivo}`]));
      return definirProduto(atual, base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos }));
    });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(vistas).toEqual(['0/2', '1/2', '2/2']);
    expect(new TextDecoder().decode(s.github.arquivos()['content/fotos/guia-nova-1a2b3c4d.jpg'])).toBe('bytes de guia-nova-1a2b3c4d.jpg');
    expect(s.github.texto('content/produtos/guia-nova.json')).toContain('"id": "guia-nova"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: cria Guia Nova (+2 alterações)');
  });

  it('apaga no mesmo commit as fotos que ficaram órfãs', async () => {
    const { s, central } = await montar();
    central.editar((r, base) => {
      const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
      return definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', new Blob(['nova'])), base, { ...coleira, fotos: [{ arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] });
    });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(s.github.arquivos()['content/fotos/coleira-teste-0a1b2c3d.jpg']).toBeUndefined();
    expect(s.github.arquivos()['content/fotos/coleira-teste-99999999.jpg']).toBeDefined();
  });

  it('com erro de validação, não envia nada e devolve os problemas com os links', async () => {
    const { s, central } = await montar();
    editarColeira(central, '');
    const antes = s.github.chamadas.length;
    const resultado = await central.publicar();
    expect(resultado).toMatchObject({ tipo: 'invalido' });
    expect(resultado.tipo === 'invalido' && resultado.problemas[0]).toMatchObject({ mensagem: 'Nome: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-nome' });
    expect(s.github.chamadas.length).toBe(antes);
    expect(central.obter().publicacao.fase).toBe('ociosa');
    expect(central.obter().alteracoes).toBe(1);
  });

  it('com conflito pendente, nem tenta', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Minha');
    await central.salvarAgora();
    s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Dela' }) });
    expect(await central.publicar()).toMatchObject({ tipo: 'conflitos' });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('Dela');
  });

  it('sem alterações, ou com uma publicação em andamento, não faz nada', async () => {
    const { central } = await montar();
    expect(await central.publicar()).toEqual({ tipo: 'nada' });
    editarColeira(central, 'Coleira Dupla');
    const [primeira, segunda] = await Promise.all([central.publicar(), central.publicar()]);
    expect(primeira.tipo).toBe('ok');
    expect(segunda).toEqual({ tipo: 'nada' });
  });

  describe('o catálogo mudou no meio', () => {
    it('409 de arquivo: reconsulta, mostra o conflito e, resolvido, publica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Minha');
      // O conflito nasce depois de aberto: só o servidor percebe, no momento de publicar.
      s.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ ...JSON.parse(s.github.texto('content/produtos/coleira-teste.json')!), nome: 'Dela' }) });
      const resultado = await central.publicar();
      expect(resultado).toMatchObject({ tipo: 'conflitos', conflitos: [{ caminho: caminhoDoProduto('coleira-teste'), rotulo: 'Minha', motivo: 'alterado' }] });
      expect(central.obter().publicacao.fase).toBe('ociosa');
      central.resolverConflito(caminhoDoProduto('coleira-teste'), 'minha');
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Minha"');
    });

    it('409 em um arquivo, sem conflito depois de reconsultar (outra pessoa mexeu em outro): tenta de novo e publica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Minha');
      // O servidor só vê o 409 se o SHA original já não bater; aqui forçamos um 409 de mentira uma vez.
      const original = s.api.publicar.bind(s.api);
      let primeira = true;
      vi.spyOn(s.api, 'publicar').mockImplementation(async (pedido) => {
        if (primeira) {
          primeira = false;
          mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
          throw new ErroDaApi(409, 'conflito', 'Mudou.', [caminhoDoProduto('coleira-teste')]);
        }
        return original(pedido);
      });
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Minha"');
      expect(s.github.texto('content/produtos/cinto-teste.json')).toContain('"nome": "Cinto da Outra Pessoa"');
    });
  });

  describe('5xx', () => {
    it('o commit entrou mas a resposta se perdeu: reconhece o que já está publicado e segue para "No ar"', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      const original = s.api.publicar.bind(s.api);
      vi.spyOn(s.api, 'publicar').mockImplementation(async (pedido) => {
        await original(pedido);
        throw new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.');
      });
      const resultado = await central.publicar();
      expect(resultado).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
      expect(s.github.historico().filter((c) => c.mensagem.startsWith('Painel:'))).toHaveLength(1);
      await aguardarFase(central, 'no-ar');
    });

    it('nada entrou: o rascunho fica, vale tentar de novo, e as fotos já enviadas não vão outra vez', async () => {
      const { s, central } = await montar();
      const arquivo = 'guia-nova-1a2b3c4d.jpg';
      central.editar((r, base) =>
        definirProduto(guardarFoto(r, arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo, alt: 'Guia', pontos: [] }] })),
      );
      const enviar = vi.spyOn(s.api, 'enviarFoto');
      const original = s.api.publicar.bind(s.api);
      const publicar = vi.spyOn(s.api, 'publicar').mockRejectedValueOnce(new ErroDaApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.'));
      publicar.mockImplementation(original);
      const primeira = await central.publicar();
      expect(primeira).toEqual({ tipo: 'erro', mensagem: 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.', repetivel: true });
      expect(central.obter()).toMatchObject({ alteracoes: 2, publicacao: { fase: 'falhou', repetivel: true } });
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      expect(enviar).toHaveBeenCalledTimes(1);
    });

    it('um 4xx (pedido recusado) é falha sem "tentar de novo", e o rascunho fica', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(413, 'muito-grande', 'Conteúdo grande demais para uma publicação.'));
      expect(await central.publicar()).toEqual({ tipo: 'erro', mensagem: 'Conteúdo grande demais para uma publicação.', repetivel: false });
      expect(central.obter().alteracoes).toBe(1);
    });

    it('um 5xx sem conseguir nem reconsultar o estado devolve o erro original', async () => {
      const { s, central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.'));
      vi.spyOn(s.api, 'estado').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão'));
      expect(await central.publicar()).toMatchObject({ tipo: 'erro', repetivel: true, mensagem: 'Sem conexão com o servidor. Confira a internet e tente de novo.' });
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  it('sessão que acaba no meio: a fase vira "sem-sessao" e o rascunho continua guardado', async () => {
    const { s, armazem, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    await central.salvarAgora();
    vi.spyOn(s.api, 'publicar').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    expect(await central.publicar()).toEqual({ tipo: 'sessao' });
    expect(central.obter()).toMatchObject({ fase: 'sem-sessao', alteracoes: 1 });
    expect((await armazem.ler())?.produtos['coleira-teste']?.nome).toBe('Coleira Dupla');
  });

  describe('esperar o site', () => {
    it('consulta o versao.json de 10 em 10 segundos até o commit aparecer', async () => {
      const { central, esperas } = await montar({ entrarNoSite: (n) => n >= 3 });
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'no-ar');
      expect(esperas()).toBe(3);
    });

    it('passados 10 minutos sem aparecer, avisa que a publicação não entrou no ar', async () => {
      const { central, esperas } = await montar({ entrarNoSite: () => false });
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'expirou');
      expect(esperas()).toBe(60);
    });

    it('lembra da espera: recarregar a página retoma o "Publicando…" e chega a "No ar"', async () => {
      const s = await criarServidorDeTeste();
      await s.entrar();
      const sha = mudarForaDoPainel(s, 'cinto-teste', 'Cinto da Outra Pessoa');
      const central = criarCentral({
        api: s.api,
        armazem: criarArmazemEmMemoria(),
        memoria: criarMemoriaEmMemoria({ sha, tipo: 'publicacao', desde: 1_000_000 }),
        atrasoDaGravacaoMs: 0,
        acompanhamento: { intervaloMs: 10_000, limiteMs: 600_000, relogioMs: () => 1_000_000, esperar: async () => void (s.versaoNoAr.commit = sha) },
      });
      await central.iniciar();
      expect(['aguardando', 'no-ar']).toContain(central.obter().publicacao.fase);
      await aguardarFase(central, 'no-ar');
    });

    it('"No ar" e a falha podem ser dispensados', async () => {
      const { central } = await montar();
      editarColeira(central, 'Coleira Dupla');
      await central.publicar();
      await aguardarFase(central, 'no-ar');
      central.dispensarPublicacao();
      expect(central.obter().publicacao).toEqual({ fase: 'ociosa' });
    });

    it('começar outra publicação encerra a espera da anterior', async () => {
      const liberacoes: (() => void)[] = [];
      const { s, central } = await montar({ entrarNoSite: () => false, segurarEspera: (liberar) => liberacoes.push(liberar) });
      editarColeira(central, 'Um');
      await central.publicar();
      const primeiro = s.github.cabeca();
      await vi.waitFor(() => expect(liberacoes).toHaveLength(1));
      editarColeira(central, 'Dois');
      expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
      const segundo = s.github.cabeca();
      expect(segundo).not.toBe(primeiro);
      // O site mostra o commit da primeira publicação: quem esperava por ele já não está mais olhando.
      s.versaoNoAr.commit = primeiro;
      liberacoes.forEach((liberar) => liberar());
      await new Promise((resolver) => setTimeout(resolver, 20));
      expect(central.obter().publicacao).toEqual({ fase: 'aguardando', sha: segundo, tipo: 'publicacao' });
    });
  });
});

describe('restaurar', () => {
  it('volta para uma versão, espera o site e chega a "No ar"', async () => {
    const { s, central } = await montar();
    const inicial = s.github.cabeca();
    editarColeira(central, 'Coleira Dupla');
    await central.publicar();
    await aguardarFase(central, 'no-ar');
    central.dispensarPublicacao();
    expect(await central.restaurar(inicial)).toEqual({ tipo: 'ok', sha: s.github.cabeca() });
    expect(s.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Teste"');
    await aguardarFase(central, 'no-ar');
    expect(central.obter().publicacao).toMatchObject({ tipo: 'restauracao' });
    await vi.waitFor(() => expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste'));
  });

  it('com rascunho pendente, não restaura', async () => {
    const { s, central } = await montar();
    editarColeira(central, 'Coleira Dupla');
    const antes = s.github.cabeca();
    expect(await central.restaurar(antes)).toEqual({ tipo: 'rascunho-pendente' });
    expect(s.github.cabeca()).toBe(antes);
  });

  it('versão que não está no histórico: o erro da API, em português', async () => {
    const { central } = await montar();
    const resultado = await central.restaurar('f'.repeat(40));
    expect(resultado).toEqual({ tipo: 'erro', mensagem: 'Essa versão não está entre as últimas 20 publicações do catálogo.', repetivel: false });
    expect(central.obter().publicacao).toMatchObject({ fase: 'falhou' });
  });

  it('sessão que acabou', async () => {
    const { s, central } = await montar();
    vi.spyOn(s.api, 'restaurar').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    expect(await central.restaurar(s.github.cabeca())).toEqual({ tipo: 'sessao' });
    expect(central.obter().fase).toBe('sem-sessao');
  });

  it('fora do "pronto" (ou durante uma publicação), não faz nada', async () => {
    const s = await criarServidorDeTeste();
    const central = criarCentral({ api: s.api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
    expect(await central.restaurar('a'.repeat(40))).toEqual({ tipo: 'nada' });
  });
});

describe('arquivos globais', () => {
  it('publicar uma alteração de cores grava cores.json', async () => {
    const { s, central } = await montar();
    central.editar((r, base) => definirGlobal(r, base, 'cores', [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }]));
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(s.github.texto('content/cores.json')).toContain('"id": "verde"');
    expect(s.github.historico()[0].mensagem).toBe('Painel: altera Cores');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/central.test.ts src/lib/painel/central-publicar.test.ts`
Expected: FAIL nos dois arquivos, com `Cannot find module './central'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/central.ts`:
```ts
import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import { ErroDaApi, type ClienteApi } from './api';
import type { ArmazemRascunho } from './armazem';
import { lerBase, type Base } from './base';
import { blobParaBase64 } from './bytes';
import { criarMemoriaEmMemoria, type MemoriaDaPublicacao } from './memoria';
import { montarPedido } from './pedido';
import { reconciliar, type Conflito } from './reconciliar';
import { conteudoDeTrabalho, contarAlteracoes, descartarItem, estaVazio, igualJson, itensAlterados, manterMinha, rascunhoVazio, type Rascunho } from './rascunho';
import { temErro, validarTrabalho, type ProblemaDoPainel } from './validar';

export type FaseDoPainel = 'carregando' | 'pronto' | 'sem-sessao' | 'erro' | 'conteudo-invalido';

/** Onde está uma publicação (ou restauração), do primeiro clique até o site no ar (spec §9.5). */
export type EstadoPublicacao =
  | { fase: 'ociosa' }
  | { fase: 'validando' }
  | { fase: 'enviando-fotos'; enviadas: number; total: number }
  | { fase: 'publicando' }
  /** O commit entrou; falta o site (e os PDFs) ficarem no ar. */
  | { fase: 'aguardando'; sha: string; tipo: 'publicacao' | 'restauracao' }
  | { fase: 'no-ar'; sha: string; tipo: 'publicacao' | 'restauracao' }
  /** Passaram 10 minutos sem o `versao.json` mostrar o commit: o build deve ter falhado. */
  | { fase: 'expirou'; sha: string; tipo: 'publicacao' | 'restauracao' }
  | { fase: 'falhou'; mensagem: string; repetivel: boolean };

export type Instantaneo = {
  fase: FaseDoPainel;
  /** A mensagem em português quando `fase` é "erro". */
  mensagemDeErro: string | null;
  /** Vale tentar de novo (sem internet ou erro do servidor). */
  repetivel: boolean;
  /** Os problemas do catálogo publicado quando `fase` é "conteudo-invalido". */
  problemasDoCatalogo: Problema[];
  /** O catálogo publicado e o rascunho, `null` até a fase "pronto". */
  base: Base | null;
  rascunho: Rascunho | null;
  /** O catálogo como a pessoa o vê: o publicado com o rascunho por cima. */
  conteudo: Conteudo | null;
  alteracoes: number;
  /** Arquivos do rascunho que também mudaram no catálogo publicado e esperam uma decisão. */
  conflitos: Conflito[];
  /** O aviso "o catálogo publicado mudou desde o início deste rascunho". */
  desatualizado: boolean;
  /** O que o rascunho queria e o catálogo publicado já tinha (saiu do rascunho). */
  jaPublicados: string[];
  /** `false` quando o rascunho só vive até fechar a página (IndexedDB indisponível). */
  persistente: boolean;
  /** `false` quando a última gravação do rascunho falhou. */
  salvo: boolean;
  publicacao: EstadoPublicacao;
};

export type ResultadoDaPublicacao =
  | { tipo: 'ok'; sha: string }
  | { tipo: 'invalido'; problemas: ProblemaDoPainel[] }
  | { tipo: 'conflitos'; conflitos: Conflito[] }
  | { tipo: 'sessao' }
  | { tipo: 'erro'; mensagem: string; repetivel: boolean }
  /** Nada a fazer: o painel não abriu, não há alterações ou já há uma publicação em andamento. */
  | { tipo: 'nada' };

export type ResultadoDaRestauracao =
  | { tipo: 'ok'; sha: string }
  | { tipo: 'rascunho-pendente' }
  | { tipo: 'sessao' }
  | { tipo: 'erro'; mensagem: string; repetivel: boolean }
  | { tipo: 'nada' };

export type DependenciasDaCentral = {
  api: ClienteApi;
  armazem: ArmazemRascunho;
  memoria?: MemoriaDaPublicacao;
  agora?: () => Date;
  /** Atraso para juntar várias edições numa gravação só (0 nos testes). */
  atrasoDaGravacaoMs?: number;
  /** A espera pelo site no ar: de quanto em quanto tempo consultar e por quanto tempo (spec §9.5: 10 s e 10 min). */
  acompanhamento?: { intervaloMs: number; limiteMs: number; esperar: (ms: number) => Promise<void>; relogioMs: () => number };
};

export type Central = {
  assinar(ouvinte: () => void): () => void;
  obter(): Instantaneo;
  /** Abre o painel: consulta o estado, lê o rascunho e o reconcilia. Chamar de novo recarrega. */
  iniciar(): Promise<void>;
  /** Aplica uma edição ao rascunho e o guarda. */
  editar(alterar: (rascunho: Rascunho, base: Base) => Rascunho): void;
  /** Resolve um conflito: "minha" mantém a minha versão, "publicada" descarta as minhas alterações do item. */
  resolverConflito(caminho: string, escolha: 'minha' | 'publicada'): void;
  dispensarAvisos(): void;
  descartarRascunho(): Promise<void>;
  /** Valida e publica o rascunho (spec §9.5). */
  publicar(): Promise<ResultadoDaPublicacao>;
  /** Volta o catálogo para uma versão do histórico (spec §9.6). Só sem rascunho pendente. */
  restaurar(sha: string): Promise<ResultadoDaRestauracao>;
  /** Fecha o aviso "No ar ✓" ou a falha da publicação. */
  dispensarPublicacao(): void;
  /** Espera as gravações pendentes do rascunho (ao sair da página e nos testes). */
  salvarAgora(): Promise<void>;
};

export const INSTANTANEO_INICIAL: Instantaneo = {
  fase: 'carregando',
  mensagemDeErro: null,
  repetivel: false,
  problemasDoCatalogo: [],
  base: null,
  rascunho: null,
  conteudo: null,
  alteracoes: 0,
  conflitos: [],
  desatualizado: false,
  jaPublicados: [],
  persistente: true,
  salvo: true,
  publicacao: { fase: 'ociosa' },
};

const ACOMPANHAMENTO_PADRAO: NonNullable<DependenciasDaCentral['acompanhamento']> = {
  intervaloMs: 10_000,
  limiteMs: 10 * 60_000,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  relogioMs: () => Date.now(),
};

const EM_ANDAMENTO = new Set<EstadoPublicacao['fase']>(['validando', 'enviando-fotos', 'publicando']);
const MAXIMO_DE_TENTATIVAS = 3;
const ATRASO_DO_RASCUNHO_LEVE_MS = 50;

export function criarCentral({
  api,
  armazem,
  memoria = criarMemoriaEmMemoria(),
  agora = () => new Date(),
  atrasoDaGravacaoMs = 300,
  acompanhamento = ACOMPANHAMENTO_PADRAO,
}: DependenciasDaCentral): Central {
  let estado: Instantaneo = { ...INSTANTANEO_INICIAL, persistente: armazem.persistente };
  const ouvintes = new Set<() => void>();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let gravacoesPendentes = false;
  let fila: Promise<void> = Promise.resolve();
  let gravacoesEmCurso = 0;
  /** SHA dos blobs das fotos já enviadas, para uma nova tentativa não enviá-las de novo. */
  const fotosEnviadas = new Map<string, string>();
  /** Cada espera pelo site tem a sua geração; começar outra publicação encerra a anterior. */
  let geracao = 0;

  function definir(parcial: Partial<Instantaneo>) {
    estado = { ...estado, ...parcial };
    for (const ouvinte of ouvintes) ouvinte();
  }

  /** Atualiza o rascunho e tudo o que dele se deriva. */
  function definirRascunho(rascunho: Rascunho, base: Base, extras: Partial<Instantaneo> = {}) {
    const emDisputa = new Set(Object.keys(rascunho.shaOriginal));
    const conflitos = (extras.conflitos ?? estado.conflitos).filter((c) => emDisputa.has(c.caminho));
    definir({ ...extras, base, rascunho, conteudo: conteudoDeTrabalho(base, rascunho), alteracoes: contarAlteracoes(base, rascunho), conflitos });
  }

  function salvarAgora(): Promise<void> {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
      temporizador = undefined;
    }
    if (!gravacoesPendentes) return fila;
    gravacoesPendentes = false;
    const rascunho = estado.rascunho;
    const escrever = () => (rascunho && !estaVazio(rascunho) ? armazem.gravar(rascunho) : armazem.limpar());
    // Com a fila parada, a gravação começa já, dentro do evento que a pediu: numa página que está indo embora (`pagehide`),
    // uma gravação que espera a volta de um `.then` não chega a acontecer, e o rascunho de quem recarregou logo após editar se perde.
    gravacoesEmCurso += 1;
    const gravacao = gravacoesEmCurso === 1 ? escrever() : fila.then(escrever);
    fila = gravacao
      .then(() => definir({ salvo: true }))
      .catch(() => definir({ salvo: false }))
      .finally(() => {
        gravacoesEmCurso -= 1;
      });
    return fila;
  }

  function agendarGravacao() {
    gravacoesPendentes = true;
    // Gravar no `pagehide` não adianta: o IndexedDB não conclui uma escrita enquanto a página é descarregada (verificado no
    // Chromium). Só o que já foi gravado sobrevive a um recarregar, então o rascunho leve é gravado quase na hora. Com fotos
    // novas cada gravação reescreve os bytes delas, e aí vale o atraso inteiro.
    const temFotosNovas = Object.keys(estado.rascunho?.fotos ?? {}).length > 0;
    const espera = temFotosNovas ? atrasoDaGravacaoMs : Math.min(atrasoDaGravacaoMs, ATRASO_DO_RASCUNHO_LEVE_MS);
    if (temporizador === undefined) temporizador = setTimeout(() => void salvarAgora(), espera);
  }

  /** O que a reconciliação muda (SHA da base, itens já publicados) precisa voltar para o disco. */
  function guardarSeMudou(antes: Rascunho | null, depois: Rascunho) {
    if (antes && !igualJson(antes, depois)) agendarGravacao();
  }

  async function iniciar(): Promise<void> {
    definir({ fase: 'carregando', mensagemDeErro: null });
    let bruto;
    try {
      bruto = await api.estado();
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return definir({ fase: 'sem-sessao' });
      const erro = e instanceof ErroDaApi ? e : null;
      return definir({ fase: 'erro', mensagemDeErro: erro?.message ?? 'Não foi possível abrir o painel. Tente de novo.', repetivel: erro?.repetivel ?? true });
    }
    const { base, problemas } = lerBase(bruto);
    if (!base) return definir({ fase: 'conteudo-invalido', problemasDoCatalogo: problemas });

    let guardado: Rascunho | null = null;
    try {
      guardado = await armazem.ler();
    } catch {
      guardado = null;
    }
    const reconciliado = guardado ? reconciliar(guardado, base) : null;
    const rascunho = reconciliado?.rascunho ?? rascunhoVazio(base, agora());
    definirRascunho(rascunho, base, {
      fase: 'pronto',
      conflitos: reconciliado?.conflitos ?? [],
      desatualizado: reconciliado?.desatualizado ?? false,
      jaPublicados: reconciliado?.jaPublicados ?? [],
      persistente: armazem.persistente,
    });
    guardarSeMudou(guardado, rascunho);
    retomarEspera();
  }

  /** Reconsulta o catálogo publicado e reconcilia o rascunho com ele. `false` se não foi possível consultar. */
  async function recarregar(): Promise<boolean> {
    try {
      const { base } = lerBase(await api.estado());
      if (!base || !estado.rascunho) return false;
      const antes = estado.rascunho;
      const r = reconciliar(antes, base);
      definirRascunho(r.rascunho, base, {
        conflitos: r.conflitos,
        desatualizado: estado.desatualizado || r.desatualizado,
        jaPublicados: [...new Set([...estado.jaPublicados, ...r.jaPublicados])],
      });
      guardarSeMudou(antes, r.rascunho);
      return true;
    } catch {
      return false;
    }
  }

  function aguardarSite(sha: string, tipo: 'publicacao' | 'restauracao', desde: number) {
    geracao += 1;
    const minha = geracao;
    memoria.gravar({ sha, tipo, desde });
    definir({ publicacao: { fase: 'aguardando', sha, tipo } });
    void (async () => {
      while (minha === geracao) {
        try {
          if ((await api.versao()).commit === sha) {
            if (minha !== geracao) return;
            memoria.limpar();
            return definir({ publicacao: { fase: 'no-ar', sha, tipo } });
          }
        } catch {
          /* o site pode estar trocando de versão: tenta de novo */
        }
        if (acompanhamento.relogioMs() - desde >= acompanhamento.limiteMs) {
          if (minha !== geracao) return;
          memoria.limpar();
          return definir({ publicacao: { fase: 'expirou', sha, tipo } });
        }
        await acompanhamento.esperar(acompanhamento.intervaloMs);
      }
    })();
  }

  function retomarEspera() {
    const emCurso = memoria.ler();
    if (emCurso && estado.publicacao.fase === 'ociosa') aguardarSite(emCurso.sha, emCurso.tipo, emCurso.desde);
  }

  /** O commit entrou: o rascunho some (spec §9.5, passo 4) e começa a espera pelo site. */
  async function concluir(sha: string): Promise<ResultadoDaPublicacao> {
    const { base } = estado;
    if (base) definirRascunho(rascunhoVazio(base, agora()), base, { conflitos: [], desatualizado: false, jaPublicados: [] });
    fotosEnviadas.clear();
    agendarGravacao();
    await salvarAgora();
    aguardarSite(sha, 'publicacao', acompanhamento.relogioMs());
    await recarregar();
    return { tipo: 'ok', sha };
  }

  function emSessaoExpirada(): { tipo: 'sessao' } {
    definir({ fase: 'sem-sessao', publicacao: { fase: 'ociosa' } });
    return { tipo: 'sessao' };
  }

  function falhou(e: unknown): { tipo: 'erro'; mensagem: string; repetivel: boolean } {
    const erro = e instanceof ErroDaApi ? e : null;
    const mensagem = erro?.message ?? 'Algo deu errado. Tente de novo.';
    const repetivel = erro?.repetivel ?? true;
    definir({ publicacao: { fase: 'falhou', mensagem, repetivel } });
    return { tipo: 'erro', mensagem, repetivel };
  }

  async function enviarFotos(): Promise<void> {
    const { base, rascunho } = estado;
    if (!base || !rascunho) return;
    const pendentes = itensAlterados(base, rascunho).filter((i) => i.tipo === 'foto' && i.acao === 'gravar' && !fotosEnviadas.has(i.rotulo));
    for (const [i, item] of pendentes.entries()) {
      definir({ publicacao: { fase: 'enviando-fotos', enviadas: i, total: pendentes.length } });
      fotosEnviadas.set(item.rotulo, await api.enviarFoto(await blobParaBase64(rascunho.fotos[item.rotulo])));
    }
    if (pendentes.length > 0) definir({ publicacao: { fase: 'enviando-fotos', enviadas: pendentes.length, total: pendentes.length } });
  }

  async function publicar(): Promise<ResultadoDaPublicacao> {
    if (estado.fase !== 'pronto' || !estado.base || !estado.rascunho || estado.alteracoes === 0 || EM_ANDAMENTO.has(estado.publicacao.fase)) return { tipo: 'nada' };
    if (estado.conflitos.length > 0) return { tipo: 'conflitos', conflitos: estado.conflitos };
    geracao += 1;
    definir({ publicacao: { fase: 'validando' } });
    const problemas = validarTrabalho(estado.base, estado.rascunho);
    if (temErro(problemas)) {
      definir({ publicacao: { fase: 'ociosa' } });
      return { tipo: 'invalido', problemas };
    }
    for (let tentativa = 1; tentativa <= MAXIMO_DE_TENTATIVAS; tentativa += 1) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return { tipo: 'nada' };
      try {
        await enviarFotos();
        definir({ publicacao: { fase: 'publicando' } });
        const sha = await api.publicar(montarPedido(base, rascunho, Object.fromEntries(fotosEnviadas)));
        return await concluir(sha);
      } catch (e) {
        if (!(e instanceof ErroDaApi)) return falhou(e);
        if (e.sessaoExpirada) return emSessaoExpirada();
        if (e.codigo !== 'conflito' && !e.repetivel) return falhou(e);
        // Conflito, ou um 5xx em que o commit pode ter entrado mesmo assim: confere com o catálogo publicado agora.
        if (!(await recarregar())) return falhou(e);
        if (estado.conflitos.length > 0) {
          definir({ publicacao: { fase: 'ociosa' } });
          return { tipo: 'conflitos', conflitos: estado.conflitos };
        }
        if (estado.alteracoes === 0 && estado.base) return concluir(estado.base.sha);
        if (e.codigo !== 'conflito') return falhou(e);
      }
    }
    return falhou(new ErroDaApi(409, 'conflito', 'O catálogo continua mudando enquanto você publica. Tente de novo.'));
  }

  async function restaurar(sha: string): Promise<ResultadoDaRestauracao> {
    if (estado.fase !== 'pronto' && estado.fase !== 'conteudo-invalido') return { tipo: 'nada' };
    if (EM_ANDAMENTO.has(estado.publicacao.fase)) return { tipo: 'nada' };
    if (estado.alteracoes > 0) return { tipo: 'rascunho-pendente' };
    definir({ publicacao: { fase: 'publicando' } });
    try {
      const novo = await api.restaurar(sha);
      aguardarSite(novo, 'restauracao', acompanhamento.relogioMs());
      await recarregar();
      return { tipo: 'ok', sha: novo };
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return emSessaoExpirada();
      return falhou(e);
    }
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    obter: () => estado,
    iniciar,
    editar(alterar) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return;
      definirRascunho(alterar(rascunho, base), base);
      agendarGravacao();
    },
    resolverConflito(caminho, escolha) {
      const { base, rascunho } = estado;
      if (!base || !rascunho) return;
      const resolvido = escolha === 'minha' ? manterMinha(rascunho, base, caminho) : descartarItem(rascunho, base, caminho);
      definirRascunho(resolvido, base, { conflitos: estado.conflitos.filter((c) => c.caminho !== caminho) });
      agendarGravacao();
    },
    dispensarAvisos() {
      definir({ desatualizado: false, jaPublicados: [] });
    },
    async descartarRascunho() {
      const { base } = estado;
      if (!base) return;
      definirRascunho(rascunhoVazio(base, agora()), base, { conflitos: [], desatualizado: false, jaPublicados: [] });
      fotosEnviadas.clear();
      agendarGravacao();
      await salvarAgora();
    },
    publicar,
    restaurar,
    dispensarPublicacao() {
      if (['no-ar', 'expirou', 'falhou'].includes(estado.publicacao.fase)) definir({ publicacao: { fase: 'ociosa' } });
    },
    salvarAgora,
  };
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 827 testes passando em 110 arquivos (780 + 47 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: central do painel (abrir, editar, publicar, esperar o site e restaurar)"
```

---

### Task 8: Entrar no painel

**Files:**
- Create: `src/componentes/painel/classes.ts`
- Create: `src/componentes/painel/ProvedorDoPainel.tsx`
- Create: `src/componentes/painel/teste-central.tsx`
- Create: `src/componentes/painel/FormularioDeEntrada.tsx`
- Test: `src/componentes/painel/FormularioDeEntrada.test.tsx`
- Create: `src/lib/painel/navegacao.ts`
- Test: `src/lib/painel/navegacao.test.ts`
- Create: `src/app/admin/layout.tsx`
- Create: `src/app/admin/entrar/page.tsx`

**Interfaces:**
- Consumes: `criarCentral` (Tarefa 7), `abrirArmazem`, `criarMemoriaDoNavegador` (Tarefa 5), `criarClienteApi` (Tarefa 3), `Logo` (`src/componentes/marca/Logo.tsx`).
- Produces:
  - `ProvedorDoPainel`, `ContextoDaCentral`, `useCentral()` (a central ou `null` nos instantes até o IndexedDB abrir) e `usePainel()` (o `Instantaneo` atual);
  - `classes.ts`: `ROTULO`, `CAMPO`, `BOTAO_PRIMARIO`, `BOTAO_SECUNDARIO`, `BOTAO_PERIGO`, `BOTAO_ICONE`, `CARTAO`, `TITULO_DE_SECAO`, `AVISO`, `ERRO`;
  - `navegacao.ts`: `ROTA_DE_ENTRADA`, `TELAS` (as 5 do menu), `telaDoCaminho`, `caminhoDeRetorno`, `enderecoDeEntrada`, `textosDoConflito`;
  - `FormularioDeEntrada({ api? })`; `renderizarNoPainel(tela, opcoes?)` (só testes).

**Regras:**
- **O `ProvedorDoPainel` fica no layout de `/admin`:** a central é criada **uma vez** (depois de `abrirArmazem()`), chama `iniciar()` e sobrevive à troca de tela. Grava o rascunho quando a página vai embora (`pagehide` e `visibilitychange` para "escondida"), sabendo que isso sozinho não basta (Decisão 14).
- `usePainel()` lê a central com `useSyncExternalStore`; antes de ela existir devolve o "carregando".
- **O layout de `/admin` tem `robots: { index: false, follow: false }`** na metadata e **não** traz cabeçalho, aviso do pedido nem rodapé do site (o ponta a ponta da Tarefa 23 confere).
- **Entrar (spec §9.1):** um campo, a senha, `autoFocus`, `type="password"`, `autoComplete="current-password"`; o botão fica desabilitado sem senha ou enviando ("Entrando…"). Erro da API (senha errada, 429 com a espera, rede) aparece como está, em `role="alert"` associado ao campo. Depois do login, `central.iniciar()` e `router.replace(caminhoDeRetorno(voltar))`.
- **`caminhoDeRetorno(voltar)`:** só vale um caminho dentro de `/admin`; nada de `//outro.com`, `https://…`, barra invertida ou caractere de controle, e nunca a própria `/admin/entrar` (volta para `/admin`).
- `telaDoCaminho`: o editor de produto (`/admin/produto…`) conta como "Produtos" no menu.
- `textosDoConflito(conflito)`: a descrição e os nomes dos dois botões para cada situação (item alterado, excluído por mim e alterado por outro, apagado por outro, criado por outro).
- **Estilo comum:** `classes.ts` concentra as classes de campo, botão e cartão do painel (cores só por token, cantos retos, 44 px).
- `renderizarNoPainel` monta uma central **de verdade** (API real, GitHub simulado, armazém em memória que finge ser persistente) e a tela dentro do provedor: é como os testes de componente das próximas tarefas funcionam.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/FormularioDeEntrada.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { criarServidorDeTeste, SENHA_DE_TESTE } from '@/lib/painel/teste-painel';
import { FormularioDeEntrada } from './FormularioDeEntrada';
import { renderizarNoPainel } from './teste-central';

const substituir = vi.fn();
let busca = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: substituir }),
  useSearchParams: () => new URLSearchParams(busca),
}));

beforeEach(() => {
  substituir.mockClear();
  busca = '';
});

const apiQue = (login: ClienteApi['login']) => ({ login }) as ClienteApi;
const digitar = (senha: string) => fireEvent.change(screen.getByLabelText('Senha'), { target: { value: senha } });
const enviar = () => fireEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

describe('FormularioDeEntrada', () => {
  it('tem só o campo da senha, que não vai para o gerenciador sem querer, e o botão só vale com senha', () => {
    render(<FormularioDeEntrada api={apiQue(vi.fn())} />);
    expect(screen.getByRole('heading', { name: 'Painel do catálogo' })).toBeInTheDocument();
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');
    expect(campo).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();
    digitar('abc');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('entra com a senha e vai para o painel', async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
    expect(login).toHaveBeenCalledWith('uma-senha-longa-12');
  });

  it('volta para a tela de onde a sessão acabou', async () => {
    busca = 'voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste';
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockResolvedValue(undefined))} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/produto?id=coleira-teste'));
  });

  it.each(['https://outro.com/admin', '//outro.com', '/linha/pet'])('um "voltar" de fora do painel (%s) vai para /admin', async (voltar) => {
    busca = `voltar=${encodeURIComponent(voltar)}`;
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockResolvedValue(undefined))} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
  });

  it('senha errada: a mensagem da API, o foco no campo descrito pelo erro e a pessoa pode tentar de novo', async () => {
    const login = vi.fn().mockRejectedValue(new ErroDaApi(401, 'senha-incorreta', 'Senha incorreta.'));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('errada-errada-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Senha incorreta.');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-describedby', 'erro-de-entrada');
    expect(substituir).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('limite de tentativas: mostra o tempo de espera que a API deu', async () => {
    const login = vi.fn().mockRejectedValue(new ErroDaApi(429, 'limite-de-tentativas', 'Muitas tentativas. Tente novamente em 15 minutos.', [], 900));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('qualquer-coisa-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Tente novamente em 15 minutos.');
  });

  it('um erro que não é da API vira uma mensagem em português', async () => {
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockRejectedValue(new TypeError('x')))} />);
    digitar('qualquer-coisa-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar. Tente de novo.');
  });

  it('não envia duas vezes enquanto espera', async () => {
    let resolver!: () => void;
    const login = vi.fn().mockReturnValue(new Promise<void>((r) => (resolver = r)));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('uma-senha-longa-12');
    enviar();
    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled();
    fireEvent.submit(screen.getByLabelText('Senha').closest('form')!);
    expect(login).toHaveBeenCalledTimes(1);
    resolver();
    await waitFor(() => expect(substituir).toHaveBeenCalled());
  });

  it('depois de entrar, o painel abre (a central consulta o estado) antes de trocar de tela', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<FormularioDeEntrada api={servidor.api} />, { entrar: false, servidor });
    expect(central.obter().fase).toBe('sem-sessao');
    digitar(SENHA_DE_TESTE);
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
    expect(central.obter().fase).toBe('pronto');
  });
});
```

`src/lib/painel/navegacao.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { caminhoDeRetorno, enderecoDeEntrada, telaDoCaminho, textosDoConflito, TELAS } from './navegacao';

describe('caminhoDeRetorno', () => {
  it('aceita caminhos de dentro do painel, com parâmetros e âncora', () => {
    for (const ok of ['/admin', '/admin/linhas', '/admin/produto?id=coleira-teste', '/admin/produto?id=x#campo-nome', '/admin#topo']) {
      expect(caminhoDeRetorno(ok), ok).toBe(ok);
    }
  });

  it.each([
    ['nada', null],
    ['vazio', ''],
    ['o site público', '/linha/pet'],
    ['outro site com barras', '//outro.com/admin'],
    ['outro site com endereço', 'https://outro.com/admin'],
    ['prefixo parecido', '/administrador'],
    ['barra invertida', '/admin\\..\\x'],
    ['quebra de linha', '/admin\nSet-Cookie: x=1'],
    ['a própria entrada', '/admin/entrar'],
    ['a própria entrada com parâmetro', '/admin/entrar?voltar=/admin'],
  ])('manda para /admin quando o retorno é perigoso ou inútil: %s', (_motivo, voltar) => {
    expect(caminhoDeRetorno(voltar)).toBe('/admin');
  });
});

describe('enderecoDeEntrada', () => {
  it('guarda a tela de onde a pessoa saiu, codificada', () => {
    expect(enderecoDeEntrada('/admin/produto?id=coleira-teste')).toBe('/admin/entrar?voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste');
    expect(enderecoDeEntrada('/admin/cores')).toBe('/admin/entrar?voltar=%2Fadmin%2Fcores');
  });

  it('não guarda o que é o padrão ou o que não é do painel', () => {
    expect(enderecoDeEntrada('/admin')).toBe('/admin/entrar');
    expect(enderecoDeEntrada('//outro.com')).toBe('/admin/entrar');
  });
});

describe('telas', () => {
  it('são cinco, na ordem do spec §9.2', () => {
    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
  });

  it('cada uma tem um nome curto para a barra do celular', () => {
    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Linhas', 'Cores', 'Config.', 'Histórico']);
  });

  it('o editor de produto pertence a "Produtos"', () => {
    expect(telaDoCaminho('/admin')).toBe('/admin');
    expect(telaDoCaminho('/admin/produto')).toBe('/admin');
    expect(telaDoCaminho('/admin/historico')).toBe('/admin/historico');
    expect(telaDoCaminho('/admin/entrar')).toBeNull();
    expect(telaDoCaminho('/linha/pet')).toBeNull();
  });
});

describe('textosDoConflito', () => {
  const base = { caminho: 'content/produtos/x.json', tipo: 'produto' as const, rotulo: 'X' };

  it('alterado dos dois lados', () => {
    expect(textosDoConflito({ ...base, motivo: 'alterado', minha: 'gravar' })).toEqual({
      descricao: 'Outra publicação também alterou este item.',
      manter: 'Manter a minha versão',
      descartar: 'Descartar minhas alterações neste item',
    });
  });

  it('o item foi excluído por outra publicação', () => {
    const t = textosDoConflito({ ...base, motivo: 'apagado-por-outro', minha: 'gravar' });
    expect([t.descricao, t.manter]).toEqual(['Outra publicação excluiu este item.', 'Manter a minha versão (o item volta)']);
  });

  it('criado por outra publicação com o mesmo nome interno', () => {
    expect(textosDoConflito({ ...base, motivo: 'criado-por-outro', minha: 'gravar' }).descartar).toBe('Descartar o meu');
  });

  it('eu excluí e a outra publicação alterou', () => {
    expect(textosDoConflito({ ...base, motivo: 'alterado', minha: 'apagar' })).toEqual({
      descricao: 'Você excluiu este produto, mas outra publicação o alterou.',
      manter: 'Excluir mesmo assim',
      descartar: 'Manter o produto como está publicado',
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/FormularioDeEntrada.test.tsx src/lib/painel/navegacao.test.ts`
Expected: FAIL nos dois arquivos, com `Failed to resolve import "./FormularioDeEntrada"` e `Cannot find module './navegacao'`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/classes.ts`:
```ts
/** As classes do painel: a família "Oficina" numa versão mais neutra e densa (spec §9.2). Só tokens de cor, cantos retos. */
export const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
export const CAMPO =
  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta aria-[invalid=true]:border-caramelo-acao disabled:bg-concreto disabled:text-cinza';
export const BOTAO_PRIMARIO =
  'inline-flex min-h-11 items-center justify-center bg-caramelo-acao px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90 disabled:cursor-not-allowed disabled:bg-cinza';
export const BOTAO_SECUNDARIO =
  'inline-flex min-h-11 items-center justify-center border-2 border-marinho px-4 text-sm font-bold uppercase text-marinho [font-stretch:80%] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50';
export const BOTAO_PERIGO =
  'inline-flex min-h-11 items-center justify-center border-2 border-caramelo-acao px-4 text-sm font-bold uppercase text-caramelo-acao [font-stretch:80%] hover:bg-caramelo-claro disabled:cursor-not-allowed disabled:opacity-50';
/** Botão quadrado de 44 px (ícone ou seta) das listas ordenáveis. */
export const BOTAO_ICONE =
  'inline-flex size-11 shrink-0 items-center justify-center border border-borda bg-white text-marinho hover:border-marinho disabled:cursor-not-allowed disabled:opacity-40';
export const CARTAO = 'border-t-2 border-marinho bg-cartao p-4';
export const TITULO_DE_SECAO = 'texto-secao text-xl text-marinho';
export const AVISO = 'border-l-4 border-caramelo bg-caramelo-claro px-4 py-3 text-sm';
export const ERRO = 'border-l-4 border-caramelo-acao bg-white px-4 py-3 text-sm text-tinta';
```

`src/componentes/painel/ProvedorDoPainel.tsx`:
```tsx
'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { criarClienteApi } from '@/lib/painel/api';
import { abrirArmazem } from '@/lib/painel/armazem';
import { criarCentral, INSTANTANEO_INICIAL, type Central, type Instantaneo } from '@/lib/painel/central';
import { criarMemoriaDoNavegador } from '@/lib/painel/memoria';

/** A central do painel, ou `null` nos poucos milissegundos em que o IndexedDB ainda está abrindo. */
export const ContextoDaCentral = createContext<Central | null>(null);

/** Cria a central uma vez, abre o painel e guarda o rascunho quando a página vai embora. Fica no layout de `/admin`, então sobrevive à troca de tela. */
export function ProvedorDoPainel({ children }: { children: ReactNode }) {
  const [central, setCentral] = useState<Central | null>(null);

  useEffect(() => {
    let ativo = true;
    void abrirArmazem().then((armazem) => {
      if (!ativo) return;
      const nova = criarCentral({ api: criarClienteApi(), armazem, memoria: criarMemoriaDoNavegador() });
      setCentral(nova);
      void nova.iniciar();
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!central) return;
    const guardar = () => void central.salvarAgora();
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') guardar();
    };
    window.addEventListener('pagehide', guardar);
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      window.removeEventListener('pagehide', guardar);
      document.removeEventListener('visibilitychange', aoEsconder);
    };
  }, [central]);

  return <ContextoDaCentral.Provider value={central}>{children}</ContextoDaCentral.Provider>;
}

const semAssinatura = () => () => {};
const obterInicial = () => INSTANTANEO_INICIAL;

/** O estado do painel, sempre atual. Antes da central existir, é o "carregando". */
export function usePainel(): Instantaneo {
  const central = useContext(ContextoDaCentral);
  return useSyncExternalStore(central ? central.assinar : semAssinatura, central ? central.obter : obterInicial, obterInicial);
}

/** As ações do painel (editar, publicar…), ou `null` enquanto a central não abriu. */
export function useCentral(): Central | null {
  return useContext(ContextoDaCentral);
}
```

`src/componentes/painel/teste-central.tsx`:
```tsx
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { ClienteApi } from '@/lib/painel/api';
import { criarArmazemEmMemoria, type ArmazemRascunho } from '@/lib/painel/armazem';
import { criarCentral, type Central, type DependenciasDaCentral } from '@/lib/painel/central';
import { criarMemoriaEmMemoria } from '@/lib/painel/memoria';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { ContextoDaCentral } from './ProvedorDoPainel';

type Opcoes = {
  /** `false` deixa a sessão fechada (a central abre em "sem-sessao"). */
  entrar?: boolean;
  acompanhamento?: DependenciasDaCentral['acompanhamento'];
  servidor?: ServidorDeTeste;
  /** Troca o cliente da API (para simular falhas). */
  api?: ClienteApi;
  armazem?: ArmazemRascunho;
  /** `false` não abre a central antes de mostrar a tela. */
  abrir?: boolean;
};

/** Só para os testes de componente: um painel de verdade (a API real sobre o GitHub simulado), já aberto, e a tela dentro dele. */
export async function renderizarNoPainel(
  tela: ReactElement,
  opcoes: Opcoes = {},
): Promise<{ central: Central; servidor: ServidorDeTeste; armazem: ArmazemRascunho; resultado: ReturnType<typeof render> }> {
  const servidor = opcoes.servidor ?? (await criarServidorDeTeste());
  if (opcoes.entrar !== false) await servidor.entrar();
  // O armazém dos testes finge ser o IndexedDB (persistente), para os avisos de "rascunho não guardado" não aparecerem sem querer.
  const armazem = opcoes.armazem ?? { ...criarArmazemEmMemoria(), persistente: true };
  const central = criarCentral({
    api: opcoes.api ?? servidor.api,
    armazem,
    memoria: criarMemoriaEmMemoria(),
    atrasoDaGravacaoMs: 0,
    acompanhamento: opcoes.acompanhamento ?? { intervaloMs: 10, limiteMs: 1_000, esperar: (ms) => new Promise((r) => setTimeout(r, ms)), relogioMs: () => Date.now() },
  });
  if (opcoes.abrir !== false) await central.iniciar();
  const resultado = render(<ContextoDaCentral.Provider value={central}>{tela}</ContextoDaCentral.Provider>);
  return { central, servidor, armazem, resultado };
}
```

`src/lib/painel/navegacao.ts`:
```ts
import type { Conflito } from './reconciliar';

export const ROTA_DE_ENTRADA = '/admin/entrar';

/** As telas do painel (spec §9.1 e §9.2), na ordem do menu. `curto` cabe na barra de baixo do celular. */
export const TELAS = [
  { href: '/admin', rotulo: 'Produtos', curto: 'Produtos' },
  { href: '/admin/linhas', rotulo: 'Linhas e categorias', curto: 'Linhas' },
  { href: '/admin/cores', rotulo: 'Cores', curto: 'Cores' },
  { href: '/admin/configuracoes', rotulo: 'Configurações', curto: 'Config.' },
  { href: '/admin/historico', rotulo: 'Histórico', curto: 'Histórico' },
] as const;

/** A tela do menu a que um caminho pertence (o editor de produto é parte de "Produtos"). */
export function telaDoCaminho(caminho: string): (typeof TELAS)[number]['href'] | null {
  if (caminho === '/admin' || caminho.startsWith('/admin/produto')) return '/admin';
  return TELAS.find((t) => t.href === caminho)?.href ?? null;
}

/**
 * Para onde voltar depois de entrar. Só vale um caminho de dentro do painel: nada de outro site (`//outro.com`,
 * `https://…`, barras invertidas) e nunca a própria tela de entrada.
 */
export function caminhoDeRetorno(voltar: string | null | undefined): string {
  if (typeof voltar !== 'string' || !/^\/admin(?:[/?#]|$)/.test(voltar)) return '/admin';
  if (/[\\\u0000-\u001f]/.test(voltar) || voltar.startsWith('//')) return '/admin';
  if (/^\/admin\/entrar(?:[/?#]|$)/.test(voltar)) return '/admin';
  return voltar;
}

/** O endereço da tela de entrada que depois traz a pessoa de volta para `atual` (uma sessão que acabou no meio do trabalho). */
export function enderecoDeEntrada(atual: string): string {
  const destino = caminhoDeRetorno(atual);
  return destino === '/admin' ? ROTA_DE_ENTRADA : `${ROTA_DE_ENTRADA}?voltar=${encodeURIComponent(destino)}`;
}

export type TextosDoConflito = { descricao: string; manter: string; descartar: string };

/** O que a pessoa lê num conflito do rascunho (spec §12): o que houve e as duas saídas. */
export function textosDoConflito(c: Conflito): TextosDoConflito {
  if (c.minha === 'apagar') {
    return {
      descricao: 'Você excluiu este produto, mas outra publicação o alterou.',
      manter: 'Excluir mesmo assim',
      descartar: 'Manter o produto como está publicado',
    };
  }
  if (c.motivo === 'apagado-por-outro') {
    return {
      descricao: 'Outra publicação excluiu este item.',
      manter: 'Manter a minha versão (o item volta)',
      descartar: 'Aceitar a exclusão (descarta as minhas alterações)',
    };
  }
  if (c.motivo === 'criado-por-outro') {
    return {
      descricao: 'Outra publicação criou um item com o mesmo nome interno.',
      manter: 'Manter a minha versão (substitui a outra)',
      descartar: 'Descartar o meu',
    };
  }
  return {
    descricao: 'Outra publicação também alterou este item.',
    manter: 'Manter a minha versão',
    descartar: 'Descartar minhas alterações neste item',
  };
}
```

`src/componentes/painel/FormularioDeEntrada.tsx`:
```tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Logo } from '@/componentes/marca/Logo';
import { criarClienteApi, ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { caminhoDeRetorno } from '@/lib/painel/navegacao';
import { BOTAO_PRIMARIO, CAMPO, ERRO, ROTULO } from './classes';
import { useCentral } from './ProvedorDoPainel';

/** A tela de entrada do painel (spec §9.1): só um campo, a senha. Depois de entrar, volta para a tela de onde a pessoa saiu. */
export function FormularioDeEntrada({ api }: { api?: ClienteApi }) {
  const router = useRouter();
  const voltar = useSearchParams().get('voltar');
  const central = useCentral();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await (api ?? criarClienteApi()).login(senha);
      await central?.iniciar();
      router.replace(caminhoDeRetorno(voltar));
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : 'Não foi possível entrar. Tente de novo.');
      setEnviando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <Logo variante="azul" className="mb-6 h-16 w-auto self-start" />
      <h1 className="texto-secao text-3xl text-marinho">Painel do catálogo</h1>
      <form onSubmit={entrar} className="mt-6 border-t-2 border-marinho bg-cartao p-5" noValidate>
        <label htmlFor="senha" className={ROTULO}>
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? 'erro-de-entrada' : undefined}
          className={CAMPO}
        />
        {erro && (
          <p id="erro-de-entrada" role="alert" className={`${ERRO} mt-3`}>
            {erro}
          </p>
        )}
        <button type="submit" disabled={enviando || senha === ''} className={`${BOTAO_PRIMARIO} mt-4 w-full`}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
```

`src/app/admin/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProvedorDoPainel } from '@/componentes/painel/ProvedorDoPainel';

export const metadata: Metadata = { title: 'Painel', robots: { index: false, follow: false } };

/** O painel tem layout próprio: sem o cabeçalho, o aviso do pedido nem o rodapé (que lista os PDFs) do site. */
export default function LayoutDoPainel({ children }: { children: ReactNode }) {
  return <ProvedorDoPainel>{children}</ProvedorDoPainel>;
}
```

`src/app/admin/entrar/page.tsx`:
```tsx
import { Suspense } from 'react';
import { FormularioDeEntrada } from '@/componentes/painel/FormularioDeEntrada';

export default function PaginaDeEntrada() {
  return (
    <Suspense>
      <FormularioDeEntrada />
    </Suspense>
  );
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 858 testes passando em 112 arquivos (827 + 31 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel src/lib/painel
git commit -m "feat: entrar no painel (provedor da central, formulário de senha e navegação)"
```

---

### Task 9: O molde das telas, os avisos do rascunho e a publicação

**Files:**
- Create: `src/componentes/comum/Dialogo.tsx`
- Create: `src/lib/painel/links.ts`
- Create: `src/componentes/painel/DialogoPublicar.tsx`
- Test: `src/componentes/painel/DialogoPublicar.test.tsx`
- Create: `src/componentes/painel/BarraDePublicacao.tsx`
- Test: `src/componentes/painel/BarraDePublicacao.test.tsx`
- Create: `src/componentes/painel/AvisosDoRascunho.tsx`
- Test: `src/componentes/painel/AvisosDoRascunho.test.tsx`
- Create: `src/componentes/painel/MoldeDoPainel.tsx`
- Test: `src/componentes/painel/MoldeDoPainel.test.tsx`
- Create: `src/app/admin/(painel)/layout.tsx`

**Interfaces:**
- Consumes: `usePainel`/`useCentral` e as classes (Tarefa 8), `validarTrabalho`, `montarPedido`-família (`mensagemAutomatica`, `descricaoDoItem`) (Tarefa 6), `textosDoConflito` e `TELAS` (Tarefa 8), `DialogoConfirmacao` (já existe).
- Produces: `Dialogo` (um `<dialog>` modal sem botões fixos), `URL_DAS_IMPLANTACOES`, `DialogoPublicar`, `BarraDePublicacao`, `AvisosDoRascunho` e `MoldeDoPainel`.

**Regras:**
- **O molde (`MoldeDoPainel`)** mostra, conforme a fase da central: "Carregando o painel…"; nada além de "Indo para a entrada…" e o redirecionamento para `enderecoDeEntrada(atual)` quando não há sessão; "Não foi possível abrir o painel" com a mensagem e, se `repetivel`, "Tentar de novo"; "O catálogo publicado tem problemas" (com os erros e o link para o histórico) quando o conteúdo é inválido, caso em que **só o histórico abre**; senão, a tela. Tem o link "Pular para o conteúdo", a barra de cima (logo, contador "N alterações não publicadas" ou "Nada para publicar", botão de publicar e "Sair") e o menu: **embaixo no celular** (5 telas, 56 px de altura) e **na lateral no computador**. Tudo dentro de `Suspense`, porque as telas leem a *query string*.
- **`Sair`** chama `logout`, vai para `/admin/entrar` e reinicia a central (que cai em `sem-sessao`).
- **Avisos do rascunho** (spec §9.5 e §12), em toda tela: quantas alterações o rascunho tem e "Descartar rascunho" (com confirmação); "Este navegador não permite guardar o rascunho…" (`persistente` falso); o `role="alert"` de "Não foi possível guardar o rascunho…" (`salvo` falso); "O catálogo publicado mudou desde o início deste rascunho" com "Entendi"; "Este item já estava publicado e saiu do rascunho"; e a lista de **conflitos**, com os dois botões de `textosDoConflito`.
- **O botão "Publicar" da barra** fica desabilitado sem alterações; durante a publicação mostra "Publicando…", depois "No ar ✓", "Não entrou no ar" ou "Falhou", e o andamento **continua visível depois de fechar o diálogo**.
- **O diálogo "Publicar"** (`Dialogo`, que leva o foco ao título e **não fecha com Esc enquanto envia**): lista o que vai (uma frase por arquivo), a mensagem do commit, os **erros** ("Corrija antes de publicar", cada um com link para o campo) e os **avisos** ("Atenção (não impede de publicar)"). "Publicar agora" fica desabilitado com erro, com conflito ou sem itens. Durante o envio: "Conferindo o conteúdo…", "Enviando fotos 2/3", "Enviando as alterações…", depois "As alterações já foram enviadas. O site e os PDFs estão sendo atualizados…" (dá para fechar), e por fim **"No ar ✓ (site e PDFs atualizados)"** ou, depois de 10 minutos, "A publicação não entrou no ar" com o link das implantações. Falha repetível: "Tentar de novo", com o rascunho intacto.
- **`links.ts`:** `URL_DAS_IMPLANTACOES` vem de `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` e, sem ela, aponta para `https://dash.cloudflare.com/` (a fase 6 define a variável).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/DialogoPublicar.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { produtoExemplo } from '@/lib/conteudo/exemplo';
import { ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { URL_DAS_IMPLANTACOES } from '@/lib/painel/links';
import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { DialogoPublicar } from './DialogoPublicar';
import { renderizarNoPainel } from './teste-central';

/** O site "entra no ar" na primeira espera. */
const noArNaPrimeira = (s: ServidorDeTeste) => ({
  intervaloMs: 10,
  limiteMs: 600_000,
  relogioMs: () => Date.now(),
  esperar: async () => void (s.versaoNoAr.commit = s.github.cabeca()),
});

async function abrir(opcoes: Parameters<typeof renderizarNoPainel>[1] & { editar?: (c: Awaited<ReturnType<typeof renderizarNoPainel>>['central']) => void } = {}) {
  const servidor = opcoes.servidor ?? (await criarServidorDeTeste());
  const aoFechar = vi.fn();
  const painel = await renderizarNoPainel(<DialogoPublicar aberto aoFechar={aoFechar} />, { acompanhamento: noArNaPrimeira(servidor), ...opcoes, servidor });
  if (opcoes.editar) act(() => opcoes.editar!(painel.central));
  else {
    const coleira = painel.central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => painel.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Dupla' })));
  }
  return { ...painel, servidor, aoFechar };
}

describe('DialogoPublicar', () => {
  it('mostra o que vai ser publicado e a mensagem do histórico', async () => {
    await abrir();
    const dialogo = screen.getByRole('dialog', { name: 'Publicar 1 alteração' });
    expect(within(dialogo).getByText('Altera o produto Coleira Dupla')).toBeInTheDocument();
    expect(within(dialogo).getByText('Painel: altera Coleira Dupla')).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });

  it('com erro de validação, bloqueia e leva ao campo', async () => {
    await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: '' }));
      },
    });
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('heading', { name: 'Corrija antes de publicar' })).toBeInTheDocument();
    expect(within(dialogo).getByRole('link', { name: 'coleira-teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste#campo-nome');
    expect(within(dialogo).getByText(/Nome: Campo obrigatório/)).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeDisabled();
  });

  it('clicar num problema fecha o diálogo para a pessoa ir corrigir', async () => {
    const { aoFechar } = await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, descricao: '' }));
      },
    });
    const link = screen.getByRole('link', { name: 'Coleira Teste' });
    link.addEventListener('click', (e) => e.preventDefault()); // o jsdom não navega
    fireEvent.click(link);
    expect(aoFechar).toHaveBeenCalled();
  });

  it('um aviso (PDF pode estourar) aparece, mas não impede', async () => {
    await abrir({
      editar: (central) => {
        const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
        central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'a'.repeat(100) }));
      },
    });
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('heading', { name: 'Atenção (não impede de publicar)' })).toBeInTheDocument();
    expect(within(dialogo).getByText(/O nome tem 100 caracteres/)).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });

  it('com conflito pendente, pede para resolver antes', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await abrir({ servidor });
    await act(() => central.salvarAgora());
    const texto = JSON.parse(servidor.github.texto('content/produtos/coleira-teste.json')!);
    servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': `${JSON.stringify({ ...texto, nome: 'Dela' }, null, 2)}\n` });
    await act(() => central.iniciar());
    expect(screen.getByText(/Resolva os conflitos no alto da página antes de publicar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicar agora' })).toBeDisabled();
  });

  it('publica e termina em "No ar ✓ (site e PDFs atualizados)"', async () => {
    const { servidor, aoFechar } = await abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Publicado' })).toBeInTheDocument();
    expect(servidor.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Dupla"');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalled();
  });

  it('mostra o andamento das fotos e não deixa o Esc fechar no meio', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    let liberar!: () => void;
    const api: ClienteApi = {
      ...servidor.api,
      enviarFoto: (base64) => new Promise((resolver) => (liberar = () => resolver(servidor.api.enviarFoto(base64)))),
    };
    const fotos = ['guia-nova-1a2b3c4d.jpg', 'guia-nova-5e6f7a8b.jpg'].map((arquivo) => ({ arquivo, alt: 'Guia', pontos: [] }));
    await abrir({
      servidor,
      api,
      editar: (central) =>
        central.editar((r, base) => definirProduto(fotos.reduce((atual, f) => guardarFoto(atual, f.arquivo, new Blob(['x'])), r), base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos }))),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('Enviando fotos 1/2')).toBeInTheDocument();
    const cancelamento = new Event('cancel', { cancelable: true });
    document.querySelector('dialog')!.dispatchEvent(cancelamento);
    expect(cancelamento.defaultPrevented).toBe(true);
    liberar();
    await waitFor(() => expect(screen.getByText('Enviando fotos 2/2')).toBeInTheDocument());
    liberar();
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
  });

  it('um erro do servidor aparece com a mensagem em português e "Tentar de novo" funciona', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    const original = servidor.api.publicar.bind(servidor.api);
    const publicar = vi.fn(original).mockRejectedValueOnce(new ErroDaApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.'));
    await abrir({ servidor, api: { ...servidor.api, publicar } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O GitHub pediu uma pausa. Tente de novo em alguns minutos.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
  });

  it('um erro que não adianta repetir não oferece "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    const publicar = vi.fn().mockRejectedValue(new ErroDaApi(413, 'muito-grande', 'Conteúdo grande demais para uma publicação.'));
    await abrir({ servidor, api: { ...servidor.api, publicar } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Conteúdo grande demais para uma publicação.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('passados os 10 minutos sem o site mostrar a versão, avisa que não entrou no ar e leva às implantações', async () => {
    const servidor = await criarServidorDeTeste();
    await abrir({ servidor, acompanhamento: { intervaloMs: 10, limiteMs: 0, relogioMs: () => Date.now(), esperar: async () => {} } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByRole('heading', { name: 'A publicação não entrou no ar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver as implantações na Cloudflare' })).toHaveAttribute('href', URL_DAS_IMPLANTACOES);
  });

  it('em "Publicando…" (esperando o site), dá para fechar e seguir trabalhando', async () => {
    const servidor = await criarServidorDeTeste();
    const { aoFechar } = await abrir({ servidor, acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: () => new Promise(() => {}) } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText(/As alterações já foram enviadas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalled();
  });
});
```

`src/componentes/painel/BarraDePublicacao.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { definirProduto } from '@/lib/painel/rascunho';
import { BarraDePublicacao } from './BarraDePublicacao';
import { renderizarNoPainel } from './teste-central';

const editar = (central: Awaited<ReturnType<typeof renderizarNoPainel>>['central']) => {
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Dupla' })));
};

describe('BarraDePublicacao', () => {
  it('"Publicar" só vale quando há alterações, e abre o diálogo', async () => {
    const { central } = await renderizarNoPainel(<BarraDePublicacao />);
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled();
    editar(central);
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    expect(screen.getByRole('dialog', { name: 'Publicar 1 alteração' })).toHaveAttribute('open');
  });

  it('com o diálogo fechado durante a espera, o botão mostra "Publicando…" e reabre o diálogo', async () => {
    const { central } = await renderizarNoPainel(<BarraDePublicacao />, {
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: () => new Promise(() => {}) },
    });
    editar(central);
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publicar agora' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Fechar' }));
    expect(screen.getByRole('button', { name: 'Publicando…' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Publicando…' }));
    expect(screen.getByText(/As alterações já foram enviadas/)).toBeInTheDocument();
  });

  it('chegando "No ar", o botão avisa; fechar o aviso volta ao normal', async () => {
    const { central, servidor } = await renderizarNoPainel(<BarraDePublicacao />, {
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: async () => void (servidor.versaoNoAr.commit = servidor.github.cabeca()) },
    }).then((p) => ({ ...p, servidor: p.servidor }));
    editar(central);
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(await screen.findByRole('button', { name: 'Publicar' })).toBeDisabled();
  });

  it('não aparece antes de o painel abrir', async () => {
    const { resultado } = await renderizarNoPainel(<BarraDePublicacao />, { entrar: false });
    expect(resultado.container).toBeEmptyDOMElement();
  });
});
```

`src/componentes/painel/AvisosDoRascunho.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { criarArmazemEmMemoria } from '@/lib/painel/armazem';
import { definirProduto } from '@/lib/painel/rascunho';
import type { ServidorDeTeste } from '@/lib/painel/teste-painel';
import { AvisosDoRascunho } from './AvisosDoRascunho';
import { renderizarNoPainel } from './teste-central';

/** A pessoa mexe na coleira, a outra pessoa mexe direto no repositório, e o painel é aberto de novo. */
async function reabrirDepoisDeMudarPorFora(mudar: (s: ServidorDeTeste) => void) {
  const painel = await renderizarNoPainel(<AvisosDoRascunho />);
  const { central, servidor } = painel;
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Minha Coleira' })));
  await act(() => central.salvarAgora());
  mudar(servidor);
  await act(() => central.iniciar());
  return painel;
}

const mudarProdutoPorFora = (s: ServidorDeTeste, id: string, nome: string) => {
  const caminho = `content/produtos/${id}.json`;
  s.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(s.github.texto(caminho)!), nome }, null, 2)}\n` });
};

describe('AvisosDoRascunho', () => {
  describe('descartar o rascunho', () => {
    async function comAlteracao() {
      const painel = await renderizarNoPainel(<AvisosDoRascunho />);
      const coleira = painel.central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
      act(() => painel.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro nome' })));
      return painel;
    }

    it('com alterações, diz quantas e oferece "Descartar rascunho"', async () => {
      await comAlteracao();
      expect(screen.getByText('O rascunho tem 1 alteração, guardada neste navegador.')).toBeInTheDocument();
    });

    it('pede confirmação, e só então descarta (o catálogo publicado não muda)', async () => {
      const { central } = await comAlteracao();
      fireEvent.click(screen.getByRole('button', { name: 'Descartar rascunho' }));
      const dialogo = screen.getByRole('dialog', { name: 'Descartar o rascunho?' });
      expect(central.obter().alteracoes).toBe(1);
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Descartar rascunho' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
      expect(screen.queryByText(/O rascunho tem/)).toBeNull();
    });

    it('cancelar mantém o rascunho', async () => {
      const { central } = await comAlteracao();
      fireEvent.click(screen.getByRole('button', { name: 'Descartar rascunho' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Descartar o rascunho?' })).getByRole('button', { name: 'Cancelar' }));
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  it('sem nada a avisar, não escreve nada', async () => {
    await renderizarNoPainel(<AvisosDoRascunho />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Descartar rascunho' })).toBeNull();
  });

  it('avisa quando este navegador não guarda o rascunho (sem IndexedDB)', async () => {
    await renderizarNoPainel(<AvisosDoRascunho />, { armazem: criarArmazemEmMemoria() });
    expect(screen.getByRole('status')).toHaveTextContent('Este navegador não permite guardar o rascunho: ele se perde se você fechar a página.');
  });

  it('avisa quando a gravação do rascunho falhou', async () => {
    const armazem = { ...criarArmazemEmMemoria(), persistente: true, gravar: () => Promise.reject(new Error('cota cheia')) };
    const { central } = await renderizarNoPainel(<AvisosDoRascunho />, { armazem });
    act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos[0], nome: 'Outro' })));
    await act(() => central.salvarAgora());
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível guardar o rascunho neste navegador.');
  });

  it('o catálogo publicado mudou em outro arquivo: aviso, sem conflito, e "Entendi" fecha', async () => {
    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'cinto-teste', 'Cinto Novo'));
    const aviso = screen.getByText(/O catálogo publicado mudou desde o início deste rascunho/);
    expect(aviso).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /mudou.*no catálogo publicado/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Entendi' }));
    expect(screen.queryByText(/O catálogo publicado mudou desde o início/)).toBeNull();
  });

  it('o mesmo arquivo mudou nos dois lados: lista o conflito, com as duas saídas, e "manter a minha" resolve', async () => {
    const { central } = await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
    const secao = screen.getByRole('region', { name: 'Um item mudou no catálogo publicado' });
    expect(within(secao).getByText('Minha Coleira')).toBeInTheDocument();
    expect(within(secao).getByText('Outra publicação também alterou este item.')).toBeInTheDocument();
    expect(within(secao).getByRole('button', { name: 'Descartar minhas alterações neste item' })).toBeInTheDocument();
    fireEvent.click(within(secao).getByRole('button', { name: 'Manter a minha versão' }));
    expect(screen.queryByRole('region')).toBeNull();
    expect(central.obter()).toMatchObject({ conflitos: [], alteracoes: 1 });
  });

  it('"descartar minhas alterações neste item" volta o produto para o publicado', async () => {
    const { central } = await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
    fireEvent.click(screen.getByRole('button', { name: 'Descartar minhas alterações neste item' }));
    expect(central.obter().alteracoes).toBe(0);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira da Outra Pessoa');
  });

  it('vários conflitos: o título diz quantos', async () => {
    const painel = await renderizarNoPainel(<AvisosDoRascunho />);
    const { central, servidor } = painel;
    const [a, b] = central.obter().base!.conteudo.produtos;
    act(() => {
      central.editar((r, base) => definirProduto(r, base, { ...a, nome: 'Mudei A' }));
      central.editar((r, base) => definirProduto(r, base, { ...b, nome: 'Mudei B' }));
    });
    await act(() => central.salvarAgora());
    mudarProdutoPorFora(servidor, a.id, 'Dela A');
    mudarProdutoPorFora(servidor, b.id, 'Dela B');
    await act(() => central.iniciar());
    expect(screen.getByRole('heading', { name: '2 itens mudaram no catálogo publicado' })).toBeInTheDocument();
  });

  it('o que já estava publicado igual sai do rascunho e é dito', async () => {
    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Minha Coleira'));
    expect(screen.getByText(/Este item já estava publicado e saiu do rascunho: Minha Coleira\./)).toBeInTheDocument();
  });
});
```

`src/componentes/painel/MoldeDoPainel.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDaApi } from '@/lib/painel/api';
import { definirProduto } from '@/lib/painel/rascunho';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { MoldeDoPainel } from './MoldeDoPainel';
import { renderizarNoPainel } from './teste-central';

const substituir = vi.fn();
let caminho = '/admin';
let busca = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: substituir }),
  usePathname: () => caminho,
  useSearchParams: () => new URLSearchParams(busca),
}));

beforeEach(() => {
  substituir.mockClear();
  caminho = '/admin';
  busca = '';
});

const tela = <MoldeDoPainel><h1>Tela de teste</h1></MoldeDoPainel>;

describe('MoldeDoPainel', () => {
  it('aberto: a barra, o menu com as 5 telas e a tela no meio', async () => {
    await renderizarNoPainel(tela);
    expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Telas do painel' });
    expect(within(menu).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
      ['/admin', 'ProdutosProdutos'],
      ['/admin/linhas', 'LinhasLinhas e categorias'],
      ['/admin/cores', 'CoresCores'],
      ['/admin/configuracoes', 'Config.Configurações'],
      ['/admin/historico', 'HistóricoHistórico'],
    ]);
    expect(screen.getByText('Nada para publicar')).toBeInTheDocument();
  });

  it('não tem o cabeçalho, o aviso do pedido nem o rodapé do site', async () => {
    await renderizarNoPainel(tela);
    expect(screen.queryByRole('navigation', { name: 'Linhas de produtos' })).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
    expect(screen.queryByText(/Catálogo em PDF/)).toBeNull();
    expect(screen.queryByRole('link', { name: /Pedido/ })).toBeNull();
  });

  it('marca a tela atual, e o editor de produto conta como "Produtos"', async () => {
    caminho = '/admin/cores';
    const { resultado } = await renderizarNoPainel(tela);
    const atual = () => within(screen.getByRole('navigation', { name: 'Telas do painel' })).getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.getAttribute('href'));
    expect(atual()).toEqual(['/admin/cores']);
    caminho = '/admin/produto';
    resultado.rerender(<>{tela}</>);
    expect(atual()).toEqual(['/admin']);
  });

  it('diz quantas alterações não foram publicadas, e quando não há nenhuma', async () => {
    const { central } = await renderizarNoPainel(tela);
    expect(screen.getByText('Nada para publicar')).toBeInTheDocument();
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro' })));
    expect(screen.getByText('1 alteração não publicada')).toBeInTheDocument();
    const cinto = central.obter().base!.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...cinto, nome: 'Outro cinto' })));
    expect(screen.getByText('2 alterações não publicadas')).toBeInTheDocument();
  });

  it('antes da central abrir (IndexedDB abrindo), só "Carregando"', () => {
    render(tela);
    expect(screen.getByText('Carregando o painel…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
  });

  describe('sem sessão', () => {
    it('manda para a entrada, voltando para a mesma tela', async () => {
      caminho = '/admin/produto';
      busca = 'id=coleira-teste';
      await renderizarNoPainel(tela, { entrar: false });
      await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar?voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste'));
      expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
    });

    it('da tela inicial, vai para a entrada sem parâmetro', async () => {
      await renderizarNoPainel(tela, { entrar: false });
      await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar'));
    });
  });

  describe('erro ao abrir', () => {
    it('mostra a mensagem e deixa tentar de novo', async () => {
      const servidor = await criarServidorDeTeste();
      await servidor.entrar();
      let falhar = true;
      const api = { ...servidor.api, estado: () => (falhar ? Promise.reject(new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.')) : servidor.api.estado()) };
      const { central } = await renderizarNoPainel(tela, { servidor, api });
      expect(screen.getByRole('heading', { name: 'Não foi possível abrir o painel' })).toBeInTheDocument();
      expect(screen.getByText('O GitHub não respondeu. Tente de novo.')).toBeInTheDocument();
      falhar = false;
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      await waitFor(() => expect(central.obter().fase).toBe('pronto'));
      expect(await screen.findByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    });

    it('um erro que não adianta repetir não oferece o botão', async () => {
      const servidor = await criarServidorDeTeste();
      await servidor.entrar();
      const api = { ...servidor.api, estado: () => Promise.reject(new ErroDaApi(403, 'origem-invalida', 'Requisição de outra origem.')) };
      await renderizarNoPainel(tela, { servidor, api });
      expect(screen.getByText('Requisição de outra origem.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    });
  });

  describe('catálogo publicado inválido', () => {
    const invalido = () => {
      const arquivos = arquivosDoRepositorioDeTeste();
      arquivos['content/produtos/coleira-teste.json'] = JSON.stringify({ id: 'coleira-teste', nome: '' });
      return arquivos;
    };

    it('não deixa editar: lista os problemas e leva ao histórico', async () => {
      await renderizarNoPainel(tela, { servidor: await criarServidorDeTeste(invalido()) });
      expect(screen.getByRole('heading', { name: 'O catálogo publicado tem problemas' })).toBeInTheDocument();
      expect(screen.getByText(/produtos\/coleira-teste\.json → nome: Campo obrigatório/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Abrir o histórico' })).toHaveAttribute('href', '/admin/historico');
      expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
    });

    it('mas o histórico continua abrindo, para voltar a uma versão boa', async () => {
      caminho = '/admin/historico';
      await renderizarNoPainel(tela, { servidor: await criarServidorDeTeste(invalido()) });
      expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    });
  });

  it('"Sair" encerra a sessão e leva para a entrada', async () => {
    const servidor = await criarServidorDeTeste();
    // O molde usa o cliente do navegador; aqui o fetch global é o do servidor de teste.
    vi.stubGlobal('fetch', servidor.buscar);
    await renderizarNoPainel(tela, { servidor });
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar'));
    expect(servidor.cookie()).toBe('');
    vi.unstubAllGlobals();
  });

  it('tem o atalho para pular para o conteúdo', async () => {
    await renderizarNoPainel(tela);
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#conteudo-do-painel');
    expect(document.getElementById('conteudo-do-painel')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/DialogoPublicar.test.tsx src/componentes/painel/BarraDePublicacao.test.tsx src/componentes/painel/AvisosDoRascunho.test.tsx src/componentes/painel/MoldeDoPainel.test.tsx`
Expected: FAIL nos quatro arquivos, com `Failed to resolve import "./AvisosDoRascunho"`, `Failed to resolve import "./BarraDePublicacao"`, `Failed to resolve import "./DialogoPublicar"` e `Failed to resolve import "./MoldeDoPainel"`.

- [ ] **Step 3: Implementar**

`src/componentes/comum/Dialogo.tsx`:
```tsx
'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  aberto: boolean;
  titulo: string;
  /** Esc, o botão de fechar ou o próprio fechamento do diálogo. Precisa aceitar ser chamado mais de uma vez. */
  aoFechar: () => void;
  /** Enquanto verdadeiro, o Esc não fecha (uma publicação em andamento). */
  bloqueado?: boolean;
  children: ReactNode;
};

/** Um <dialog> modal sem botões fixos, para os diálogos do painel que mudam de conteúdo (a publicação). O foco vai para o título. */
export function Dialogo({ aberto, titulo, aoFechar, bloqueado = false, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cabecalho = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      cabecalho.current?.focus();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onCancel={(e) => {
        if (bloqueado) e.preventDefault();
      }}
      className="m-auto max-h-[90vh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto bg-concreto p-0 text-tinta backdrop:bg-marinho/70"
    >
      <div className="border-t-2 border-marinho p-5">
        <h2 ref={cabecalho} id={`${id}-titulo`} tabIndex={-1} className="texto-secao text-2xl text-marinho focus:outline-none">
          {titulo}
        </h2>
        <div className="mt-3 grid gap-3 text-sm leading-relaxed">{children}</div>
      </div>
    </dialog>
  );
}
```

`src/lib/painel/links.ts`:
```ts
/**
 * Onde ver as implantações do site na Cloudflare (spec §9.5, passo 6: "a publicação não entrou no ar"). A fase 6, que
 * conhece a conta e o projeto, define `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` no build; até lá vale o painel geral da Cloudflare.
 */
export const URL_DAS_IMPLANTACOES = process.env.NEXT_PUBLIC_URL_DAS_IMPLANTACOES || 'https://dash.cloudflare.com/';
```

`src/componentes/painel/DialogoPublicar.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Dialogo } from '@/componentes/comum/Dialogo';
import { URL_DAS_IMPLANTACOES } from '@/lib/painel/links';
import { descricaoDoItem, mensagemAutomatica } from '@/lib/painel/pedido';
import { itensAlterados } from '@/lib/painel/rascunho';
import { temErro, validarTrabalho } from '@/lib/painel/validar';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

type Props = { aberto: boolean; aoFechar: () => void };

const EM_ANDAMENTO = ['validando', 'enviando-fotos', 'publicando'];

/** O diálogo "Publicar" (spec §9.5): confere o que vai, bloqueia por erro, mostra o andamento e termina em "No ar ✓". */
export function DialogoPublicar({ aberto, aoFechar }: Props) {
  const painel = usePainel();
  const central = useCentral();
  const { base, rascunho, publicacao } = painel;
  const itens = useMemo(() => (base && rascunho ? itensAlterados(base, rascunho) : []), [base, rascunho]);
  const problemas = useMemo(() => (aberto && base && rascunho ? validarTrabalho(base, rascunho) : []), [aberto, base, rascunho]);
  if (!central || !base || !rascunho) return null;

  const emAndamento = EM_ANDAMENTO.includes(publicacao.fase);
  const erros = problemas.filter((p) => p.nivel === 'erro');
  const avisos = problemas.filter((p) => p.nivel === 'aviso');
  const comConflito = painel.conflitos.length > 0;
  const fechar = () => {
    central.dispensarPublicacao();
    aoFechar();
  };

  let titulo = `Publicar ${itens.length} ${plural(itens.length, 'alteração', 'alterações')}`;
  let corpo;
  if (publicacao.fase === 'validando' || publicacao.fase === 'enviando-fotos' || publicacao.fase === 'publicando') {
    titulo = 'Publicando…';
    corpo = (
      <p role="status">
        {publicacao.fase === 'validando' && 'Conferindo o conteúdo…'}
        {publicacao.fase === 'enviando-fotos' && `Enviando fotos ${Math.min(publicacao.enviadas + 1, publicacao.total)}/${publicacao.total}`}
        {publicacao.fase === 'publicando' && 'Enviando as alterações para o catálogo…'}
      </p>
    );
  } else if (publicacao.fase === 'aguardando') {
    titulo = 'Publicando…';
    corpo = (
      <>
        <p role="status">As alterações já foram enviadas. O site e os PDFs estão sendo atualizados, o que leva alguns minutos.</p>
        <p className="text-cinza">Você pode fechar esta janela e seguir trabalhando: o andamento aparece na barra de cima.</p>
        <div className="flex justify-end">
          <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      </>
    );
  } else if (publicacao.fase === 'no-ar') {
    titulo = publicacao.tipo === 'restauracao' ? 'Versão restaurada' : 'Publicado';
    corpo = (
      <>
        <p role="status" className="font-bold text-marinho">
          No ar ✓ (site e PDFs atualizados)
        </p>
        <div className="flex justify-end">
          <button type="button" onClick={fechar} className={BOTAO_PRIMARIO}>
            Fechar
          </button>
        </div>
      </>
    );
  } else if (publicacao.fase === 'expirou') {
    titulo = 'A publicação não entrou no ar';
    corpo = (
      <>
        <p role="alert" className={ERRO}>
          Passaram 10 minutos e o site ainda não mostra esta publicação. O build pode ter falhado: o site continua na versão anterior.
        </p>
        <p>
          <a href={URL_DAS_IMPLANTACOES} target="_blank" rel="noreferrer" className="font-semibold text-marinho underline">
            Ver as implantações na Cloudflare
          </a>
        </p>
        <div className="flex justify-end">
          <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      </>
    );
  } else {
    // Ociosa (ou falhou): o que vai ser publicado.
    corpo = (
      <>
        {publicacao.fase === 'falhou' && (
          <p role="alert" className={ERRO}>
            {publicacao.mensagem}
          </p>
        )}
        {comConflito && (
          <p role="alert" className={ERRO}>
            Há itens que mudaram no catálogo publicado. Resolva os conflitos no alto da página antes de publicar.
          </p>
        )}
        {erros.length > 0 && (
          <section aria-labelledby="titulo-erros-publicar" className={ERRO}>
            <h3 id="titulo-erros-publicar" className="font-bold text-marinho">
              Corrija antes de publicar
            </h3>
            <ul className="mt-2 grid gap-1">
              {erros.map((p) => (
                <li key={`${p.onde}|${p.mensagem}`}>
                  <Link href={p.href} onClick={aoFechar} className="font-semibold text-marinho underline">
                    {p.onde}
                  </Link>
                  : {p.mensagem}
                </li>
              ))}
            </ul>
          </section>
        )}
        {avisos.length > 0 && (
          <section aria-labelledby="titulo-avisos-publicar" className={AVISO}>
            <h3 id="titulo-avisos-publicar" className="font-bold text-marinho">
              Atenção (não impede de publicar)
            </h3>
            <ul className="mt-2 grid gap-1">
              {avisos.map((p) => (
                <li key={`${p.onde}|${p.mensagem}`}>
                  <Link href={p.href} onClick={aoFechar} className="font-semibold text-marinho underline">
                    {p.onde}
                  </Link>
                  : {p.mensagem}
                </li>
              ))}
            </ul>
          </section>
        )}
        <ul className="grid gap-1 border-t border-borda pt-3 font-mono text-xs">
          {itens.map((item) => (
            <li key={item.caminho}>{descricaoDoItem(item)}</li>
          ))}
        </ul>
        <p className="text-cinza">
          Mensagem no histórico: <span className="font-mono text-xs text-tinta">{mensagemAutomatica(base, rascunho)}</span>
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
            Cancelar
          </button>
          <button
            type="button"
            disabled={erros.length > 0 || comConflito || itens.length === 0}
            onClick={() => void central.publicar()}
            className={BOTAO_PRIMARIO}
          >
            {publicacao.fase === 'falhou' && publicacao.repetivel ? 'Tentar de novo' : 'Publicar agora'}
          </button>
        </div>
      </>
    );
  }

  return (
    <Dialogo aberto={aberto} titulo={titulo} aoFechar={aoFechar} bloqueado={emAndamento}>
      {corpo}
    </Dialogo>
  );
}
```

`src/componentes/painel/BarraDePublicacao.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { BOTAO_PRIMARIO } from './classes';
import { DialogoPublicar } from './DialogoPublicar';
import { usePainel } from './ProvedorDoPainel';

const EM_ANDAMENTO = ['validando', 'enviando-fotos', 'publicando', 'aguardando'];

/** O botão "Publicar" da barra de cima e o andamento da publicação, que continua visível depois de fechar o diálogo (spec §9.2 e §9.5). */
export function BarraDePublicacao() {
  const { fase, alteracoes, publicacao } = usePainel();
  const [aberto, setAberto] = useState(false);
  if (fase !== 'pronto') return null;

  const andamento = publicacao.fase !== 'ociosa' ? publicacao : null;
  let rotulo = 'Publicar';
  if (andamento && EM_ANDAMENTO.includes(andamento.fase)) rotulo = 'Publicando…';
  else if (andamento?.fase === 'no-ar') rotulo = 'No ar ✓';
  else if (andamento?.fase === 'expirou') rotulo = 'Não entrou no ar';
  else if (andamento?.fase === 'falhou') rotulo = 'Falhou';

  const desabilitado = andamento === null && alteracoes === 0;
  return (
    <>
      <button type="button" disabled={desabilitado} onClick={() => setAberto(true)} className={`${BOTAO_PRIMARIO} px-3 sm:px-4`}>
        {rotulo}
      </button>
      <DialogoPublicar aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}
```

`src/componentes/painel/AvisosDoRascunho.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { textosDoConflito } from '@/lib/painel/navegacao';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

/** O que o painel precisa dizer sobre o rascunho em toda tela: onde ele fica guardado, o que mudou por fora e os conflitos (spec §9.5 e §12). */
export function AvisosDoRascunho() {
  const painel = usePainel();
  const central = useCentral();
  const [descartando, setDescartando] = useState(false);
  if (!central) return null;
  return (
    <div className="grid gap-3 empty:hidden">
      {painel.alteracoes > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-marinho bg-white px-4 py-3 text-sm">
          <p>
            O rascunho tem {painel.alteracoes} {plural(painel.alteracoes, 'alteração', 'alterações')}, guardada{painel.alteracoes === 1 ? '' : 's'} neste navegador.
          </p>
          <button type="button" onClick={() => setDescartando(true)} className={BOTAO_SECUNDARIO}>
            Descartar rascunho
          </button>
        </div>
      )}
      {!painel.persistente && (
        <p role="status" className={AVISO}>
          Este navegador não permite guardar o rascunho: ele se perde se você fechar a página.
        </p>
      )}
      {!painel.salvo && (
        <p role="alert" className={ERRO}>
          Não foi possível guardar o rascunho neste navegador. Publique o que já fez antes de fechar a página.
        </p>
      )}
      {painel.desatualizado && (
        <div role="status" className={`${AVISO} flex flex-wrap items-center justify-between gap-3`}>
          <p>O catálogo publicado mudou desde o início deste rascunho. O que você não mexeu já está atualizado.</p>
          <button type="button" onClick={() => central.dispensarAvisos()} className={BOTAO_SECUNDARIO}>
            Entendi
          </button>
        </div>
      )}
      {painel.jaPublicados.length > 0 && (
        <p role="status" className={AVISO}>
          {plural(painel.jaPublicados.length, 'Este item já estava publicado', 'Estes itens já estavam publicados')} e saiu do rascunho: {painel.jaPublicados.join(', ')}.
        </p>
      )}
      {painel.conflitos.length > 0 && (
        <section aria-labelledby="titulo-conflitos" className={ERRO}>
          <h2 id="titulo-conflitos" className="texto-secao text-lg text-marinho">
            {plural(painel.conflitos.length, 'Um item mudou', `${painel.conflitos.length} itens mudaram`)} no catálogo publicado
          </h2>
          <p className="mt-1">Resolva antes de publicar:</p>
          <ul className="mt-3 grid gap-4">
            {painel.conflitos.map((conflito) => {
              const textos = textosDoConflito(conflito);
              return (
                <li key={conflito.caminho} className="border-t border-borda pt-3">
                  <p className="font-semibold text-marinho">{conflito.rotulo}</p>
                  <p>{textos.descricao}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => central.resolverConflito(conflito.caminho, 'minha')} className={BOTAO_PRIMARIO}>
                      {textos.manter}
                    </button>
                    <button type="button" onClick={() => central.resolverConflito(conflito.caminho, 'publicada')} className={BOTAO_SECUNDARIO}>
                      {textos.descartar}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <DialogoConfirmacao
        aberto={descartando}
        titulo="Descartar o rascunho?"
        confirmar="Descartar rascunho"
        aoConfirmar={() => {
          setDescartando(false);
          void central.descartarRascunho();
        }}
        aoFechar={() => setDescartando(false)}
      >
        <p>Todas as alterações ainda não publicadas somem, inclusive as fotos novas. O catálogo publicado não muda.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/componentes/painel/MoldeDoPainel.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { Logo } from '@/componentes/marca/Logo';
import { criarClienteApi } from '@/lib/painel/api';
import { enderecoDeEntrada, ROTA_DE_ENTRADA, TELAS, telaDoCaminho } from '@/lib/painel/navegacao';
import { plural } from '@/lib/texto/plural';
import { AvisosDoRascunho } from './AvisosDoRascunho';
import { BarraDePublicacao } from './BarraDePublicacao';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

function Carregando({ texto = 'Carregando o painel…' }: { texto?: string }) {
  return (
    <p role="status" className="py-16 text-center font-mono text-sm uppercase text-cinza">
      {texto}
    </p>
  );
}

function ErroDeAbertura() {
  const painel = usePainel();
  const central = useCentral();
  return (
    <section aria-labelledby="titulo-erro" className={`${ERRO} mt-6`}>
      <h1 id="titulo-erro" className="texto-secao text-2xl text-marinho">
        Não foi possível abrir o painel
      </h1>
      <p className="mt-2">{painel.mensagemDeErro}</p>
      {painel.repetivel && (
        <button type="button" onClick={() => void central?.iniciar()} className={`${BOTAO_PRIMARIO} mt-4`}>
          Tentar de novo
        </button>
      )}
    </section>
  );
}

/** O catálogo publicado não passa nas regras do build: não há o que editar, mas o histórico ainda deixa voltar a uma versão boa. */
function CatalogoInvalido() {
  const painel = usePainel();
  const erros = painel.problemasDoCatalogo.filter((p) => p.nivel === 'erro');
  return (
    <section aria-labelledby="titulo-invalido" className={`${ERRO} mt-6`}>
      <h1 id="titulo-invalido" className="texto-secao text-2xl text-marinho">
        O catálogo publicado tem problemas
      </h1>
      <p className="mt-2">
        O painel não edita um catálogo que o site recusaria. Volte para uma versão anterior no histórico, ou peça ajuda a quem cuida do site.
      </p>
      <ul className="mt-3 list-disc pl-5 font-mono text-xs">
        {erros.map((p, i) => (
          <li key={i}>
            {p.caminho}: {p.mensagem}
          </li>
        ))}
      </ul>
      <Link href="/admin/historico" className={`${BOTAO_PRIMARIO} mt-4`}>
        Abrir o histórico
      </Link>
    </section>
  );
}

function Estrutura({ children }: { children: ReactNode }) {
  const painel = usePainel();
  const central = useCentral();
  const caminho = usePathname();
  const router = useRouter();
  const parametros = useSearchParams().toString();
  const atual = parametros ? `${caminho}?${parametros}` : caminho;
  const tela = telaDoCaminho(caminho);

  useEffect(() => {
    if (painel.fase === 'sem-sessao') router.replace(enderecoDeEntrada(atual));
  }, [painel.fase, atual, router]);

  async function sair() {
    await criarClienteApi().logout();
    router.replace(ROTA_DE_ENTRADA);
    await central?.iniciar();
  }

  let conteudo: ReactNode;
  if (painel.fase === 'carregando') conteudo = <Carregando />;
  else if (painel.fase === 'sem-sessao') conteudo = <Carregando texto="Indo para a entrada…" />;
  else if (painel.fase === 'erro') conteudo = <ErroDeAbertura />;
  else if (painel.fase === 'conteudo-invalido' && tela !== '/admin/historico') conteudo = <CatalogoInvalido />;
  else conteudo = children;

  return (
    <div className="min-h-screen bg-concreto text-tinta">
      <a
        href="#conteudo-do-painel"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 bg-marinho text-papel">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
          <Link href="/admin" aria-label="Painel do catálogo, página inicial" className="shrink-0">
            <Logo variante="clara" className="h-10 w-auto" />
          </Link>
          <span className="hidden font-mono text-xs uppercase sm:inline">Painel</span>
          <p role="status" className="ml-auto text-right font-mono text-[11px] uppercase leading-tight sm:text-xs">
            {painel.alteracoes > 0
              ? `${painel.alteracoes} ${plural(painel.alteracoes, 'alteração não publicada', 'alterações não publicadas')}`
              : 'Nada para publicar'}
          </p>
          <BarraDePublicacao />
          <button type="button" onClick={() => void sair()} className={`${BOTAO_SECUNDARIO} border-papel/50 text-papel hover:bg-white/10`}>
            Sair
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl md:gap-6 md:px-6">
        <nav
          aria-label="Telas do painel"
          className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-marinho bg-papel md:sticky md:inset-x-auto md:bottom-auto md:top-16 md:h-fit md:w-52 md:shrink-0 md:border-t-0 md:py-6"
        >
          <ul className="grid grid-cols-5 md:grid-cols-1">
            {TELAS.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={tela === t.href ? 'page' : undefined}
                  className="flex min-h-14 items-center justify-center px-1 text-center font-mono text-[11px] font-semibold uppercase text-marinho aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
                >
                  <span className="md:hidden">{t.curto}</span>
                  <span className="hidden md:inline">{t.rotulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main id="conteudo-do-painel" className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 md:px-0 md:pb-10 md:pt-6">
          {painel.fase === 'pronto' || painel.fase === 'conteudo-invalido' ? <AvisosDoRascunho /> : null}
          {conteudo}
        </main>
      </div>
    </div>
  );
}

/** O molde das telas do painel: barra de cima, menu, avisos do rascunho e, no meio, a tela (ou o "carregando", o erro ou o catálogo inválido). */
export function MoldeDoPainel({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Estrutura>{children}</Estrutura>
    </Suspense>
  );
}
```

`src/app/admin/(painel)/layout.tsx`:
```tsx
import type { ReactNode } from 'react';
import { MoldeDoPainel } from '@/componentes/painel/MoldeDoPainel';

export default function LayoutDasTelasDoPainel({ children }: { children: ReactNode }) {
  return <MoldeDoPainel>{children}</MoldeDoPainel>;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 897 testes passando em 116 arquivos (858 + 39 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes src/lib/painel
git commit -m "feat: molde das telas do painel, avisos do rascunho e diálogo de publicação"
```

---

### Task 10: A lista de produtos

**Files:**
- Create: `src/lib/painel/listas.ts`
- Test: `src/lib/painel/listas.test.ts`
- Create: `src/lib/painel/produtos.ts`
- Test: `src/lib/painel/produtos.test.ts`
- Create: `src/componentes/painel/useUrlDaFoto.ts`
- Create: `src/componentes/painel/FotoDoPainel.tsx`
- Test: `src/componentes/painel/FotoDoPainel.test.tsx`
- Create: `src/componentes/painel/DialogoNovoProduto.tsx`
- Create: `src/componentes/painel/ListaDeProdutos.tsx`
- Test: `src/componentes/painel/ListaDeProdutos.test.tsx`
- Create: `src/app/admin/(painel)/page.tsx`
- Modify: `vitest.setup.ts` (`URL.createObjectURL` no jsdom)

**Interfaces:**
- Consumes: `definirProduto`, `excluirProduto` e o rascunho (Tarefa 4), `useCentral`/`usePainel` e `classes` (Tarefa 8), `DialogoConfirmacao` (já existe), `faixaReferencias` (`src/lib/grade/resumo.ts`).
- Produces:
  - `listas.ts`: `trocar(itens, indice, -1 | 1)`, `semItem(itens, indice)`, `comItem(itens, indice, novo)`. Puras, nunca alteram a lista original.
  - `produtos.ts`: `idParaProduto`, `novoProduto`, `duplicarProduto`, `produtosDaCategoria`, `moverProduto`, `agruparProdutos(conteudo, filtro)`, `efeitoDaExclusao(conteudo, id)`.
  - `useUrlDaFoto(arquivo, largura)`, `FotoDoPainel({ arquivo, alt, className })`, `DialogoNovoProduto`, `ListaDeProdutos` e a página `/admin`.

**Regras:**
- **A lista (spec §9.3)** mostra **todos** os produtos, inativos inclusive, agrupados por linha e categoria, com a foto de capa, o nome (link para o editor), a faixa de REF e os selos "Inativo", "Novo" (só no rascunho), "Alterado" e "A revisar". Tem busca (por nome, REF geral, REF das variações e itens da ficha, ignorando acento e maiúscula), filtro de linha e de categoria, e o contador "N produtos".
- **Ativar/desativar** é um interruptor (`role="switch"`, `aria-checked`). **Ordenar com ↑ ↓** (Decisão 12) troca a `ordem` com a do vizinho da mesma categoria: só dois arquivos mudam; se os dois têm a mesma `ordem`, a categoria é renumerada de 10 em 10. Os botões ficam desabilitados com busca ou filtro ativos ("Para reordenar, limpe a busca e os filtros").
- **Novo produto:** um diálogo pede nome, linha e categoria (só aparecem linhas que têm categoria; a categoria só depois da linha). O `id` nasce do nome (`Guia Reforçada` → `guia-reforcada`, com sufixo se já existe) e **não muda mais**; a ordem é a última da categoria mais 10. O produto nasce ativo, vazio e inválido (faltam foto e descrição: a validação da publicação cobra), e a pessoa cai no editor.
- **Duplicar** cria `<nome> (cópia)`, **inativa** (para não aparecer no site nem no PDF com as mesmas referências antes de ser revisada), com as mesmas fotos, e abre o editor dela.
- **Excluir (Decisão 3):** um diálogo diz que o produto sai do site e dos PDFs na próxima publicação, lista as fotos que saem junto ("Esta foto será apagada junto:") e quantas ficam porque outra parte do catálogo as usa. Para o **produto em destaque** da página inicial não há confirmação: "Não dá para excluir este produto", com "Ir para as configurações".
- **`useUrlDaFoto`:** foto **nova** (só no rascunho) vem dos bytes guardados, por `URL.createObjectURL`, liberado ao sair; foto publicada vem de `/img/<nome sem .jpg>-<largura>.webp`. **`FotoDoPainel`** recorta no quadrado e, se a imagem publicada ainda não existe (o build não terminou: a foto acabou de ser publicada), mostra "Processando" (`role="img"` com "(processando)" no nome), nunca uma imagem quebrada.
- O jsdom não implementa `URL.createObjectURL`: o `vitest.setup.ts` ganha um substituto.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/listas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { comItem, semItem, trocar } from './listas';

describe('listas editáveis', () => {
  it('trocar sobe e desce um item sem alterar a lista original', () => {
    const original = ['a', 'b', 'c'];
    expect(trocar(original, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(trocar(original, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('nas pontas, e com posição fora da lista, devolve uma cópia igual', () => {
    const original = ['a', 'b'];
    for (const resultado of [trocar(original, 0, -1), trocar(original, 1, 1), trocar(original, 5, -1), trocar(original, -1, 1)]) {
      expect(resultado).toEqual(['a', 'b']);
      expect(resultado).not.toBe(original);
    }
  });

  it('semItem e comItem', () => {
    expect(semItem(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
    expect(semItem(['a'], 3)).toEqual(['a']);
    expect(comItem(['a', 'b', 'c'], 1, 'x')).toEqual(['a', 'x', 'c']);
  });
});
```

`src/lib/painel/produtos.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo } from '../conteudo/esquemas';
import { esquemaProduto } from '../conteudo/esquemas';
import { agruparProdutos, duplicarProduto, efeitoDaExclusao, idParaProduto, moverProduto, novoProduto, produtosDaCategoria } from './produtos';

/** Três coleiras na categoria "coleiras", com ordens 10, 20 e 30. */
function conteudoComColeiras(ordens = [10, 20, 30]): Conteudo {
  const c = conteudoExemplo();
  c.produtos = [
    c.produtos[0],
    c.produtos[1],
    ...ordens.map((ordem, i) => produtoExemplo({ id: `coleira-${i + 1}`, nome: `Coleira ${i + 1}`, ordem, ref: String(500 + i * 7) })),
  ];
  return c;
}

describe('idParaProduto e novoProduto', () => {
  it('o id sai do nome, sem acento nem símbolo, e ganha sufixo quando já existe', () => {
    const c = conteudoExemplo();
    expect(idParaProduto('Guia Reforçada nº 2!', c)).toBe('guia-reforcada-n-2');
    expect(idParaProduto('Coleira Teste', c)).toBe('coleira-teste-2');
    expect(idParaProduto('???', c)).toBe('produto');
  });

  it('um produto novo vem vazio, ativo, no fim da categoria (de 10 em 10) e só falta o que o editor pede', () => {
    const c = conteudoComColeiras();
    const p = novoProduto(c, { nome: '  Guia Nova ', linha: 'pet', categoria: 'coleiras' });
    expect(p).toMatchObject({ id: 'guia-nova', nome: 'Guia Nova', linha: 'pet', categoria: 'coleiras', ordem: 40, ativo: true, ref: null, resumo: '', descricao: '', ficha: [], fotos: [], pdfPaginaInteira: false, revisar: [] });
    expect(p.grade).toEqual({ principal: null, secundario: null, indisponiveis: [] });
    const erros = esquemaProduto.safeParse(p);
    expect(erros.success).toBe(false);
    expect(erros.error?.issues.map((i) => i.path.join('.')).sort()).toEqual(['descricao', 'fotos']);
  });

  it('numa categoria vazia, a primeira ordem é 10', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.filter((p) => p.categoria !== 'coleiras');
    expect(novoProduto(c, { nome: 'A', linha: 'pet', categoria: 'coleiras' }).ordem).toBe(10);
  });
});

describe('duplicarProduto', () => {
  it('copia o produto com "(cópia)", id novo, no fim da categoria e inativo, mantendo as fotos', () => {
    const c = conteudoComColeiras();
    const original = c.produtos[2];
    const copia = duplicarProduto(c, original);
    expect(copia).toMatchObject({ id: 'coleira-1-copia', nome: 'Coleira 1 (cópia)', ordem: 40, ativo: false, categoria: 'coleiras' });
    expect(copia.fotos).toEqual(original.fotos);
    expect(copia.ficha).toEqual(original.ficha);
    expect(copia.fotos).not.toBe(original.fotos);
    expect(original.ativo).toBe(true);
  });

  it('duplicar a cópia de novo dá outro id', () => {
    const c = conteudoComColeiras();
    const copia = duplicarProduto(c, c.produtos[2]);
    c.produtos.push(copia);
    expect(duplicarProduto(c, c.produtos[2]).id).toBe('coleira-1-copia-2');
  });
});

describe('moverProduto', () => {
  it('troca a ordem com o vizinho: só dois produtos mudam', () => {
    const c = conteudoComColeiras();
    const mudados = moverProduto(c, 'coleira-2', -1);
    expect(mudados.map((p) => [p.id, p.ordem])).toEqual([
      ['coleira-2', 10],
      ['coleira-1', 20],
    ]);
    expect(moverProduto(c, 'coleira-2', 1).map((p) => [p.id, p.ordem])).toEqual([
      ['coleira-2', 30],
      ['coleira-3', 20],
    ]);
  });

  it('no começo não sobe e no fim não desce', () => {
    const c = conteudoComColeiras();
    expect(moverProduto(c, 'coleira-1', -1)).toEqual([]);
    expect(moverProduto(c, 'coleira-3', 1)).toEqual([]);
    expect(moverProduto(c, 'não-existe', 1)).toEqual([]);
  });

  it('com ordens repetidas, renumera a categoria de 10 em 10 e só devolve o que mudou', () => {
    const c = conteudoComColeiras([10, 10, 10]);
    const fila = produtosDaCategoria(c, 'coleiras').map((p) => p.id);
    expect(fila).toEqual(['coleira-1', 'coleira-2', 'coleira-3']);
    const mudados = moverProduto(c, 'coleira-3', -1);
    const aplicado = { ...c, produtos: c.produtos.map((p) => mudados.find((m) => m.id === p.id) ?? p) };
    expect(produtosDaCategoria(aplicado, 'coleiras').map((p) => p.id)).toEqual(['coleira-1', 'coleira-3', 'coleira-2']);
    expect(new Set(produtosDaCategoria(aplicado, 'coleiras').map((p) => p.ordem)).size).toBe(3);
  });

  it('só mexe na própria categoria', () => {
    const c = conteudoComColeiras();
    expect(moverProduto(c, 'cinto-teste', 1)).toEqual([]);
  });
});

describe('agruparProdutos', () => {
  const c = conteudoComColeiras();
  c.produtos[0].revisar = [];
  c.produtos[3] = { ...c.produtos[3], ativo: false };

  it('sem filtro: todas as categorias, na ordem das linhas, com os inativos também', () => {
    const grupos = agruparProdutos(c, { busca: '', linha: '', categoria: '' });
    expect(grupos.map((g) => `${g.linha.id}/${g.categoria.id}: ${g.produtos.map((p) => p.id).join(',')}`)).toEqual([
      'profissional/cintos-carpinteiro: cinto-teste',
      'profissional/bainhas: bainha-teste',
      'pet/coleiras: coleira-1,coleira-2,coleira-3',
    ]);
  });

  it('filtra por linha e por categoria', () => {
    expect(agruparProdutos(c, { busca: '', linha: 'pet', categoria: '' }).map((g) => g.categoria.id)).toEqual(['coleiras']);
    expect(agruparProdutos(c, { busca: '', linha: 'profissional', categoria: 'bainhas' }).map((g) => g.categoria.id)).toEqual(['bainhas']);
    expect(agruparProdutos(c, { busca: '', linha: 'pet', categoria: 'bainhas' })).toEqual([]);
  });

  it('a busca ignora acento e maiúscula e olha nome, REF e ficha, e esconde os grupos sem resultado', () => {
    expect(agruparProdutos(c, { busca: 'COLEIRA 2', linha: '', categoria: '' }).map((g) => g.produtos.map((p) => p.id))).toEqual([['coleira-2']]);
    expect(agruparProdutos(c, { busca: '1727', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id))).toEqual(['cinto-teste']);
    expect(agruparProdutos(c, { busca: 'natural', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id)).length).toBeGreaterThan(0);
    expect(agruparProdutos(c, { busca: 'nada disso', linha: '', categoria: '' })).toEqual([]);
  });

  it('a busca acha a REF de uma variação', () => {
    const comGrade = conteudoExemplo();
    expect(agruparProdutos(comGrade, { busca: '1594', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id))).toEqual(['coleira-teste']);
  });
});

describe('efeitoDaExclusao', () => {
  it('as fotos que só o produto usa saem; as que outro produto ou uma linha usa ficam', () => {
    const c = conteudoExemplo();
    c.produtos[1].fotos.push({ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Compartilhada', pontos: [] });
    c.linhas[0].fotoAbertura = 'bainha-teste-22222222.jpg';
    expect(efeitoDaExclusao(c, 'coleira-teste')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: ['coleira-teste-0a1b2c3d.jpg'] });
    expect(efeitoDaExclusao(c, 'bainha-teste')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: ['bainha-teste-22222222.jpg', 'coleira-teste-0a1b2c3d.jpg'] });
  });

  it('um produto comum perde todas as fotos dele', () => {
    const c = conteudoExemplo();
    expect(efeitoDaExclusao(c, 'bainha-teste')).toEqual({ bloqueio: null, fotosQueSaem: ['bainha-teste-22222222.jpg'], fotosQueFicam: [] });
  });

  it('o destaque da página inicial não pode ser excluído', () => {
    expect(efeitoDaExclusao(conteudoExemplo(), 'cinto-teste').bloqueio).toBe('destaque');
  });

  it('um id que não existe não causa nada', () => {
    expect(efeitoDaExclusao(conteudoExemplo(), 'x')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: [] });
  });
});
```

`src/componentes/painel/FotoDoPainel.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
import { FotoDoPainel } from './FotoDoPainel';
import { renderizarNoPainel } from './teste-central';

afterEach(() => vi.restoreAllMocks());

describe('FotoDoPainel', () => {
  it('foto publicada vem de /img/, em 400 px', async () => {
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-400.webp');
  });

  it('foto publicada cujo build ainda não terminou (sem arquivo em /img/) aparece como "processando"', async () => {
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    fireEvent.error(screen.getByRole('img', { name: 'Coleira' }));
    const aviso = screen.getByRole('img', { name: 'Coleira (processando)' });
    expect(aviso).toHaveTextContent('Processando');
    expect(aviso).toHaveAttribute('data-estado', 'processando');
  });

  it('foto nova, só no rascunho, vem dos bytes guardados; e o endereço é liberado ao sair', async () => {
    const criar = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto-nova');
    const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const bytes = new Blob(['x']);
    const { central, resultado } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-99999999.jpg" alt="Nova" />);
    // Enquanto os bytes não estão no rascunho, a foto é tratada como publicada (e, sem arquivo em /img/, vira "processando").
    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', '/img/coleira-teste-99999999-400.webp');
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() =>
      central.editar((r, base) => definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', bytes), base, { ...coleira, fotos: [...coleira.fotos, { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] })),
    );
    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', 'blob:foto-nova');
    expect(criar).toHaveBeenCalledWith(bytes);
    resultado.unmount();
    expect(liberar).toHaveBeenCalledWith('blob:foto-nova');
  });
});
```

`src/componentes/painel/ListaDeProdutos.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { arquivosDeConteudo } from '@/lib/api/teste-github';
import { conteudoExemplo, produtoExemplo } from '@/lib/conteudo/exemplo';
import { definirProduto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ListaDeProdutos } from './ListaDeProdutos';
import { renderizarNoPainel } from './teste-central';

const empurrar = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: empurrar }), usePathname: () => '/admin' }));

beforeEach(() => empurrar.mockClear());

/** O conteúdo de exemplo com três coleiras (ordens 10, 20 e 30) na categoria "coleiras", para poder reordenar. */
async function servidorComColeiras() {
  const c = conteudoExemplo();
  c.produtos = c.produtos.filter((p) => p.id !== 'coleira-teste');
  for (const [i, nome] of ['Alfa', 'Beta', 'Gama'].entries()) {
    c.produtos.push(produtoExemplo({ id: `coleira-${nome.toLowerCase()}`, nome: `Coleira ${nome}`, ordem: (i + 1) * 10, ref: String(700 + i), fotos: [{ arquivo: `coleira-${nome.toLowerCase()}-aaaa000${i}.jpg`, alt: nome, pontos: [] }] }));
  }
  return criarServidorDeTeste(arquivosDeConteudo(c));
}

const nomesNaTela = () => screen.getAllByRole('link').filter((l) => l.getAttribute('href')?.startsWith('/admin/produto?id=')).map((l) => l.textContent);

describe('ListaDeProdutos', () => {
  it('lista os produtos por linha e categoria, com a REF e o link do editor', async () => {
    await renderizarNoPainel(<ListaDeProdutos />);
    expect(screen.getByRole('heading', { name: 'Produtos' })).toBeInTheDocument();
    expect(screen.getByText('3 produtos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Linha Profissional.*Cintos para Carpinteiro/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Linha Pet.*Coleiras/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Coleira Teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste');
    expect(screen.getByText('REFS. 1593–1595')).toBeInTheDocument();
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
  });

  it('marca o que está inativo, o que foi alterado, o que é novo e o que está a revisar', async () => {
    const c = conteudoExemplo();
    c.produtos[1].revisar = ['cores', 'medidas'];
    c.produtos[1].ativo = false;
    const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await criarServidorDeTeste(arquivosDeConteudo(c)) });
    const linhaDaBainha = screen.getByRole('link', { name: 'Bainha Teste' }).closest('li')!;
    expect(within(linhaDaBainha).getByText('Inativo', { selector: 'span.border' })).toBeInTheDocument();
    expect(within(linhaDaBainha).getByText('A revisar')).toHaveAttribute('title', 'A revisar: cores, medidas');
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => {
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Mudada' }));
      central.editar((r, base) => definirProduto(r, base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'x', pontos: [] }] })));
    });
    expect(within(screen.getByRole('link', { name: 'Coleira Mudada' }).closest('li')!).getByText('Alterado')).toBeInTheDocument();
    expect(within(screen.getByRole('link', { name: 'Guia Nova' }).closest('li')!).getByText('Novo')).toBeInTheDocument();
  });

  describe('busca e filtros', () => {
    it('a busca ignora acento e maiúscula, e diz quando não acha nada', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'CÍNTO' } });
      expect(nomesNaTela()).toEqual(['Cinto Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'cinto' } });
      expect(nomesNaTela()).toEqual(['Cinto Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: '1595' } });
      expect(nomesNaTela()).toEqual(['Coleira Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'zzz' } });
      expect(screen.getByRole('status')).toHaveTextContent('Nenhum produto encontrado.');
    });

    it('filtra por linha, e a categoria só oferece as da linha', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Linha', { selector: '#filtro-linha' }), { target: { value: 'pet' } });
      expect(nomesNaTela()).toEqual(['Coleira Teste']);
      const opcoes = within(screen.getByLabelText('Categoria', { selector: '#filtro-categoria' })).getAllByRole('option').map((o) => o.textContent);
      expect(opcoes).toEqual(['Todas', 'Coleiras']);
      fireEvent.change(screen.getByLabelText('Linha', { selector: '#filtro-linha' }), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText('Categoria', { selector: '#filtro-categoria' }), { target: { value: 'bainhas' } });
      expect(nomesNaTela()).toEqual(['Bainha Teste']);
    });

    it('com filtro, não deixa reordenar e explica', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'coleira' } });
      expect(screen.getByText('Para reordenar, limpe a busca e os filtros.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Subir Coleira Teste' })).toBeDisabled();
    });
  });

  it('o botão "Ativo" liga e desliga o produto no rascunho', async () => {
    const { central } = await renderizarNoPainel(<ListaDeProdutos />);
    const botao = screen.getByRole('switch', { name: 'Ativo: Bainha Teste' });
    expect(botao).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(botao);
    expect(screen.getByRole('switch', { name: 'Ativo: Bainha Teste' })).toHaveAttribute('aria-checked', 'false');
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'bainha-teste')?.ativo).toBe(false);
    expect(central.obter().alteracoes).toBe(1);
    fireEvent.click(screen.getByRole('switch', { name: 'Ativo: Bainha Teste' }));
    expect(central.obter().alteracoes).toBe(0);
  });

  describe('ordem', () => {
    it('"Descer" e "Subir" trocam a posição com o vizinho, e as pontas ficam desabilitadas', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await servidorComColeiras() });
      const coleiras = () => nomesNaTela().filter((n) => n?.startsWith('Coleira'));
      expect(coleiras()).toEqual(['Coleira Alfa', 'Coleira Beta', 'Coleira Gama']);
      expect(screen.getByRole('button', { name: 'Subir Coleira Alfa' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Descer Coleira Gama' })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: 'Descer Coleira Alfa' }));
      expect(coleiras()).toEqual(['Coleira Beta', 'Coleira Alfa', 'Coleira Gama']);
      expect(central.obter().alteracoes).toBe(2);
      fireEvent.click(screen.getByRole('button', { name: 'Subir Coleira Alfa' }));
      expect(coleiras()).toEqual(['Coleira Alfa', 'Coleira Beta', 'Coleira Gama']);
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  it('"Duplicar" cria uma cópia inativa e abre o editor dela', async () => {
    const { central } = await renderizarNoPainel(<ListaDeProdutos />);
    fireEvent.click(within(screen.getByRole('link', { name: 'Bainha Teste' }).closest('li')!).getByRole('button', { name: 'Duplicar' }));
    expect(empurrar).toHaveBeenCalledWith('/admin/produto?id=bainha-teste-copia');
    const copia = central.obter().conteudo?.produtos.find((p) => p.id === 'bainha-teste-copia');
    expect(copia).toMatchObject({ nome: 'Bainha Teste (cópia)', ativo: false, categoria: 'bainhas' });
  });

  describe('excluir', () => {
    const excluir = (nome: string) => fireEvent.click(within(screen.getByRole('link', { name: nome }).closest('li')!).getByRole('button', { name: 'Excluir' }));

    it('pede confirmação, mostra as fotos que saem junto e só então tira o produto', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Bainha Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Excluir "Bainha Teste"?' });
      expect(within(dialogo).getByText('Esta foto será apagada junto:')).toBeInTheDocument();
      expect(within(dialogo).getByRole('img', { name: 'Foto bainha-teste-22222222.jpg' })).toBeInTheDocument();
      expect(central.obter().alteracoes).toBe(0);
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir produto' }));
      expect(central.obter().conteudo?.produtos.map((p) => p.id)).not.toContain('bainha-teste');
      expect(central.obter().alteracoes).toBe(2);
      expect(screen.queryByRole('link', { name: 'Bainha Teste' })).toBeNull();
    });

    it('cancelar não exclui', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Bainha Teste');
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir "Bainha Teste"?' })).getByRole('button', { name: 'Cancelar' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(screen.getByRole('link', { name: 'Bainha Teste' })).toBeInTheDocument();
    });

    it('o produto em destaque da página inicial não pode ser excluído: o diálogo explica e leva às configurações', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Cinto Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Não dá para excluir este produto' });
      expect(within(dialogo).getByText(/produto em destaque da página inicial/)).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: /Excluir "Cinto Teste"/ })).toBeNull();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Ir para as configurações' }));
      expect(empurrar).toHaveBeenCalledWith('/admin/configuracoes');
      expect(central.obter().alteracoes).toBe(0);
    });

    it('uma foto que outro produto ainda usa não é apagada, e o diálogo diz', async () => {
      const c = conteudoExemplo();
      c.produtos[1].fotos.push({ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Compartilhada', pontos: [] });
      const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await criarServidorDeTeste(arquivosDeConteudo(c)) });
      excluir('Coleira Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Excluir "Coleira Teste"?' });
      expect(within(dialogo).getByText('1 foto continua no catálogo, porque outra parte dele a usa.')).toBeInTheDocument();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir produto' }));
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  describe('novo produto', () => {
    it('só cria com nome, linha e categoria (a categoria depende da linha) e abre o editor', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
      const dialogo = screen.getByRole('dialog', { name: 'Novo produto' });
      expect(within(dialogo).getByLabelText('Categoria')).toBeDisabled();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar produto' }));
      expect(within(dialogo).getByRole('alert')).toHaveTextContent('Preencha o nome e escolha a linha e a categoria.');
      expect(empurrar).not.toHaveBeenCalled();

      fireEvent.change(within(dialogo).getByLabelText('Nome do produto'), { target: { value: 'Guia Reforçada' } });
      fireEvent.change(within(dialogo).getByLabelText('Linha'), { target: { value: 'pet' } });
      expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).toContain('Coleiras');
      expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).not.toContain('Bainhas para Facão');
      fireEvent.change(within(dialogo).getByLabelText('Categoria'), { target: { value: 'coleiras' } });
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar produto' }));

      expect(empurrar).toHaveBeenCalledWith('/admin/produto?id=guia-reforcada');
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'guia-reforcada')).toMatchObject({ nome: 'Guia Reforçada', linha: 'pet', categoria: 'coleiras', ordem: 20, ativo: true });
      expect(central.obter().alteracoes).toBe(1);
    });

    it('a linha "em breve", sem categorias, não aparece para escolher', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
      const opcoes = within(screen.getByRole('dialog', { name: 'Novo produto' }).querySelector('#novo-linha') as HTMLElement).getAllByRole('option').map((o) => o.textContent);
      expect(opcoes).toEqual(['Escolha a linha', 'Linha Profissional', 'Linha Pet']);
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/listas.test.ts src/lib/painel/produtos.test.ts src/componentes/painel/FotoDoPainel.test.tsx src/componentes/painel/ListaDeProdutos.test.tsx`
Expected: FAIL nos quatro arquivos, com `Failed to resolve import "./FotoDoPainel"`, `Failed to resolve import "./ListaDeProdutos"`, `Cannot find module './listas'` e `Cannot find module './produtos'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/listas.ts`:
```ts
/** Troca um item com o vizinho de cima (`-1`) ou de baixo (`+1`). Na ponta, devolve a lista como está. Nunca altera a original. */
export function trocar<T>(itens: readonly T[], indice: number, direcao: -1 | 1): T[] {
  const destino = indice + direcao;
  if (indice < 0 || indice >= itens.length || destino < 0 || destino >= itens.length) return [...itens];
  const copia = [...itens];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

/** A lista sem o item da posição dada. */
export function semItem<T>(itens: readonly T[], indice: number): T[] {
  return itens.filter((_, i) => i !== indice);
}

/** A lista com o item da posição dada trocado. */
export function comItem<T>(itens: readonly T[], indice: number, novo: T): T[] {
  return itens.map((item, i) => (i === indice ? novo : item));
}
```

`src/lib/painel/produtos.ts`:
```ts
import { normalizar } from '../busca/normalizar';
import type { Categoria, Conteudo, Linha, Produto } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';
import { fotosEmUso } from './rascunho';

const PASSO_DA_ORDEM = 10;

/** A próxima `ordem` de uma categoria: de 10 em 10, depois do último produto (inclusive os inativos). */
function proximaOrdem(conteudo: Conteudo, categoria: string): number {
  const ordens = conteudo.produtos.filter((p) => p.categoria === categoria).map((p) => p.ordem);
  return ordens.length === 0 ? PASSO_DA_ORDEM : Math.max(...ordens) + PASSO_DA_ORDEM;
}

/** O id nasce do nome ("Guia Reforçada" → `guia-reforcada`), ganha sufixo se já existe e não muda mais (spec §6.2 e §9.3). */
export function idParaProduto(nome: string, conteudo: Conteudo): string {
  return slugUnico(slugify(nome) || 'produto', conteudo.produtos.map((p) => p.id));
}

/** Um produto novo, vazio e válido só a partir das fotos, da descrição e do que a pessoa preencher no editor. */
export function novoProduto(conteudo: Conteudo, { nome, linha, categoria }: { nome: string; linha: string; categoria: string }): Produto {
  return {
    id: idParaProduto(nome, conteudo),
    nome: nome.trim(),
    linha,
    categoria,
    ordem: proximaOrdem(conteudo, categoria),
    ativo: true,
    ref: null,
    resumo: '',
    descricao: '',
    ficha: [],
    fotos: [],
    grade: { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: [],
  };
}

/**
 * Uma cópia para o produto parecido: nome "(cópia)", id novo e **inativa**, para não aparecer no site nem no PDF (com as
 * mesmas referências) antes de a pessoa revisar. As fotos são as mesmas (as órfãs só saem quando nenhum produto as cita).
 */
export function duplicarProduto(conteudo: Conteudo, original: Produto): Produto {
  const nome = `${original.nome} (cópia)`;
  return { ...JSON.parse(JSON.stringify(original)), id: idParaProduto(nome, conteudo), nome, ordem: proximaOrdem(conteudo, original.categoria), ativo: false };
}

/** Os produtos de uma categoria na ordem do catálogo (a mesma do site: `ordem`, depois o nome). */
export function produtosDaCategoria(conteudo: Conteudo, categoria: string): Produto[] {
  return conteudo.produtos.filter((p) => p.categoria === categoria).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Sobe (`-1`) ou desce (`+1`) um produto dentro da categoria: troca a `ordem` com a do vizinho (só dois arquivos mudam).
 * Se os dois têm a mesma `ordem`, renumera a categoria de 10 em 10 antes. Devolve os produtos que mudaram; vazio no fim da fila.
 */
export function moverProduto(conteudo: Conteudo, id: string, direcao: -1 | 1): Produto[] {
  const alvo = conteudo.produtos.find((p) => p.id === id);
  if (!alvo) return [];
  const fila = produtosDaCategoria(conteudo, alvo.categoria);
  const posicao = fila.findIndex((p) => p.id === id);
  const vizinho = fila[posicao + direcao];
  if (!vizinho) return [];
  if (alvo.ordem === vizinho.ordem) {
    const trocada = [...fila];
    [trocada[posicao], trocada[posicao + direcao]] = [trocada[posicao + direcao], trocada[posicao]];
    return trocada.map((p, i) => ({ ...p, ordem: (i + 1) * PASSO_DA_ORDEM })).filter((p) => p.ordem !== fila.find((f) => f.id === p.id)!.ordem);
  }
  return [
    { ...alvo, ordem: vizinho.ordem },
    { ...vizinho, ordem: alvo.ordem },
  ];
}

export type FiltroDeProdutos = { busca: string; linha: string; categoria: string };
export type GrupoDeProdutos = { linha: Linha; categoria: Categoria; produtos: Produto[] };

/** Os produtos da lista do painel (inativos incluídos), por linha e categoria. A busca ignora acentos e maiúsculas e olha nome, REF geral, REF das variações e a ficha. */
export function agruparProdutos(conteudo: Conteudo, filtro: FiltroDeProdutos): GrupoDeProdutos[] {
  const termos = normalizar(filtro.busca).split(' ').filter(Boolean);
  const casa = (p: Produto) => {
    if (termos.length === 0) return true;
    const refs = [p.ref, ...(p.grade.principal?.valores ?? []).map((v) => v.ref)].filter(Boolean).join(' ');
    const texto = normalizar([p.nome, refs, ...p.ficha.map((f) => f.valor)].join(' '));
    return termos.every((t) => texto.includes(t));
  };
  const grupos: GrupoDeProdutos[] = [];
  for (const linha of [...conteudo.linhas].sort((a, b) => a.ordem - b.ordem)) {
    if (filtro.linha && filtro.linha !== linha.id) continue;
    for (const categoria of conteudo.categorias.filter((c) => c.linha === linha.id).sort((a, b) => a.ordem - b.ordem)) {
      if (filtro.categoria && filtro.categoria !== categoria.id) continue;
      const produtos = produtosDaCategoria(conteudo, categoria.id).filter(casa);
      if (produtos.length > 0 || (termos.length === 0 && !filtro.categoria && !filtro.linha)) grupos.push({ linha, categoria, produtos });
    }
  }
  return grupos;
}

export type EfeitoDaExclusao = {
  /** O produto não pode ser excluído enquanto for o destaque da página inicial. */
  bloqueio: 'destaque' | null;
  /** Fotos que só este produto usa: saem junto. */
  fotosQueSaem: string[];
  /** Fotos dele que outro produto ou a abertura de uma linha ainda usa: ficam. */
  fotosQueFicam: string[];
};

/** O que excluir um produto causa (spec §9.3), para o diálogo de confirmação. */
export function efeitoDaExclusao(conteudo: Conteudo, id: string): EfeitoDaExclusao {
  const produto = conteudo.produtos.find((p) => p.id === id);
  if (!produto) return { bloqueio: null, fotosQueSaem: [], fotosQueFicam: [] };
  const restante = { ...conteudo, produtos: conteudo.produtos.filter((p) => p.id !== id) };
  const emUso = fotosEmUso(restante);
  const suas = [...new Set(produto.fotos.map((f) => f.arquivo))];
  return {
    bloqueio: conteudo.config.catalogo.destaqueInicio === id ? 'destaque' : null,
    fotosQueSaem: suas.filter((a) => !emUso.has(a)),
    fotosQueFicam: suas.filter((a) => emUso.has(a)),
  };
}
```

`src/componentes/painel/useUrlDaFoto.ts`:
```ts
'use client';

import { useEffect, useState } from 'react';
import { urlWebp, type Largura } from '@/lib/imagens/variantes';
import { usePainel } from './ProvedorDoPainel';

/**
 * O endereço para mostrar uma foto no painel (spec §9.4): foto nova, ainda só no rascunho, vem dos bytes guardados (e o
 * endereço é liberado ao sair); foto publicada vem de `/img/`. `null` nos instantes até o endereço dos bytes existir.
 */
export function useUrlDaFoto(arquivo: string, largura: Largura = 400): string | null {
  const bytes = usePainel().rascunho?.fotos[arquivo];
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!bytes) {
      setUrl(null);
      return;
    }
    const criada = URL.createObjectURL(bytes);
    setUrl(criada);
    return () => URL.revokeObjectURL(criada);
  }, [bytes]);
  return bytes ? url : urlWebp(arquivo, largura);
}
```

`src/componentes/painel/FotoDoPainel.tsx`:
```tsx
'use client';

import { useEffect, useState } from 'react';
import { useUrlDaFoto } from './useUrlDaFoto';

type Props = { arquivo: string; alt: string; className?: string };

/**
 * Uma foto do catálogo no painel, recortada no quadrado. Foto nova vem dos bytes do rascunho; foto publicada vem de
 * `/img/` (spec §9.4). Uma foto publicada cujo build ainda não terminou não tem arquivo em `/img/`: aparece como "processando".
 */
export function FotoDoPainel({ arquivo, alt, className = '' }: Props) {
  const src = useUrlDaFoto(arquivo);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [arquivo]);

  return (
    <div className={`relative aspect-square overflow-hidden bg-fundo-foto ${className}`}>
      {falhou ? (
        <span role="img" aria-label={`${alt} (processando)`} data-estado="processando" className="absolute inset-0 grid place-items-center p-1 text-center font-mono text-[10px] uppercase text-cinza">
          Processando
        </span>
      ) : (
        src && <img src={src} alt={alt} onError={() => setFalhou(true)} className="absolute inset-0 size-full object-cover mix-blend-multiply" />
      )}
    </div>
  );
}
```

`src/componentes/painel/DialogoNovoProduto.tsx`:
```tsx
'use client';

import { useMemo, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Conteudo } from '@/lib/conteudo/esquemas';
import { CAMPO, ERRO, ROTULO } from './classes';

export type DadosDoNovoProduto = { nome: string; linha: string; categoria: string };

type Props = { aberto: boolean; conteudo: Conteudo; aoCriar: (dados: DadosDoNovoProduto) => void; aoFechar: () => void };

/** "Novo produto" (spec §9.3): o nome, a linha e a categoria; o resto a pessoa preenche no editor. O id nasce do nome e não muda. */
export function DialogoNovoProduto({ aberto, conteudo, aoCriar, aoFechar }: Props) {
  const linhas = useMemo(() => conteudo.linhas.filter((l) => conteudo.categorias.some((c) => c.linha === l.id)), [conteudo]);
  const [nome, setNome] = useState('');
  const [linha, setLinha] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tentou, setTentou] = useState(false);
  const categorias = conteudo.categorias.filter((c) => c.linha === linha);
  const faltando = nome.trim() === '' || linha === '' || categoria === '';

  function criar() {
    setTentou(true);
    if (faltando) return;
    aoCriar({ nome: nome.trim(), linha, categoria });
    setNome('');
    setLinha('');
    setCategoria('');
    setTentou(false);
  }

  return (
    <DialogoConfirmacao aberto={aberto} titulo="Novo produto" confirmar="Criar produto" aoConfirmar={criar} aoFechar={aoFechar}>
      <div>
        <label htmlFor="novo-nome" className={ROTULO}>
          Nome do produto
        </label>
        <input id="novo-nome" value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={tentou && nome.trim() === '' ? true : undefined} className={CAMPO} />
      </div>
      <div>
        <label htmlFor="novo-linha" className={ROTULO}>
          Linha
        </label>
        <select
          id="novo-linha"
          value={linha}
          onChange={(e) => {
            setLinha(e.target.value);
            setCategoria('');
          }}
          aria-invalid={tentou && linha === '' ? true : undefined}
          className={CAMPO}
        >
          <option value="">Escolha a linha</option>
          {linhas.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="novo-categoria" className={ROTULO}>
          Categoria
        </label>
        <select
          id="novo-categoria"
          value={categoria}
          disabled={linha === ''}
          onChange={(e) => setCategoria(e.target.value)}
          aria-invalid={tentou && categoria === '' ? true : undefined}
          className={CAMPO}
        >
          <option value="">{linha === '' ? 'Escolha a linha antes' : 'Escolha a categoria'}</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>
      {tentou && faltando && (
        <p role="alert" className={ERRO}>
          Preencha o nome e escolha a linha e a categoria.
        </p>
      )}
    </DialogoConfirmacao>
  );
}
```

`src/componentes/painel/ListaDeProdutos.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Produto } from '@/lib/conteudo/esquemas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { agruparProdutos, duplicarProduto, efeitoDaExclusao, moverProduto, novoProduto } from '@/lib/painel/produtos';
import { definirProduto, excluirProduto } from '@/lib/painel/rascunho';
import { plural } from '@/lib/texto/plural';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
import { DialogoNovoProduto, type DadosDoNovoProduto } from './DialogoNovoProduto';
import { FotoDoPainel } from './FotoDoPainel';
import { useCentral, usePainel } from './ProvedorDoPainel';

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

/** A tela "Produtos" (spec §9.3): busca e filtros, ativar, ordenar, duplicar, excluir e criar. */
export function ListaDeProdutos() {
  const { base, conteudo, rascunho } = usePainel();
  const central = useCentral();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [linha, setLinha] = useState('');
  const [categoria, setCategoria] = useState('');
  const [novoAberto, setNovoAberto] = useState(false);
  const [excluindo, setExcluindo] = useState<Produto | null>(null);

  const grupos = useMemo(() => (conteudo ? agruparProdutos(conteudo, { busca, linha, categoria }) : []), [conteudo, busca, linha, categoria]);
  if (!conteudo || !central) return null;

  const alterados = new Set(Object.keys(rascunho?.produtos ?? {}));
  const publicados = new Set((base?.conteudo.produtos ?? []).map((p) => p.id));
  const total = conteudo.produtos.length;
  const filtrando = busca.trim() !== '' || linha !== '' || categoria !== '';
  const categoriasDoFiltro = conteudo.categorias.filter((c) => !linha || c.linha === linha);
  const efeito = excluindo ? efeitoDaExclusao(conteudo, excluindo.id) : null;

  const alterar = (produto: Produto) => central.editar((r, base) => definirProduto(r, base, produto));

  function mover(id: string, direcao: -1 | 1) {
    const mudados = moverProduto(conteudo!, id, direcao);
    if (mudados.length > 0) central!.editar((r, base) => mudados.reduce((atual, p) => definirProduto(atual, base, p), r));
  }

  function duplicar(produto: Produto) {
    const copia = duplicarProduto(conteudo!, produto);
    alterar(copia);
    router.push(`/admin/produto?id=${encodeURIComponent(copia.id)}`);
  }

  function criar(dados: DadosDoNovoProduto) {
    const produto = novoProduto(conteudo!, dados);
    alterar(produto);
    setNovoAberto(false);
    router.push(`/admin/produto?id=${encodeURIComponent(produto.id)}`);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="texto-secao text-3xl text-marinho">Produtos</h1>
        <p className="font-mono text-xs uppercase text-cinza">
          {total} {plural(total, 'produto', 'produtos')}
        </p>
        <button type="button" onClick={() => setNovoAberto(true)} className={BOTAO_PRIMARIO}>
          Novo produto
        </button>
      </div>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="busca-produtos" className={ROTULO}>
            Buscar por nome, REF ou ficha
          </label>
          <input id="busca-produtos" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} className={CAMPO} />
        </div>
        <div>
          <label htmlFor="filtro-linha" className={ROTULO}>
            Linha
          </label>
          <select
            id="filtro-linha"
            value={linha}
            onChange={(e) => {
              setLinha(e.target.value);
              setCategoria('');
            }}
            className={CAMPO}
          >
            <option value="">Todas</option>
            {conteudo.linhas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filtro-categoria" className={ROTULO}>
            Categoria
          </label>
          <select id="filtro-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} className={CAMPO}>
            <option value="">Todas</option>
            {categoriasDoFiltro.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      </form>

      {filtrando && <p className="mt-3 font-mono text-xs uppercase text-cinza">Para reordenar, limpe a busca e os filtros.</p>}
      {grupos.length === 0 && (
        <p role="status" className="mt-8 text-center text-cinza">
          Nenhum produto encontrado.
        </p>
      )}

      <div className="mt-4 grid gap-6">
        {grupos.map((grupo) => (
          <section key={grupo.categoria.id} aria-labelledby={`grupo-${grupo.categoria.id}`} className={CARTAO}>
            <h2 id={`grupo-${grupo.categoria.id}`} className="texto-secao text-lg text-marinho">
              {grupo.linha.nome} <span className="font-mono text-xs font-normal normal-case text-cinza">· {grupo.categoria.nome}</span>
            </h2>
            {grupo.produtos.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhum produto nesta categoria.</p>}
            <ul className="mt-2">
              {grupo.produtos.map((produto, i) => {
                const novo = !publicados.has(produto.id);
                return (
                  <li key={produto.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t border-borda py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
                    {produto.fotos[0] ? <FotoDoPainel arquivo={produto.fotos[0].arquivo} alt={produto.fotos[0].alt} className="size-14" /> : <span className="grid size-14 place-items-center bg-fundo-foto font-mono text-[10px] uppercase text-cinza">Sem foto</span>}
                    <div className="min-w-0">
                      <Link href={`/admin/produto?id=${encodeURIComponent(produto.id)}`} className="font-bold text-marinho [overflow-wrap:anywhere] hover:underline">
                        {produto.nome || produto.id}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase text-cinza">
                        {faixaReferencias(produto) ?? 'Sem REF'}
                        {!produto.ativo && <span className={`${SELO} text-cinza`}>Inativo</span>}
                        {novo && <span className={`${SELO} text-marinho`}>Novo</span>}
                        {!novo && alterados.has(produto.id) && <span className={`${SELO} text-marinho`}>Alterado</span>}
                        {produto.revisar.length > 0 && (
                          <span className={`${SELO} text-caramelo-acao`} title={`A revisar: ${produto.revisar.join(', ')}`}>
                            A revisar
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={produto.ativo}
                        aria-label={`Ativo: ${produto.nome || produto.id}`}
                        onClick={() => alterar({ ...produto, ativo: !produto.ativo })}
                        className="flex min-h-11 items-center gap-2 border border-borda bg-white px-3 font-mono text-[11px] uppercase text-marinho hover:border-marinho"
                      >
                        <span aria-hidden="true" className={`block h-4 w-8 border-2 border-marinho p-px ${produto.ativo ? 'bg-marinho' : 'bg-white'}`}>
                          <span className={`block size-2.5 ${produto.ativo ? 'ml-4 bg-white' : 'bg-marinho'}`} />
                        </span>
                        {produto.ativo ? 'Ativo' : 'Inativo'}
                      </button>
                      <button type="button" aria-label={`Subir ${produto.nome || produto.id}`} disabled={filtrando || i === 0} onClick={() => mover(produto.id, -1)} className={BOTAO_ICONE}>
                        <span aria-hidden="true">↑</span>
                      </button>
                      <button type="button" aria-label={`Descer ${produto.nome || produto.id}`} disabled={filtrando || i === grupo.produtos.length - 1} onClick={() => mover(produto.id, 1)} className={BOTAO_ICONE}>
                        <span aria-hidden="true">↓</span>
                      </button>
                      <button type="button" onClick={() => duplicar(produto)} className={BOTAO_SECUNDARIO}>
                        Duplicar
                      </button>
                      <button type="button" onClick={() => setExcluindo(produto)} className={BOTAO_PERIGO}>
                        Excluir
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <DialogoNovoProduto aberto={novoAberto} conteudo={conteudo} aoCriar={criar} aoFechar={() => setNovoAberto(false)} />

      <DialogoConfirmacao
        aberto={excluindo !== null && efeito?.bloqueio === null}
        titulo={excluindo ? `Excluir "${excluindo.nome || excluindo.id}"?` : 'Excluir produto'}
        confirmar="Excluir produto"
        aoConfirmar={() => {
          if (excluindo) central.editar((r, base) => excluirProduto(r, base, excluindo.id));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>O produto sai do site e dos PDFs na próxima publicação. Até lá, você pode descartar o rascunho para desfazer.</p>
        {efeito && efeito.fotosQueSaem.length > 0 && (
          <>
            <p>
              {plural(efeito.fotosQueSaem.length, 'Esta foto será apagada', 'Estas fotos serão apagadas')} junto:
            </p>
            <ul className="flex flex-wrap gap-2">
              {efeito.fotosQueSaem.map((arquivo) => (
                <li key={arquivo}>
                  <FotoDoPainel arquivo={arquivo} alt={`Foto ${arquivo}`} className="size-16" />
                </li>
              ))}
            </ul>
          </>
        )}
        {efeito && efeito.fotosQueFicam.length > 0 && (
          <p>
            {efeito.fotosQueFicam.length} {plural(efeito.fotosQueFicam.length, 'foto continua', 'fotos continuam')} no catálogo, porque outra parte dele a usa.
          </p>
        )}
      </DialogoConfirmacao>

      <DialogoConfirmacao
        aberto={excluindo !== null && efeito?.bloqueio === 'destaque'}
        titulo="Não dá para excluir este produto"
        confirmar="Ir para as configurações"
        aoConfirmar={() => {
          setExcluindo(null);
          router.push('/admin/configuracoes');
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Ele é o produto em destaque da página inicial. Escolha outro destaque em Configurações antes de excluí-lo.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/app/admin/(painel)/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { ListaDeProdutos } from '@/componentes/painel/ListaDeProdutos';

export const metadata: Metadata = { title: 'Produtos' };

export default function PaginaDeProdutos() {
  return <ListaDeProdutos />;
}
```

`vitest.setup.ts` (o que muda):
```diff
--- a/vitest.setup.ts
+++ b/vitest.setup.ts
@@ -63,3 +63,10 @@
 }
 
 afterEach(() => cleanup());
+
+// O jsdom não implementa URL.createObjectURL (o painel mostra as fotos novas, ainda não publicadas, por ele).
+if (typeof URL.createObjectURL !== 'function') {
+  let contador = 0;
+  URL.createObjectURL = () => `blob:teste-${(contador += 1)}`;
+  URL.revokeObjectURL = () => {};
+}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 934 testes passando em 120 arquivos (897 + 37 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel src/lib/painel vitest.setup.ts
git commit -m "feat: lista de produtos do painel (busca, ordem, duplicar, excluir e novo produto)"
```

---

### Task 11: O editor de produto: dados básicos, ficha técnica, PDF e revisão

**Files:**
- Create: `src/componentes/painel/Contador.tsx`
- Create: `src/componentes/painel/useChavesEstaveis.ts`
- Create: `src/componentes/painel/SecaoBasico.tsx`
- Create: `src/componentes/painel/SecaoFicha.tsx`
- Create: `src/componentes/painel/SecaoPdfERevisao.tsx`
- Create: `src/componentes/painel/EditorDeProduto.tsx` (esta é a primeira versão; as Tarefas 12, 14 e 15 a completam)
- Test: `src/componentes/painel/EditorDeProduto.test.tsx`
- Create: `src/app/admin/(painel)/produto/page.tsx`

**Interfaces:**
- Consumes: `definirProduto`, `produtoAtual` (Tarefa 4), `trocar`, `semItem`, `comItem` (Tarefa 10), `LIMITES_PDF`, `AJUDA_PAGINA_INTEIRA`, `avisosDePdf` (Tarefa 6).
- Produces: `EditorDeProduto()` (lê `?id=` da URL), `PropsDaSecao = { produto, conteudo, alterar }`, `SecaoBasico`, `SecaoFicha`, `SecaoPdf`, `SecaoRevisao`, `Contador`, `useChavesEstaveis(tamanho)`.

**Regras:**
- **Cada alteração vai para o rascunho na hora** (sem botão "salvar"). `alterar(mudar)` aplica a mudança ao produto **como ele está agora** no rascunho, não ao que a tela mostrava: duas edições seguidas no mesmo instante não se perdem. Voltar ao valor publicado tira o produto das alterações.
- **Produto que não existe** (excluído, ou o endereço errado): "Produto não encontrado" e o link "Voltar para os produtos".
- **Básico (spec §9.3):** nome (contador `n/86` e o aviso de PDF acima disso, sem impedir), linha e categoria (mudar a linha leva a categoria para a primeira da linha nova; só aparecem as categorias dela; linha "em breve" sem categoria não é oferecida), REF geral (vazia vira `null`; com número, texto), resumo (**para em 180 caracteres** e conta), descrição (aceita parágrafos separados por linha em branco) e "Ativo". O `id` aparece como "Id: … (não muda)".
- **Ficha técnica:** itens de rótulo e valor; adicionar, editar, remover, **↑ ↓ com o foco acompanhando o item** (`useChavesEstaveis`: chaves estáveis de React; com o índice como chave, o foco ficaria parado enquanto o item muda de lugar); os botões das pontas ficam desabilitados; valor acima de 59 caracteres avisa (Tarefa 6); sem itens, a tela sugere um exemplo.
- **PDF:** "Página inteira no PDF" liga e desliga, com a ajuda `AJUDA_PAGINA_INTEIRA` e o que o PDF faz hoje com este produto, e a lista do que pode estourar a página (os avisos de `avisosDePdf`, só avisos).
- **Revisão:** os marcadores de `revisar` (`cores`, `medidas`, `referencia`, `grade`, `ficha`, `fotos`) marcam e desmarcam, sempre na ordem de sempre (a importação os marcou nos produtos que precisam de conferência).
- Cada seção tem `id="campo-<nome>"` (`campo-nome`, `campo-fotos`, `campo-grade`…): é para onde os problemas da publicação apontam.
- **Este editor nasce sem as seções de fotos e de grade** (vêm nas Tarefas 12 e 14) e sem a pré-visualização (Tarefa 15): por isso a `EditorDeProduto.tsx` desta tarefa é uma versão menor, e o plano mostra o que muda nas seguintes.
- A página usa `useSearchParams`, que só funciona dentro do `Suspense` do molde (Tarefa 9).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/EditorDeProduto.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const produtoAtual = (central: Awaited<ReturnType<typeof renderizarNoPainel>>['central'], id = 'coleira-teste') => central.obter().conteudo!.produtos.find((p) => p.id === id)!;
const escrever = (rotulo: string | RegExp, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe('EditorDeProduto', () => {
  it('mostra o produto, o id que não muda e as seções', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    expect(screen.getByRole('heading', { level: 1, name: 'Coleira Teste' })).toBeInTheDocument();
    expect(screen.getByText(/Id: coleira-teste \(não muda\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Produtos' })).toHaveAttribute('href', '/admin');
    for (const nome of ['Básico', 'Ficha técnica', 'PDF', 'Revisão']) expect(screen.getByRole('heading', { level: 2, name: nome })).toBeInTheDocument();
  });

  it('produto que não existe: mensagem e volta para a lista', async () => {
    busca = 'id=nao-existe';
    await renderizarNoPainel(<EditorDeProduto />);
    expect(screen.getByRole('heading', { name: 'Produto não encontrado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para os produtos' })).toHaveAttribute('href', '/admin');
    busca = '';
  });

  describe('básico', () => {
    it('o nome vai para o rascunho na hora, e o título e o contador acompanham', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'Coleira Dupla de Polipropileno');
      expect(produtoAtual(central).nome).toBe('Coleira Dupla de Polipropileno');
      expect(screen.getByRole('heading', { level: 1, name: 'Coleira Dupla de Polipropileno' })).toBeInTheDocument();
      expect(screen.getByText('30/86')).toBeInTheDocument();
      expect(central.obter().alteracoes).toBe(1);
    });

    it('nome acima de 86 caracteres avisa que o PDF pode estourar a página, sem impedir', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'a'.repeat(87));
      expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
      expect(produtoAtual(central).nome).toHaveLength(87);
    });

    it('o resumo para em 180 caracteres e conta', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByLabelText(/^Resumo/)).toHaveAttribute('maxLength', '180');
      escrever(/^Resumo/, 'a'.repeat(120));
      expect(screen.getByText('120/180')).toBeInTheDocument();
    });

    it('mudar a linha leva a categoria para a primeira da linha nova, e as categorias oferecidas são só as dela', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Linha', 'profissional');
      expect(produtoAtual(central)).toMatchObject({ linha: 'profissional', categoria: 'cintos-carpinteiro' });
      expect(within(screen.getByLabelText('Categoria')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Cintos para Carpinteiro', 'Bainhas para Facão']);
      escrever('Categoria', 'bainhas');
      expect(produtoAtual(central).categoria).toBe('bainhas');
    });

    it('a linha "em breve", sem categorias, não é oferecida', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(within(screen.getByLabelText('Linha')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Linha Profissional', 'Linha Pet']);
    });

    it('REF geral vazia vira null; com número, vira texto', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever(/^REF geral/, '1999');
      expect(produtoAtual(central).ref).toBe('1999');
      escrever(/^REF geral/, '   ');
      expect(produtoAtual(central).ref).toBeNull();
    });

    it('ativo liga e desliga; a descrição aceita parágrafos', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      fireEvent.click(screen.getByLabelText(/Produto ativo/));
      expect(produtoAtual(central).ativo).toBe(false);
      escrever(/^Descrição/, 'Primeiro parágrafo.\n\nSegundo parágrafo.');
      expect(produtoAtual(central).descricao).toBe('Primeiro parágrafo.\n\nSegundo parágrafo.');
    });

    it('duas edições seguidas, no mesmo instante, não se perdem', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      act(() => {
        fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Novo nome' } });
        fireEvent.change(screen.getByLabelText(/^Resumo/), { target: { value: 'Novo resumo' } });
      });
      expect(produtoAtual(central)).toMatchObject({ nome: 'Novo nome', resumo: 'Novo resumo' });
    });

    it('voltar ao valor publicado tira o produto das alterações', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'Outro');
      expect(central.obter().alteracoes).toBe(1);
      escrever('Nome', 'Coleira Teste');
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  describe('ficha técnica', () => {
    it('mostra os itens do produto, com rótulo e valor', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByLabelText('Rótulo do item 1')).toHaveValue('Material');
      expect(screen.getByLabelText('Valor do item 3')).toHaveValue('Natural');
    });

    it('adiciona um item, edita e remove', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar item' }));
      expect(produtoAtual(central).ficha).toHaveLength(4);
      escrever('Rótulo do item 4', 'Largura');
      escrever('Valor do item 4', '25 mm');
      expect(produtoAtual(central).ficha[3]).toEqual({ rotulo: 'Largura', valor: '25 mm' });
      fireEvent.click(screen.getByRole('button', { name: 'Remover o item 1 da ficha' }));
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Largura']);
      expect(screen.getAllByLabelText(/^Rótulo do item/)).toHaveLength(3);
    });

    it('sobe e desce itens, e o foco acompanha o item (não fica no lugar)', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      const descer = screen.getByRole('button', { name: 'Descer o item 1 da ficha' });
      descer.focus();
      fireEvent.click(descer);
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Material', 'Cor']);
      expect(document.activeElement).toBe(descer);
      expect(descer).toHaveAccessibleName('Descer o item 2 da ficha');
      expect(screen.getByLabelText('Rótulo do item 2')).toHaveValue('Material');
      fireEvent.click(screen.getByRole('button', { name: 'Subir o item 3 da ficha' }));
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Material']);
    });

    it('as pontas não se movem', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByRole('button', { name: 'Subir o item 1 da ficha' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Descer o item 3 da ficha' })).toBeDisabled();
    });

    it('valor de ficha acima do limite da meia página avisa', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      escrever('Valor do item 1', 'x'.repeat(60));
      expect(screen.getByText('60/59 · acima de 59 o PDF pode estourar a página')).toBeInTheDocument();
    });

    it('sem itens, sugere um exemplo', async () => {
      busca = 'id=cinto-teste';
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      for (let i = 3; i >= 1; i -= 1) fireEvent.click(screen.getByRole('button', { name: `Remover o item ${i} da ficha` }));
      expect(produtoAtual(central, 'cinto-teste').ficha).toEqual([]);
      expect(screen.getByText(/Nenhum item ainda/)).toBeInTheDocument();
    });
  });

  describe('PDF', () => {
    it('"Página inteira no PDF" liga e desliga, com o texto de ajuda e o que o PDF faz hoje', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByText(/mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica/)).toBeInTheDocument();
      expect(screen.getByText('Neste produto, o PDF usa meia página.')).toBeInTheDocument();
      fireEvent.click(screen.getByLabelText('Página inteira no PDF'));
      expect(produtoAtual(central).pdfPaginaInteira).toBe(true);
      expect(screen.getByText('Neste produto, o PDF usa a página inteira.')).toBeInTheDocument();
    });

    it('lista o que pode estourar a página', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'a'.repeat(100));
      const lista = screen.getAllByRole('status').find((el) => el.tagName === 'UL')!;
      expect(within(lista).getByText('O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.')).toBeInTheDocument();
    });
  });

  describe('revisão', () => {
    it('mostra os marcadores do produto e deixa desmarcar e marcar, na ordem de sempre', async () => {
      busca = 'id=bainha-teste';
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      const revisao = within(screen.getByRole('region', { name: 'Revisão' }));
      fireEvent.click(revisao.getByLabelText('Fotos'));
      fireEvent.click(revisao.getByLabelText('Cores'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual(['cores', 'fotos']);
      fireEvent.click(revisao.getByLabelText('Cores'));
      fireEvent.click(revisao.getByLabelText('Grade'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual(['grade', 'fotos']);
      fireEvent.click(revisao.getByLabelText('Grade'));
      fireEvent.click(revisao.getByLabelText('Fotos'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual([]);
      expect(central.obter().alteracoes).toBe(0);
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/EditorDeProduto.test.tsx`
Expected: FAIL, com `Failed to resolve import "./EditorDeProduto"`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/Contador.tsx`:
```tsx
type Props = {
  id: string;
  atual: number;
  limite: number;
  /** "aviso": passar do limite só avisa (o PDF pode estourar a página). "duro": o campo já impede (`maxLength`). */
  tipo?: 'aviso' | 'duro';
};

/** O contador "12/86" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. */
export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
  const passou = tipo === 'aviso' && atual > limite;
  return (
    <p id={id} aria-live="polite" className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
      {atual}/{limite}
      {passou && ` · acima de ${limite} o PDF pode estourar a página`}
    </p>
  );
}
```

`src/componentes/painel/useChavesEstaveis.ts`:
```ts
'use client';

import { useRef, useState } from 'react';

/**
 * Chaves de React que acompanham os itens de uma lista editável quando eles sobem, descem, entram e saem. Com o índice
 * como chave, o foco ficaria no mesmo lugar enquanto o item muda de posição; com estas, ele vai junto com o item.
 */
export function useChavesEstaveis(tamanho: number) {
  const contador = useRef(0);
  const nova = () => `k${(contador.current += 1)}`;
  const [guardadas, setGuardadas] = useState<string[]>(() => Array.from({ length: tamanho }, nova));
  let chaves = guardadas;
  if (guardadas.length !== tamanho) {
    // A lista mudou por fora (um conflito resolvido, outro produto aberto): recomeça.
    chaves = Array.from({ length: tamanho }, nova);
    setGuardadas(chaves);
  }
  return {
    chaves,
    aoAdicionar: () => setGuardadas([...chaves, nova()]),
    aoRemover: (indice: number) => setGuardadas(chaves.filter((_, i) => i !== indice)),
    aoMover: (indice: number, direcao: -1 | 1) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= chaves.length) return;
      const trocadas = [...chaves];
      [trocadas[indice], trocadas[destino]] = [trocadas[destino], trocadas[indice]];
      setGuardadas(trocadas);
    },
  };
}
```

`src/componentes/painel/SecaoBasico.tsx`:
```tsx
'use client';

import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
import { CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { Contador } from './Contador';

export type PropsDaSecao = { produto: Produto; conteudo: Conteudo; alterar: (mudar: (p: Produto) => Produto) => void };

const LIMITE_DO_RESUMO = 180;

/** Seção "Básico" do editor (spec §9.3): nome, linha, categoria, REF geral, resumo, descrição e se o produto está ativo. O id não muda. */
export function SecaoBasico({ produto, conteudo, alterar }: PropsDaSecao) {
  const categorias = conteudo.categorias.filter((c) => c.linha === produto.linha);
  return (
    <section aria-labelledby="titulo-basico" className={CARTAO}>
      <h2 id="titulo-basico" className={TITULO_DE_SECAO}>
        Básico
      </h2>
      <div className="mt-3 grid gap-4">
        <div>
          <label htmlFor="campo-nome" className={ROTULO}>
            Nome
          </label>
          <input id="campo-nome" value={produto.nome} onChange={(e) => alterar((p) => ({ ...p, nome: e.target.value }))} aria-describedby="contador-nome" className={CAMPO} />
          <Contador id="contador-nome" atual={produto.nome.length} limite={LIMITES_PDF.nome} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="campo-linha" className={ROTULO}>
              Linha
            </label>
            <select
              id="campo-linha"
              value={produto.linha}
              onChange={(e) => {
                const linha = e.target.value;
                const primeira = conteudo.categorias.find((c) => c.linha === linha);
                alterar((p) => ({ ...p, linha, categoria: primeira?.id ?? p.categoria }));
              }}
              className={CAMPO}
            >
              {conteudo.linhas
                .filter((l) => l.id === produto.linha || conteudo.categorias.some((c) => c.linha === l.id))
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="campo-categoria" className={ROTULO}>
              Categoria
            </label>
            <select id="campo-categoria" value={produto.categoria} onChange={(e) => alterar((p) => ({ ...p, categoria: e.target.value }))} className={CAMPO}>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
              {!categorias.some((c) => c.id === produto.categoria) && <option value={produto.categoria}>{produto.categoria} (não existe nesta linha)</option>}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="campo-ref" className={ROTULO}>
            REF geral (quando não há REF por variação)
          </label>
          <input
            id="campo-ref"
            value={produto.ref ?? ''}
            onChange={(e) => alterar((p) => ({ ...p, ref: e.target.value.trim() === '' ? null : e.target.value }))}
            inputMode="numeric"
            className={`${CAMPO} font-mono`}
          />
        </div>

        <div>
          <label htmlFor="campo-resumo" className={ROTULO}>
            Resumo (aparece nos cartões e no PDF)
          </label>
          <textarea
            id="campo-resumo"
            rows={3}
            maxLength={LIMITE_DO_RESUMO}
            value={produto.resumo}
            onChange={(e) => alterar((p) => ({ ...p, resumo: e.target.value }))}
            aria-describedby="contador-resumo"
            className={`${CAMPO} py-2`}
          />
          <Contador id="contador-resumo" atual={produto.resumo.length} limite={LIMITE_DO_RESUMO} tipo="duro" />
        </div>

        <div>
          <label htmlFor="campo-descricao" className={ROTULO}>
            Descrição (separe os parágrafos com uma linha em branco)
          </label>
          <textarea id="campo-descricao" rows={8} value={produto.descricao} onChange={(e) => alterar((p) => ({ ...p, descricao: e.target.value }))} className={`${CAMPO} py-2`} />
        </div>

        <label htmlFor="campo-ativo" className="flex min-h-11 items-center gap-3 text-sm">
          <input id="campo-ativo" type="checkbox" checked={produto.ativo} onChange={(e) => alterar((p) => ({ ...p, ativo: e.target.checked }))} className="size-5 accent-marinho" />
          <span>
            <strong>Produto ativo</strong> <span className="text-cinza">(inativo some do site e dos PDFs, sem apagar)</span>
          </span>
        </label>
      </div>
    </section>
  );
}
```

`src/componentes/painel/SecaoFicha.tsx`:
```tsx
'use client';

import { comItem, semItem, trocar } from '@/lib/painel/listas';
import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
import { usaPaginaInteira } from '@/lib/pdf/paginacao';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { Contador } from './Contador';
import type { PropsDaSecao } from './SecaoBasico';
import { useChavesEstaveis } from './useChavesEstaveis';

/** Seção "Ficha técnica" (spec §9.3): pares rótulo/valor que se adicionam, removem e reordenam. */
export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(produto.ficha.length);
  const limiteDoValor = usaPaginaInteira(produto) ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;

  return (
    <section id="campo-ficha" aria-labelledby="titulo-ficha" className={CARTAO}>
      <h2 id="titulo-ficha" className={TITULO_DE_SECAO}>
        Ficha técnica
      </h2>
      {produto.ficha.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhum item ainda. Ex.: Material — Couro cromo.</p>}
      <ul className="mt-3 grid gap-4">
        {produto.ficha.map((item, i) => (
          <li key={chaves[i]} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-start">
            <div>
              <label htmlFor={`ficha-rotulo-${chaves[i]}`} className={ROTULO}>
                Rótulo do item {i + 1}
              </label>
              <input
                id={`ficha-rotulo-${chaves[i]}`}
                value={item.rotulo}
                onChange={(e) => alterar((p) => ({ ...p, ficha: comItem(p.ficha, i, { ...p.ficha[i], rotulo: e.target.value }) }))}
                className={CAMPO}
              />
            </div>
            <div>
              <label htmlFor={`ficha-valor-${chaves[i]}`} className={ROTULO}>
                Valor do item {i + 1}
              </label>
              <input
                id={`ficha-valor-${chaves[i]}`}
                value={item.valor}
                onChange={(e) => alterar((p) => ({ ...p, ficha: comItem(p.ficha, i, { ...p.ficha[i], valor: e.target.value }) }))}
                aria-describedby={`ficha-contador-${chaves[i]}`}
                className={CAMPO}
              />
              <Contador id={`ficha-contador-${chaves[i]}`} atual={item.valor.length} limite={limiteDoValor} />
            </div>
            <div className="flex gap-2 sm:mt-5">
              <button
                type="button"
                aria-label={`Subir o item ${i + 1} da ficha`}
                disabled={i === 0}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: trocar(p.ficha, i, -1) }));
                  aoMover(i, -1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↑</span>
              </button>
              <button
                type="button"
                aria-label={`Descer o item ${i + 1} da ficha`}
                disabled={i === produto.ficha.length - 1}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: trocar(p.ficha, i, 1) }));
                  aoMover(i, 1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↓</span>
              </button>
              <button
                type="button"
                aria-label={`Remover o item ${i + 1} da ficha`}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: semItem(p.ficha, i) }));
                  aoRemover(i);
                }}
                className={`${BOTAO_PERIGO} px-3`}
              >
                Remover
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          alterar((p) => ({ ...p, ficha: [...p.ficha, { rotulo: '', valor: '' }] }));
          aoAdicionar();
        }}
        className={`${BOTAO_SECUNDARIO} mt-4`}
      >
        Adicionar item
      </button>
    </section>
  );
}
```

`src/componentes/painel/SecaoPdfERevisao.tsx`:
```tsx
'use client';

import { MARCADORES_REVISAR, type MarcadorRevisar } from '@/lib/conteudo/esquemas';
import { AJUDA_PAGINA_INTEIRA, avisosDePdf } from '@/lib/painel/limites-pdf';
import { usaPaginaInteira } from '@/lib/pdf/paginacao';
import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
import type { PropsDaSecao } from './SecaoBasico';

const ROTULO_DO_MARCADOR: Record<MarcadorRevisar, string> = {
  cores: 'Cores',
  medidas: 'Medidas',
  referencia: 'Referências',
  grade: 'Grade',
  ficha: 'Ficha técnica',
  fotos: 'Fotos',
};

/** Seção "PDF" (spec §9.3): "Página inteira no PDF", com o que o PDF aguenta deste produto. */
export function SecaoPdf({ produto, alterar }: PropsDaSecao) {
  const avisos = avisosDePdf(produto);
  const inteira = usaPaginaInteira(produto);
  return (
    <section id="campo-pdfPaginaInteira" aria-labelledby="titulo-pdf" className={CARTAO}>
      <h2 id="titulo-pdf" className={TITULO_DE_SECAO}>
        PDF
      </h2>
      <label htmlFor="campo-pagina-inteira" className="mt-3 flex min-h-11 items-start gap-3 text-sm">
        <input
          id="campo-pagina-inteira"
          type="checkbox"
          checked={produto.pdfPaginaInteira}
          onChange={(e) => alterar((p) => ({ ...p, pdfPaginaInteira: e.target.checked }))}
          aria-describedby="ajuda-pagina-inteira"
          className="mt-0.5 size-5 shrink-0 accent-marinho"
        />
        <strong>Página inteira no PDF</strong>
      </label>
      <p id="ajuda-pagina-inteira" className="text-sm text-cinza">
        {AJUDA_PAGINA_INTEIRA}
      </p>
      <p className="mt-2 font-mono text-xs uppercase text-marinho">{inteira ? 'Neste produto, o PDF usa a página inteira.' : 'Neste produto, o PDF usa meia página.'}</p>
      {avisos.length > 0 && (
        <ul role="status" className={`${AVISO} mt-3 grid list-disc gap-1 pl-8`}>
          {avisos.map((aviso) => (
            <li key={aviso.mensagem}>{aviso.mensagem}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Seção "Revisão" (spec §9.3): os marcadores "a revisar", que só o painel mostra. */
export function SecaoRevisao({ produto, alterar }: PropsDaSecao) {
  return (
    <section id="campo-revisar" aria-labelledby="titulo-revisao" className={CARTAO}>
      <h2 id="titulo-revisao" className={TITULO_DE_SECAO}>
        Revisão
      </h2>
      <p className="mt-1 text-sm text-cinza">Marque o que ainda precisa ser conferido. Desmarque quando estiver certo. Os marcadores aparecem só no painel.</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {MARCADORES_REVISAR.map((marcador) => (
          <li key={marcador}>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={produto.revisar.includes(marcador)}
                onChange={(e) =>
                  alterar((p) => ({
                    ...p,
                    revisar: e.target.checked ? MARCADORES_REVISAR.filter((m) => m === marcador || p.revisar.includes(m)) : p.revisar.filter((m) => m !== marcador),
                  }))
                }
                className="size-5 accent-marinho"
              />
              {ROTULO_DO_MARCADOR[marcador]}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

`src/componentes/painel/EditorDeProduto.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { definirProduto, produtoAtual } from '@/lib/painel/rascunho';
import type { Produto } from '@/lib/conteudo/esquemas';
import { BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';
import { SecaoBasico } from './SecaoBasico';
import { SecaoFicha } from './SecaoFicha';
import { SecaoPdf, SecaoRevisao } from './SecaoPdfERevisao';

/** O editor de um produto (spec §9.3), em `/admin/produto?id=<id>`. Cada alteração vai para o rascunho na hora. */
export function EditorDeProduto() {
  const id = useSearchParams().get('id');
  const { conteudo } = usePainel();
  const central = useCentral();
  const produto = conteudo?.produtos.find((p) => p.id === id);
  if (!conteudo || !central) return null;

  if (!produto || !id) {
    return (
      <section className={ERRO}>
        <h1 className="texto-secao text-2xl text-marinho">Produto não encontrado</h1>
        <p className="mt-2">Ele pode ter sido excluído ou o endereço está errado.</p>
        <Link href="/admin" className={`${BOTAO_SECUNDARIO} mt-4`}>
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  /** Aplica a mudança ao produto como ele está agora (e não ao que a tela mostrava), para duas edições seguidas não se perderem. */
  const alterar = (mudar: (p: Produto) => Produto) =>
    central.editar((rascunho, base) => {
      const atual = produtoAtual(base, rascunho, id);
      return atual ? definirProduto(rascunho, base, mudar(atual)) : rascunho;
    });
  const secao = { produto, conteudo, alterar };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <div>
        <Link href="/admin" className="font-mono text-xs uppercase text-marinho hover:underline">
          ← Produtos
        </Link>
        <h1 className="texto-secao mt-1 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h1>
        <p className="mt-1 font-mono text-[11px] uppercase text-cinza">
          Id: {produto.id} (não muda) · As alterações ficam no rascunho na hora e só vão para o site quando você publica.
        </p>
      </div>
      <SecaoBasico {...secao} />
      <SecaoFicha {...secao} />
      <SecaoPdf {...secao} />
      <SecaoRevisao {...secao} />
    </div>
  );
}
```

`src/app/admin/(painel)/produto/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { EditorDeProduto } from '@/componentes/painel/EditorDeProduto';

export const metadata: Metadata = { title: 'Editar produto' };

export default function PaginaDoEditor() {
  return <EditorDeProduto />;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 954 testes passando em 121 arquivos (934 + 20 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel
git commit -m "feat: editor de produto (dados básicos, ficha técnica, PDF e revisão)"
```

---

### Task 12: Fotos do produto, reduzidas no navegador

**Files:**
- Create: `src/lib/painel/fotos.ts`
- Test: `src/lib/painel/fotos.test.ts`
- Create: `src/lib/painel/fotos-navegador.ts`
- Create: `src/componentes/painel/SecaoFotos.tsx` (primeira versão: a Tarefa 13 liga os pontos de anatomia)
- Test: `src/componentes/painel/SecaoFotos.test.tsx`
- Modify: `src/componentes/painel/EditorDeProduto.tsx`

**Interfaces:**
- Consumes: `guardarFoto`, `definirProduto`, `produtoAtual` (Tarefa 4), `trocar`, `semItem`, `comItem` (Tarefa 10), `FotoDoPainel`, `useChavesEstaveis`.
- Produces:
  - `fotos.ts`: `reduzirFoto(arquivo, codificador): Promise<FotoReduzida>`, `Codificador` (`abrir`, `codificar`, `fechar`), `ErroDeFoto`, `dimensoesReduzidas`, `qualidadesDeTentativa`, `conferirArquivoDeFoto`, `nomeDaFoto(id)`, `textoAlternativoInicial(nome, indice)`, `sufixoAleatorio`, as constantes `LADO_MAXIMO`, `LIMITE_DA_FOTO`, `LIMITE_DO_ARQUIVO_DE_ORIGEM`, `QUALIDADE_INICIAL`, `QUALIDADE_MINIMA`;
  - `fotos-navegador.ts`: `codificadorDoNavegador()` e `reduzirNoNavegador(arquivo)`;
  - `SecaoFotos({ produto, conteudo, alterar, reduzir? })`.

**Regras (spec §9.4, Decisão 11):**
- **A redução é decidida em `fotos.ts` (testada no jsdom) e executada em `fotos-navegador.ts` (só um navegador de verdade a roda; o ponta a ponta da Tarefa 23 a confere).** `Codificador` separa as duas coisas: `abrir` devolve o tamanho com a orientação do EXIF já aplicada, `codificar(largura, altura, qualidade)` devolve o JPEG e `fechar` solta a imagem.
- Lado maior até **2000 px**, nunca amplia, mantém a proporção; JPEG a **85%**; se passar de **2 MB**, a qualidade cai de 5 em 5% até **40%** e, se ainda não couber, a imagem encolhe 20% (até 4 vezes) antes de desistir ("Não foi possível reduzir esta foto para menos de 2 MB"). Recusa o que não é imagem e o que passa de **25 MB**. Um formato que o navegador não abre (HEIC) dá a mensagem pedindo para exportar como JPG.
- No navegador: `createImageBitmap(arquivo, { imageOrientation: 'from-image' })` (a foto de celular em pé continua em pé), desenhada num `<canvas>` sobre **fundo branco** (um PNG transparente não vira preto) e codificada com `toBlob('image/jpeg', qualidade)`.
- **O nome do arquivo é `<id>-<8 hex>.jpg`**, então trocar uma foto nunca deixa cache velho e duas fotos nunca se chocam. O texto alternativo de partida é o nome do produto ("…, foto 2" a partir da segunda) e **é obrigatório**: a validação da publicação cobra.
- **A seção** aceita escolher várias fotos, **arrastar para a área tracejada** e **tirar uma foto** (`capture="environment"`, que no celular abre a câmera). Cada foto mostra "Preparando <nome>…" enquanto é reduzida (uma de cada vez, na ordem escolhida); um erro aparece com o nome do arquivo e o motivo, com "Fechar aviso". A foto entra **no produto e nos bytes do rascunho de uma vez só**, com o selo "Nova, ainda não publicada".
- A primeira foto é a **capa** (selo "Capa"). ↑ ↓ reordenam (o foco acompanha), "Remover" tira do produto (o arquivo só sai do repositório na publicação, e só se nenhum outro produto ou linha o citar).
- `SecaoFotos` aceita `reduzir` por propriedade, para os testes não precisarem de um navegador; o `EditorDeProduto` repassa `reduzirFoto`.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/fotos.test.ts`:
```ts
import { describe, expect, it, vi } from 'vitest';
import { esquemaFoto } from '../conteudo/esquemas';
import {
  conferirArquivoDeFoto,
  dimensoesReduzidas,
  ErroDeFoto,
  LIMITE_DA_FOTO,
  nomeDaFoto,
  qualidadesDeTentativa,
  reduzirFoto,
  sufixoAleatorio,
  textoAlternativoInicial,
  type Codificador,
} from './fotos';

/** Um "arquivo" que só finge ter este tamanho, para os testes não alocarem megabytes. */
const comTamanho = (bytes: number, tipo = 'image/jpeg') => Object.defineProperty(new Blob(['x'], { type: tipo }), 'size', { value: bytes });
const imagem = (bytes = 1) => comTamanho(bytes);

/** Um codificador de mentira: o tamanho do JPEG é uma função da área e da qualidade. */
function codificadorFalso(opcoes: { largura: number; altura: number; tamanho: (largura: number, altura: number, qualidade: number) => number; falhaAoAbrir?: boolean }) {
  const chamadas: { largura: number; altura: number; qualidade: number }[] = [];
  const fechar = vi.fn();
  const codificador: Codificador = {
    abrir: async () => {
      if (opcoes.falhaAoAbrir) throw new Error('EncodingError');
      return { largura: opcoes.largura, altura: opcoes.altura };
    },
    codificar: async (largura, altura, qualidade) => {
      chamadas.push({ largura, altura, qualidade });
      return comTamanho(opcoes.tamanho(largura, altura, qualidade));
    },
    fechar,
  };
  return { codificador, chamadas, fechar };
}

describe('dimensoesReduzidas', () => {
  it('o lado maior cabe em 2000 px, mantendo a proporção', () => {
    expect(dimensoesReduzidas(4000, 3000)).toEqual({ largura: 2000, altura: 1500 });
    expect(dimensoesReduzidas(3000, 4000)).toEqual({ largura: 1500, altura: 2000 });
    expect(dimensoesReduzidas(6001, 2000)).toEqual({ largura: 2000, altura: 667 });
  });

  it('nunca amplia', () => {
    expect(dimensoesReduzidas(800, 600)).toEqual({ largura: 800, altura: 600 });
    expect(dimensoesReduzidas(2000, 2000)).toEqual({ largura: 2000, altura: 2000 });
  });

  it('uma imagem muito comprida não fica com lado zero', () => {
    expect(dimensoesReduzidas(100_000, 1)).toEqual({ largura: 2000, altura: 1 });
  });
});

describe('qualidadesDeTentativa', () => {
  it('começa em 85% e cai de 5 em 5% até 40%', () => {
    expect(qualidadesDeTentativa()).toEqual([0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4]);
  });
});

describe('conferirArquivoDeFoto', () => {
  it('aceita imagem de até 25 MB', () => {
    expect(() => conferirArquivoDeFoto(imagem(1000))).not.toThrow();
    expect(() => conferirArquivoDeFoto(comTamanho(25 * 1024 * 1024, 'image/png'))).not.toThrow();
  });

  it('recusa o que não é imagem, com orientação', () => {
    expect(() => conferirArquivoDeFoto(new Blob(['x'], { type: 'application/pdf' }))).toThrowError('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    expect(() => conferirArquivoDeFoto(new Blob(['x']))).toThrow(ErroDeFoto);
  });

  it('recusa acima de 25 MB, dizendo o tamanho', () => {
    expect(() => conferirArquivoDeFoto(comTamanho(25 * 1024 * 1024 + 1))).toThrowError('A foto tem 25,0 MB e o limite é de 25 MB. Reduza a foto antes de enviar.');
  });
});

describe('reduzirFoto', () => {
  it('uma foto que já cabe sai na primeira tentativa, a 85%, no tamanho reduzido', async () => {
    const { codificador, chamadas, fechar } = codificadorFalso({ largura: 4000, altura: 3000, tamanho: () => 500_000 });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto).toMatchObject({ largura: 2000, altura: 1500, qualidade: 0.85 });
    expect(foto.bytes.size).toBe(500_000);
    expect(chamadas).toEqual([{ largura: 2000, altura: 1500, qualidade: 0.85 }]);
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it('se passa de 2 MB, a qualidade cai de 5 em 5% até caber (e para na primeira que cabe)', async () => {
    const { codificador, chamadas } = codificadorFalso({ largura: 4000, altura: 3000, tamanho: (_l, _a, q) => Math.round(q * 3_000_000) });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto.qualidade).toBe(0.65);
    expect(foto.bytes.size).toBeLessThanOrEqual(LIMITE_DA_FOTO);
    expect(chamadas.map((c) => c.qualidade)).toEqual([0.85, 0.8, 0.75, 0.7, 0.65]);
    expect(new Set(chamadas.map((c) => c.largura))).toEqual(new Set([2000]));
  });

  it('exatamente 2 MB ainda cabe', async () => {
    const { codificador } = codificadorFalso({ largura: 1000, altura: 1000, tamanho: () => LIMITE_DA_FOTO });
    expect((await reduzirFoto(imagem(), codificador)).bytes.size).toBe(LIMITE_DA_FOTO);
  });

  it('se nem a qualidade mínima basta, encolhe a imagem em 20% e recomeça', async () => {
    const { codificador, chamadas } = codificadorFalso({ largura: 2000, altura: 1000, tamanho: (l, a, q) => Math.round(l * a * q * 3) });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto.largura).toBeLessThan(2000);
    expect(foto.bytes.size).toBeLessThanOrEqual(LIMITE_DA_FOTO);
    expect(chamadas.some((c) => c.largura === 2000 && c.qualidade === 0.4)).toBe(true);
    expect(foto.largura / foto.altura).toBeCloseTo(2, 1);
  });

  it('se nada resolve, desiste com uma mensagem clara (depois de 5 tamanhos)', async () => {
    const { codificador, chamadas, fechar } = codificadorFalso({ largura: 2000, altura: 2000, tamanho: () => 50 * 1024 * 1024 });
    await expect(reduzirFoto(imagem(), codificador)).rejects.toThrowError('Não foi possível reduzir esta foto para menos de 2 MB. Tente uma foto menor.');
    expect(new Set(chamadas.map((c) => c.largura)).size).toBe(5);
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it('formato que o navegador não abre (HEIC fora do Safari): mensagem com a saída', async () => {
    const { codificador, fechar } = codificadorFalso({ largura: 1, altura: 1, tamanho: () => 1, falhaAoAbrir: true });
    await expect(reduzirFoto(new Blob(['x'], { type: 'image/heic' }), codificador)).rejects.toThrowError(
      'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.',
    );
    expect(fechar).not.toHaveBeenCalled();
  });

  it('confere o arquivo antes de abrir', async () => {
    const { codificador } = codificadorFalso({ largura: 1, altura: 1, tamanho: () => 1 });
    const abrir = vi.spyOn(codificador, 'abrir');
    await expect(reduzirFoto(new Blob(['x'], { type: 'text/plain' }), codificador)).rejects.toThrow(ErroDeFoto);
    expect(abrir).not.toHaveBeenCalled();
  });

  it('o JPEG de 2 MB em Base64 cabe nos 3 MB que o servidor aceita', () => {
    expect(Math.ceil(LIMITE_DA_FOTO / 3) * 4 + 100).toBeLessThan(3 * 1024 * 1024);
  });
});

describe('nome e texto alternativo da foto', () => {
  it('<id>-<8 hex>.jpg, e passa no esquema do conteúdo', () => {
    const nome = nomeDaFoto('coleira-dupla');
    expect(nome).toMatch(/^coleira-dupla-[0-9a-f]{8}\.jpg$/);
    expect(esquemaFoto.safeParse({ arquivo: nome, alt: 'x', pontos: [] }).success).toBe(true);
    expect(nomeDaFoto('guia', '0a1b2c3d')).toBe('guia-0a1b2c3d.jpg');
  });

  it('o sufixo muda a cada foto', () => {
    expect(new Set(Array.from({ length: 50 }, sufixoAleatorio)).size).toBe(50);
    expect(sufixoAleatorio()).toMatch(/^[0-9a-f]{8}$/);
  });

  it('o texto alternativo parte do nome do produto', () => {
    expect(textoAlternativoInicial('Coleira Dupla', 0)).toBe('Coleira Dupla');
    expect(textoAlternativoInicial('Coleira Dupla', 2)).toBe('Coleira Dupla, foto 3');
    expect(textoAlternativoInicial('  ', 0)).toBe('Produto');
  });
});
```

`src/componentes/painel/SecaoFotos.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDeFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const jpg = (nome = 'foto.jpg') => new File(['bytes originais'], nome, { type: 'image/jpeg' });
const reduzida = (): FotoReduzida => ({ bytes: new Blob(['jpeg reduzido'], { type: 'image/jpeg' }), largura: 1200, altura: 900, qualidade: 0.85 });

async function abrir(reduzirFoto: (arquivo: Blob) => Promise<FotoReduzida> = async () => reduzida(), id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto reduzirFoto={reduzirFoto} />);
  const fotos = () => within(screen.getByRole('region', { name: 'Fotos' }));
  const produto = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!;
  const escolher = (...arquivos: File[]) => fireEvent.change(fotos().getByLabelText('Escolher fotos'), { target: { files: arquivos } });
  return { ...painel, fotos, produto, escolher };
}

describe('SecaoFotos (spec §9.4)', () => {
  it('lista as fotos com o texto alternativo, e a primeira é a capa', async () => {
    const { fotos } = await abrir();
    expect(fotos().getByLabelText('Texto alternativo da foto 1')).toHaveValue('Coleira de teste');
    expect(fotos().getByText('Capa')).toBeInTheDocument();
    expect(fotos().queryByText(/Nova, ainda não publicada/)).toBeNull();
  });

  it('sem fotos, diz que o produto precisa de uma', async () => {
    const { fotos, produto, central } = await abrir();
    fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 1' }));
    expect(produto().fotos).toEqual([]);
    expect(fotos().getByText(/Nenhuma foto ainda/)).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(2);
  });

  describe('adicionar', () => {
    it('escolher um arquivo reduz a foto e a põe no produto, com nome novo, texto alternativo de partida e os bytes no rascunho', async () => {
      const reduzir = vi.fn(async () => reduzida());
      const { escolher, fotos, produto, central } = await abrir(reduzir);
      const arquivo = jpg('minha-foto.jpg');
      escolher(arquivo);
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(reduzir).toHaveBeenCalledWith(arquivo);
      const nova = produto().fotos[1];
      expect(nova.arquivo).toMatch(/^coleira-teste-[0-9a-f]{8}\.jpg$/);
      expect(nova).toMatchObject({ alt: 'Coleira Teste, foto 2', pontos: [] });
      expect(await central.obter().rascunho!.fotos[nova.arquivo].text()).toBe('jpeg reduzido');
      expect(central.obter().alteracoes).toBe(2);
      expect(fotos().getByLabelText('Texto alternativo da foto 2')).toHaveValue('Coleira Teste, foto 2');
      expect(fotos().getByText('Nova, ainda não publicada')).toBeInTheDocument();
      expect(fotos().queryByRole('status')).toBeNull();
    });

    it('várias fotos de uma vez entram na ordem em que foram escolhidas, uma de cada vez', async () => {
      const ordem: string[] = [];
      const reduzir = vi.fn(async (arquivo: Blob) => {
        ordem.push((arquivo as File).name);
        return reduzida();
      });
      const { escolher, produto } = await abrir(reduzir);
      escolher(jpg('a.jpg'), jpg('b.jpg'), jpg('c.jpg'));
      await waitFor(() => expect(produto().fotos).toHaveLength(4));
      expect(ordem).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
      expect(produto().fotos.map((f) => f.alt)).toEqual(['Coleira de teste', 'Coleira Teste, foto 2', 'Coleira Teste, foto 3', 'Coleira Teste, foto 4']);
      expect(new Set(produto().fotos.map((f) => f.arquivo)).size).toBe(4);
    });

    it('enquanto reduz, avisa qual arquivo está sendo preparado', async () => {
      let liberar!: () => void;
      const { escolher, fotos, produto } = await abrir(() => new Promise((resolver) => (liberar = () => resolver(reduzida()))));
      escolher(jpg('devagar.jpg'));
      expect(await fotos().findByRole('status')).toHaveTextContent('Preparando devagar.jpg…');
      liberar();
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(fotos().queryByRole('status')).toBeNull();
    });

    it('uma foto que não dá para usar mostra o motivo, não entra no produto, e o aviso pode ser fechado', async () => {
      const reduzir = vi.fn().mockRejectedValueOnce(new ErroDeFoto('Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.'));
      reduzir.mockResolvedValue(reduzida());
      const { escolher, fotos, produto } = await abrir(reduzir);
      escolher(jpg('iphone.heic'), jpg('boa.jpg'));
      const alerta = await fotos().findByRole('alert');
      expect(alerta).toHaveTextContent('iphone.heic: Este navegador não consegue abrir esta foto');
      await waitFor(() => expect(produto().fotos).toHaveLength(2)); // a boa entrou
      fireEvent.click(within(alerta).getByRole('button', { name: 'Fechar aviso' }));
      expect(fotos().queryByRole('alert')).toBeNull();
    });

    it('um erro inesperado também vira mensagem em português', async () => {
      const { escolher, fotos, produto } = await abrir(async () => {
        throw new Error('canvas quebrou');
      });
      escolher(jpg());
      expect(await fotos().findByRole('alert')).toHaveTextContent('Não foi possível preparar esta foto. Tente de novo ou use outra.');
      expect(produto().fotos).toHaveLength(1);
    });

    it('soltar arquivos na área também adiciona', async () => {
      const { fotos, produto } = await abrir();
      const area = fotos().getByText(/Arraste as fotos para cá/).parentElement!;
      fireEvent.dragOver(area);
      expect(area.className).toContain('border-marinho');
      fireEvent.drop(area, { dataTransfer: { files: [jpg('arrastada.jpg')] } });
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
    });

    it('tem uma entrada que abre a câmera do celular, e a lista de arquivos é zerada para poder escolher o mesmo arquivo de novo', async () => {
      const { fotos, escolher } = await abrir();
      expect(fotos().getByLabelText('Tirar foto')).toHaveAttribute('capture', 'environment');
      expect(fotos().getByLabelText('Escolher fotos')).toHaveAttribute('accept', 'image/*');
      expect(fotos().getByLabelText('Escolher fotos')).toHaveAttribute('multiple');
      escolher(jpg());
      expect((fotos().getByLabelText('Escolher fotos') as HTMLInputElement).value).toBe('');
    });
  });

  describe('ordem, texto e remoção', () => {
    it('o texto alternativo vai para o rascunho', async () => {
      const { fotos, produto } = await abrir();
      fireEvent.change(fotos().getByLabelText('Texto alternativo da foto 1'), { target: { value: 'Coleira azul de couro' } });
      expect(produto().fotos[0].alt).toBe('Coleira azul de couro');
    });

    it('sobe e desce fotos: a capa muda, e o foco acompanha a foto', async () => {
      const { escolher, fotos, produto } = await abrir();
      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      const [primeira, segunda] = produto().fotos.map((f) => f.arquivo);
      const subir = fotos().getByRole('button', { name: 'Subir a foto 2' });
      subir.focus();
      fireEvent.click(subir);
      expect(produto().fotos.map((f) => f.arquivo)).toEqual([segunda, primeira]);
      expect(document.activeElement).toBe(subir);
      expect(subir).toHaveAccessibleName('Subir a foto 1');
      expect(subir).toBeDisabled();
    });

    it('remover uma foto nova joga fora os bytes e deixa de contar; remover uma publicada manda apagar o arquivo', async () => {
      const { escolher, fotos, produto, central } = await abrir();
      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      expect(central.obter().alteracoes).toBe(2);
      fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 2' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(central.obter().rascunho?.fotos).toEqual({});

      escolher(jpg());
      await waitFor(() => expect(produto().fotos).toHaveLength(2));
      fireEvent.click(fotos().getByRole('button', { name: 'Remover a foto 1' }));
      // O produto, a foto nova (gravar) e a publicada, que vira "apagar".
      expect(central.obter().alteracoes).toBe(3);
      expect(central.obter().rascunho && Object.keys(central.obter().rascunho!.fotos)).toHaveLength(1);
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/fotos.test.ts src/componentes/painel/SecaoFotos.test.tsx`
Expected: FAIL nos dois arquivos, com `Failed to resolve import "@/lib/painel/fotos"` e `Cannot find module './fotos'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/fotos.ts`:
```ts
/**
 * A redução das fotos antes do envio (spec §9.4): lado maior até 2000 px, JPEG a 85% e, se passar de 2 MB, a qualidade
 * cai de 5 em 5% até caber. A parte que depende do navegador (abrir, desenhar e codificar) fica atrás de `Codificador`,
 * em `fotos-navegador.ts`; o resto, que decide tamanho e qualidade, é testado aqui.
 */
export const LADO_MAXIMO = 2000;
export const LIMITE_DA_FOTO = 2 * 1024 * 1024;
export const LIMITE_DO_ARQUIVO_DE_ORIGEM = 25 * 1024 * 1024;
export const QUALIDADE_INICIAL = 0.85;
export const QUALIDADE_MINIMA = 0.4;
const PASSO_DA_QUALIDADE = 0.05;
const ENCOLHIMENTO = 0.8;
const MAXIMO_DE_ENCOLHIMENTOS = 4;

export class ErroDeFoto extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeFoto';
  }
}

export type Codificador = {
  /** Abre a imagem e diz o tamanho dela já com a orientação do EXIF aplicada (foto de celular em pé continua em pé). */
  abrir(arquivo: Blob): Promise<{ largura: number; altura: number }>;
  /** Desenha a imagem aberta no tamanho pedido, sobre fundo branco, e codifica em JPEG com essa qualidade (de 0 a 1). */
  codificar(largura: number, altura: number, qualidade: number): Promise<Blob>;
  /** Solta a imagem aberta. */
  fechar(): void;
};

export type FotoReduzida = { bytes: Blob; largura: number; altura: number; qualidade: number };

/** O tamanho depois da redução: o lado maior cabe em `maximo`, a proporção se mantém e nunca amplia. */
export function dimensoesReduzidas(largura: number, altura: number, maximo = LADO_MAXIMO): { largura: number; altura: number } {
  const maior = Math.max(largura, altura);
  if (maior <= maximo) return { largura, altura };
  const fator = maximo / maior;
  return { largura: Math.max(1, Math.round(largura * fator)), altura: Math.max(1, Math.round(altura * fator)) };
}

/** As qualidades a tentar, da inicial até a mínima, de 5 em 5%. */
export function qualidadesDeTentativa(): number[] {
  const qualidades: number[] = [];
  for (let q = QUALIDADE_INICIAL; q >= QUALIDADE_MINIMA - 1e-9; q -= PASSO_DA_QUALIDADE) qualidades.push(Math.round(q * 100) / 100);
  return qualidades;
}

const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1).replace('.', ',');

/** Recusa o que nem vale tentar: não é imagem, ou passa dos 25 MB (spec §9.4). */
export function conferirArquivoDeFoto(arquivo: Blob & { name?: string }): void {
  if (!arquivo.type.startsWith('image/')) throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
  if (arquivo.size > LIMITE_DO_ARQUIVO_DE_ORIGEM) {
    throw new ErroDeFoto(`A foto tem ${megabytes(arquivo.size)} MB e o limite é de 25 MB. Reduza a foto antes de enviar.`);
  }
}

/** Reduz uma foto para o que o catálogo guarda: até 2000 px de lado e até 2 MB. Lança `ErroDeFoto` com a orientação certa para quem enviou. */
export async function reduzirFoto(arquivo: Blob, codificador: Codificador): Promise<FotoReduzida> {
  conferirArquivoDeFoto(arquivo);
  let aberta: { largura: number; altura: number };
  try {
    aberta = await codificador.abrir(arquivo);
  } catch {
    throw new ErroDeFoto('Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.');
  }
  try {
    let tamanho = dimensoesReduzidas(aberta.largura, aberta.altura);
    for (let encolhimento = 0; encolhimento <= MAXIMO_DE_ENCOLHIMENTOS; encolhimento += 1) {
      for (const qualidade of qualidadesDeTentativa()) {
        const bytes = await codificador.codificar(tamanho.largura, tamanho.altura, qualidade);
        if (bytes.size <= LIMITE_DA_FOTO) return { bytes, largura: tamanho.largura, altura: tamanho.altura, qualidade };
      }
      tamanho = { largura: Math.max(1, Math.round(tamanho.largura * ENCOLHIMENTO)), altura: Math.max(1, Math.round(tamanho.altura * ENCOLHIMENTO)) };
    }
    throw new ErroDeFoto('Não foi possível reduzir esta foto para menos de 2 MB. Tente uma foto menor.');
  } finally {
    codificador.fechar();
  }
}

/** 8 caracteres hexadecimais aleatórios, para o nome da foto nunca repetir (e trocar uma foto não deixar cache velho). */
export function sufixoAleatorio(): string {
  return [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** O nome do arquivo da foto: `<id>-<8 hex>.jpg` (spec §9.4). */
export function nomeDaFoto(id: string, sufixo: string = sufixoAleatorio()): string {
  return `${id}-${sufixo}.jpg`;
}

/** O texto alternativo de partida: o nome do produto (e o número da foto, da segunda em diante). A pessoa melhora depois. */
export function textoAlternativoInicial(nomeDoProduto: string, indice: number): string {
  const nome = nomeDoProduto.trim() || 'Produto';
  return indice === 0 ? nome : `${nome}, foto ${indice + 1}`;
}
```

`src/lib/painel/fotos-navegador.ts`:
```ts
import { reduzirFoto, type Codificador, type FotoReduzida } from './fotos';

/**
 * O `Codificador` do navegador: abre com `createImageBitmap` (o `imageOrientation: 'from-image'` aplica a orientação do
 * EXIF, spec §9.4), desenha num `<canvas>` sobre fundo branco (um PNG com transparência não vira preto) e codifica em JPEG.
 * Só roda num navegador de verdade; o Playwright confere (e2e/painel/fotos.spec.ts).
 */
export function codificadorDoNavegador(): Codificador {
  let imagem: ImageBitmap | null = null;
  return {
    async abrir(arquivo) {
      imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
      return { largura: imagem.width, altura: imagem.height };
    },
    async codificar(largura, altura, qualidade) {
      if (!imagem) throw new Error('Nenhuma imagem aberta');
      const tela = document.createElement('canvas');
      tela.width = largura;
      tela.height = altura;
      const contexto = tela.getContext('2d');
      if (!contexto) throw new Error('O navegador não deixou desenhar a foto');
      contexto.fillStyle = '#ffffff';
      contexto.fillRect(0, 0, largura, altura);
      contexto.drawImage(imagem, 0, 0, largura, altura);
      const bytes = await new Promise<Blob | null>((resolver) => tela.toBlob(resolver, 'image/jpeg', qualidade));
      if (!bytes) throw new Error('O navegador não conseguiu gerar o JPEG');
      return bytes;
    },
    fechar() {
      imagem?.close();
      imagem = null;
    },
  };
}

/** Reduz uma foto no navegador (spec §9.4). */
export function reduzirNoNavegador(arquivo: Blob): Promise<FotoReduzida> {
  return reduzirFoto(arquivo, codificadorDoNavegador());
}
```

`src/componentes/painel/SecaoFotos.tsx`:
```tsx
'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { Foto } from '@/lib/conteudo/esquemas';
import { ErroDeFoto, nomeDaFoto, textoAlternativoInicial, type FotoReduzida } from '@/lib/painel/fotos';
import { reduzirNoNavegador } from '@/lib/painel/fotos-navegador';
import { comItem, semItem, trocar } from '@/lib/painel/listas';
import { definirProduto, guardarFoto, produtoAtual } from '@/lib/painel/rascunho';
import { AVISO, BOTAO_ICONE, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO, TITULO_DE_SECAO } from './classes';
import { FotoDoPainel } from './FotoDoPainel';
import type { PropsDaSecao } from './SecaoBasico';
import { useCentral, usePainel } from './ProvedorDoPainel';
import { useChavesEstaveis } from './useChavesEstaveis';

type Tarefa = { id: number; nome: string; erro: string | null };
type Props = PropsDaSecao & { reduzir?: (arquivo: Blob) => Promise<FotoReduzida> };

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

/** Seção "Fotos" (spec §9.4): escolher, arrastar ou tirar fotos, reduzidas no navegador; ordem, capa e texto alternativo. */
export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: Props) {
  const central = useCentral();
  const novas = usePainel().rascunho?.fotos ?? {};
  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(produto.fotos.length);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [arrastando, setArrastando] = useState(false);
  const contador = useRef(0);
  const ocupado = tarefas.some((t) => t.erro === null);

  async function receber(arquivos: File[]) {
    for (const arquivo of arquivos) {
      const id = (contador.current += 1);
      setTarefas((t) => [...t, { id, nome: arquivo.name, erro: null }]);
      try {
        const reduzida = await reduzir(arquivo);
        const nome = nomeDaFoto(produto.id);
        // A foto entra no produto (com o texto alternativo de partida) e os bytes entram no rascunho, de uma vez só.
        central?.editar((rascunho, base) => {
          const atual = produtoAtual(base, rascunho, produto.id);
          if (!atual) return rascunho;
          const foto: Foto = { arquivo: nome, alt: textoAlternativoInicial(atual.nome, atual.fotos.length), pontos: [] };
          return definirProduto(guardarFoto(rascunho, nome, reduzida.bytes), base, { ...atual, fotos: [...atual.fotos, foto] });
        });
        aoAdicionar();
        setTarefas((t) => t.filter((x) => x.id !== id));
      } catch (e) {
        const mensagem = e instanceof ErroDeFoto ? e.message : 'Não foi possível preparar esta foto. Tente de novo ou use outra.';
        setTarefas((t) => t.map((x) => (x.id === id ? { ...x, erro: mensagem } : x)));
      }
    }
  }

  function aoEscolher(evento: ChangeEvent<HTMLInputElement>) {
    const escolhidos = [...(evento.target.files ?? [])];
    evento.target.value = '';
    void receber(escolhidos);
  }

  function aoSoltar(evento: DragEvent) {
    evento.preventDefault();
    setArrastando(false);
    void receber([...evento.dataTransfer.files]);
  }

  return (
    <section id="campo-fotos" aria-labelledby="titulo-fotos" className={CARTAO}>
      <h2 id="titulo-fotos" className={TITULO_DE_SECAO}>
        Fotos
      </h2>
      <p className="mt-1 text-sm text-cinza">A primeira foto é a capa. O texto alternativo descreve a foto para quem não consegue vê-la (e é obrigatório).</p>

      {produto.fotos.length === 0 && <p className="mt-3 text-sm text-cinza">Nenhuma foto ainda. O produto precisa de pelo menos uma para ser publicado.</p>}
      <ul className="mt-3 grid gap-4">
        {produto.fotos.map((foto, i) => (
          <li key={chaves[i]} className="grid gap-3 border-t border-borda pt-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-start">
            <FotoDoPainel arquivo={foto.arquivo} alt={foto.alt || `Foto ${i + 1}`} className="size-28" />
            <div className="min-w-0">
              <label htmlFor={`foto-${chaves[i]}-alt`} className={ROTULO}>
                Texto alternativo da foto {i + 1}
              </label>
              <input
                id={`foto-${chaves[i]}-alt`}
                value={foto.alt}
                onChange={(e) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, { ...p.fotos[i], alt: e.target.value }) }))}
                className={CAMPO}
              />
              <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Capa</span>}
                {foto.arquivo in novas && <span className={`${SELO} text-marinho`}>Nova, ainda não publicada</span>}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label={`Subir a foto ${i + 1}`}
                disabled={i === 0}
                onClick={() => {
                  alterar((p) => ({ ...p, fotos: trocar(p.fotos, i, -1) }));
                  aoMover(i, -1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↑</span>
              </button>
              <button
                type="button"
                aria-label={`Descer a foto ${i + 1}`}
                disabled={i === produto.fotos.length - 1}
                onClick={() => {
                  alterar((p) => ({ ...p, fotos: trocar(p.fotos, i, 1) }));
                  aoMover(i, 1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↓</span>
              </button>
              <button
                type="button"
                aria-label={`Remover a foto ${i + 1}`}
                onClick={() => {
                  alterar((p) => ({ ...p, fotos: semItem(p.fotos, i) }));
                  aoRemover(i);
                }}
                className={`${BOTAO_PERIGO} px-3`}
              >
                Remover
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
        className={`mt-4 grid gap-3 border-2 border-dashed p-4 ${arrastando ? 'border-marinho bg-white' : 'border-borda'}`}
      >
        <p className="text-sm">Arraste as fotos para cá, ou escolha no aparelho. Elas são reduzidas aqui mesmo (até 2000 px) antes de irem para o catálogo.</p>
        <div className="flex flex-wrap gap-2">
          <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
            Escolher fotos
            <input type="file" accept="image/*" multiple onChange={aoEscolher} className="sr-only" />
          </label>
          <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
            Tirar foto
            <input type="file" accept="image/*" capture="environment" onChange={aoEscolher} className="sr-only" />
          </label>
        </div>
      </div>

      <ul className="mt-3 grid gap-2 empty:hidden">
        {tarefas.map((t) =>
          t.erro === null ? (
            <li key={t.id} role="status" className={AVISO}>
              Preparando {t.nome}…
            </li>
          ) : (
            <li key={t.id} role="alert" className={`${ERRO} flex flex-wrap items-center justify-between gap-3`}>
              <span>
                <strong>{t.nome}:</strong> {t.erro}
              </span>
              <button type="button" onClick={() => setTarefas((lista) => lista.filter((x) => x.id !== t.id))} className={BOTAO_SECUNDARIO}>
                Fechar aviso
              </button>
            </li>
          ),
        )}
      </ul>
      {ocupado && <p className="sr-only">Aguarde: as fotos estão sendo preparadas.</p>}
    </section>
  );
}
```

`src/componentes/painel/EditorDeProduto.tsx` (o que muda: entra a seção de fotos):
```diff
--- a/src/componentes/painel/EditorDeProduto.tsx
+++ b/src/componentes/painel/EditorDeProduto.tsx
@@ -3,15 +3,17 @@
 import Link from 'next/link';
 import { useSearchParams } from 'next/navigation';
 import { definirProduto, produtoAtual } from '@/lib/painel/rascunho';
+import type { FotoReduzida } from '@/lib/painel/fotos';
 import type { Produto } from '@/lib/conteudo/esquemas';
 import { BOTAO_SECUNDARIO, ERRO } from './classes';
 import { useCentral, usePainel } from './ProvedorDoPainel';
 import { SecaoBasico } from './SecaoBasico';
 import { SecaoFicha } from './SecaoFicha';
+import { SecaoFotos } from './SecaoFotos';
 import { SecaoPdf, SecaoRevisao } from './SecaoPdfERevisao';
 
 /** O editor de um produto (spec §9.3), em `/admin/produto?id=<id>`. Cada alteração vai para o rascunho na hora. */
-export function EditorDeProduto() {
+export function EditorDeProduto({ reduzirFoto }: { reduzirFoto?: (arquivo: Blob) => Promise<FotoReduzida> } = {}) {
   const id = useSearchParams().get('id');
   const { conteudo } = usePainel();
   const central = useCentral();
@@ -50,6 +52,7 @@
         </p>
       </div>
       <SecaoBasico {...secao} />
+      <SecaoFotos {...secao} reduzir={reduzirFoto} />
       <SecaoFicha {...secao} />
       <SecaoPdf {...secao} />
       <SecaoRevisao {...secao} />
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 984 testes passando em 123 arquivos (954 + 30 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/painel src/lib/painel
git commit -m "feat: fotos do produto, reduzidas no navegador (2000 px, até 2 MB, EXIF aplicado)"
```

---

### Task 13: Pontos de anatomia sobre a foto

**Files:**
- Create: `src/lib/painel/pontos.ts`
- Test: `src/lib/painel/pontos.test.ts`
- Create: `src/componentes/painel/EditorDePontos.tsx`
- Test: `src/componentes/painel/EditorDePontos.test.tsx`
- Modify: `src/componentes/painel/SecaoFotos.tsx`
- Modify: `vitest.setup.ts` (`PointerEvent` no jsdom)

**Interfaces:**
- Consumes: `Marcador`, `letraPonto` (`src/componentes/vitrine/anatomia.tsx`), `useUrlDaFoto`, `useChavesEstaveis`.
- Produces:
  - `pontos.ts`: `LIMITE_DE_PONTOS` (6), `PASSO_PEQUENO` (1) e `PASSO_GRANDE` (5), `coordenada`, `posicaoNaFoto(caixa, x, y)`, `adicionarPonto`, `moverPonto`, `moverPontoPorPasso`, `textoDoPonto`, `removerPonto`, `passoDaSeta(tecla, shift)`;
  - `EditorDePontos({ foto, mudar })`.

**Regras (spec §6.2 e §9.4, Decisão 12):**
- **Até 6 pontos por foto**, com posição em **% da própria foto** (as mesmas coordenadas da página do produto) e legenda obrigatória. Uma coordenada fica entre 0 e 100, com uma casa decimal; um toque fora da foto vai para a borda mais próxima.
- **Tocar na foto cria um ponto** e leva o foco para a legenda dele. Com 6 pontos, a tela avisa ("Esta foto já tem os 6 pontos permitidos. Remova um para criar outro.") e não cria.
- **Arrastar** o marcador (eventos de ponteiro: `pointerdown`, `pointermove`, `pointerup`/`pointercancel`, com `setPointerCapture`) move o ponto sem sair da foto; `touch-none` evita que o celular role a página no lugar de arrastar. O marcador tem **44 px** de alvo.
- **Alternativas ao arrasto, que valem para teclado e leitor de tela:** com o marcador em foco, as setas movem 1% e **Shift + seta, 5%**; `Delete` ou `Backspace` removem; cada ponto tem os campos "Horizontal do ponto A (%)" e "Vertical do ponto A (%)" e o botão "Remover o ponto A". O nome do marcador diz tudo: "Ponto A: Porta-pregos, em 50% × 50%" (ou "sem legenda").
- Remover um ponto reajusta as letras dos outros (A, B, C…). A imagem aparece **inteira** (sem o recorte quadrado das miniaturas), porque as coordenadas valem para ela inteira.
- O jsdom que o projeto usa não tem `PointerEvent`: o `vitest.setup.ts` ganha um substituto simples (`MouseEvent` com `pointerId`).
- O arrasto de verdade, com o mouse, só o Chromium confere: o ponta a ponta da Tarefa 23 o faz.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/pontos.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { esquemaFoto, type Ponto } from '../conteudo/esquemas';
import {
  adicionarPonto,
  coordenada,
  LIMITE_DE_PONTOS,
  moverPonto,
  moverPontoPorPasso,
  passoDaSeta,
  posicaoNaFoto,
  removerPonto,
  textoDoPonto,
} from './pontos';

const caixa = { left: 100, top: 50, width: 400, height: 200 };
const ponto = (x: number, y: number, texto = 'Fivela'): Ponto => ({ x, y, texto });

describe('coordenada', () => {
  it('limita a 0–100 e a uma casa decimal', () => {
    expect(coordenada(-5)).toBe(0);
    expect(coordenada(120)).toBe(100);
    expect(coordenada(33.333)).toBe(33.3);
    expect(coordenada(6)).toBe(6);
  });

  it('o que não é número vira 0', () => {
    expect(coordenada(Number.NaN)).toBe(0);
    expect(coordenada(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('posicaoNaFoto', () => {
  it('converte o toque em % da foto', () => {
    expect(posicaoNaFoto(caixa, 300, 150)).toEqual({ x: 50, y: 50 });
    expect(posicaoNaFoto(caixa, 100, 50)).toEqual({ x: 0, y: 0 });
    expect(posicaoNaFoto(caixa, 500, 250)).toEqual({ x: 100, y: 100 });
    expect(posicaoNaFoto(caixa, 130, 70)).toEqual({ x: 7.5, y: 10 });
  });

  it('fora da foto, vai para a borda mais próxima', () => {
    expect(posicaoNaFoto(caixa, 0, 1000)).toEqual({ x: 0, y: 100 });
    expect(posicaoNaFoto(caixa, 900, -40)).toEqual({ x: 100, y: 0 });
  });

  it('uma imagem ainda sem tamanho (não carregou) põe o ponto no meio', () => {
    expect(posicaoNaFoto({ left: 0, top: 0, width: 0, height: 0 }, 10, 10)).toEqual({ x: 50, y: 50 });
  });
});

describe('lista de pontos', () => {
  it('adiciona um ponto sem legenda, e no máximo 6', () => {
    let pontos: Ponto[] = [];
    for (let i = 0; i < 8; i += 1) pontos = adicionarPonto(pontos, 10 * i, 5);
    expect(pontos).toHaveLength(LIMITE_DE_PONTOS);
    expect(pontos[0]).toEqual({ x: 0, y: 5, texto: '' });
    expect(adicionarPonto([], 150, -3)).toEqual([{ x: 100, y: 0, texto: '' }]);
  });

  it('move um ponto, sem passar das bordas, e por passo', () => {
    const pontos = [ponto(10, 10), ponto(50, 50)];
    expect(moverPonto(pontos, 1, 70, 30)[1]).toEqual({ x: 70, y: 30, texto: 'Fivela' });
    expect(moverPonto(pontos, 1, 170, -30)[1]).toEqual({ x: 100, y: 0, texto: 'Fivela' });
    expect(moverPontoPorPasso(pontos, 0, -1, 0)[0].x).toBe(9);
    expect(moverPontoPorPasso(pontos, 0, -50, 0)[0].x).toBe(0);
    expect(pontos[0].x).toBe(10);
  });

  it('muda a legenda e remove', () => {
    const pontos = [ponto(10, 10), ponto(50, 50, 'Argola')];
    expect(textoDoPonto(pontos, 0, 'Fivela de metal')[0].texto).toBe('Fivela de metal');
    expect(removerPonto(pontos, 0)).toEqual([ponto(50, 50, 'Argola')]);
  });

  it('posição que não existe não faz nada', () => {
    const pontos = [ponto(10, 10)];
    expect(moverPonto(pontos, 3, 1, 1)).toEqual(pontos);
    expect(textoDoPonto(pontos, 3, 'x')).toEqual(pontos);
    expect(moverPontoPorPasso(pontos, 3, 1, 1)).toEqual(pontos);
  });

  it('o resultado passa no esquema da foto (até 6 pontos, legenda obrigatória)', () => {
    const pontos = adicionarPonto([], 20, 30).map((p) => ({ ...p, texto: 'Fivela' }));
    expect(esquemaFoto.safeParse({ arquivo: 'a-1.jpg', alt: 'x', pontos }).success).toBe(true);
    expect(esquemaFoto.safeParse({ arquivo: 'a-1.jpg', alt: 'x', pontos: adicionarPonto([], 20, 30) }).success).toBe(false);
  });
});

describe('passoDaSeta', () => {
  it('1% por seta, 5% com Shift, e nada para as outras teclas', () => {
    expect(passoDaSeta('ArrowLeft', false)).toEqual({ dx: -1, dy: 0 });
    expect(passoDaSeta('ArrowDown', true)).toEqual({ dx: 0, dy: 5 });
    expect(passoDaSeta('ArrowRight', false)).toEqual({ dx: 1, dy: 0 });
    expect(passoDaSeta('ArrowUp', true)).toEqual({ dx: 0, dy: -5 });
    expect(passoDaSeta('Enter', false)).toBeNull();
  });
});
```

`src/componentes/painel/EditorDePontos.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

/** A foto ocupa 200 × 100 px, a partir de (10, 20): 1 px de largura = 0,5%, 1 px de altura = 1%. */
const CAIXA = { left: 10, top: 20, width: 200, height: 100, right: 210, bottom: 120, x: 10, y: 20, toJSON: () => ({}) } as DOMRect;

beforeEach(() => {
  busca = 'id=coleira-teste';
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(CAIXA);
});
afterEach(() => vi.restoreAllMocks());

async function abrir(id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto />);
  const detalhes = document.querySelector('details') as HTMLDetailsElement;
  detalhes.open = true;
  const pontos = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!.fotos[0].pontos;
  const foto = () => screen.getByRole('img', { name: /^Foto para marcar os pontos/ });
  const tocar = (x: number, y: number) => fireEvent.click(foto(), { clientX: x, clientY: y });
  return { ...painel, pontos, foto, tocar, detalhes };
}

describe('EditorDePontos (spec §9.4)', () => {
  it('mostra quantos pontos a foto tem, e os pontos que já existem, na posição certa', async () => {
    const { detalhes } = await abrir('cinto-teste');
    expect(within(detalhes).getByText('Pontos de anatomia (1/6)')).toBeInTheDocument();
    const marcador = within(detalhes).getByRole('button', { name: 'Ponto A: Porta-pregos, em 50% × 50%' });
    expect(marcador).toHaveStyle({ left: '50%', top: '50%' });
    expect(within(detalhes).getByLabelText('Legenda do ponto A')).toHaveValue('Porta-pregos');
  });

  it('tocar na foto cria um ponto na posição, e leva o foco para a legenda', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    expect(pontos()).toEqual([{ x: 50, y: 50, texto: '' }]);
    expect(screen.getByLabelText('Legenda do ponto A')).toHaveFocus();
    expect(screen.getByText('Pontos de anatomia (1/6)')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Legenda do ponto A'), { target: { value: 'Fivela e argola de metal' } });
    expect(pontos()[0].texto).toBe('Fivela e argola de metal');
    tocar(10, 20);
    expect(pontos()[1]).toEqual({ x: 0, y: 0, texto: '' });
    expect(screen.getByLabelText('Legenda do ponto B')).toHaveFocus();
  });

  it('no máximo 6 pontos: depois disso avisa e não cria mais', async () => {
    const { tocar, pontos } = await abrir();
    for (let i = 0; i < 6; i += 1) tocar(20 + i * 10, 40);
    expect(pontos()).toHaveLength(6);
    expect(screen.getByRole('status')).toHaveTextContent('Esta foto já tem os 6 pontos permitidos. Remova um para criar outro.');
    tocar(100, 60);
    expect(pontos()).toHaveLength(6);
  });

  it('arrastar um ponto o move (em % da foto, sem sair dela); soltar encerra o arrasto', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    const marcador = screen.getByRole('button', { name: /^Ponto A/ });
    fireEvent.pointerDown(marcador, { pointerId: 1, clientX: 110, clientY: 70 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 60, clientY: 40 });
    expect(pontos()[0]).toMatchObject({ x: 25, y: 20 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 900, clientY: -50 });
    expect(pontos()[0]).toMatchObject({ x: 100, y: 0 });
    fireEvent.pointerUp(marcador, { pointerId: 1 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 110, clientY: 70 });
    expect(pontos()[0]).toMatchObject({ x: 100, y: 0 });
  });

  it('mover o mouse sem apertar não move nada', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    fireEvent.pointerMove(screen.getByRole('button', { name: /^Ponto A/ }), { pointerId: 1, clientX: 60, clientY: 40 });
    expect(pontos()[0]).toMatchObject({ x: 50, y: 50 });
  });

  it('com o teclado: setas movem 1%, Shift+seta 5%, Delete remove', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    const marcador = screen.getByRole('button', { name: /^Ponto A/ });
    fireEvent.keyDown(marcador, { key: 'ArrowRight' });
    fireEvent.keyDown(marcador, { key: 'ArrowDown', shiftKey: true });
    expect(pontos()[0]).toMatchObject({ x: 51, y: 55 });
    fireEvent.keyDown(marcador, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(marcador, { key: 'ArrowUp' });
    expect(pontos()[0]).toMatchObject({ x: 46, y: 54 });
    fireEvent.keyDown(marcador, { key: 'Enter' });
    expect(pontos()[0]).toMatchObject({ x: 46, y: 54 });
    fireEvent.keyDown(marcador, { key: 'Delete' });
    expect(pontos()).toEqual([]);
  });

  it('os campos de posição (alternativa a arrastar) mudam o ponto e não passam de 0–100', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    fireEvent.change(screen.getByLabelText('Horizontal do ponto A (%)'), { target: { value: '12.5' } });
    fireEvent.change(screen.getByLabelText('Vertical do ponto A (%)'), { target: { value: '140' } });
    expect(pontos()[0]).toMatchObject({ x: 12.5, y: 100 });
  });

  it('"Remover" tira o ponto, e as letras dos outros se ajustam', async () => {
    const { tocar, pontos } = await abrir();
    tocar(30, 40);
    tocar(60, 50);
    fireEvent.change(screen.getByLabelText('Legenda do ponto B'), { target: { value: 'Argola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remover o ponto A' }));
    expect(pontos()).toEqual([{ x: 25, y: 30, texto: 'Argola' }]);
    expect(screen.getByLabelText('Legenda do ponto A')).toHaveValue('Argola');
    expect(screen.queryByLabelText('Legenda do ponto B')).toBeNull();
  });

  it('um ponto sem legenda é lembrado no nome do botão, e a validação da publicação o cobra', async () => {
    const { tocar, central } = await abrir();
    tocar(110, 70);
    expect(screen.getByRole('button', { name: 'Ponto A: sem legenda, em 50% × 50%' })).toBeInTheDocument();
    const { validarTrabalho } = await import('@/lib/painel/validar');
    expect(validarTrabalho(central.obter().base!, central.obter().rascunho!).map((p) => p.mensagem)).toContain('Fotos, foto 1, pontos, ponto 1, legenda: Campo obrigatório');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/pontos.test.ts src/componentes/painel/EditorDePontos.test.tsx`
Expected: FAIL: `pontos.test.ts` com `Cannot find module './pontos'`, e os 9 testes de `EditorDePontos.test.tsx` (o editor de produto ainda não tem editor de pontos).

- [ ] **Step 3: Implementar**

`src/lib/painel/pontos.ts`:
```ts
import type { Ponto } from '../conteudo/esquemas';
import { comItem, semItem } from './listas';

/** Os pontos de anatomia (spec §6.2 e §9.4): posição em % da foto, legenda, no máximo 6 por foto. */
export const LIMITE_DE_PONTOS = 6;

/** Passo das setas do teclado ao mover um ponto, e o passo grande (com Shift), em % da foto. */
export const PASSO_PEQUENO = 1;
export const PASSO_GRANDE = 5;

const entre0e100 = (n: number) => Math.min(100, Math.max(0, n));
const umaCasa = (n: number) => Math.round(n * 10) / 10;

/** Limita uma coordenada ao intervalo 0–100 e a uma casa decimal; entrada que não é número vira 0. */
export function coordenada(valor: number): number {
  return Number.isFinite(valor) ? umaCasa(entre0e100(valor)) : 0;
}

type Caixa = { left: number; top: number; width: number; height: number };

/** Onde caiu um toque ou clique, em % da foto (a caixa é a da própria imagem). Fora dela, vai para a borda mais próxima. */
export function posicaoNaFoto(caixa: Caixa, clientX: number, clientY: number): { x: number; y: number } {
  if (caixa.width <= 0 || caixa.height <= 0) return { x: 50, y: 50 };
  return { x: coordenada(((clientX - caixa.left) / caixa.width) * 100), y: coordenada(((clientY - caixa.top) / caixa.height) * 100) };
}

/** Um ponto novo, sem legenda ainda (a pessoa a escreve em seguida). Com 6 pontos, a lista fica como está. */
export function adicionarPonto(pontos: readonly Ponto[], x: number, y: number): Ponto[] {
  if (pontos.length >= LIMITE_DE_PONTOS) return [...pontos];
  return [...pontos, { x: coordenada(x), y: coordenada(y), texto: '' }];
}

export function moverPonto(pontos: readonly Ponto[], indice: number, x: number, y: number): Ponto[] {
  const atual = pontos[indice];
  return atual ? comItem(pontos, indice, { ...atual, x: coordenada(x), y: coordenada(y) }) : [...pontos];
}

export function moverPontoPorPasso(pontos: readonly Ponto[], indice: number, dx: number, dy: number): Ponto[] {
  const atual = pontos[indice];
  return atual ? moverPonto(pontos, indice, atual.x + dx, atual.y + dy) : [...pontos];
}

export function textoDoPonto(pontos: readonly Ponto[], indice: number, texto: string): Ponto[] {
  const atual = pontos[indice];
  return atual ? comItem(pontos, indice, { ...atual, texto }) : [...pontos];
}

export function removerPonto(pontos: readonly Ponto[], indice: number): Ponto[] {
  return semItem(pontos, indice);
}

/** O passo de uma tecla de seta (`dx`, `dy` em -1, 0 ou 1). */
export function passoDaSeta(tecla: string, grande: boolean): { dx: number; dy: number } | null {
  const passo = grande ? PASSO_GRANDE : PASSO_PEQUENO;
  switch (tecla) {
    case 'ArrowLeft':
      return { dx: -passo, dy: 0 };
    case 'ArrowRight':
      return { dx: passo, dy: 0 };
    case 'ArrowUp':
      return { dx: 0, dy: -passo };
    case 'ArrowDown':
      return { dx: 0, dy: passo };
    default:
      return null;
  }
}
```

`src/componentes/painel/EditorDePontos.tsx`:
```tsx
'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto, Ponto } from '@/lib/conteudo/esquemas';
import {
  adicionarPonto,
  LIMITE_DE_PONTOS,
  moverPonto,
  moverPontoPorPasso,
  passoDaSeta,
  posicaoNaFoto,
  removerPonto,
  textoDoPonto,
  coordenada,
} from '@/lib/painel/pontos';
import { AVISO, BOTAO_PERIGO, CAMPO, ROTULO } from './classes';
import { useUrlDaFoto } from './useUrlDaFoto';
import { useChavesEstaveis } from './useChavesEstaveis';

type Props = {
  foto: Foto;
  /** Muda os pontos da foto: recebe a função que transforma a lista atual. */
  mudar: (transformar: (pontos: Ponto[]) => Ponto[]) => void;
};

/**
 * Os pontos de anatomia de uma foto (spec §9.4): tocar na foto cria um ponto com legenda, arrastar o move (ou as setas do
 * teclado, ou os campos de posição), até 6. As coordenadas são em % da própria foto, como na página do produto.
 */
export function EditorDePontos({ foto, mudar }: Props) {
  const src = useUrlDaFoto(foto.arquivo, 800);
  const pontos = foto.pontos;
  const imagem = useRef<HTMLImageElement>(null);
  const arrastando = useRef<number | null>(null);
  const { chaves, aoAdicionar, aoRemover } = useChavesEstaveis(pontos.length);
  const [ativo, setAtivo] = useState<number | null>(null);
  const [focarUltimo, setFocarUltimo] = useState(false);
  const cheio = pontos.length >= LIMITE_DE_PONTOS;

  useEffect(() => {
    if (!focarUltimo) return;
    setFocarUltimo(false);
    document.getElementById(`ponto-${chaves[chaves.length - 1]}-texto`)?.focus();
  }, [focarUltimo, chaves]);

  const posicao = (clientX: number, clientY: number) => posicaoNaFoto(imagem.current!.getBoundingClientRect(), clientX, clientY);

  function criar(evento: MouseEvent<HTMLImageElement>) {
    if (cheio) return;
    const { x, y } = posicao(evento.clientX, evento.clientY);
    mudar((lista) => adicionarPonto(lista, x, y));
    aoAdicionar();
    setAtivo(pontos.length);
    setFocarUltimo(true);
  }

  function aoApertar(evento: PointerEvent<HTMLButtonElement>, i: number) {
    arrastando.current = i;
    setAtivo(i);
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
  }

  function aoArrastar(evento: PointerEvent<HTMLButtonElement>, i: number) {
    if (arrastando.current !== i) return;
    const { x, y } = posicao(evento.clientX, evento.clientY);
    mudar((lista) => moverPonto(lista, i, x, y));
  }

  function aoTecla(evento: KeyboardEvent<HTMLButtonElement>, i: number) {
    const passo = passoDaSeta(evento.key, evento.shiftKey);
    if (passo) {
      evento.preventDefault();
      mudar((lista) => moverPontoPorPasso(lista, i, passo.dx, passo.dy));
    } else if (evento.key === 'Delete' || evento.key === 'Backspace') {
      evento.preventDefault();
      remover(i);
    }
  }

  function remover(i: number) {
    mudar((lista) => removerPonto(lista, i));
    aoRemover(i);
    setAtivo(null);
  }

  return (
    <details className="mt-3 border border-borda bg-white">
      <summary className="flex min-h-11 cursor-pointer items-center px-3 font-mono text-xs uppercase text-marinho">
        Pontos de anatomia ({pontos.length}/{LIMITE_DE_PONTOS})
      </summary>
      <div className="grid gap-3 p-3">
        <p className="text-sm text-cinza">Toque na foto para criar um ponto e escreva a legenda. Arraste o ponto para movê-lo, ou use as setas do teclado com o ponto em foco (Shift anda mais). Até {LIMITE_DE_PONTOS} pontos.</p>
        {cheio && (
          <p role="status" className={AVISO}>
            Esta foto já tem os {LIMITE_DE_PONTOS} pontos permitidos. Remova um para criar outro.
          </p>
        )}
        <div className="relative mx-auto w-full max-w-md bg-fundo-foto">
          {src && (
            // Sem o recorte quadrado: a imagem aparece inteira e as coordenadas valem para ela, como na página do produto.
            <img ref={imagem} src={src} alt={`Foto para marcar os pontos: ${foto.alt}`} onClick={criar} className="block h-auto w-full cursor-crosshair select-none mix-blend-multiply" draggable={false} />
          )}
          {pontos.map((ponto, i) => (
            <button
              key={chaves[i]}
              type="button"
              aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto || 'sem legenda'}, em ${ponto.x}% × ${ponto.y}%`}
              aria-pressed={ativo === i}
              onPointerDown={(e) => aoApertar(e, i)}
              onPointerMove={(e) => aoArrastar(e, i)}
              onPointerUp={() => (arrastando.current = null)}
              onPointerCancel={() => (arrastando.current = null)}
              onKeyDown={(e) => aoTecla(e, i)}
              onFocus={() => setAtivo(i)}
              className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center"
              style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
            >
              <Marcador indice={i} ativo={ativo === i} />
            </button>
          ))}
        </div>

        {pontos.length > 0 && (
          <ul className="grid gap-3">
            {pontos.map((ponto, i) => (
              <li key={chaves[i]} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[auto_minmax(0,1fr)_5.5rem_5.5rem_auto] sm:items-end">
                <span className="hidden sm:flex sm:min-h-11 sm:items-center">
                  <Marcador indice={i} tamanho="pequeno" ativo={ativo === i} />
                </span>
                <div>
                  <label htmlFor={`ponto-${chaves[i]}-texto`} className={ROTULO}>
                    Legenda do ponto {letraPonto(i)}
                  </label>
                  <input id={`ponto-${chaves[i]}-texto`} value={ponto.texto} onChange={(e) => mudar((lista) => textoDoPonto(lista, i, e.target.value))} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor={`ponto-${chaves[i]}-x`} className={ROTULO}>
                    Horizontal do ponto {letraPonto(i)} (%)
                  </label>
                  <input
                    id={`ponto-${chaves[i]}-x`}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={ponto.x}
                    onChange={(e) => mudar((lista) => moverPonto(lista, i, coordenada(Number(e.target.value)), lista[i]?.y ?? 0))}
                    className={`${CAMPO} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor={`ponto-${chaves[i]}-y`} className={ROTULO}>
                    Vertical do ponto {letraPonto(i)} (%)
                  </label>
                  <input
                    id={`ponto-${chaves[i]}-y`}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={ponto.y}
                    onChange={(e) => mudar((lista) => moverPonto(lista, i, lista[i]?.x ?? 0, coordenada(Number(e.target.value))))}
                    className={`${CAMPO} font-mono`}
                  />
                </div>
                <button type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} px-3`}>
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
```

`src/componentes/painel/SecaoFotos.tsx` (o que muda: cada foto ganha o editor de pontos):
```diff
--- a/src/componentes/painel/SecaoFotos.tsx
+++ b/src/componentes/painel/SecaoFotos.tsx
@@ -7,6 +7,7 @@
 import { comItem, semItem, trocar } from '@/lib/painel/listas';
 import { definirProduto, guardarFoto, produtoAtual } from '@/lib/painel/rascunho';
 import { AVISO, BOTAO_ICONE, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO, TITULO_DE_SECAO } from './classes';
+import { EditorDePontos } from './EditorDePontos';
 import { FotoDoPainel } from './FotoDoPainel';
 import type { PropsDaSecao } from './SecaoBasico';
 import { useCentral, usePainel } from './ProvedorDoPainel';
@@ -88,6 +89,10 @@
                 {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Capa</span>}
                 {foto.arquivo in novas && <span className={`${SELO} text-marinho`}>Nova, ainda não publicada</span>}
               </p>
+              <EditorDePontos
+                foto={foto}
+                mudar={(transformar) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, { ...p.fotos[i], pontos: transformar(p.fotos[i].pontos) }) }))}
+              />
             </div>
             <div className="flex gap-2">
               <button
```

`vitest.setup.ts` (o que muda):
```diff
--- a/vitest.setup.ts
+++ b/vitest.setup.ts
@@ -70,3 +70,15 @@
   URL.createObjectURL = () => `blob:teste-${(contador += 1)}`;
   URL.revokeObjectURL = () => {};
 }
+
+// Versões antigas do jsdom não têm PointerEvent (o painel arrasta os pontos de anatomia com ele).
+if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
+  class PointerEventFalso extends MouseEvent {
+    readonly pointerId: number;
+    constructor(tipo: string, init: PointerEventInit = {}) {
+      super(tipo, init);
+      this.pointerId = init.pointerId ?? 1;
+    }
+  }
+  window.PointerEvent = PointerEventFalso as unknown as typeof PointerEvent;
+}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1004 testes passando em 125 arquivos (984 + 20 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/painel src/lib/painel vitest.setup.ts
git commit -m "feat: pontos de anatomia sobre a foto (tocar, arrastar, setas e campos numéricos)"
```

---

### Task 14: O montador de grade

**Files:**
- Create: `src/lib/painel/grade-editor.ts`
- Test: `src/lib/painel/grade-editor.test.ts`
- Create: `src/componentes/painel/EditorDeEixo.tsx`
- Create: `src/componentes/painel/MatrizDeDisponibilidade.tsx`
- Create: `src/componentes/painel/SecaoGrade.tsx`
- Test: `src/componentes/painel/SecaoGrade.test.tsx`
- Modify: `src/componentes/painel/EditorDeProduto.tsx`

**Interfaces:**
- Consumes: `trocar`, `semItem`, `comItem` (Tarefa 10), `useChavesEstaveis`, `DialogoConfirmacao`, `rotuloValor` (`src/lib/grade/resumo.ts`).
- Produces:
  - `grade-editor.ts`, tudo sobre `Grade` e sempre devolvendo uma grade nova: `formaDaGrade`, `definirForma`, `perdaAoMudarForma`, `definirNomeDoEixo`, `definirTipoDoEixo`, `adicionarValorDeTexto`, `rotulosDeUmaLista`, `colarLista`, `definirCamposDoValor`, `moverValor`, `removerValor`, `alternarCor`, `alternarIndisponivel`, `estaDisponivel`, `lembretesDaGrade`, `GRADE_VAZIA`, `eixoVazio`;
  - `EditorDeEixo`, `MatrizDeDisponibilidade` e `SecaoGrade`.

**Regras (spec §6.3 e §9.3):**
- **O montador é um passo a passo:** (1) forma (`sem variação`, `um eixo`, `dois eixos`); (2) eixo principal (as linhas da tabela do lojista); (3) eixo secundário (as colunas), só com dois eixos; (4) as combinações que não existem. O `indisponiveis` só existe com dois eixos.
- **Mudar a forma que apaga alguma coisa pede confirmação**, dizendo quantos itens somem ("apaga N itens da grade"). Sem variação perde os dois eixos; um eixo perde o secundário e as combinações; ampliar não apaga nada. **Trocar o tipo de um eixo (texto ↔ cor) também apaga os valores dele** e pede confirmação, porque os valores mudam de sentido.
- **Eixo de texto:** cada valor tem rótulo e, **só no eixo principal**, medida e referência (vazio apaga o campo). O id nasce do rótulo (`Nº 02` → `n-02`), ganha sufixo se repetir e **não muda mais**; "Adicionar valor" e "Colar lista" (`02, 03, 04`, ou um por linha; pula vazios e os rótulos que o eixo já tem) criam valores; ↑ ↓ reordenam com o foco acompanhando; "Remover" tira (e leva junto as combinações indisponíveis dele).
- **Eixo de cor:** as cores vêm da paleta do catálogo (marcar e desmarcar); o id do valor é o id da cor.
- **Matriz do passo 4:** o eixo principal nas linhas e o secundário nas colunas; cada célula é um botão de 44 px (`aria-pressed`, "Nº 02, Azul: indisponível") que alterna entre disponível e indisponível; as indisponíveis ficam hachuradas, como na grade do lojista.
- **Lembretes (não bloqueiam; quem bloqueia é a validação da publicação):** "Dê um nome ao eixo principal.", "O eixo principal precisa de pelo menos um valor.", "Há valor sem rótulo no eixo principal." e "Há dois valores com o mesmo rótulo no eixo principal." (e os mesmos para o secundário).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/grade-editor.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { esquemaGrade, type Grade } from '../conteudo/esquemas';
import { chavesValidas } from '../grade/celulas';
import { gradeTamanhoCor } from '../conteudo/exemplo';
import {
  adicionarValorDeTexto,
  alternarCor,
  alternarIndisponivel,
  colarLista,
  definirCamposDoValor,
  definirForma,
  definirNomeDoEixo,
  definirTipoDoEixo,
  eixoVazio,
  estaDisponivel,
  formaDaGrade,
  GRADE_VAZIA,
  lembretesDaGrade,
  moverValor,
  perdaAoMudarForma,
  removerValor,
  rotulosDeUmaLista,
} from './grade-editor';

const completa = (): Grade => gradeTamanhoCor();
const ids = (g: Grade, eixo: 'principal' | 'secundario') => g[eixo]?.valores.map((v) => v.id);

describe('forma da grade (passo 1)', () => {
  it('reconhece sem variação, um eixo e dois eixos', () => {
    expect(formaDaGrade(GRADE_VAZIA)).toBe('sem');
    expect(formaDaGrade({ ...completa(), secundario: null, indisponiveis: [] })).toBe('um');
    expect(formaDaGrade(completa())).toBe('dois');
  });

  it('ampliar cria o eixo que falta: "Tamanho" de texto e "Cor" de cor', () => {
    const um = definirForma(GRADE_VAZIA, 'um');
    expect(um).toEqual({ principal: { nome: 'Tamanho', tipo: 'texto', valores: [] }, secundario: null, indisponiveis: [] });
    expect(definirForma(um, 'dois').secundario).toEqual({ nome: 'Cor', tipo: 'cor', valores: [] });
    expect(formaDaGrade(definirForma(GRADE_VAZIA, 'dois'))).toBe('dois');
  });

  it('reduzir tira o que sobra: de dois para um perde o secundário e as combinações; para "sem", tudo', () => {
    const um = definirForma(completa(), 'um');
    expect(um.secundario).toBeNull();
    expect(um.indisponiveis).toEqual([]);
    expect(um.principal).toEqual(completa().principal);
    expect(definirForma(completa(), 'sem')).toEqual(GRADE_VAZIA);
  });

  it('manter ou ampliar não perde nada; o que se perde ao reduzir é contado', () => {
    expect(definirForma(completa(), 'dois')).toEqual(completa());
    expect(perdaAoMudarForma(completa(), 'dois')).toBe(0);
    expect(perdaAoMudarForma(completa(), 'um')).toBe(2 + 1);
    expect(perdaAoMudarForma(completa(), 'sem')).toBe(3 + 2);
    expect(perdaAoMudarForma(GRADE_VAZIA, 'dois')).toBe(0);
  });

  it('o resultado de definirForma nunca altera a grade original', () => {
    const original = completa();
    definirForma(original, 'sem');
    expect(original).toEqual(completa());
  });
});

describe('eixos', () => {
  it('o nome do eixo muda sem tocar nos valores', () => {
    expect(definirNomeDoEixo(completa(), 'principal', 'Comprimento').principal?.nome).toBe('Comprimento');
    expect(definirNomeDoEixo(GRADE_VAZIA, 'principal', 'X')).toEqual(GRADE_VAZIA);
  });

  it('trocar o tipo do eixo recomeça os valores e limpa as combinações dele', () => {
    const g = definirTipoDoEixo(completa(), 'secundario', 'texto');
    expect(g.secundario).toEqual({ nome: 'Cor', tipo: 'texto', valores: [] });
    expect(g.indisponiveis).toEqual([]);
    expect(definirTipoDoEixo(completa(), 'secundario', 'cor')).toEqual(completa());
    const principal = definirTipoDoEixo(completa(), 'principal', 'cor');
    expect(principal.principal?.valores).toEqual([]);
    expect(principal.indisponiveis).toEqual([]);
  });
});

describe('valores de texto', () => {
  it('o id nasce do rótulo, e repetido ganha sufixo', () => {
    let g = definirForma(GRADE_VAZIA, 'um');
    g = adicionarValorDeTexto(g, 'principal', 'Nº 02');
    g = adicionarValorDeTexto(g, 'principal', 'N° 02');
    g = adicionarValorDeTexto(g, 'principal', '  Grande  ');
    expect(g.principal?.valores).toEqual([
      { id: 'n-02', rotulo: 'Nº 02' },
      { id: 'n-02-2', rotulo: 'N° 02' },
      { id: 'grande', rotulo: 'Grande' },
    ]);
  });

  it('rótulo vazio não cria nada; rótulo só com símbolos ganha um id genérico', () => {
    const g = definirForma(GRADE_VAZIA, 'um');
    expect(adicionarValorDeTexto(g, 'principal', '   ')).toBe(g);
    expect(adicionarValorDeTexto(g, 'principal', '???').principal?.valores).toEqual([{ id: 'valor', rotulo: '???' }]);
  });

  it('não adiciona texto num eixo de cor', () => {
    const g = completa();
    expect(adicionarValorDeTexto(g, 'secundario', 'Roxo')).toBe(g);
  });

  it('o id não muda quando o rótulo é editado (spec §6.3)', () => {
    const g = definirCamposDoValor(completa(), 'principal', 0, { rotulo: 'Número 2' });
    expect(g.principal?.valores[0]).toEqual({ id: 'n-02', rotulo: 'Número 2', medida: '1,5 × 33 cm', ref: '1593' });
  });
});

describe('colar lista', () => {
  it('"02, 03, 04" cria os valores de uma vez', () => {
    const g = colarLista(definirForma(GRADE_VAZIA, 'um'), 'principal', '02, 03, 04');
    expect(g.principal?.valores).toEqual([
      { id: '02', rotulo: '02' },
      { id: '03', rotulo: '03' },
      { id: '04', rotulo: '04' },
    ]);
  });

  it('aceita vírgula, ponto e vírgula, linhas e tabulações, ignora vazios e repetidos', () => {
    expect(rotulosDeUmaLista('P; M\nG\t GG,, ,M, g')).toEqual(['P', 'M', 'G', 'GG']);
    expect(rotulosDeUmaLista('   ')).toEqual([]);
  });

  it('pula o que o eixo já tem e continua a numeração dos ids', () => {
    const g = colarLista(colarLista(definirForma(GRADE_VAZIA, 'um'), 'principal', 'Nº 02, Nº 03'), 'principal', 'nº 03, Nº 04');
    expect(g.principal?.valores.map((v) => v.rotulo)).toEqual(['Nº 02', 'Nº 03', 'Nº 04']);
    expect(ids(g, 'principal')).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('não vale para eixo de cor', () => {
    const g = completa();
    expect(colarLista(g, 'secundario', 'Roxo, Rosa')).toBe(g);
  });
});

describe('medida e referência (só no eixo principal)', () => {
  it('edita os dois campos, e vazio apaga o campo em vez de guardar texto vazio', () => {
    let g = definirCamposDoValor(completa(), 'principal', 1, { medida: '2 × 36 cm', ref: '9999' });
    expect(g.principal?.valores[1]).toEqual({ id: 'n-03', rotulo: 'Nº 03', medida: '2 × 36 cm', ref: '9999' });
    g = definirCamposDoValor(g, 'principal', 1, { medida: '  ', ref: '' });
    expect(g.principal?.valores[1]).toEqual({ id: 'n-03', rotulo: 'Nº 03' });
  });

  it('o eixo secundário não ganha medida nem referência', () => {
    const g = definirForma(GRADE_VAZIA, 'dois');
    const comTexto = definirTipoDoEixo(adicionarValorDeTexto(definirTipoDoEixo(g, 'secundario', 'texto'), 'secundario', 'Liso'), 'secundario', 'texto');
    const tentativa = definirCamposDoValor(comTexto, 'secundario', 0, { medida: '1 cm', ref: '1', rotulo: 'Estampado' });
    expect(tentativa.secundario?.valores[0]).toEqual({ id: 'liso', rotulo: 'Estampado' });
  });

  it('o rótulo de um valor de cor vem da paleta e não se edita', () => {
    const g = definirCamposDoValor(completa(), 'secundario', 0, { rotulo: 'Pretíssimo' });
    expect(g.secundario?.valores[0]).toEqual({ id: 'preto' });
  });

  it('índice fora do eixo não faz nada', () => {
    const g = completa();
    expect(definirCamposDoValor(g, 'principal', 9, { ref: '1' })).toBe(g);
  });
});

describe('ordem e remoção de valores', () => {
  it('sobe e desce valores, e a lista de combinações segue válida', () => {
    const g = moverValor(completa(), 'principal', 0, 1);
    expect(ids(g, 'principal')).toEqual(['n-03', 'n-02', 'n-04']);
    expect(moverValor(g, 'principal', 0, -1)).toEqual(g);
    expect(esquemaGrade.safeParse(g).success).toBe(true);
  });

  it('remover um valor tira também as combinações indisponíveis que o citam', () => {
    const sem = removerValor(completa(), 'principal', 0);
    expect(ids(sem, 'principal')).toEqual(['n-03', 'n-04']);
    expect(sem.indisponiveis).toEqual([]);
    const semAzul = removerValor(completa(), 'secundario', 1);
    expect(semAzul.indisponiveis).toEqual([]);
    const outro = removerValor(completa(), 'secundario', 0);
    expect(outro.indisponiveis).toEqual(['n-02|azul']);
  });

  it('remover o último valor deixa o eixo vazio (a validação da publicação cobra depois)', () => {
    let g = definirForma(GRADE_VAZIA, 'um');
    g = adicionarValorDeTexto(g, 'principal', 'Único');
    expect(removerValor(g, 'principal', 0).principal?.valores).toEqual([]);
  });
});

describe('cores da paleta', () => {
  it('liga e desliga cores no eixo de cor, na ordem em que foram ligadas', () => {
    let g = definirForma(GRADE_VAZIA, 'dois');
    g = alternarCor(g, 'secundario', 'azul');
    g = alternarCor(g, 'secundario', 'preto');
    expect(ids(g, 'secundario')).toEqual(['azul', 'preto']);
    g = alternarCor(g, 'secundario', 'azul');
    expect(ids(g, 'secundario')).toEqual(['preto']);
  });

  it('desligar uma cor limpa as combinações dela', () => {
    expect(alternarCor(completa(), 'secundario', 'azul').indisponiveis).toEqual([]);
  });

  it('não vale para eixo de texto', () => {
    const g = completa();
    expect(alternarCor(g, 'principal', 'preto')).toBe(g);
  });
});

describe('matriz de disponibilidade (passo 4)', () => {
  it('um clique alterna a célula; a ordem fica a da matriz', () => {
    let g = completa();
    expect(estaDisponivel(g, 'n-02', 'azul')).toBe(false);
    g = alternarIndisponivel(g, 'n-04', 'preto');
    g = alternarIndisponivel(g, 'n-03', 'azul');
    expect(g.indisponiveis).toEqual(['n-02|azul', 'n-03|azul', 'n-04|preto']);
    g = alternarIndisponivel(g, 'n-02', 'azul');
    expect(g.indisponiveis).toEqual(['n-03|azul', 'n-04|preto']);
    expect(estaDisponivel(g, 'n-02', 'azul')).toBe(true);
  });

  it('com um eixo só não há combinações', () => {
    const g = definirForma(completa(), 'um');
    expect(alternarIndisponivel(g, 'n-02', 'azul')).toBe(g);
  });

  it('as células que o lojista pode preencher acompanham a matriz', () => {
    const g = alternarIndisponivel(completa(), 'n-03', 'preto');
    expect(chavesValidas(g)).toEqual(['n-02|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });
});

describe('lembretes', () => {
  it('uma grade boa não tem lembrete', () => {
    expect(lembretesDaGrade(completa())).toEqual([]);
    expect(lembretesDaGrade(GRADE_VAZIA)).toEqual([]);
  });

  it('eixo sem nome, sem valores, valor sem rótulo e rótulos repetidos', () => {
    let g = definirForma(GRADE_VAZIA, 'dois');
    expect(lembretesDaGrade(definirNomeDoEixo(g, 'principal', ' '))).toEqual(['Dê um nome ao eixo principal.', 'O eixo principal precisa de pelo menos um valor.', 'O eixo secundário precisa de pelo menos um valor.']);
    g = colarLista(g, 'principal', 'A, B');
    g = definirCamposDoValor(g, 'principal', 1, { rotulo: 'a' });
    expect(lembretesDaGrade(g)).toContain('Há dois valores com o mesmo rótulo no eixo principal.');
    g = definirCamposDoValor(g, 'principal', 1, { rotulo: '' });
    expect(lembretesDaGrade(g)).toContain('Há valor sem rótulo no eixo principal.');
  });

  it('um eixo vazio criado à mão tem o formato certo', () => {
    expect(eixoVazio('Tamanho', 'texto')).toEqual({ nome: 'Tamanho', tipo: 'texto', valores: [] });
  });
});
```

`src/componentes/painel/SecaoGrade.test.tsx`:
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

async function abrir(id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto />);
  const grade = () => within(screen.getByRole('region', { name: 'Grade' }));
  const gradeDe = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!.grade;
  return { ...painel, grade, gradeDe };
}

const ids = (valores: { id: string }[] | undefined) => valores?.map((v) => v.id);

describe('SecaoGrade (montador, spec §9.3)', () => {
  describe('passo 1: forma', () => {
    it('mostra a forma atual do produto', async () => {
      const { grade } = await abrir();
      expect(grade().getByRole('radio', { name: /Dois eixos/ })).toBeChecked();
      expect(grade().getByRole('radio', { name: /Sem variação/ })).not.toBeChecked();
    });

    it('ampliar de "sem variação" para "um eixo" cria o eixo principal "Tamanho", sem pedir confirmação', async () => {
      const { grade, gradeDe } = await abrir('cinto-teste');
      expect(grade().getByRole('radio', { name: /Sem variação/ })).toBeChecked();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      expect(gradeDe().principal).toEqual({ nome: 'Tamanho', tipo: 'texto', valores: [] });
      expect(screen.queryByRole('dialog', { name: 'Mudar a forma da grade?' })).toBeNull();
      expect(grade().getByRole('heading', { name: /2\. Eixo principal/ })).toBeInTheDocument();
      expect(grade().queryByRole('heading', { name: /3\. Eixo secundário/ })).toBeNull();
    });

    it('reduzir uma grade com dados pede confirmação, mostra quanto se perde e só então muda', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      const dialogo = screen.getByRole('dialog', { name: 'Mudar a forma da grade?' });
      expect(within(dialogo).getByText(/apaga 3 itens da grade/)).toBeInTheDocument();
      expect(gradeDe().secundario).not.toBeNull();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Mudar e apagar' }));
      expect(gradeDe()).toMatchObject({ secundario: null, indisponiveis: [] });
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04']);
    });

    it('cancelar a redução deixa tudo como estava', async () => {
      const { grade, gradeDe, central } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Sem variação/ }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Mudar a forma da grade?' })).getByRole('button', { name: 'Cancelar' }));
      expect(gradeDe().principal).not.toBeNull();
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  describe('passo 2: eixo principal', () => {
    it('mostra o nome, o tipo e os valores com rótulo, medida e REF', async () => {
      const { grade } = await abrir();
      expect(grade().getByLabelText('Nome do eixo principal')).toHaveValue('Tamanho');
      expect(grade().getByLabelText('Tipo do eixo principal')).toHaveValue('texto');
      expect(grade().getByLabelText('Rótulo do valor 2 do eixo principal')).toHaveValue('Nº 03');
      expect(grade().getByLabelText('Medida do valor 2')).toHaveValue('1,5 × 36 cm');
      expect(grade().getByLabelText('REF do valor 2')).toHaveValue('1594');
    });

    it('edita o nome do eixo, o rótulo (o id não muda), a medida e a REF', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Nome do eixo principal'), { target: { value: 'Comprimento' } });
      fireEvent.change(grade().getByLabelText('Rótulo do valor 1 do eixo principal'), { target: { value: 'Número 2' } });
      fireEvent.change(grade().getByLabelText('Medida do valor 1'), { target: { value: '20 cm' } });
      fireEvent.change(grade().getByLabelText('REF do valor 1'), { target: { value: '1700' } });
      expect(gradeDe().principal).toMatchObject({ nome: 'Comprimento', valores: [{ id: 'n-02', rotulo: 'Número 2', medida: '20 cm', ref: '1700' }, expect.anything(), expect.anything()] });
    });

    it('limpar a medida apaga o campo (não deixa texto vazio no arquivo)', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Medida do valor 1'), { target: { value: '' } });
      expect(gradeDe().principal?.valores[0]).not.toHaveProperty('medida');
    });

    it('adiciona um valor pelo campo (com Enter) e pela lista colada', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Novo valor do eixo principal'), { target: { value: 'Nº 05' } });
      fireEvent.submit(grade().getByLabelText('Novo valor do eixo principal').closest('form')!);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04', 'n-05']);
      expect(grade().getByLabelText('Novo valor do eixo principal')).toHaveValue('');

      fireEvent.change(grade().getByLabelText(/^Colar lista de valores do eixo principal/), { target: { value: 'Nº 06, Nº 07\nNº 05' } });
      fireEvent.click(grade().getByRole('button', { name: 'Criar valores da lista' }));
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-03', 'n-04', 'n-05', 'n-06', 'n-07']);
      expect(grade().getAllByLabelText(/^Rótulo do valor \d+ do eixo principal/)).toHaveLength(6);
    });

    it('sobe, desce e remove valores, e o foco acompanha o valor que subiu', async () => {
      const { grade, gradeDe } = await abrir();
      const descer = grade().getByRole('button', { name: 'Descer o valor 1 do eixo principal' });
      descer.focus();
      fireEvent.click(descer);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-02', 'n-04']);
      expect(document.activeElement).toBe(descer);
      expect(descer).toHaveAccessibleName('Descer o valor 2 do eixo principal');
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-02', 'n-04']);
      expect(gradeDe().indisponiveis).toEqual(['n-02|azul']);
    });

    it('remover um valor tira as combinações indisponíveis que o citam', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
      expect(gradeDe().indisponiveis).toEqual([]);
      expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-04']);
    });

    it('trocar o tipo com valores pede confirmação e recomeça os valores', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Tipo do eixo principal'), { target: { value: 'cor' } });
      const dialogo = screen.getByRole('dialog', { name: 'Trocar o tipo do eixo?' });
      expect(within(dialogo).getByText(/apaga os 3 valores/)).toBeInTheDocument();
      expect(gradeDe().principal?.tipo).toBe('texto');
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Trocar e apagar os valores' }));
      expect(gradeDe().principal).toEqual({ nome: 'Tamanho', tipo: 'cor', valores: [] });
      expect(gradeDe().indisponiveis).toEqual([]);
      expect(grade().getByRole('group', { name: /Cores do eixo principal/ })).toBeInTheDocument();
    });

    it('trocar o tipo de um eixo vazio não pergunta nada', async () => {
      const { grade, gradeDe } = await abrir('cinto-teste');
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      fireEvent.change(grade().getByLabelText('Tipo do eixo principal'), { target: { value: 'cor' } });
      expect(gradeDe().principal?.tipo).toBe('cor');
    });
  });

  describe('passo 3: eixo secundário (cores da paleta)', () => {
    it('mostra as cores da paleta marcadas, sem medida nem REF', async () => {
      const { grade } = await abrir();
      const cores = grade().getByRole('group', { name: /Cores do eixo secundário/ });
      expect(within(cores).getByLabelText('Preto')).toBeChecked();
      expect(within(cores).getByLabelText('Azul')).toBeChecked();
      expect(grade().queryByLabelText(/Medida do valor .*secundário/)).toBeNull();
    });

    it('liga e desliga cores; desligar uma limpa as combinações dela', async () => {
      const { grade, gradeDe } = await abrir();
      const cores = within(grade().getByRole('group', { name: /Cores do eixo secundário/ }));
      fireEvent.click(cores.getByLabelText('Azul'));
      expect(ids(gradeDe().secundario?.valores)).toEqual(['preto']);
      expect(gradeDe().indisponiveis).toEqual([]);
      fireEvent.click(cores.getByLabelText('Azul'));
      expect(ids(gradeDe().secundario?.valores)).toEqual(['preto', 'azul']);
    });

    it('um eixo secundário de texto tem só o rótulo', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.change(grade().getByLabelText('Tipo do eixo secundário'), { target: { value: 'texto' } });
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Trocar o tipo do eixo?' })).getByRole('button', { name: 'Trocar e apagar os valores' }));
      fireEvent.change(grade().getByLabelText('Novo valor do eixo secundário'), { target: { value: 'Liso' } });
      fireEvent.submit(grade().getByLabelText('Novo valor do eixo secundário').closest('form')!);
      expect(gradeDe().secundario).toEqual({ nome: 'Cor', tipo: 'texto', valores: [{ id: 'liso', rotulo: 'Liso' }] });
      expect(grade().queryByLabelText('Medida do valor 1')).toBeInTheDocument();
      expect(grade().queryAllByLabelText(/^Medida do valor/)).toHaveLength(3);
    });
  });

  describe('passo 4: matriz de disponibilidade', () => {
    it('mostra as combinações, e as indisponíveis aparecem marcadas', async () => {
      const { grade } = await abrir();
      const matriz = within(grade().getByRole('region', { name: '4. Combinações que não existem' }));
      expect(matriz.getByRole('button', { name: 'Nº 02, Azul: indisponível' })).toHaveAttribute('aria-pressed', 'true');
      expect(matriz.getByRole('button', { name: 'Nº 02, Preto: disponível' })).toHaveAttribute('aria-pressed', 'false');
      expect(matriz.getAllByRole('button')).toHaveLength(6);
    });

    it('um clique alterna a célula entre disponível e indisponível', async () => {
      const { grade, gradeDe } = await abrir();
      fireEvent.click(grade().getByRole('button', { name: 'Nº 04, Preto: disponível' }));
      expect(gradeDe().indisponiveis).toEqual(['n-02|azul', 'n-04|preto']);
      expect(grade().getByRole('button', { name: 'Nº 04, Preto: indisponível' })).toBeInTheDocument();
      fireEvent.click(grade().getByRole('button', { name: 'Nº 02, Azul: indisponível' }));
      expect(gradeDe().indisponiveis).toEqual(['n-04|preto']);
    });

    it('só existe com dois eixos', async () => {
      const { grade } = await abrir();
      fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Mudar a forma da grade?' })).getByRole('button', { name: 'Mudar e apagar' }));
      expect(grade().queryByRole('heading', { name: /4\. Combinações/ })).toBeNull();
    });

    it('sem valores nos dois eixos, explica em vez de mostrar uma tabela vazia', async () => {
      const { grade } = await abrir('cinto-teste');
      fireEvent.click(grade().getByRole('radio', { name: /Dois eixos/ }));
      expect(grade().getByText('Cadastre valores nos dois eixos para marcar as combinações que não existem.')).toBeInTheDocument();
    });
  });

  it('lembretes do passo a passo (eixo sem valores), sem bloquear nada', async () => {
    const { grade } = await abrir('cinto-teste');
    fireEvent.click(grade().getByRole('radio', { name: /Um eixo/ }));
    expect(grade().getByRole('status')).toHaveTextContent('O eixo principal precisa de pelo menos um valor.');
  });

  it('a grade montada passa na validação da publicação', async () => {
    const { grade, central } = await abrir('cinto-teste');
    fireEvent.click(grade().getByRole('radio', { name: /Dois eixos/ }));
    fireEvent.change(grade().getByLabelText(/^Colar lista de valores do eixo principal/), { target: { value: 'P, M, G' } });
    fireEvent.click(grade().getByRole('button', { name: 'Criar valores da lista' }));
    fireEvent.click(within(grade().getByRole('group', { name: /Cores do eixo secundário/ })).getByLabelText('Preto'));
    fireEvent.click(grade().getByRole('button', { name: 'P, Preto: disponível' }));
    const { validarTrabalho, temErro } = await import('@/lib/painel/validar');
    expect(temErro(validarTrabalho(central.obter().base!, central.obter().rascunho!))).toBe(false);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'cinto-teste')?.grade.indisponiveis).toEqual(['p|preto']);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/grade-editor.test.ts src/componentes/painel/SecaoGrade.test.tsx`
Expected: FAIL: `grade-editor.test.ts` com `Cannot find module './grade-editor'`, e os 21 testes de `SecaoGrade.test.tsx` (o editor de produto ainda não tem a seção de grade).

- [ ] **Step 3: Implementar**

`src/lib/painel/grade-editor.ts`:
```ts
import type { Eixo, Grade, ValorEixo } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';
import { chaveCelula } from '../grade/celulas';
import { comItem, semItem, trocar } from './listas';

/** O montador de grade do painel (spec §6.3 e §9.3): tudo o que muda uma `Grade`, sempre devolvendo uma grade nova. */
export type NomeDoEixo = 'principal' | 'secundario';
export type FormaDaGrade = 'sem' | 'um' | 'dois';
export type TipoDoEixo = Eixo['tipo'];

export const GRADE_VAZIA: Grade = { principal: null, secundario: null, indisponiveis: [] };

export const eixoVazio = (nome: string, tipo: TipoDoEixo): Eixo => ({ nome, tipo, valores: [] });

export function formaDaGrade(grade: Grade): FormaDaGrade {
  if (!grade.principal) return 'sem';
  return grade.secundario ? 'dois' : 'um';
}

/**
 * Muda a forma da grade (passo 1). Ao reduzir, o que sobra de fora some: sem variação perde os dois eixos; um eixo perde o
 * secundário e as combinações indisponíveis. Ao ampliar, nasce o eixo que faltava ("Tamanho" e "Cor").
 */
export function definirForma(grade: Grade, forma: FormaDaGrade): Grade {
  if (forma === 'sem') return { ...GRADE_VAZIA };
  const principal = grade.principal ?? eixoVazio('Tamanho', 'texto');
  if (forma === 'um') return { principal, secundario: null, indisponiveis: [] };
  return { principal, secundario: grade.secundario ?? eixoVazio('Cor', 'cor'), indisponiveis: grade.indisponiveis };
}

/** Quanto a grade perde se for para `forma`: para o aviso "esta mudança apaga N valores". */
export function perdaAoMudarForma(grade: Grade, forma: FormaDaGrade): number {
  const atual = formaDaGrade(grade);
  if (forma === atual) return 0;
  const doPrincipal = grade.principal?.valores.length ?? 0;
  const doSecundario = grade.secundario?.valores.length ?? 0;
  if (forma === 'sem') return doPrincipal + doSecundario;
  if (forma === 'um') return doSecundario + grade.indisponiveis.length;
  return 0;
}

const eixoDe = (grade: Grade, nome: NomeDoEixo): Eixo | null => grade[nome];

function comEixo(grade: Grade, nome: NomeDoEixo, eixo: Eixo): Grade {
  return { ...grade, [nome]: eixo };
}

/** Tira das combinações indisponíveis as que citam um valor que saiu (a combinação "p|s" tem o principal antes e o secundário depois). */
function semCombinacoesDe(indisponiveis: readonly string[], nome: NomeDoEixo, idDoValor: string): string[] {
  const posicao = nome === 'principal' ? 0 : 1;
  return indisponiveis.filter((chave) => chave.split('|')[posicao] !== idDoValor);
}

export function definirNomeDoEixo(grade: Grade, nome: NomeDoEixo, texto: string): Grade {
  const eixo = eixoDe(grade, nome);
  return eixo ? comEixo(grade, nome, { ...eixo, nome: texto }) : grade;
}

/** Trocar o tipo (texto ↔ cor) muda o sentido dos valores, então começa de novo: valores e combinações desse eixo saem. */
export function definirTipoDoEixo(grade: Grade, nome: NomeDoEixo, tipo: TipoDoEixo): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo === tipo) return grade;
  const trocada = comEixo(grade, nome, { ...eixo, tipo, valores: [] });
  return { ...trocada, indisponiveis: eixo.valores.reduce((lista, v) => semCombinacoesDe(lista, nome, v.id), grade.indisponiveis) };
}

/** Um valor de texto novo: o id nasce do rótulo ("Nº 02" → `n-02`), ganha sufixo se repetir e não muda mais (spec §6.3). */
export function adicionarValorDeTexto(grade: Grade, nome: NomeDoEixo, rotulo: string): Grade {
  const eixo = eixoDe(grade, nome);
  const limpo = rotulo.trim();
  if (!eixo || eixo.tipo !== 'texto' || limpo === '') return grade;
  const id = slugUnico(slugify(limpo) || 'valor', eixo.valores.map((v) => v.id));
  return comEixo(grade, nome, { ...eixo, valores: [...eixo.valores, { id, rotulo: limpo }] });
}

/** Os rótulos de uma lista colada ("02, 03, 04", ou um por linha): sem vazios e sem repetir. */
export function rotulosDeUmaLista(texto: string): string[] {
  const vistos = new Set<string>();
  return texto
    .split(/[,;\n\t]+/)
    .map((parte) => parte.trim())
    .filter((parte) => {
      const chave = parte.toLowerCase();
      if (parte === '' || vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });
}

/** "Colar lista" (spec §9.3): cria os valores de uma vez, pulando os rótulos que o eixo já tem. */
export function colarLista(grade: Grade, nome: NomeDoEixo, texto: string): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo !== 'texto') return grade;
  const existentes = new Set(eixo.valores.map((v) => (v.rotulo ?? '').toLowerCase()));
  return rotulosDeUmaLista(texto)
    .filter((rotulo) => !existentes.has(rotulo.toLowerCase()))
    .reduce((atual, rotulo) => adicionarValorDeTexto(atual, nome, rotulo), grade);
}

export type CamposDoValor = { rotulo?: string; medida?: string; ref?: string };

/** Edita rótulo, medida e referência de um valor. `medida` e `ref` só existem no eixo principal (spec §6.3); vazio apaga o campo. */
export function definirCamposDoValor(grade: Grade, nome: NomeDoEixo, indice: number, campos: CamposDoValor): Grade {
  const eixo = eixoDe(grade, nome);
  const atual = eixo?.valores[indice];
  if (!eixo || !atual) return grade;
  const novo: ValorEixo = { ...atual };
  if (campos.rotulo !== undefined && eixo.tipo === 'texto') novo.rotulo = campos.rotulo;
  if (nome === 'principal') {
    for (const campo of ['medida', 'ref'] as const) {
      const valor = campos[campo];
      if (valor === undefined) continue;
      if (valor.trim() === '') delete novo[campo];
      else novo[campo] = valor;
    }
  }
  return comEixo(grade, nome, { ...eixo, valores: comItem(eixo.valores, indice, novo) });
}

export function moverValor(grade: Grade, nome: NomeDoEixo, indice: number, direcao: -1 | 1): Grade {
  const eixo = eixoDe(grade, nome);
  return eixo ? comEixo(grade, nome, { ...eixo, valores: trocar(eixo.valores, indice, direcao) }) : grade;
}

export function removerValor(grade: Grade, nome: NomeDoEixo, indice: number): Grade {
  const eixo = eixoDe(grade, nome);
  const valor = eixo?.valores[indice];
  if (!eixo || !valor) return grade;
  return { ...comEixo(grade, nome, { ...eixo, valores: semItem(eixo.valores, indice) }), indisponiveis: semCombinacoesDe(grade.indisponiveis, nome, valor.id) };
}

/** Liga ou desliga uma cor da paleta num eixo de tipo cor (o id do valor é o id da cor). */
export function alternarCor(grade: Grade, nome: NomeDoEixo, idDaCor: string): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo !== 'cor') return grade;
  const indice = eixo.valores.findIndex((v) => v.id === idDaCor);
  if (indice >= 0) return removerValor(grade, nome, indice);
  return comEixo(grade, nome, { ...eixo, valores: [...eixo.valores, { id: idDaCor }] });
}

const posicaoDe = (eixo: Eixo | null, id: string) => eixo?.valores.findIndex((v) => v.id === id) ?? -1;

/** As combinações indisponíveis na ordem da matriz (linha a linha), para o arquivo não mudar de ordem à toa. */
function emOrdemDaMatriz(grade: Grade, indisponiveis: readonly string[]): string[] {
  const chave = (c: string) => {
    const [p, s] = c.split('|');
    return posicaoDe(grade.principal, p) * 10_000 + posicaoDe(grade.secundario, s);
  };
  return [...indisponiveis].sort((a, b) => chave(a) - chave(b));
}

/** Passo 4: um clique alterna a célula entre disponível e indisponível. Só vale com dois eixos. */
export function alternarIndisponivel(grade: Grade, idPrincipal: string, idSecundario: string): Grade {
  if (!grade.principal || !grade.secundario) return grade;
  const chave = chaveCelula(idPrincipal, idSecundario);
  const lista = grade.indisponiveis.includes(chave) ? grade.indisponiveis.filter((c) => c !== chave) : [...grade.indisponiveis, chave];
  return { ...grade, indisponiveis: emOrdemDaMatriz(grade, lista) };
}

export function estaDisponivel(grade: Grade, idPrincipal: string, idSecundario: string): boolean {
  return !grade.indisponiveis.includes(chaveCelula(idPrincipal, idSecundario));
}

/** Lembretes do passo a passo (não bloqueiam; quem bloqueia é a validação da publicação). */
export function lembretesDaGrade(grade: Grade): string[] {
  const lembretes: string[] = [];
  for (const [nome, rotulo] of [['principal', 'principal'], ['secundario', 'secundário']] as const) {
    const eixo = grade[nome];
    if (!eixo) continue;
    if (eixo.nome.trim() === '') lembretes.push(`Dê um nome ao eixo ${rotulo}.`);
    if (eixo.valores.length === 0) lembretes.push(`O eixo ${rotulo} precisa de pelo menos um valor.`);
    if (eixo.tipo === 'texto') {
      const rotulos = eixo.valores.map((v) => (v.rotulo ?? '').trim().toLowerCase());
      if (rotulos.some((r) => r === '')) lembretes.push(`Há valor sem rótulo no eixo ${rotulo}.`);
      if (new Set(rotulos.filter(Boolean)).size < rotulos.filter(Boolean).length) lembretes.push(`Há dois valores com o mesmo rótulo no eixo ${rotulo}.`);
    }
  }
  return lembretes;
}
```

`src/componentes/painel/EditorDeEixo.tsx`:
```tsx
'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Cor, Eixo, Grade } from '@/lib/conteudo/esquemas';
import {
  adicionarValorDeTexto,
  alternarCor,
  colarLista,
  definirCamposDoValor,
  definirNomeDoEixo,
  definirTipoDoEixo,
  moverValor,
  removerValor,
  type NomeDoEixo,
  type TipoDoEixo,
} from '@/lib/painel/grade-editor';
import { rotuloValor } from '@/lib/grade/resumo';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';
import { useChavesEstaveis } from './useChavesEstaveis';

type Props = {
  nome: NomeDoEixo;
  /** A grade inteira (o eixo é o `nome` dela): precisa para contar quantos valores a lista colada cria. */
  grade: Grade;
  eixo: Eixo;
  cores: Cor[];
  /** Muda a grade do produto: recebe a função que a transforma. */
  mudar: (transformar: (grade: Grade) => Grade) => void;
};

const TITULO: Record<NomeDoEixo, string> = { principal: 'principal', secundario: 'secundário' };

/** Um eixo da grade (passos 2 e 3 do montador, spec §9.3): nome, tipo e valores, com medida e referência só no eixo principal. */
export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
  const titulo = TITULO[nome];
  const comMedidaERef = nome === 'principal';
  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(eixo.valores.length);
  const [novo, setNovo] = useState('');
  const [lista, setLista] = useState('');
  const [tipoPendente, setTipoPendente] = useState<TipoDoEixo | null>(null);

  function adicionar(evento: FormEvent) {
    evento.preventDefault();
    if (novo.trim() === '') return;
    mudar((g) => adicionarValorDeTexto(g, nome, novo));
    aoAdicionar();
    setNovo('');
  }

  function colar() {
    const criados = (colarLista(grade, nome, lista)[nome]?.valores.length ?? 0) - eixo.valores.length;
    mudar((g) => colarLista(g, nome, lista));
    for (let i = 0; i < criados; i += 1) aoAdicionar();
    setLista('');
  }

  function trocarTipo(tipo: TipoDoEixo) {
    if (tipo === eixo.tipo) return;
    if (eixo.valores.length > 0) return setTipoPendente(tipo);
    mudar((g) => definirTipoDoEixo(g, nome, tipo));
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`eixo-${nome}-nome`} className={ROTULO}>
            Nome do eixo {titulo}
          </label>
          <input id={`eixo-${nome}-nome`} value={eixo.nome} onChange={(e) => mudar((g) => definirNomeDoEixo(g, nome, e.target.value))} placeholder={nome === 'principal' ? 'Ex.: Tamanho' : 'Ex.: Cor'} className={CAMPO} />
        </div>
        <div>
          <label htmlFor={`eixo-${nome}-tipo`} className={ROTULO}>
            Tipo do eixo {titulo}
          </label>
          <select id={`eixo-${nome}-tipo`} value={eixo.tipo} onChange={(e) => trocarTipo(e.target.value as TipoDoEixo)} className={CAMPO}>
            <option value="texto">Texto (tamanhos, modelos…)</option>
            <option value="cor">Cor (da paleta)</option>
          </select>
        </div>
      </div>

      {eixo.tipo === 'cor' && (
        <fieldset>
          <legend className={ROTULO}>Cores do eixo {titulo} (da paleta)</legend>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {cores.map((cor) => {
              const indice = eixo.valores.findIndex((v) => v.id === cor.id);
              return (
                <li key={cor.id}>
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={indice >= 0}
                      onChange={() => {
                        const marcada = indice >= 0;
                        mudar((g) => alternarCor(g, nome, cor.id));
                        if (marcada) aoRemover(indice);
                        else aoAdicionar();
                      }}
                      className="size-5 accent-marinho"
                    />
                    <span aria-hidden="true" className="size-5 shrink-0 ring-1 ring-black/15" style={{ backgroundColor: cor.hex }} />
                    {cor.nome}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {eixo.valores.length === 0 ? (
        <p className="text-sm text-cinza">Nenhum valor ainda.</p>
      ) : (
        <ul className="grid gap-3">
          {eixo.valores.map((valor, i) => {
            const chave = chaves[i];
            return (
              <li key={chave} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-start">
                <div>
                  {eixo.tipo === 'texto' ? (
                    <>
                      <label htmlFor={`valor-${chave}-rotulo`} className={ROTULO}>
                        Rótulo do valor {i + 1} do eixo {titulo}
                      </label>
                      <input id={`valor-${chave}-rotulo`} value={valor.rotulo ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { rotulo: e.target.value }))} className={CAMPO} />
                    </>
                  ) : (
                    <>
                      <span className={ROTULO}>Valor {i + 1} do eixo {titulo}</span>
                      <p className="mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold">
                        <span aria-hidden="true" className="size-5 ring-1 ring-black/15" style={{ backgroundColor: cores.find((c) => c.id === valor.id)?.hex ?? 'transparent' }} />
                        {rotuloValor(eixo, valor, cores)}
                      </p>
                    </>
                  )}
                </div>
                {comMedidaERef ? (
                  <>
                    <div>
                      <label htmlFor={`valor-${chave}-medida`} className={ROTULO}>
                        Medida do valor {i + 1}
                      </label>
                      <input id={`valor-${chave}-medida`} value={valor.medida ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { medida: e.target.value }))} placeholder="Ex.: 1,5 × 33 cm" className={CAMPO} />
                    </div>
                    <div>
                      <label htmlFor={`valor-${chave}-ref`} className={ROTULO}>
                        REF do valor {i + 1}
                      </label>
                      <input id={`valor-${chave}-ref`} value={valor.ref ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { ref: e.target.value }))} inputMode="numeric" className={`${CAMPO} font-mono`} />
                    </div>
                  </>
                ) : (
                  <span className="hidden sm:col-span-2 sm:block" />
                )}
                <div className="flex gap-2 sm:mt-5">
                  <button
                    type="button"
                    aria-label={`Subir o valor ${i + 1} do eixo ${titulo}`}
                    disabled={i === 0}
                    onClick={() => {
                      mudar((g) => moverValor(g, nome, i, -1));
                      aoMover(i, -1);
                    }}
                    className={BOTAO_ICONE}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Descer o valor ${i + 1} do eixo ${titulo}`}
                    disabled={i === eixo.valores.length - 1}
                    onClick={() => {
                      mudar((g) => moverValor(g, nome, i, 1));
                      aoMover(i, 1);
                    }}
                    className={BOTAO_ICONE}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remover o valor ${i + 1} do eixo ${titulo}`}
                    onClick={() => {
                      mudar((g) => removerValor(g, nome, i));
                      aoRemover(i);
                    }}
                    className={`${BOTAO_PERIGO} px-3`}
                  >
                    Remover
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {eixo.tipo === 'texto' && (
        <div className="grid gap-4 border-t border-borda pt-4">
          <form onSubmit={adicionar} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor={`eixo-${nome}-novo`} className={ROTULO}>
                Novo valor do eixo {titulo}
              </label>
              <input id={`eixo-${nome}-novo`} value={novo} onChange={(e) => setNovo(e.target.value)} className={CAMPO} />
            </div>
            <button type="submit" className={BOTAO_SECUNDARIO}>
              Adicionar valor
            </button>
          </form>
          <div>
            <label htmlFor={`eixo-${nome}-lista`} className={ROTULO}>
              Colar lista de valores do eixo {titulo} (separe por vírgula ou por linha)
            </label>
            <textarea id={`eixo-${nome}-lista`} rows={2} value={lista} onChange={(e) => setLista(e.target.value)} placeholder="Ex.: Nº 02, Nº 03, Nº 04" className={`${CAMPO} py-2`} />
            <button type="button" disabled={lista.trim() === ''} onClick={colar} className={`${BOTAO_SECUNDARIO} mt-2`}>
              Criar valores da lista
            </button>
          </div>
        </div>
      )}

      <DialogoConfirmacao
        aberto={tipoPendente !== null}
        titulo="Trocar o tipo do eixo?"
        confirmar="Trocar e apagar os valores"
        aoConfirmar={() => {
          if (tipoPendente) mudar((g) => definirTipoDoEixo(g, nome, tipoPendente));
          setTipoPendente(null);
        }}
        aoFechar={() => setTipoPendente(null)}
      >
        <p>
          Trocar entre texto e cor apaga os {eixo.valores.length} valores deste eixo e as combinações indisponíveis que usam esses valores. Dá para recomeçar
          em seguida.
        </p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/componentes/painel/MatrizDeDisponibilidade.tsx`:
```tsx
'use client';

import type { Cor, Grade } from '@/lib/conteudo/esquemas';
import { rotuloValor } from '@/lib/grade/resumo';
import { alternarIndisponivel, estaDisponivel } from '@/lib/painel/grade-editor';

type Props = { grade: Grade; cores: Cor[]; mudar: (transformar: (grade: Grade) => Grade) => void };

/**
 * Passo 4 do montador (spec §9.3): a matriz do eixo principal (linhas) pelo secundário (colunas), em que um clique alterna
 * a célula entre disponível e indisponível. As indisponíveis ficam hachuradas, como na grade do lojista (spec §8.5).
 */
export function MatrizDeDisponibilidade({ grade, cores, mudar }: Props) {
  const { principal, secundario } = grade;
  if (!principal || !secundario) return null;
  if (principal.valores.length === 0 || secundario.valores.length === 0) {
    return <p className="text-sm text-cinza">Cadastre valores nos dois eixos para marcar as combinações que não existem.</p>;
  }
  return (
    <div>
      <p className="text-sm text-cinza">Toque numa célula para marcar a combinação como indisponível (ela some da grade do lojista). Toque de novo para voltar.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <td className="p-1" />
              {secundario.valores.map((coluna) => (
                <th key={coluna.id} scope="col" className="min-w-11 p-1 text-center font-mono font-semibold uppercase text-marinho">
                  {rotuloValor(secundario, coluna, cores)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {principal.valores.map((linha) => (
              <tr key={linha.id}>
                <th scope="row" className="whitespace-nowrap p-1 pr-3 text-left font-mono font-semibold uppercase text-marinho">
                  {rotuloValor(principal, linha, cores)}
                </th>
                {secundario.valores.map((coluna) => {
                  const disponivel = estaDisponivel(grade, linha.id, coluna.id);
                  const nome = `${rotuloValor(principal, linha, cores)}, ${rotuloValor(secundario, coluna, cores)}`;
                  return (
                    <td key={coluna.id} className="p-0.5">
                      <button
                        type="button"
                        aria-pressed={!disponivel}
                        aria-label={`${nome}: ${disponivel ? 'disponível' : 'indisponível'}`}
                        onClick={() => mudar((g) => alternarIndisponivel(g, linha.id, coluna.id))}
                        className={`grid min-h-11 min-w-11 place-items-center border border-borda font-mono text-sm ${disponivel ? 'bg-white text-marinho' : 'hachura bg-concreto text-cinza'}`}
                      >
                        <span aria-hidden="true">{disponivel ? '✓' : '✕'}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

`src/componentes/painel/SecaoGrade.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Grade } from '@/lib/conteudo/esquemas';
import { definirForma, formaDaGrade, lembretesDaGrade, perdaAoMudarForma, type FormaDaGrade } from '@/lib/painel/grade-editor';
import { plural } from '@/lib/texto/plural';
import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
import { EditorDeEixo } from './EditorDeEixo';
import { MatrizDeDisponibilidade } from './MatrizDeDisponibilidade';
import type { PropsDaSecao } from './SecaoBasico';

const FORMAS: { forma: FormaDaGrade; titulo: string; ajuda: string }[] = [
  { forma: 'sem', titulo: 'Sem variação', ajuda: 'Um produto só, o lojista escolhe a quantidade.' },
  { forma: 'um', titulo: 'Um eixo', ajuda: 'Uma lista de variações, por exemplo só os tamanhos.' },
  { forma: 'dois', titulo: 'Dois eixos', ajuda: 'Uma tabela de variações, por exemplo tamanho × cor.' },
];

/** Seção "Grade" (spec §9.3): o montador em 4 passos, forma, eixo principal, eixo secundário e a matriz de disponibilidade. */
export function SecaoGrade({ produto, conteudo, alterar }: PropsDaSecao) {
  const grade = produto.grade;
  const forma = formaDaGrade(grade);
  const [pendente, setPendente] = useState<FormaDaGrade | null>(null);
  const mudar = (transformar: (g: Grade) => Grade) => alterar((p) => ({ ...p, grade: transformar(p.grade) }));
  const lembretes = lembretesDaGrade(grade);

  function escolher(nova: FormaDaGrade) {
    if (nova === forma) return;
    if (perdaAoMudarForma(grade, nova) > 0) return setPendente(nova);
    mudar((g) => definirForma(g, nova));
  }

  return (
    <section id="campo-grade" aria-labelledby="titulo-grade" className={CARTAO}>
      <h2 id="titulo-grade" className={TITULO_DE_SECAO}>
        Grade
      </h2>
      <p className="mt-1 text-sm text-cinza">A grade é a tabela de variações que o lojista preenche com quantidades.</p>

      <fieldset className="mt-4">
        <legend className="font-bold text-marinho">1. Forma da grade</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {FORMAS.map((f) => (
            <label key={f.forma} className={`flex min-h-11 cursor-pointer items-start gap-3 border-2 p-3 text-sm ${forma === f.forma ? 'border-marinho bg-white' : 'border-borda'}`}>
              <input type="radio" name="forma-da-grade" checked={forma === f.forma} onChange={() => escolher(f.forma)} className="mt-0.5 size-5 shrink-0 accent-marinho" />
              <span>
                <strong className="block">{f.titulo}</strong>
                <span className="text-cinza">{f.ajuda}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {grade.principal && (
        <section aria-labelledby="titulo-eixo-principal" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-eixo-principal" className="font-bold text-marinho">
            2. Eixo principal (as linhas da tabela)
          </h3>
          <div className="mt-3">
            <EditorDeEixo nome="principal" grade={grade} eixo={grade.principal} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {grade.secundario && (
        <section aria-labelledby="titulo-eixo-secundario" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-eixo-secundario" className="font-bold text-marinho">
            3. Eixo secundário (as colunas da tabela)
          </h3>
          <div className="mt-3">
            <EditorDeEixo nome="secundario" grade={grade} eixo={grade.secundario} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {forma === 'dois' && (
        <section aria-labelledby="titulo-matriz" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-matriz" className="font-bold text-marinho">
            4. Combinações que não existem
          </h3>
          <div className="mt-3">
            <MatrizDeDisponibilidade grade={grade} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {lembretes.length > 0 && (
        <ul role="status" className={`${AVISO} mt-6 grid list-disc gap-1 pl-8`}>
          {lembretes.map((lembrete) => (
            <li key={lembrete}>{lembrete}</li>
          ))}
        </ul>
      )}

      <DialogoConfirmacao
        aberto={pendente !== null}
        titulo="Mudar a forma da grade?"
        confirmar="Mudar e apagar"
        aoConfirmar={() => {
          if (pendente) mudar((g) => definirForma(g, pendente));
          setPendente(null);
        }}
        aoFechar={() => setPendente(null)}
      >
        {pendente && (
          <p>
            Esta mudança apaga {perdaAoMudarForma(grade, pendente)} {plural(perdaAoMudarForma(grade, pendente), 'item', 'itens')} da grade (valores e combinações indisponíveis). Dá para
            desfazer descartando o rascunho, se você ainda não o publicou.
          </p>
        )}
      </DialogoConfirmacao>
    </section>
  );
}
```

`src/componentes/painel/EditorDeProduto.tsx` (o que muda: entra a seção de grade):
```diff
--- a/src/componentes/painel/EditorDeProduto.tsx
+++ b/src/componentes/painel/EditorDeProduto.tsx
@@ -10,6 +10,7 @@
 import { SecaoBasico } from './SecaoBasico';
 import { SecaoFicha } from './SecaoFicha';
 import { SecaoFotos } from './SecaoFotos';
+import { SecaoGrade } from './SecaoGrade';
 import { SecaoPdf, SecaoRevisao } from './SecaoPdfERevisao';
 
 /** O editor de um produto (spec §9.3), em `/admin/produto?id=<id>`. Cada alteração vai para o rascunho na hora. */
@@ -54,6 +55,7 @@
       <SecaoBasico {...secao} />
       <SecaoFotos {...secao} reduzir={reduzirFoto} />
       <SecaoFicha {...secao} />
+      <SecaoGrade {...secao} />
       <SecaoPdf {...secao} />
       <SecaoRevisao {...secao} />
     </div>
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1056 testes passando em 127 arquivos (1004 + 52 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/painel src/lib/painel
git commit -m "feat: montador de grade (forma, eixos, valores, cores e combinações indisponíveis)"
```

---

### Task 15: Pré-visualização do produto

**Files:**
- Modify: `src/componentes/vitrine/CartaoProduto.tsx` (exporta `informacoesDoCartao`)
- Create: `src/componentes/painel/PreVisualizacao.tsx`
- Test: `src/componentes/painel/PreVisualizacao.test.tsx`
- Modify: `src/componentes/painel/EditorDeProduto.tsx` (versão final)

**Interfaces:**
- Consumes: `FichaTecnica`, `TabelaMedidas`, `AmostrasCor`, `EtiquetaRef`, `LegendaPontos`, `Marcador`, `faixaReferencias`, `resumoGrade`, `medidasDaGrade`, `paragrafos`, `useUrlDaFoto`.
- Produces: `informacoesDoCartao(produto, cores)` (a lista de informações do cartão, que a vitrine já montava por dentro), `PreVisualizacao({ produto, conteudo })` e `PreVisualizacaoLateral`.

**Regras (Decisão 18):**
- **O site público não pode mudar:** `CartaoProduto` só passa a **exportar** a função que já usava (`informacoes` → `informacoesDoCartao`) e o tipo `Informacao`; o HTML sai igual (a Tarefa 24 compara de novo).
- **É uma aproximação, e a tela diz isso:** "Aproximação do site, sem os links nem o pedido. O resultado de verdade aparece depois de publicar." Os componentes públicos de foto e de pedido (`Foto`, `Galeria`, `SeloNoPedido`) **não** são usados: eles montam `/img/…webp` (uma foto nova não tem) e dependem do estado do pedido do lojista.
- **Cartão:** faixa de REF, categoria, foto de capa, nome, o resumo da grade (ou os dois primeiros itens da ficha, se não há grade) e o botão "+ Montar grade" / "+ Adicionar" (sem link). **Página do produto:** a foto com os pontos de anatomia sobre ela e a legenda, as miniaturas (botões "Ver a foto 2 de 3" que trocam a foto), nome, descrição em parágrafos, ficha técnica, tabela de medidas e o resumo da grade. Um produto sem foto mostra "Sem foto ainda"; sem nome, "Produto sem nome".
- **Fotos novas** aparecem pelos bytes do rascunho (`useUrlDaFoto`). Se a foto mostrada sai da lista, a visualização volta para a última que existe.
- **Posição:** no computador, uma coluna de 22 rem ao lado do editor, que **acompanha a rolagem**; no celular, **acima** do formulário, fechada, com o botão "Ver como vai ficar" (`aria-expanded`). O editor passa a ser `grid grid-cols-1` com `minmax(0,1fr)`: sem o `grid-cols-1`, a coluna implícita da grade cresce até o conteúdo mais largo e **a página rolava para os lados em 320 px** (defeito que só o ponta a ponta achou).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/PreVisualizacao.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { PreVisualizacao } from './PreVisualizacao';
import { renderizarNoPainel } from './teste-central';
import { gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Produto } from '@/lib/conteudo/esquemas';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

async function previa(produto: Produto) {
  const painel = await renderizarNoPainel(<div />);
  const conteudo = painel.central.obter().conteudo!;
  painel.resultado.rerender(<PreVisualizacao produto={produto} conteudo={conteudo} />);
  return painel;
}

describe('PreVisualizacao — o cartão (spec §8.3)', () => {
  it('mostra o que o cartão do site mostra: referências, categoria, foto, nome, resumo da grade e o botão', async () => {
    await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('REFS. 1593–1595')).toBeInTheDocument();
    expect(within(cartao).getByText('Coleiras')).toBeInTheDocument();
    expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-800.webp');
    expect(within(cartao).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    expect(within(cartao).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
    expect(within(cartao).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
    expect(within(cartao).getByText('+ Montar grade')).toBeInTheDocument();
    expect(within(cartao).queryByRole('link')).toBeNull();
  });

  it('um produto sem grade mostra "+ Adicionar" e os dois primeiros itens da ficha', async () => {
    await previa(produtoExemplo());
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('+ Adicionar')).toBeInTheDocument();
    expect(within(cartao).getByText('Material')).toBeInTheDocument();
    expect(within(cartao).getByText('Destorcedor')).toBeInTheDocument();
    expect(within(cartao).queryByText('Natural')).toBeNull();
  });

  it('sem foto e sem nome, avisa em vez de quebrar', async () => {
    await previa(produtoExemplo({ nome: '', fotos: [] }));
    const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
    expect(within(cartao).getByText('Sem foto ainda')).toBeInTheDocument();
    expect(within(cartao).getByRole('heading', { name: 'Produto sem nome' })).toBeInTheDocument();
  });
});

describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
  const abrirPagina = () => fireEvent.click(screen.getByRole('button', { name: 'Página do produto' }));

  it('os dois botões escolhem o que ver (e dizem qual está escolhido)', async () => {
    await previa(produtoExemplo());
    expect(screen.getByRole('button', { name: 'Cartão' })).toHaveAttribute('aria-pressed', 'true');
    abrirPagina();
    expect(screen.getByRole('button', { name: 'Página do produto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('article', { name: 'Cartão do produto' })).toBeNull();
    expect(screen.getByRole('article', { name: 'Página do produto' })).toBeInTheDocument();
  });

  it('mostra nome, descrição em parágrafos, ficha técnica, medidas e o resumo da grade', async () => {
    await previa(produtoExemplo({ descricao: 'Primeiro parágrafo.\n\nSegundo parágrafo.', ref: null, grade: gradeTamanhoCor() }));
    abrirPagina();
    const pagina = screen.getByRole('article', { name: 'Página do produto' });
    expect(within(pagina).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    expect(within(pagina).getByText('Primeiro parágrafo.')).toBeInTheDocument();
    expect(within(pagina).getByText('Segundo parágrafo.')).toBeInTheDocument();
    expect(within(pagina).getByRole('table', { name: 'Ficha técnica' })).toBeInTheDocument();
    const medidas = within(pagina).getByRole('table', { name: 'Medidas' });
    expect(within(medidas).getByText('1,5 × 33 cm')).toBeInTheDocument();
    const grade = within(pagina).getByRole('region', { name: 'Resumo da grade' });
    expect(within(grade).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
    expect(within(grade).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
  });

  it('os pontos de anatomia aparecem sobre a foto, com a legenda', async () => {
    const painel = await renderizarNoPainel(<div />);
    const conteudo = painel.central.obter().conteudo!;
    const cinto = conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    painel.resultado.rerender(<PreVisualizacao produto={cinto} conteudo={conteudo} />);
    abrirPagina();
    const marcador = screen.getByRole('img', { name: 'Ponto A: Porta-pregos' });
    expect(marcador).toHaveStyle({ left: '50%', top: '50%' });
    expect(screen.getByText('Porta-pregos')).toBeInTheDocument();
  });

  it('com mais de uma foto, as miniaturas trocam a foto mostrada', async () => {
    const produto = produtoExemplo({
      fotos: [
        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Verso', pontos: [{ x: 10, y: 20, texto: 'Argola' }] },
      ],
    });
    await previa(produto);
    abrirPagina();
    expect(screen.getByRole('img', { name: 'Frente' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Ponto A: Argola' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
    expect(screen.getByRole('img', { name: 'Verso' })).toHaveAttribute('src', '/img/coleira-teste-4e5f6a7b-800.webp');
    expect(screen.getByRole('img', { name: 'Ponto A: Argola' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver a foto 2 de 2' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('se a foto mostrada sai da lista, volta para a última que existe', async () => {
    const duas = produtoExemplo({
      fotos: [
        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Verso', pontos: [] },
      ],
    });
    const painel = await previa(duas);
    abrirPagina();
    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
    painel.resultado.rerender(<PreVisualizacao produto={{ ...duas, fotos: duas.fotos.slice(0, 1) }} conteudo={painel.central.obter().conteudo!} />);
    expect(screen.getByRole('img', { name: 'Frente' })).toBeInTheDocument();
  });
});

describe('PreVisualizacao dentro do editor', () => {
  it('acompanha o que se digita, sem publicar nada', async () => {
    const { central } = await renderizarNoPainel(<EditorDeProduto />);
    const painel = screen.getByRole('complementary', { name: 'Pré-visualização' });
    expect(within(painel).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Coleira Nova' } });
    expect(within(painel).getByRole('heading', { name: 'Coleira Nova' })).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(1);
  });

  it('no celular, o botão abre e fecha a pré-visualização', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const botao = screen.getByRole('button', { name: 'Ver como vai ficar' });
    const area = document.getElementById('previa-do-produto')!;
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(area).toHaveClass('hidden');
    fireEvent.click(botao);
    expect(screen.getByRole('button', { name: 'Esconder como vai ficar' })).toHaveAttribute('aria-expanded', 'true');
    expect(area).toHaveClass('block');
    expect(area).not.toHaveClass('hidden');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/PreVisualizacao.test.tsx`
Expected: FAIL, com `Failed to resolve import "./PreVisualizacao"`.

- [ ] **Step 3: Implementar**

`src/componentes/vitrine/CartaoProduto.tsx` (o que muda):
```diff
--- a/src/componentes/vitrine/CartaoProduto.tsx
+++ b/src/componentes/vitrine/CartaoProduto.tsx
@@ -7,9 +7,9 @@
 import { Foto } from './Foto';
 
 type Props = { produto: Produto; categoriaNome: string; cores: Cor[]; nivelTitulo?: 2 | 3 };
-type Informacao = { rotulo: string; valor: ReactNode };
+export type Informacao = { rotulo: string; valor: ReactNode };
 
-function informacoes(produto: Produto, cores: Cor[]): Informacao[] {
+export function informacoesDoCartao(produto: Produto, cores: Cor[]): Informacao[] {
   if (!produto.grade.principal) {
     return produto.ficha.slice(0, 2).map((item) => ({ rotulo: item.rotulo, valor: item.valor }));
   }
@@ -24,7 +24,7 @@
 export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3 }: Props) {
   const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
   const foto = produto.fotos[0];
-  const lista = informacoes(produto, cores);
+  const lista = informacoesDoCartao(produto, cores);
   const temGrade = produto.grade.principal !== null;
   return (
     <article className="relative flex h-full flex-col bg-cartao p-3 sm:p-4">
```

`src/componentes/painel/PreVisualizacao.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
import { AmostrasCor } from '@/componentes/vitrine/AmostrasCor';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import { informacoesDoCartao } from '@/componentes/vitrine/CartaoProduto';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Conteudo, Foto, Produto } from '@/lib/conteudo/esquemas';
import { medidasDaGrade } from '@/lib/grade/medidas';
import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
import { paragrafos } from '@/lib/texto/paragrafos';
import { BOTAO_SECUNDARIO, ROTULO } from './classes';
import { useUrlDaFoto } from './useUrlDaFoto';

type Visao = 'cartao' | 'pagina';
type Props = { produto: Produto; conteudo: Conteudo };

const SEM_FOTO = (
  <p className="grid aspect-[4/3] place-items-center bg-fundo-foto p-3 text-center font-mono text-xs uppercase text-cinza">Sem foto ainda</p>
);

function FotoDoCartao({ foto }: { foto: Foto | undefined }) {
  const src = useUrlDaFoto(foto?.arquivo ?? '', 800);
  if (!foto) return SEM_FOTO;
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-fundo-foto">
      {src && <img src={src} alt={foto.alt} className="absolute inset-0 size-full object-cover mix-blend-multiply" />}
    </div>
  );
}

/** O cartão como aparece na lista e na busca do site (spec §8.3), sem os links: aqui nada leva para fora do painel. */
function Cartao({ produto, conteudo }: Props) {
  const categoria = conteudo.categorias.find((c) => c.id === produto.categoria);
  const lista = informacoesDoCartao(produto, conteudo.cores);
  return (
    <article aria-label="Cartão do produto" className="flex flex-col bg-cartao p-3 sm:p-4">
      <div className="mb-3 flex min-h-4 items-start justify-between gap-2 font-mono text-[10px] uppercase leading-tight">
        <span className="font-semibold text-marinho">{faixaReferencias(produto)}</span>
        <span className="text-right text-cinza">{categoria?.nome}</span>
      </div>
      <FotoDoCartao foto={produto.fotos[0]} />
      <h3 className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">{produto.nome || 'Produto sem nome'}</h3>
      {lista.length > 0 && (
        <dl className="mt-2 grid grid-cols-1 gap-y-0.5 font-mono text-[11px] sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-3 sm:gap-y-1">
          {lista.map((info, i) => (
            <div key={`${info.rotulo}-${i}`} className="contents">
              <dt className="uppercase text-cinza">{info.rotulo}</dt>
              <dd className="mb-1 [overflow-wrap:anywhere] sm:mb-0">{info.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-4 border-[1.5px] border-marinho px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%]">
        {produto.grade.principal ? '+ Montar grade' : '+ Adicionar'}
      </p>
    </article>
  );
}

function FotoDaPagina({ foto }: { foto: Foto }) {
  const src = useUrlDaFoto(foto.arquivo, 800);
  return (
    <div className="relative bg-fundo-foto">
      {src && <img src={src} alt={foto.alt} className="block h-auto w-full mix-blend-multiply" />}
      {foto.pontos.map((ponto, i) => (
        <span
          key={i}
          role="img"
          aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto}`}
          className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
          style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
        >
          <Marcador indice={i} />
        </span>
      ))}
    </div>
  );
}

/** A página do produto (spec §8.4): foto com os pontos, nome, descrição, ficha técnica, medidas e o resumo da grade. */
function Pagina({ produto, conteudo }: Props) {
  const [escolhida, setEscolhida] = useState(0);
  const indice = Math.min(escolhida, Math.max(produto.fotos.length - 1, 0));
  const foto = produto.fotos[indice];
  const faixa = faixaReferencias(produto);
  const medidas = medidasDaGrade(produto.grade, conteudo.cores);
  const resumo = resumoGrade(produto.grade, conteudo.cores);
  return (
    <article aria-label="Página do produto" className="grid gap-5 bg-cartao p-3 sm:p-4">
      <div>
        {foto ? <FotoDaPagina key={foto.arquivo} foto={foto} /> : SEM_FOTO}
        {foto && foto.pontos.length > 0 && (
          <div className="mt-3 border-t-2 border-marinho p-3">
            <LegendaPontos pontos={foto.pontos} />
          </div>
        )}
        {produto.fotos.length > 1 && (
          <ul aria-label="Fotos do produto" className="mt-3 flex flex-wrap gap-2">
            {produto.fotos.map((_, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-label={`Ver a foto ${i + 1} de ${produto.fotos.length}`}
                  aria-pressed={i === indice}
                  onClick={() => setEscolhida(i)}
                  className={`${BOTAO_SECUNDARIO} size-11 px-0 ${i === indice ? 'bg-white' : ''}`}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="min-w-0">
        {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
        <h3 className="texto-secao mt-3 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h3>
        <div className="mt-4 space-y-3 leading-relaxed text-tinta/85">
          {paragrafos(produto.descricao).map((paragrafo, i) => (
            <p key={i} className="whitespace-pre-line">
              {paragrafo}
            </p>
          ))}
        </div>
        <div className="mt-6 grid gap-6">
          <FichaTecnica itens={produto.ficha} />
          {medidas && <TabelaMedidas medidas={medidas} refDestacada={null} />}
          {produto.grade.principal && (
            <section aria-label="Resumo da grade" className="border-t-2 border-marinho pt-3 font-mono text-xs">
              <h4 className="texto-secao text-xl text-marinho">Grade</h4>
              <dl className="mt-3 grid gap-1">
                <div className="flex gap-3">
                  <dt className="uppercase text-cinza">{resumo.nomePrincipal}</dt>
                  <dd>{resumo.principal ?? <AmostrasCor cores={resumo.cores} />}</dd>
                </div>
                {produto.grade.secundario && (
                  <div className="flex gap-3">
                    <dt className="uppercase text-cinza">{produto.grade.secundario.nome}</dt>
                    <dd>{resumo.secundarioTexto ?? <AmostrasCor cores={resumo.cores} />}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * "Como vai ficar" (spec §9.3): o cartão e a página do produto, com o que está no rascunho (fotos novas incluídas). É uma
 * aproximação sem os links e sem o pedido; a conferência final é o próprio site depois de publicar.
 */
export function PreVisualizacao({ produto, conteudo }: Props) {
  const [visao, setVisao] = useState<Visao>('cartao');
  return (
    <section aria-labelledby="titulo-previa" className="grid gap-3">
      <h2 id="titulo-previa" className={ROTULO}>
        Como vai ficar
      </h2>
      <div role="group" aria-label="O que mostrar" className="flex gap-2">
        {(
          [
            ['cartao', 'Cartão'],
            ['pagina', 'Página do produto'],
          ] as const
        ).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={visao === valor}
            onClick={() => setVisao(valor)}
            className={`${BOTAO_SECUNDARIO} flex-1 px-2 aria-pressed:bg-marinho aria-pressed:text-white`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {visao === 'cartao' ? <Cartao produto={produto} conteudo={conteudo} /> : <Pagina produto={produto} conteudo={conteudo} />}
      <p className="text-xs text-cinza">Aproximação do site, sem os links nem o pedido. O resultado de verdade aparece depois de publicar.</p>
    </section>
  );
}

/**
 * A pré-visualização ao lado do editor: no computador fica sempre à vista, na coluna da direita; no celular fica acima
 * do formulário, fechada, e abre por um botão (spec §9.3).
 */
export function PreVisualizacaoLateral({ produto, conteudo }: Props) {
  const [aberta, setAberta] = useState(false);
  return (
    <aside aria-label="Pré-visualização" className="order-first min-w-0 lg:sticky lg:top-20 lg:order-none lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <button type="button" aria-expanded={aberta} aria-controls="previa-do-produto" onClick={() => setAberta((a) => !a)} className={`${BOTAO_SECUNDARIO} w-full lg:hidden`}>
        {aberta ? 'Esconder como vai ficar' : 'Ver como vai ficar'}
      </button>
      <div id="previa-do-produto" className={`mt-3 lg:mt-0 lg:block ${aberta ? 'block' : 'hidden'}`}>
        <PreVisualizacao produto={produto} conteudo={conteudo} />
      </div>
    </aside>
  );
}
```

`src/componentes/painel/EditorDeProduto.tsx` (o que muda: a coluna da pré-visualização; esta é a versão final):
```diff
--- a/src/componentes/painel/EditorDeProduto.tsx
+++ b/src/componentes/painel/EditorDeProduto.tsx
@@ -11,6 +11,7 @@
 import { SecaoFicha } from './SecaoFicha';
 import { SecaoFotos } from './SecaoFotos';
 import { SecaoGrade } from './SecaoGrade';
+import { PreVisualizacaoLateral } from './PreVisualizacao';
 import { SecaoPdf, SecaoRevisao } from './SecaoPdfERevisao';
 
 /** O editor de um produto (spec §9.3), em `/admin/produto?id=<id>`. Cada alteração vai para o rascunho na hora. */
@@ -42,22 +43,25 @@
   const secao = { produto, conteudo, alterar };
 
   return (
-    <div className="grid min-w-0 grid-cols-1 gap-6">
-      <div>
-        <Link href="/admin" className="font-mono text-xs uppercase text-marinho hover:underline">
-          ← Produtos
-        </Link>
-        <h1 className="texto-secao mt-1 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h1>
-        <p className="mt-1 font-mono text-[11px] uppercase text-cinza">
-          Id: {produto.id} (não muda) · As alterações ficam no rascunho na hora e só vão para o site quando você publica.
-        </p>
+    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
+      <div className="grid min-w-0 grid-cols-1 gap-6">
+        <div>
+          <Link href="/admin" className="font-mono text-xs uppercase text-marinho hover:underline">
+            ← Produtos
+          </Link>
+          <h1 className="texto-secao mt-1 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h1>
+          <p className="mt-1 font-mono text-[11px] uppercase text-cinza">
+            Id: {produto.id} (não muda) · As alterações ficam no rascunho na hora e só vão para o site quando você publica.
+          </p>
+        </div>
+        <SecaoBasico {...secao} />
+        <SecaoFotos {...secao} reduzir={reduzirFoto} />
+        <SecaoFicha {...secao} />
+        <SecaoGrade {...secao} />
+        <SecaoPdf {...secao} />
+        <SecaoRevisao {...secao} />
       </div>
-      <SecaoBasico {...secao} />
-      <SecaoFotos {...secao} reduzir={reduzirFoto} />
-      <SecaoFicha {...secao} />
-      <SecaoGrade {...secao} />
-      <SecaoPdf {...secao} />
-      <SecaoRevisao {...secao} />
+      <PreVisualizacaoLateral produto={produto} conteudo={conteudo} />
     </div>
   );
 }
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1066 testes passando em 128 arquivos (1056 + 10 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/componentes
git commit -m "feat: pré-visualização do cartão e da página do produto ao lado do editor"
```

---

### Task 16: Histórico e restauração

**Files:**
- Create: `src/componentes/painel/TelaDeHistorico.tsx`
- Test: `src/componentes/painel/TelaDeHistorico.test.tsx`
- Create: `src/app/admin/(painel)/historico/page.tsx`

**Interfaces:**
- Consumes: `ClienteApi.historico()` e `central.restaurar` (Tarefas 3 e 7), `ItemHistorico`, `dataHoraCurta` (`src/lib/texto/datas.ts`), `DialogoConfirmacao`.
- Produces: `TelaDeHistorico({ api? })` e a página `/admin/historico`.

**Regras (spec §9.6, Decisão 4):**
- **A lista** traz as últimas **20 publicações que mexeram no catálogo** (a API da 5a): data e hora no horário da loja, a mensagem, o selo da origem ("Painel" ou "Outra origem": commit feito direto no GitHub) e o selo "Versão atual" na primeira. Recarrega sozinha quando uma publicação ou restauração acaba de entrar.
- **"Desfazer a última publicação"** é um botão próprio no topo, que diz para qual versão volta (a **penúltima** da lista); **"Voltar para esta versão"** existe em cada linha (desabilitado na atual). Os dois pedem confirmação ("Isso desfaz as publicações feitas depois desta. O catálogo volta a ser o daquele momento, fotos incluídas, numa publicação nova.") e chamam `central.restaurar`.
- **Só funcionam sem rascunho pendente e sem publicação em andamento**: os botões ficam desabilitados e a tela explica ("Publique ou descarte o rascunho antes de voltar uma versão."; "Há uma publicação em andamento. Espere terminar…").
- **Depois de restaurar**, a tela mostra o mesmo acompanhamento da publicação: "Versão restaurada. O site e os PDFs estão sendo atualizados…", "No ar ✓ (site e PDFs atualizados)" ou "A restauração não entrou no ar em 10 minutos…", sempre com a opção de fechar.
- **É a única tela que abre quando o catálogo publicado está inválido** (o molde só deixa o histórico aparecer nesse estado), porque é por ela que se volta a uma versão boa.
- Erros da API (sem internet, 5xx) aparecem em `role="alert"` com "Tentar de novo"; sessão vencida leva à tela de entrada.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/TelaDeHistorico.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { ErroDaApi } from '@/lib/painel/api';
import { definirProduto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeHistorico } from './TelaDeHistorico';
import { renderizarNoPainel } from './teste-central';

const noArNaPrimeira = (s: ServidorDeTeste) => ({
  intervaloMs: 10,
  limiteMs: 600_000,
  relogioMs: () => Date.now(),
  esperar: async () => void (s.versaoNoAr.commit = s.github.cabeca()),
});

/** Um repositório com 3 publicações do painel depois da inicial, em horas diferentes. */
async function comHistorico() {
  const servidor = await criarServidorDeTeste();
  const caminho = 'content/produtos/coleira-teste.json';
  const mudar = (nome: string, mensagem: string) => {
    servidor.avancar(3_600_000);
    return servidor.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(servidor.github.texto(caminho)!), nome }, null, 2)}\n` }, mensagem);
  };
  const um = mudar('Versão um', 'Painel: altera Coleira Um');
  const dois = mudar('Versão dois', 'Painel: altera Coleira Dois');
  const tres = servidor.github.commitExterno({ 'content/cores.json': servidor.github.texto('content/cores.json')! + ' ' }, 'Ajuste manual das cores');
  return { servidor, um, dois, tres, caminho };
}

async function abrir(servidor: ServidorDeTeste, opcoes: Partial<Parameters<typeof renderizarNoPainel>[1]> = {}) {
  const painel = await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor, acompanhamento: noArNaPrimeira(servidor), ...opcoes });
  await screen.findByRole('list');
  return painel;
}

describe('TelaDeHistorico', () => {
  it('lista as publicações da mais nova para a mais antiga, com data, mensagem e origem', async () => {
    const { servidor } = await comHistorico();
    await abrir(servidor);
    const itens = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(itens).toHaveLength(4);
    expect(within(itens[0]).getByText('Ajuste manual das cores')).toBeInTheDocument();
    expect(within(itens[0]).getByText('Outra origem')).toBeInTheDocument();
    expect(within(itens[0]).getByText('Versão atual')).toBeInTheDocument();
    expect(within(itens[1]).getByText('Painel: altera Coleira Dois')).toBeInTheDocument();
    expect(within(itens[1]).getByText('Painel')).toBeInTheDocument();
    expect(within(itens[3]).getByText('Conteúdo inicial')).toBeInTheDocument();
    expect(within(itens[1]).getByText(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();
  });

  it('a versão atual não tem "Voltar"; as outras têm', async () => {
    const { servidor } = await comHistorico();
    await abrir(servidor);
    const botoes = screen.getAllByRole('button', { name: 'Voltar para esta versão' });
    expect(botoes.map((b) => (b as HTMLButtonElement).disabled)).toEqual([true, false, false, false]);
  });

  it('"Voltar para esta versão" pede confirmação e, confirmada, restaura o catálogo e chega a "No ar"', async () => {
    const { servidor, caminho } = await comHistorico();
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[2]);
    const dialogo = screen.getByRole('dialog', { name: 'Voltar para esta versão?' });
    expect(within(dialogo).getByText(/Painel: altera Coleira Um/)).toBeInTheDocument();
    expect(within(dialogo).getByText(/Isso desfaz as publicações feitas depois desta/)).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Voltar para esta versão' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto(caminho)).toContain('"nome": "Versão um"');
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(5));
    expect(screen.getByText(/Painel: volta o catálogo para a versão de/)).toBeInTheDocument();
  });

  it('"Desfazer a última publicação" volta para a penúltima, dizendo qual é', async () => {
    const { servidor, caminho } = await comHistorico();
    await abrir(servidor);
    const secao = screen.getByRole('region', { name: 'Desfazer a última publicação' });
    expect(within(secao).getByText(/Volta para a versão anterior a ela:.*Painel: altera Coleira Dois/)).toBeInTheDocument();
    fireEvent.click(within(secao).getByRole('button', { name: 'Desfazer a última publicação' }));
    const dialogo = screen.getByRole('dialog', { name: 'Desfazer a última publicação?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desfazer publicação' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto(caminho)).toContain('"nome": "Versão dois"');
  });

  it('cancelar a confirmação não restaura nada', async () => {
    const { servidor, tres } = await comHistorico();
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Cancelar' }));
    expect(servidor.github.cabeca()).toBe(tres);
  });

  it('com rascunho pendente, os botões ficam desabilitados e a tela explica', async () => {
    const { servidor } = await comHistorico();
    const { central } = await abrir(servidor);
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, resumo: 'Mudou.' })));
    expect(screen.getByRole('status')).toHaveTextContent('Publique ou descarte o rascunho antes de voltar uma versão.');
    for (const botao of screen.getAllByRole('button', { name: /Voltar para esta versão|Desfazer a última publicação/ })) expect(botao).toBeDisabled();
  });

  it('um erro da restauração aparece em português e dá para fechar', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'restaurar').mockRejectedValue(new ErroDaApi(404, 'versao-desconhecida', 'Essa versão não está entre as últimas 20 publicações do catálogo.'));
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Voltar para esta versão' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Essa versão não está entre as últimas 20 publicações do catálogo.');
    fireEvent.click(within(alerta).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('falha ao carregar a lista: mensagem e "Tentar de novo"', async () => {
    const { servidor } = await comHistorico();
    const historico = vi.spyOn(servidor.api, 'historico');
    historico.mockRejectedValueOnce(new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.'));
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    expect(await screen.findByRole('alert')).toHaveTextContent('O GitHub não respondeu. Tente de novo.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('list')).toBeInTheDocument();
  });

  it('sessão expirada ao carregar: pergunta de novo pela sessão (e o molde manda para a entrada)', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'historico').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    const estado = vi.spyOn(servidor.api, 'estado');
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    // Uma consulta ao abrir o painel e outra, da tela, quando o histórico respondeu 401.
    await waitFor(() => expect(estado.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('com o catálogo publicado inválido, o histórico ainda deixa voltar a uma versão boa', async () => {
    const arquivos = arquivosDoRepositorioDeTeste();
    const servidor = await criarServidorDeTeste(arquivos);
    await servidor.entrar();
    const boa = servidor.github.cabeca();
    servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ id: 'coleira-teste', nome: '' }) }, 'Painel: estragou');
    const { central } = await abrir(servidor);
    expect(central.obter().fase).toBe('conteudo-invalido');
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Voltar para esta versão' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Teste"');
    expect(servidor.github.historico()[1].sha).not.toBe(boa);
  });

  it('repositório sem publicações', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'historico').mockResolvedValue([]);
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    expect(await screen.findByText('Ainda não há publicações.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/TelaDeHistorico.test.tsx`
Expected: FAIL, com `Failed to resolve import "./TelaDeHistorico"`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/TelaDeHistorico.tsx`:
```tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ItemHistorico } from '@/lib/api/tipos';
import { criarClienteApi, ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

type Alvo = { item: ItemHistorico; desfazer: boolean };

/** A tela "Histórico" (spec §9.6): as últimas 20 publicações, "Voltar para esta versão" e "Desfazer a última publicação". */
export function TelaDeHistorico({ api }: { api?: ClienteApi }) {
  const painel = usePainel();
  const central = useCentral();
  const [itens, setItens] = useState<ItemHistorico[] | null>(null);
  const [erro, setErro] = useState<{ mensagem: string } | null>(null);
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [recusa, setRecusa] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setItens(await (api ?? criarClienteApi()).historico());
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      setErro({ mensagem: e instanceof ErroDaApi ? e.message : 'Não foi possível carregar o histórico. Tente de novo.' });
    }
  }, [api, central]);

  // Recarrega a lista também quando uma publicação ou restauração acaba de entrar (a lista ganha uma linha).
  const sha = painel.publicacao.fase === 'aguardando' || painel.publicacao.fase === 'no-ar' ? painel.publicacao.sha : null;
  useEffect(() => {
    void carregar();
  }, [carregar, sha]);

  if (!central) return null;
  const pendente = painel.alteracoes > 0;
  const emAndamento = ['validando', 'enviando-fotos', 'publicando'].includes(painel.publicacao.fase);
  const bloqueado = pendente || emAndamento;
  const atual = itens?.[0];
  const penultima = itens?.[1];

  async function voltar() {
    if (!alvo) return;
    const resultado = await central!.restaurar(alvo.item.sha);
    setAlvo(null);
    if (resultado.tipo === 'rascunho-pendente') setRecusa('Publique ou descarte o rascunho antes de voltar uma versão.');
    else setRecusa(null);
  }

  const descreve = (item: ItemHistorico) => `${dataHoraCurta(new Date(item.data))} · ${item.mensagem}`;
  const p = painel.publicacao;
  const restaurando = 'tipo' in p && p.tipo === 'restauracao';

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Histórico</h1>
      <p className="mt-1 text-sm text-cinza">As últimas 20 publicações que mexeram no catálogo. Voltar para uma versão cria uma publicação nova com o catálogo daquele dia; o código do site não muda.</p>

      {bloqueado && (
        <p role="status" className={`${AVISO} mt-4`}>
          {emAndamento ? 'Há uma publicação em andamento. Espere terminar para voltar uma versão.' : 'Publique ou descarte o rascunho antes de voltar uma versão.'}
        </p>
      )}
      {recusa && (
        <p role="alert" className={`${ERRO} mt-4`}>
          {recusa}
        </p>
      )}
      {restaurando && p.fase === 'aguardando' && (
        <p role="status" className={`${AVISO} mt-4`}>
          Versão restaurada. O site e os PDFs estão sendo atualizados, o que leva alguns minutos.
        </p>
      )}
      {restaurando && p.fase === 'no-ar' && (
        <div role="status" className={`${AVISO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <strong>No ar ✓ (site e PDFs atualizados)</strong>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}
      {restaurando && p.fase === 'expirou' && (
        <div role="alert" className={`${ERRO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <p>A restauração não entrou no ar em 10 minutos. O build pode ter falhado: o site continua na versão anterior.</p>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}
      {p.fase === 'falhou' && (
        <div role="alert" className={`${ERRO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <p>{p.mensagem}</p>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}

      {erro && (
        <div role="alert" className={`${ERRO} mt-4`}>
          <p>{erro.mensagem}</p>
          <button type="button" onClick={() => void carregar()} className={`${BOTAO_PRIMARIO} mt-3`}>
            Tentar de novo
          </button>
        </div>
      )}
      {!erro && itens === null && (
        <p role="status" className="mt-8 text-center font-mono text-sm uppercase text-cinza">
          Carregando o histórico…
        </p>
      )}
      {itens?.length === 0 && <p className="mt-8 text-center text-cinza">Ainda não há publicações.</p>}

      {penultima && atual && (
        <section aria-labelledby="titulo-desfazer" className={`${CARTAO} mt-4`}>
          <h2 id="titulo-desfazer" className="texto-secao text-lg text-marinho">
            Desfazer a última publicação
          </h2>
          <p className="mt-1 text-sm">Volta para a versão anterior a ela: {descreve(penultima)}.</p>
          <button type="button" disabled={bloqueado} onClick={() => setAlvo({ item: penultima, desfazer: true })} className={`${BOTAO_SECUNDARIO} mt-3`}>
            Desfazer a última publicação
          </button>
        </section>
      )}

      {itens && itens.length > 0 && (
        <ol className={`${CARTAO} mt-4`}>
          {itens.map((item, i) => (
            <li key={item.sha} className="grid gap-2 border-t border-borda py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase text-cinza">{dataHoraCurta(new Date(item.data))}</p>
                <p className="font-semibold text-marinho [overflow-wrap:anywhere]">{item.mensagem}</p>
                <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                  <span className={`${SELO} ${item.origem === 'painel' ? 'text-marinho' : 'text-cinza'}`}>{item.origem === 'painel' ? 'Painel' : 'Outra origem'}</span>
                  {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Versão atual</span>}
                </p>
              </div>
              <button type="button" disabled={bloqueado || i === 0} onClick={() => setAlvo({ item, desfazer: false })} className={BOTAO_SECUNDARIO}>
                Voltar para esta versão
              </button>
            </li>
          ))}
        </ol>
      )}

      <DialogoConfirmacao
        aberto={alvo !== null}
        titulo={alvo?.desfazer ? 'Desfazer a última publicação?' : 'Voltar para esta versão?'}
        confirmar={alvo?.desfazer ? 'Desfazer publicação' : 'Voltar para esta versão'}
        aoConfirmar={() => void voltar()}
        aoFechar={() => setAlvo(null)}
      >
        {alvo && <p className="font-mono text-xs">{descreve(alvo.item)}</p>}
        <p>Isso desfaz as publicações feitas depois desta. O catálogo volta a ser o daquele momento, fotos incluídas, numa publicação nova.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/app/admin/(painel)/historico/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { TelaDeHistorico } from '@/componentes/painel/TelaDeHistorico';

export const metadata: Metadata = { title: 'Histórico' };

export default function PaginaDoHistorico() {
  return <TelaDeHistorico />;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1077 testes passando em 129 arquivos (1066 + 11 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel
git commit -m "feat: histórico das publicações, com voltar para uma versão e desfazer a última"
```

---

### Task 17: Funções de linhas, categorias, cores e configurações

**Files:**
- Create: `src/lib/painel/estrutura.ts`
- Test: `src/lib/painel/estrutura.test.ts`
- Create: `src/lib/painel/globais.ts`
- Test: `src/lib/painel/globais.test.ts`

**Interfaces:**
- Consumes: `definirGlobal`, `conteudoDeTrabalho`, `Rascunho` (Tarefa 4), `Base` (Tarefa 3), `slugify` e `slugUnico` (`src/lib/texto/slug.ts`), `esquemaConfig`.
- Produces:
  - `estrutura.ts`: `linhasEmOrdem`, `categoriasDaLinha`, `produtosNaCategoria`, `moverLinha`, `moverCategoria`, `novaCategoria`, `excluirCategoria`, `mudarLinhaDaCategoria`, `opcoesDeFotoDeAbertura`;
  - `globais.ts`: `editarGlobal(chave, mudar)` (a função que `central.editar` recebe), `normalizarHex`, `novaCor`, `usosDaCor`, `errosDaConfig`, `candidatosAoDestaque`.

**Regras (Decisões 15 a 17):**
- **Ordem:** `linhasEmOrdem` e `categoriasDaLinha` ordenam por `ordem` e depois por nome. `moverLinha` e `moverCategoria` trocam a `ordem` com a do vizinho e **não mexem nas outras**; se as duas têm a mesma `ordem`, o grupo é renumerado de 1 em 1; a categoria só troca de lugar **dentro da própria linha**; os itens ficam na mesma posição da lista (só o campo `ordem` muda, então o diff do JSON é mínimo).
- **Categoria nova:** vai para o fim da linha (`ordem` = a maior + 1), o nome perde os espaços das pontas e o id nasce do nome (`Guias Reforçadas` → `guias-reforcadas`), **único entre todas as categorias** (ganha `-2`, `-3`…); um nome só de símbolos vira `categoria`.
- **Quem tem produto não sai nem muda de linha:** `produtosNaCategoria` conta os produtos, inativos inclusive; `excluirCategoria` e `mudarLinhaDaCategoria` devolvem a lista como está se a categoria tem produto (e `mudarLinhaDaCategoria` também recusa linha que não existe). Uma categoria vazia que muda de linha vai para o fim da nova.
- **Foto de abertura de uma linha:** `opcoesDeFotoDeAbertura` lista as fotos dos produtos da linha, "Cinto Teste, foto 2".
- **`editarGlobal`:** para `central.editar`, recebe o valor **como o painel o mostra agora** (o do rascunho, se já foi mexido) e o catálogo de trabalho, devolve o valor novo e registra o SHA original do arquivo na primeira alteração; voltar ao publicado tira a alteração do rascunho.
- **Cores:** `normalizarHex` aceita com ou sem `#`, 3 ou 6 dígitos, em qualquer caixa, e devolve `#RRGGBB` em maiúsculas (ou `null`); `novaCor` gera o id do nome com sufixo se repetir; `usosDaCor` lista os produtos que têm a cor **em algum eixo de cor** (principal ou secundário), inativos inclusive, e um valor de texto com o mesmo id não conta.
- **Configurações:** `errosDaConfig` devolve o erro do esquema de cada campo pelo caminho (`loja.whatsapp`, `catalogo.titulo`), com as mensagens em português do zod; `candidatosAoDestaque` lista só os produtos **ativos**, por nome.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/painel/estrutura.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Categoria, Conteudo, Linha } from '../conteudo/esquemas';
import {
  categoriasDaLinha,
  excluirCategoria,
  linhasEmOrdem,
  mudarLinhaDaCategoria,
  moverCategoria,
  moverLinha,
  novaCategoria,
  opcoesDeFotoDeAbertura,
  produtosNaCategoria,
} from './estrutura';

const linha = (id: string, ordem: number): Linha => ({ id, nome: id.toUpperCase(), ordem, abertura: '', fotoAbertura: null, emBreve: false });
const categoria = (id: string, linhaId: string, ordem: number, nome = id): Categoria => ({ id, linha: linhaId, nome, ordem });
const ordens = (itens: { id: string; ordem: number }[]) => Object.fromEntries(itens.map((i) => [i.id, i.ordem]));

describe('ordem de linhas e categorias', () => {
  it('as linhas e as categorias da linha saem pela ordem, depois pelo nome', () => {
    const c: Conteudo = { ...conteudoExemplo(), linhas: [linha('b', 2), linha('a', 1), linha('c', 2)], categorias: [categoria('z', 'a', 1, 'Zebra'), categoria('y', 'a', 1, 'Abelha'), categoria('x', 'b', 1), categoria('w', 'a', 0)] };
    expect(linhasEmOrdem(c).map((l) => l.id)).toEqual(['a', 'b', 'c']);
    expect(categoriasDaLinha(c, 'a').map((x) => x.id)).toEqual(['w', 'y', 'z']);
    expect(categoriasDaLinha(c, 'sem-linha')).toEqual([]);
  });

  it('subir e descer uma linha troca a ordem com a vizinha e não mexe nas outras', () => {
    const linhas = [linha('a', 1), linha('b', 2), linha('c', 3)];
    expect(ordens(moverLinha(linhas, 'b', -1))).toEqual({ a: 2, b: 1, c: 3 });
    expect(ordens(moverLinha(linhas, 'b', 1))).toEqual({ a: 1, b: 3, c: 2 });
    expect(moverLinha(linhas, 'a', -1)).toEqual(linhas);
    expect(moverLinha(linhas, 'c', 1)).toEqual(linhas);
    expect(moverLinha(linhas, 'nao-existe', 1)).toEqual(linhas);
    expect(linhas.map((l) => l.id)).toEqual(['a', 'b', 'c']);
    expect(moverLinha(linhas, 'b', -1).map((l) => l.id)).toEqual(['a', 'b', 'c']);
  });

  it('com a mesma ordem nas duas, renumera a lista de 1 em 1', () => {
    const linhas = [linha('a', 5), linha('b', 5), linha('c', 5)];
    expect(ordens(moverLinha(linhas, 'c', -1))).toEqual({ a: 1, b: 3, c: 2 });
  });

  it('as categorias só trocam de lugar dentro da própria linha', () => {
    const categorias = [categoria('a1', 'a', 1), categoria('b1', 'b', 1), categoria('a2', 'a', 2), categoria('b2', 'b', 2)];
    expect(ordens(moverCategoria(categorias, 'a2', -1))).toEqual({ a1: 2, b1: 1, a2: 1, b2: 2 });
    expect(moverCategoria(categorias, 'a1', -1)).toEqual(categorias);
    expect(moverCategoria(categorias, 'b2', 1)).toEqual(categorias);
    expect(moverCategoria(categorias, 'nao-existe', 1)).toEqual(categorias);
  });
});

describe('novaCategoria', () => {
  const c = conteudoExemplo();

  it('o id nasce do nome, a ordem é a última da linha mais um e o nome perde os espaços das pontas', () => {
    expect(novaCategoria(c, { nome: '  Guias Reforçadas ', linha: 'pet' })).toEqual({ id: 'guias-reforcadas', linha: 'pet', nome: 'Guias Reforçadas', ordem: 2 });
    expect(novaCategoria(c, { nome: 'Capas', linha: 'pecuaria' })).toEqual({ id: 'capas', linha: 'pecuaria', nome: 'Capas', ordem: 1 });
  });

  it('um id que já existe, em qualquer linha, ganha sufixo', () => {
    expect(novaCategoria(c, { nome: 'Coleiras', linha: 'profissional' }).id).toBe('coleiras-2');
    expect(novaCategoria({ ...c, categorias: [...c.categorias, categoria('coleiras-2', 'pet', 3)] }, { nome: 'Coleiras', linha: 'pet' }).id).toBe('coleiras-3');
  });

  it('um nome só de símbolos ainda vira um id válido', () => {
    expect(novaCategoria(c, { nome: '???', linha: 'pet' }).id).toBe('categoria');
  });
});

describe('quem tem produto não sai nem muda de linha', () => {
  const base = conteudoExemplo();
  const comVazia: Conteudo = { ...base, categorias: [...base.categorias, categoria('vazia', 'pet', 2, 'Vazia')], produtos: [...base.produtos, produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false })] };

  it('conta os produtos da categoria, inativos também', () => {
    expect(produtosNaCategoria(comVazia, 'coleiras')).toBe(2);
    expect(produtosNaCategoria(comVazia, 'vazia')).toBe(0);
    expect(produtosNaCategoria(comVazia, 'nao-existe')).toBe(0);
  });

  it('uma categoria vazia pode ser excluída; uma com produto, não', () => {
    expect(excluirCategoria(comVazia, 'vazia').map((x) => x.id)).toEqual(['cintos-carpinteiro', 'bainhas', 'coleiras']);
    expect(excluirCategoria(comVazia, 'coleiras')).toEqual(comVazia.categorias);
  });

  it('uma categoria vazia pode mudar de linha (e vai para o fim dela); uma com produto, não', () => {
    const movida = mudarLinhaDaCategoria(comVazia, 'vazia', 'profissional');
    expect(movida.find((x) => x.id === 'vazia')).toEqual({ id: 'vazia', linha: 'profissional', nome: 'Vazia', ordem: 3 });
    expect(mudarLinhaDaCategoria(comVazia, 'coleiras', 'profissional')).toEqual(comVazia.categorias);
    expect(mudarLinhaDaCategoria(comVazia, 'vazia', 'nao-existe')).toEqual(comVazia.categorias);
    expect(mudarLinhaDaCategoria(comVazia, 'vazia', 'pet')).toEqual(comVazia.categorias);
  });
});

describe('opcoesDeFotoDeAbertura', () => {
  it('lista as fotos dos produtos da linha, com o nome do produto e o número da foto', () => {
    const c = conteudoExemplo();
    c.produtos[0].fotos.push({ arquivo: 'cinto-teste-33333333.jpg', alt: 'Outra', pontos: [] });
    expect(opcoesDeFotoDeAbertura(c, 'profissional')).toEqual([
      { arquivo: 'cinto-teste-11111111.jpg', rotulo: 'Cinto Teste, foto 1' },
      { arquivo: 'cinto-teste-33333333.jpg', rotulo: 'Cinto Teste, foto 2' },
      { arquivo: 'bainha-teste-22222222.jpg', rotulo: 'Bainha Teste, foto 1' },
    ]);
    expect(opcoesDeFotoDeAbertura(c, 'pecuaria')).toEqual([]);
  });
});
```

`src/lib/painel/globais.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo, Cor } from '../conteudo/esquemas';
import { candidatosAoDestaque, editarGlobal, errosDaConfig, normalizarHex, novaCor, usosDaCor } from './globais';
import { rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

describe('normalizarHex', () => {
  it('aceita com ou sem #, de 3 ou 6 dígitos, em qualquer caixa, e devolve #RRGGBB em maiúsculas', () => {
    expect(normalizarHex('#1b1b1b')).toBe('#1B1B1B');
    expect(normalizarHex(' 1447c4 ')).toBe('#1447C4');
    expect(normalizarHex('#fa0')).toBe('#FFAA00');
    expect(normalizarHex('abc')).toBe('#AABBCC');
  });

  it('o que não é cor vira null', () => {
    for (const texto of ['', '#', '12345', '#12345g', 'azul', '#1234567', '##123456']) expect(normalizarHex(texto)).toBeNull();
  });
});

describe('novaCor', () => {
  const cores: Cor[] = conteudoExemplo().cores;

  it('o id nasce do nome e ganha sufixo se já existe', () => {
    expect(novaCor(cores, { nome: ' Verde Musgo ', hex: '#445522' })).toEqual({ id: 'verde-musgo', nome: 'Verde Musgo', hex: '#445522' });
    expect(novaCor(cores, { nome: 'Preto', hex: '#000000' }).id).toBe('preto-2');
    expect(novaCor(cores, { nome: '???', hex: '#000000' }).id).toBe('cor');
  });
});

describe('usosDaCor', () => {
  it('lista os produtos que têm a cor num eixo de cor, inativos também', () => {
    const c: Conteudo = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false, grade: { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'azul' }] }, secundario: null, indisponiveis: [] } }));
    expect(usosDaCor(c, 'azul').map((p) => p.id)).toEqual(['coleira-teste', 'inativo']);
    expect(usosDaCor(c, 'preto').map((p) => p.id)).toEqual(['coleira-teste']);
    expect(usosDaCor(c, 'vermelho')).toEqual([]);
  });

  it('um valor de texto com o mesmo id da cor não conta como uso', () => {
    const c: Conteudo = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'sem-cor', nome: 'Sem cor', grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'azul', rotulo: 'Azul' }] }, secundario: null, indisponiveis: [] } }));
    expect(usosDaCor(c, 'azul').map((p) => p.id)).toEqual(['coleira-teste']);
  });
});

describe('errosDaConfig', () => {
  it('uma configuração boa não tem erros', () => {
    expect(errosDaConfig(conteudoExemplo().config)).toEqual({});
  });

  it('diz o erro de cada campo, pelo caminho', () => {
    const config = conteudoExemplo().config;
    const erros = errosDaConfig({
      loja: { ...config.loja, nome: ' ', whatsapp: '49 99999', email: 'sem-arroba', instagram: 'instagram', fundacao: 1700 },
      catalogo: { ...config.catalogo, titulo: '' },
    });
    expect(Object.keys(erros).sort()).toEqual(['catalogo.titulo', 'loja.email', 'loja.fundacao', 'loja.instagram', 'loja.nome', 'loja.whatsapp']);
    expect(erros['loja.whatsapp']).toBe('WhatsApp só com dígitos: 55 + DDD + número');
  });
});

describe('candidatosAoDestaque', () => {
  it('só os produtos ativos, por nome', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false }));
    expect(candidatosAoDestaque(c).map((p) => p.id)).toEqual(['bainha-teste', 'cinto-teste', 'coleira-teste']);
  });
});

describe('editarGlobal', () => {
  it('muda um arquivo global a partir do valor de trabalho (o do rascunho, se já foi mexido) e registra o SHA original', () => {
    const base = baseDeConteudo(conteudoExemplo());
    const inicial = rascunhoVazio(base);
    const primeira = editarGlobal('cores', (cores) => [...cores, { id: 'verde', nome: 'Verde', hex: '#00AA00' }])(inicial, base);
    expect(primeira.globais.cores).toHaveLength(3);
    expect(Object.keys(primeira.shaOriginal)).toEqual(['content/cores.json']);
    const segunda = editarGlobal('cores', (cores, c) => [...cores, { id: `outra-${c.cores.length}`, nome: 'Outra', hex: '#0000AA' }])(primeira, base);
    expect(segunda.globais.cores!.map((c) => c.id)).toEqual(['preto', 'azul', 'verde', 'outra-3']);
    expect(segunda.shaOriginal).toEqual(primeira.shaOriginal);
  });

  it('voltar ao que está publicado tira a alteração do rascunho', () => {
    const base = baseDeConteudo(conteudoExemplo());
    const mudado = editarGlobal('cores', (cores) => cores.slice(0, 1))(rascunhoVazio(base), base);
    const desfeito = editarGlobal('cores', () => base.conteudo.cores)(mudado, base);
    expect(desfeito.globais).toEqual({});
    expect(desfeito.shaOriginal).toEqual({});
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/painel/estrutura.test.ts src/lib/painel/globais.test.ts`
Expected: FAIL nos dois arquivos, com `Cannot find module './estrutura'` e `Cannot find module './globais'`.

- [ ] **Step 3: Implementar**

`src/lib/painel/estrutura.ts`:
```ts
import type { Categoria, Conteudo, Linha } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';

type ComOrdem = { id: string; nome: string; ordem: number };

const porOrdemENome = (a: ComOrdem, b: ComOrdem) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR');

/** As linhas na ordem do site: `ordem`, depois o nome. */
export function linhasEmOrdem(conteudo: Conteudo): Linha[] {
  return [...conteudo.linhas].sort(porOrdemENome);
}

/** As categorias de uma linha na ordem do site. */
export function categoriasDaLinha(conteudo: Conteudo, linha: string): Categoria[] {
  return conteudo.categorias.filter((c) => c.linha === linha).sort(porOrdemENome);
}

/** Quantos produtos (inativos incluídos) uma categoria tem. Com produto, a categoria não pode ser excluída nem trocar de linha. */
export function produtosNaCategoria(conteudo: Conteudo, categoria: string): number {
  return conteudo.produtos.filter((p) => p.categoria === categoria).length;
}

/**
 * Sobe (`-1`) ou desce (`+1`) um item entre os do mesmo grupo: troca a `ordem` com a do vizinho e deixa os outros como estão.
 * Se os dois têm a mesma `ordem`, o grupo é renumerado de 1 em 1. O resultado tem os itens na mesma posição da lista de entrada.
 */
function moverNaOrdem<T extends ComOrdem>(todos: readonly T[], id: string, direcao: -1 | 1, mesmoGrupo: (item: T) => boolean): T[] {
  const grupo = todos.filter(mesmoGrupo).sort(porOrdemENome);
  const posicao = grupo.findIndex((item) => item.id === id);
  const vizinho = grupo[posicao + direcao];
  if (posicao < 0 || !vizinho) return [...todos];
  const alvo = grupo[posicao];
  const novas = new Map<string, number>();
  if (alvo.ordem === vizinho.ordem) {
    const trocado = [...grupo];
    [trocado[posicao], trocado[posicao + direcao]] = [trocado[posicao + direcao], trocado[posicao]];
    trocado.forEach((item, i) => novas.set(item.id, i + 1));
  } else {
    novas.set(alvo.id, vizinho.ordem);
    novas.set(vizinho.id, alvo.ordem);
  }
  return todos.map((item) => (novas.has(item.id) ? { ...item, ordem: novas.get(item.id)! } : item));
}

export function moverLinha(linhas: readonly Linha[], id: string, direcao: -1 | 1): Linha[] {
  return moverNaOrdem(linhas, id, direcao, () => true);
}

/** Troca a categoria de lugar só dentro da própria linha. */
export function moverCategoria(categorias: readonly Categoria[], id: string, direcao: -1 | 1): Categoria[] {
  const alvo = categorias.find((c) => c.id === id);
  return alvo ? moverNaOrdem(categorias, id, direcao, (c) => c.linha === alvo.linha) : [...categorias];
}

const ordemDoFim = (categorias: readonly Categoria[], linha: string) => Math.max(0, ...categorias.filter((c) => c.linha === linha).map((c) => c.ordem)) + 1;

/** Uma categoria nova no fim da linha. O id nasce do nome ("Guias Reforçadas" → `guias-reforcadas`), é único entre todas as categorias e não muda mais. */
export function novaCategoria(conteudo: Conteudo, { nome, linha }: { nome: string; linha: string }): Categoria {
  return {
    id: slugUnico(slugify(nome) || 'categoria', conteudo.categorias.map((c) => c.id)),
    linha,
    nome: nome.trim(),
    ordem: ordemDoFim(conteudo.categorias, linha),
  };
}

/** As categorias sem a que foi excluída. Uma categoria com produto não sai: devolve a lista como está. */
export function excluirCategoria(conteudo: Conteudo, id: string): Categoria[] {
  return produtosNaCategoria(conteudo, id) > 0 ? [...conteudo.categorias] : conteudo.categorias.filter((c) => c.id !== id);
}

/** Muda a categoria para outra linha (e para o fim dela). Só vale enquanto a categoria está vazia, e para uma linha que existe. */
export function mudarLinhaDaCategoria(conteudo: Conteudo, id: string, linha: string): Categoria[] {
  const atual = conteudo.categorias.find((c) => c.id === id);
  if (!atual || atual.linha === linha || produtosNaCategoria(conteudo, id) > 0 || !conteudo.linhas.some((l) => l.id === linha)) return [...conteudo.categorias];
  const ordem = ordemDoFim(conteudo.categorias, linha);
  return conteudo.categorias.map((c) => (c.id === id ? { ...c, linha, ordem } : c));
}

export type OpcaoDeFoto = { arquivo: string; rotulo: string };

/** As fotos que dá para escolher como foto de abertura de uma linha: as dos produtos dela. */
export function opcoesDeFotoDeAbertura(conteudo: Conteudo, linha: string): OpcaoDeFoto[] {
  return conteudo.produtos
    .filter((p) => p.linha === linha)
    .flatMap((p) => p.fotos.map((foto, i) => ({ arquivo: foto.arquivo, rotulo: `${p.nome || p.id}, foto ${i + 1}` })));
}
```

`src/lib/painel/globais.ts`:
```ts
import { esquemaConfig, type Config, type Conteudo, type Cor, type Produto } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';
import type { Base } from './base';
import { conteudoDeTrabalho, definirGlobal, type ChaveGlobal, type Rascunho } from './rascunho';

/**
 * A alteração de um arquivo global (`linhas`, `categorias`, `cores` ou `config`) para `central.editar`: `mudar` recebe o valor
 * como o painel o mostra agora (o do rascunho, se já foi mexido) e o catálogo de trabalho inteiro, e devolve o valor novo.
 */
export function editarGlobal<K extends ChaveGlobal>(chave: K, mudar: (valor: Conteudo[K], conteudo: Conteudo) => Conteudo[K]) {
  return (rascunho: Rascunho, base: Base): Rascunho => {
    const conteudo = conteudoDeTrabalho(base, rascunho);
    return definirGlobal(rascunho, base, chave, mudar(conteudo[chave], conteudo));
  };
}

/** `#RRGGBB` em maiúsculas a partir do que a pessoa digitou (com ou sem `#`, 3 ou 6 dígitos), ou `null` se não for uma cor. */
export function normalizarHex(texto: string): string | null {
  const digitos = texto.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(digitos)) return null;
  const inteiro = digitos.length === 3 ? [...digitos].map((d) => d + d).join('') : digitos;
  return `#${inteiro.toUpperCase()}`;
}

/** Uma cor nova. O id nasce do nome, ganha sufixo se já existe e não muda mais (os produtos citam a cor pelo id). */
export function novaCor(cores: readonly Cor[], { nome, hex }: { nome: string; hex: string }): Cor {
  return { id: slugUnico(slugify(nome) || 'cor', cores.map((c) => c.id)), nome: nome.trim(), hex };
}

/** Os produtos (inativos incluídos) que usam a cor em algum eixo de cor da grade: quem a cor não deixa excluir. */
export function usosDaCor(conteudo: Conteudo, cor: string): Produto[] {
  return conteudo.produtos.filter((p) => [p.grade.principal, p.grade.secundario].some((eixo) => eixo?.tipo === 'cor' && eixo.valores.some((v) => v.id === cor)));
}

/** O erro de cada campo da configuração, pelo caminho (`loja.whatsapp`, `catalogo.titulo`); vazio se está tudo certo. */
export function errosDaConfig(config: Config): Record<string, string> {
  const resultado = esquemaConfig.safeParse(config);
  if (resultado.success) return {};
  const erros: Record<string, string> = {};
  for (const problema of resultado.error.issues) erros[problema.path.join('.')] ??= problema.message;
  return erros;
}

/** Os produtos que podem ser o destaque da página inicial: os ativos, por nome. */
export function candidatosAoDestaque(conteudo: Conteudo): Produto[] {
  return conteudo.produtos.filter((p) => p.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1098 testes passando em 131 arquivos (1077 + 21 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/painel/
git commit -m "feat: funções de linhas, categorias, cores e configurações do painel"
```

---

### Task 18: Linhas e categorias

**Files:**
- Create: `src/componentes/painel/CategoriasDaLinha.tsx`
- Create: `src/componentes/painel/CartaoDeLinha.tsx`
- Create: `src/componentes/painel/TelaDeLinhas.tsx`
- Test: `src/componentes/painel/TelaDeLinhas.test.tsx`
- Create: `src/app/admin/(painel)/linhas/page.tsx`

**Interfaces:**
- Consumes: `editarGlobal` e as funções de `estrutura.ts` (Tarefa 17), `reduzirNoNavegador`, `nomeDaFoto`, `ErroDeFoto` (Tarefa 12), `guardarFoto` (Tarefa 4), `FotoDoPainel` (Tarefa 10), `DialogoConfirmacao`.
- Produces: `TelaDeLinhas({ reduzirFoto? })`, `CartaoDeLinha` e `CategoriasDaLinha`.

**Regras (spec §9.2, Decisão 15):**
- **As linhas, na ordem do site**, cada uma num cartão. **Não há botão para criar ou excluir linha.** Por linha: nome (obrigatório: vazio é apontado na hora), texto de abertura, caixa "Em breve", posição (**↑ ↓**: a primeira não sobe, a última não desce) e foto de abertura.
- **Foto de abertura:** escolher entre as fotos dos produtos da linha ("Cinto Teste, foto 1"), **enviar outra foto** (reduzida no navegador como as dos produtos; o nome é `<id-da-linha>-<8 hex>.jpg`; os bytes ficam no rascunho; a opção "Foto enviada para esta linha" aparece na lista) ou tirá-la. Um erro de foto aparece em `role="alert"` e **não muda a linha**.
- **Categorias da linha:** renomear (nome obrigatório), ordenar com ↑ ↓ (só dentro da linha), criar ("Nova categoria da Linha Pet" + "Adicionar categoria", desabilitado sem nome; vai para o fim da linha) e excluir (com confirmação) **só se estiver vazia**. A linha da categoria só muda enquanto ela está vazia. Uma categoria com produto mostra por que não pode: "1 produto: para trocar a linha ou excluir, mova o produto para outra categoria antes". O id aparece como "Id: coleiras (não muda)".
- Tudo altera só os arquivos `linhas.json` e `categorias.json` do rascunho; o que foi criado aqui vai no mesmo envio das outras alterações. Cada cartão leva o `id` da linha; os problemas de categoria da validação apontam para `/admin/linhas`.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/TelaDeLinhas.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErroDeFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { renderizarNoPainel } from './teste-central';
import { TelaDeLinhas } from './TelaDeLinhas';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/linhas' }));

const reduzida = (): FotoReduzida => ({ bytes: new Blob(['jpeg reduzido'], { type: 'image/jpeg' }), largura: 1200, altura: 900, qualidade: 0.85 });
const jpg = (nome = 'abertura.jpg') => new File(['bytes originais'], nome, { type: 'image/jpeg' });

async function abrir(reduzirFoto: (arquivo: Blob) => Promise<FotoReduzida> = async () => reduzida()) {
  const painel = await renderizarNoPainel(<TelaDeLinhas reduzirFoto={reduzirFoto} />);
  const linha = (nome: RegExp | string) => within(screen.getByRole('region', { name: nome }));
  const dados = () => painel.central.obter().conteudo!;
  return { ...painel, linha, dados };
}

describe('TelaDeLinhas: as linhas (spec §9.2)', () => {
  it('mostra as linhas na ordem do site, cada uma com as suas categorias, e marca as "em breve"', async () => {
    await abrir();
    const nomes = screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'));
    expect(nomes).toEqual(['linha-profissional-titulo', 'linha-pet-titulo', 'linha-pecuaria-titulo']);
    expect(screen.getByRole('heading', { name: 'Linhas e categorias' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: /^Linha Pecuária/ })).getAllByText('Em breve')[0]).toBeInTheDocument();
    const profissional = within(screen.getByRole('region', { name: /^Linha Profissional/ }));
    expect(profissional.getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Cintos para Carpinteiro', 'Bainhas para Facão']);
  });

  it('não há botão para criar nem excluir linhas', async () => {
    await abrir();
    expect(screen.queryByRole('button', { name: /nova linha|adicionar linha|excluir a linha/i })).toBeNull();
  });

  it('renomear a linha muda só o arquivo de linhas; o id não muda', async () => {
    const { linha, central, dados } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByText('Id: pet (não muda)')).toBeInTheDocument();
    fireEvent.change(pet.getByLabelText('Nome da linha'), { target: { value: 'Linha Pet e Cia' } });
    expect(dados().linhas.find((l) => l.id === 'pet')).toMatchObject({ id: 'pet', nome: 'Linha Pet e Cia' });
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['linhas']);
  });

  it('um nome vazio é apontado na hora (e a publicação o recusaria)', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da linha'), { target: { value: '  ' } });
    expect(pet.getByLabelText('Nome da linha')).toHaveAttribute('aria-invalid', 'true');
    expect(pet.getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  it('muda o texto de abertura e o "em breve"', async () => {
    const { linha, dados } = await abrir();
    const pecuaria = linha(/^Linha Pecuária/);
    fireEvent.change(pecuaria.getByLabelText(/^Texto de abertura/), { target: { value: 'Chegando no ano que vem.' } });
    fireEvent.click(pecuaria.getByLabelText(/^Em breve/));
    expect(dados().linhas.find((l) => l.id === 'pecuaria')).toMatchObject({ abertura: 'Chegando no ano que vem.', emBreve: false });
  });

  it('subir e descer trocam a ordem; a primeira não sobe e a última não desce', async () => {
    const { dados } = await abrir();
    expect(screen.getByRole('button', { name: 'Subir a linha Linha Profissional' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Descer a linha Linha Pecuária' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Descer a linha Linha Profissional' }));
    expect(Object.fromEntries(dados().linhas.map((l) => [l.id, l.ordem]))).toEqual({ profissional: 2, pet: 1, pecuaria: 3 });
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'))).toEqual(['linha-pet-titulo', 'linha-profissional-titulo', 'linha-pecuaria-titulo']);
    fireEvent.click(screen.getByRole('button', { name: 'Subir a linha Linha Profissional' }));
    expect(dados().linhas.find((l) => l.id === 'profissional')!.ordem).toBe(1);
  });
});

describe('TelaDeLinhas: a foto de abertura', () => {
  it('escolhe entre as fotos dos produtos da linha, e tira a foto', async () => {
    const { linha, dados } = await abrir();
    const profissional = linha(/^Linha Profissional/);
    const escolha = profissional.getByLabelText(/^Escolher entre as fotos dos produtos/);
    expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['Nenhuma', 'Bainha Teste, foto 1', 'Cinto Teste, foto 1']);
    expect(profissional.getByText('Sem foto de abertura')).toBeInTheDocument();
    fireEvent.change(escolha, { target: { value: 'bainha-teste-22222222.jpg' } });
    expect(dados().linhas.find((l) => l.id === 'profissional')!.fotoAbertura).toBe('bainha-teste-22222222.jpg');
    expect(profissional.getByRole('img', { name: 'Foto de abertura da Linha Profissional' })).toBeInTheDocument();
    fireEvent.click(profissional.getByRole('button', { name: 'Tirar a foto de abertura' }));
    expect(dados().linhas.find((l) => l.id === 'profissional')!.fotoAbertura).toBeNull();
    expect(profissional.getByRole('button', { name: 'Tirar a foto de abertura' })).toBeDisabled();
  });

  it('enviar outra foto reduz, guarda os bytes no rascunho e passa a ser a foto de abertura', async () => {
    const reduzir = vi.fn(async () => reduzida());
    const { linha, dados, central } = await abrir(reduzir);
    const pet = linha(/^Linha Pet/);
    const arquivo = jpg();
    fireEvent.change(pet.getByLabelText('Enviar outra foto'), { target: { files: [arquivo] } });
    await waitFor(() => expect(dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura).not.toBeNull());
    expect(reduzir).toHaveBeenCalledWith(arquivo);
    const nome = dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura!;
    expect(nome).toMatch(/^pet-[0-9a-f]{8}\.jpg$/);
    expect(await central.obter().rascunho!.fotos[nome].text()).toBe('jpeg reduzido');
    expect(central.obter().alteracoes).toBe(2);
    expect(within(pet.getByLabelText(/^Escolher entre as fotos dos produtos/)).getByRole('option', { name: 'Foto enviada para esta linha' })).toBeInTheDocument();
    expect(pet.queryByRole('status')).toBeNull();
  });

  it('uma foto que não dá para preparar mostra o motivo e não muda a linha', async () => {
    const { linha, dados, central } = await abrir(async () => {
      throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    });
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Enviar outra foto'), { target: { files: [new File(['x'], 'x.txt', { type: 'text/plain' })] } });
    expect(await pet.findByRole('alert')).toHaveTextContent('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    expect(dados().linhas.find((l) => l.id === 'pet')!.fotoAbertura).toBeNull();
    expect(central.obter().alteracoes).toBe(0);
  });
});

describe('TelaDeLinhas: as categorias', () => {
  it('renomeia uma categoria sem mudar o id', async () => {
    const { linha, dados, central } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da categoria'), { target: { value: 'Coleiras e Guias' } });
    expect(dados().categorias.find((c) => c.id === 'coleiras')).toMatchObject({ id: 'coleiras', nome: 'Coleiras e Guias' });
    expect(central.obter().alteracoes).toBe(1);
    expect(pet.getByText(/Id: coleiras \(não muda\)/)).toBeInTheDocument();
  });

  it('cria uma categoria no fim da linha; o botão só vale com um nome', async () => {
    const { linha, dados } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByRole('button', { name: 'Adicionar categoria' })).toBeDisabled();
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Guias Reforçadas' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    expect(dados().categorias.find((c) => c.id === 'guias-reforcadas')).toEqual({ id: 'guias-reforcadas', linha: 'pet', nome: 'Guias Reforçadas', ordem: 2 });
    expect(pet.getByLabelText('Nova categoria da Linha Pet')).toHaveValue('');
    expect(pet.getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Coleiras', 'Guias Reforçadas']);
  });

  it('ordena dentro da linha com ↑ ↓', async () => {
    const { linha, dados } = await abrir();
    expect(screen.getByRole('button', { name: 'Subir a categoria Cintos para Carpinteiro' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Descer a categoria Bainhas para Facão' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Descer a categoria Cintos para Carpinteiro' }));
    expect(Object.fromEntries(dados().categorias.map((c) => [c.id, c.ordem]))).toEqual({ 'cintos-carpinteiro': 2, bainhas: 1, coleiras: 1 });
    expect(linha(/^Linha Profissional/).getAllByLabelText('Nome da categoria').map((i) => (i as HTMLInputElement).value)).toEqual(['Bainhas para Facão', 'Cintos para Carpinteiro']);
  });

  it('com produto, a categoria não pode ser excluída nem trocar de linha, e diz por quê', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    expect(pet.getByRole('button', { name: 'Excluir a categoria Coleiras' })).toBeDisabled();
    expect(pet.getByLabelText('Linha de Coleiras')).toBeDisabled();
    expect(pet.getByText(/1 produto: para trocar a linha ou excluir, mova o produto para outra categoria antes/)).toBeInTheDocument();
  });

  it('uma categoria vazia muda de linha (indo para o fim dela) e é excluída depois de confirmar', async () => {
    const { linha, dados, central } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Vazia' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    fireEvent.change(pet.getByLabelText('Linha de Vazia'), { target: { value: 'pecuaria' } });
    expect(dados().categorias.find((c) => c.id === 'vazia')).toMatchObject({ linha: 'pecuaria', ordem: 1 });
    const pecuaria = linha(/^Linha Pecuária/);
    fireEvent.click(pecuaria.getByRole('button', { name: 'Excluir a categoria Vazia' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir a categoria "Vazia"?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(dados().categorias.some((c) => c.id === 'vazia')).toBe(true);
    fireEvent.click(pecuaria.getByRole('button', { name: 'Excluir a categoria Vazia' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a categoria "Vazia"?' })).getByRole('button', { name: 'Excluir categoria' }));
    expect(dados().categorias.some((c) => c.id === 'vazia')).toBe(false);
    expect(central.obter().alteracoes).toBe(0);
  });

  it('o nome de uma categoria apagado é apontado na hora', async () => {
    const { linha } = await abrir();
    const pet = linha(/^Linha Pet/);
    fireEvent.change(pet.getByLabelText('Nome da categoria'), { target: { value: '' } });
    expect(pet.getByLabelText('Nome da categoria')).toHaveAttribute('aria-invalid', 'true');
    expect(pet.getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  it('o que foi criado aqui vai no mesmo envio das outras alterações', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<TelaDeLinhas />, { servidor });
    const pet = within(screen.getByRole('region', { name: /^Linha Pet/ }));
    fireEvent.change(pet.getByLabelText('Nova categoria da Linha Pet'), { target: { value: 'Peitorais' } });
    fireEvent.click(pet.getByRole('button', { name: 'Adicionar categoria' }));
    expect(central.obter().alteracoes).toBe(1);
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    const categorias: { id: string; linha: string }[] = JSON.parse(servidor.github.texto('content/categorias.json')!);
    expect(categorias.find((c) => c.id === 'peitorais')).toMatchObject({ linha: 'pet' });
    expect(servidor.github.historico()[0].mensagem).toBe('Painel: altera Categorias');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/TelaDeLinhas.test.tsx`
Expected: FAIL, com `Failed to resolve import "./TelaDeLinhas"`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/CategoriasDaLinha.tsx`:
```tsx
'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Categoria, Conteudo, Linha } from '@/lib/conteudo/esquemas';
import { comItem } from '@/lib/painel/listas';
import { categoriasDaLinha, excluirCategoria, linhasEmOrdem, mudarLinhaDaCategoria, moverCategoria, novaCategoria, produtosNaCategoria } from '@/lib/painel/estrutura';
import { editarGlobal } from '@/lib/painel/globais';
import { plural } from '@/lib/texto/plural';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_PRIMARIO, CAMPO, ROTULO } from './classes';
import { useCentral } from './ProvedorDoPainel';

type Props = { linha: Linha; conteudo: Conteudo };

/** As categorias de uma linha (spec §9.2): criar, renomear, ordenar, excluir (só vazia) e trocar de linha (só vazia). */
export function CategoriasDaLinha({ linha, conteudo }: Props) {
  const central = useCentral();
  const [nova, setNova] = useState('');
  const [excluindo, setExcluindo] = useState<Categoria | null>(null);
  const categorias = categoriasDaLinha(conteudo, linha.id);
  const outrasLinhas = linhasEmOrdem(conteudo);

  const mudar = (mudarLista: (categorias: Categoria[], conteudo: Conteudo) => Categoria[]) => central?.editar(editarGlobal('categorias', mudarLista));

  function criar(evento: FormEvent) {
    evento.preventDefault();
    if (nova.trim() === '') return;
    mudar((lista, c) => [...lista, novaCategoria(c, { nome: nova, linha: linha.id })]);
    setNova('');
  }

  return (
    <div className="mt-5 border-t border-borda pt-4">
      <h3 className="font-mono text-xs font-semibold uppercase text-marinho">Categorias da {linha.nome}</h3>
      {categorias.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhuma categoria nesta linha ainda.</p>}
      <ul className="mt-2 grid gap-3">
        {categorias.map((categoria, i) => {
          const quantos = produtosNaCategoria(conteudo, categoria.id);
          const vazio = categoria.nome.trim() === '';
          return (
            <li key={categoria.id} className="grid gap-2 border border-borda bg-white p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor={`categoria-${categoria.id}-nome`} className={ROTULO}>
                    Nome da categoria
                  </label>
                  <input
                    id={`categoria-${categoria.id}-nome`}
                    value={categoria.nome}
                    onChange={(e) => mudar((lista) => comItem(lista, lista.findIndex((c) => c.id === categoria.id), { ...categoria, nome: e.target.value }))}
                    aria-invalid={vazio ? true : undefined}
                    aria-describedby={vazio ? `categoria-${categoria.id}-erro` : undefined}
                    className={CAMPO}
                  />
                  {vazio && (
                    <p id={`categoria-${categoria.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
                      O nome é obrigatório.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor={`categoria-${categoria.id}-linha`} className={ROTULO}>
                    Linha de {categoria.nome || categoria.id}
                  </label>
                  <select
                    id={`categoria-${categoria.id}-linha`}
                    value={categoria.linha}
                    disabled={quantos > 0}
                    aria-describedby={`categoria-${categoria.id}-situacao`}
                    onChange={(e) => mudar((_, c) => mudarLinhaDaCategoria(c, categoria.id, e.target.value))}
                    className={CAMPO}
                  >
                    {outrasLinhas.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <p id={`categoria-${categoria.id}-situacao`} className="font-mono text-[11px] uppercase text-cinza sm:col-span-2">
                  Id: {categoria.id} (não muda) ·{' '}
                  {quantos === 0
                    ? 'Nenhum produto'
                    : `${quantos} ${plural(quantos, 'produto', 'produtos')}: para trocar a linha ou excluir, mova ${quantos === 1 ? 'o produto' : 'os produtos'} para outra categoria antes`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-label={`Subir a categoria ${categoria.nome || categoria.id}`} disabled={i === 0} onClick={() => mudar((lista) => moverCategoria(lista, categoria.id, -1))} className={BOTAO_ICONE}>
                  <span aria-hidden="true">↑</span>
                </button>
                <button
                  type="button"
                  aria-label={`Descer a categoria ${categoria.nome || categoria.id}`}
                  disabled={i === categorias.length - 1}
                  onClick={() => mudar((lista) => moverCategoria(lista, categoria.id, 1))}
                  className={BOTAO_ICONE}
                >
                  <span aria-hidden="true">↓</span>
                </button>
                <button type="button" aria-label={`Excluir a categoria ${categoria.nome || categoria.id}`} disabled={quantos > 0} onClick={() => setExcluindo(categoria)} className={`${BOTAO_PERIGO} px-3`}>
                  Excluir
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <form onSubmit={criar} className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <label htmlFor={`${linha.id}-nova-categoria`} className={ROTULO}>
            Nova categoria da {linha.nome}
          </label>
          <input id={`${linha.id}-nova-categoria`} value={nova} onChange={(e) => setNova(e.target.value)} className={CAMPO} />
        </div>
        <button type="submit" disabled={nova.trim() === ''} className={BOTAO_PRIMARIO}>
          Adicionar categoria
        </button>
      </form>

      <DialogoConfirmacao
        aberto={excluindo !== null}
        titulo={excluindo ? `Excluir a categoria "${excluindo.nome || excluindo.id}"?` : 'Excluir categoria'}
        confirmar="Excluir categoria"
        aoConfirmar={() => {
          if (excluindo) mudar((_, c) => excluirCategoria(c, excluindo.id));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Ela não tem produtos. A categoria sai do site na próxima publicação; até lá, descartar o rascunho a traz de volta.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/componentes/painel/CartaoDeLinha.tsx`:
```tsx
'use client';

import { useState, type ChangeEvent } from 'react';
import type { Conteudo, Linha } from '@/lib/conteudo/esquemas';
import { ErroDeFoto, nomeDaFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { reduzirNoNavegador } from '@/lib/painel/fotos-navegador';
import { linhasEmOrdem, moverLinha, opcoesDeFotoDeAbertura } from '@/lib/painel/estrutura';
import { editarGlobal } from '@/lib/painel/globais';
import { guardarFoto } from '@/lib/painel/rascunho';
import { BOTAO_ICONE, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO, TITULO_DE_SECAO } from './classes';
import { CategoriasDaLinha } from './CategoriasDaLinha';
import { FotoDoPainel } from './FotoDoPainel';
import { useCentral } from './ProvedorDoPainel';

type Props = { linha: Linha; conteudo: Conteudo; reduzir?: (arquivo: Blob) => Promise<FotoReduzida> };

/** Uma linha (spec §9.2): nome, texto de abertura, "em breve", foto de abertura, posição entre as linhas e as categorias dela. As linhas não se criam nem se excluem aqui. */
export function CartaoDeLinha({ linha, conteudo, reduzir = reduzirNoNavegador }: Props) {
  const central = useCentral();
  const [erro, setErro] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const ordem = linhasEmOrdem(conteudo);
  const posicao = ordem.findIndex((l) => l.id === linha.id);
  const opcoes = opcoesDeFotoDeAbertura(conteudo, linha.id);
  const foraDaLista = linha.fotoAbertura !== null && !opcoes.some((o) => o.arquivo === linha.fotoAbertura);
  const nomeVazio = linha.nome.trim() === '';

  const mudar = (parte: Partial<Linha>) => central?.editar(editarGlobal('linhas', (linhas) => linhas.map((l) => (l.id === linha.id ? { ...l, ...parte } : l))));

  async function enviar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    setErro(null);
    setPreparando(true);
    try {
      const reduzida = await reduzir(arquivo);
      const nome = nomeDaFoto(linha.id);
      central?.editar((rascunho, base) => editarGlobal('linhas', (linhas) => linhas.map((l) => (l.id === linha.id ? { ...l, fotoAbertura: nome } : l)))(guardarFoto(rascunho, nome, reduzida.bytes), base));
    } catch (e) {
      setErro(e instanceof ErroDeFoto ? e.message : 'Não foi possível preparar esta foto. Tente de novo ou use outra.');
    } finally {
      setPreparando(false);
    }
  }

  return (
    <section aria-labelledby={`linha-${linha.id}-titulo`} className={CARTAO}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`linha-${linha.id}-titulo`} className={`${TITULO_DE_SECAO} [overflow-wrap:anywhere]`}>
          {linha.nome || linha.id}
          {linha.emBreve && <span className="ml-2 border border-current px-1.5 py-0.5 align-middle font-mono text-[10px] font-normal uppercase text-caramelo-acao">Em breve</span>}
        </h2>
        <div className="flex gap-2">
          <button type="button" aria-label={`Subir a linha ${linha.nome || linha.id}`} disabled={posicao <= 0} onClick={() => central?.editar(editarGlobal('linhas', (linhas) => moverLinha(linhas, linha.id, -1)))} className={BOTAO_ICONE}>
            <span aria-hidden="true">↑</span>
          </button>
          <button
            type="button"
            aria-label={`Descer a linha ${linha.nome || linha.id}`}
            disabled={posicao === ordem.length - 1}
            onClick={() => central?.editar(editarGlobal('linhas', (linhas) => moverLinha(linhas, linha.id, 1)))}
            className={BOTAO_ICONE}
          >
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>
      <p className="mt-1 font-mono text-[11px] uppercase text-cinza">Id: {linha.id} (não muda)</p>

      <div className="mt-3 grid gap-4">
        <div>
          <label htmlFor={`linha-${linha.id}-nome`} className={ROTULO}>
            Nome da linha
          </label>
          <input
            id={`linha-${linha.id}-nome`}
            value={linha.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            aria-invalid={nomeVazio ? true : undefined}
            aria-describedby={nomeVazio ? `linha-${linha.id}-erro` : undefined}
            className={CAMPO}
          />
          {nomeVazio && (
            <p id={`linha-${linha.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
              O nome é obrigatório.
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`linha-${linha.id}-abertura`} className={ROTULO}>
            Texto de abertura (aparece no início da linha, no site)
          </label>
          <textarea id={`linha-${linha.id}-abertura`} rows={3} value={linha.abertura} onChange={(e) => mudar({ abertura: e.target.value })} className={`${CAMPO} py-2`} />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={linha.emBreve} onChange={(e) => mudar({ emBreve: e.target.checked })} className="size-5 accent-marinho" />
          Em breve (a linha aparece no site avisando que os produtos ainda vão chegar)
        </label>

        <fieldset className="grid gap-3 border border-borda bg-white p-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <legend className={`${ROTULO} px-1`}>Foto de abertura</legend>
          {linha.fotoAbertura ? (
            <FotoDoPainel arquivo={linha.fotoAbertura} alt={`Foto de abertura da ${linha.nome}`} className="size-28" />
          ) : (
            <p className="grid size-28 place-items-center bg-fundo-foto p-2 text-center font-mono text-[10px] uppercase text-cinza">Sem foto de abertura</p>
          )}
          <div className="grid content-start gap-3">
            <div>
              <label htmlFor={`linha-${linha.id}-foto`} className={ROTULO}>
                Escolher entre as fotos dos produtos da {linha.nome}
              </label>
              <select id={`linha-${linha.id}-foto`} value={linha.fotoAbertura ?? ''} onChange={(e) => mudar({ fotoAbertura: e.target.value || null })} className={CAMPO}>
                <option value="">Nenhuma</option>
                {foraDaLista && <option value={linha.fotoAbertura!}>Foto enviada para esta linha</option>}
                {opcoes.map((o) => (
                  <option key={o.arquivo} value={o.arquivo}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
                Enviar outra foto
                <input type="file" accept="image/*" onChange={enviar} className="sr-only" />
              </label>
              <button type="button" disabled={linha.fotoAbertura === null} onClick={() => mudar({ fotoAbertura: null })} className={BOTAO_SECUNDARIO}>
                Tirar a foto de abertura
              </button>
            </div>
            {preparando && (
              <p role="status" className="text-sm text-cinza">
                Preparando a foto…
              </p>
            )}
            {erro && (
              <p role="alert" className={ERRO}>
                {erro}
              </p>
            )}
          </div>
        </fieldset>
      </div>

      <CategoriasDaLinha linha={linha} conteudo={conteudo} />
    </section>
  );
}
```

`src/componentes/painel/TelaDeLinhas.tsx`:
```tsx
'use client';

import type { FotoReduzida } from '@/lib/painel/fotos';
import { linhasEmOrdem } from '@/lib/painel/estrutura';
import { CartaoDeLinha } from './CartaoDeLinha';
import { usePainel } from './ProvedorDoPainel';

/** A tela "Linhas e categorias" (spec §9.2). As linhas são as do site (não se criam nem se excluem aqui); as categorias, sim. */
export function TelaDeLinhas({ reduzirFoto }: { reduzirFoto?: (arquivo: Blob) => Promise<FotoReduzida> } = {}) {
  const { conteudo } = usePainel();
  if (!conteudo) return null;
  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Linhas e categorias</h1>
      <p className="mt-1 text-sm text-cinza">A ordem daqui é a ordem do site. As linhas não se criam nem se excluem; as categorias sim, enquanto estiverem vazias.</p>
      <div className="mt-4 grid gap-6">
        {linhasEmOrdem(conteudo).map((linha) => (
          <CartaoDeLinha key={linha.id} linha={linha} conteudo={conteudo} reduzir={reduzirFoto} />
        ))}
      </div>
    </div>
  );
}
```

`src/app/admin/(painel)/linhas/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { TelaDeLinhas } from '@/componentes/painel/TelaDeLinhas';

export const metadata: Metadata = { title: 'Linhas e categorias' };

export default function PaginaDeLinhas() {
  return <TelaDeLinhas />;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1114 testes passando em 132 arquivos (1098 + 16 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel
git commit -m "feat: tela de linhas e categorias (foto de abertura, ordem e categorias vazias)"
```

---

### Task 19: Cores

**Files:**
- Create: `src/componentes/painel/TelaDeCores.tsx`
- Test: `src/componentes/painel/TelaDeCores.test.tsx`
- Create: `src/app/admin/(painel)/cores/page.tsx`

**Interfaces:**
- Consumes: `editarGlobal`, `normalizarHex`, `novaCor`, `usosDaCor` (Tarefa 17), `DialogoConfirmacao`.
- Produces: `TelaDeCores` e a página `/admin/cores`.

**Regras (Decisão 16):**
- Cada cor mostra a amostra, o nome (obrigatório), o código e o id ("Id: preto (não muda)"). Renomear muda **só o nome**.
- **O código vale quando a pessoa sai do campo (ou aperta Enter), não a cada letra**, porque `#1` ainda não é uma cor: aceita com ou sem `#`, 3 ou 6 dígitos, e guarda `#RRGGBB` em maiúsculas. Enquanto o texto não for uma cor, o campo avisa ("Use o formato #RRGGBB (por exemplo #1447C4).") e a cor guardada **continua a de antes**. Há também o seletor de cores do navegador.
- **Nova cor:** nome e código; o botão só vale com os dois (código válido); o id nasce do nome, com sufixo se já existe.
- **Excluir** pede confirmação e **só vale para cor sem uso**. Uma cor que algum produto usa na grade fica com o botão desabilitado e a tela diz "Em uso em 1 produto; para excluir, tire a cor da grade dele: <link para a grade do produto>".

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/TelaDeCores.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderizarNoPainel } from './teste-central';
import { TelaDeCores } from './TelaDeCores';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/cores' }));

async function abrir() {
  const painel = await renderizarNoPainel(<TelaDeCores />);
  const cores = () => painel.central.obter().conteudo!.cores;
  const linhaDa = (id: string) => within(document.getElementById(`cor-${id}-nome`)!.closest('li') as HTMLElement);
  return { ...painel, cores, linhaDa };
}

describe('TelaDeCores (spec §9.2)', () => {
  it('lista as cores com a amostra, o nome, o código e o id', async () => {
    const { linhaDa } = await abrir();
    const preto = linhaDa('preto');
    expect(preto.getByRole('img', { name: 'Amostra da cor Preto' })).toHaveStyle({ backgroundColor: '#1B1B1B' });
    expect(preto.getByLabelText('Nome da cor')).toHaveValue('Preto');
    expect(preto.getByLabelText('Código de Preto')).toHaveValue('#1B1B1B');
    expect(preto.getByText('Id: preto (não muda)')).toBeInTheDocument();
  });

  it('renomear muda só o nome; o id fica', async () => {
    const { linhaDa, cores, central } = await abrir();
    fireEvent.change(linhaDa('preto').getByLabelText('Nome da cor'), { target: { value: 'Preto Fosco' } });
    expect(cores().find((c) => c.id === 'preto')).toEqual({ id: 'preto', nome: 'Preto Fosco', hex: '#1B1B1B' });
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['cores']);
  });

  it('um nome vazio é apontado na hora', async () => {
    const { linhaDa } = await abrir();
    fireEvent.change(linhaDa('preto').getByLabelText('Nome da cor'), { target: { value: ' ' } });
    expect(linhaDa('preto').getByLabelText('Nome da cor')).toHaveAttribute('aria-invalid', 'true');
    expect(linhaDa('preto').getByText('O nome é obrigatório.')).toBeInTheDocument();
  });

  describe('o código', () => {
    it('só vale quando a pessoa sai do campo, e vira #RRGGBB em maiúsculas', async () => {
      const { linhaDa, cores } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: 'c0f' } });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#1447C4');
      fireEvent.blur(campo);
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#CC00FF');
      expect(campo).toHaveValue('#CC00FF');
      expect(linhaDa('azul').getByRole('img', { name: 'Amostra da cor Azul' })).toHaveStyle({ backgroundColor: '#CC00FF' });
    });

    it('Enter também confirma', async () => {
      const { linhaDa, cores } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: '#00ff00' } });
      fireEvent.keyDown(campo, { key: 'Enter' });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#00FF00');
    });

    it('um texto que não é cor avisa, e a cor guardada continua a de antes', async () => {
      const { linhaDa, cores, central } = await abrir();
      const campo = linhaDa('azul').getByLabelText('Código de Azul');
      fireEvent.change(campo, { target: { value: '#12' } });
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(linhaDa('azul').getByText('Use o formato #RRGGBB (por exemplo #1447C4).')).toBeInTheDocument();
      fireEvent.blur(campo);
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#1447C4');
      expect(central.obter().alteracoes).toBe(0);
    });

    it('o seletor de cores também muda o código', async () => {
      const { linhaDa, cores } = await abrir();
      fireEvent.change(linhaDa('azul').getByLabelText('Código de Azul, escolher no seletor de cores'), { target: { value: '#ff8800' } });
      expect(cores().find((c) => c.id === 'azul')!.hex).toBe('#FF8800');
      expect(linhaDa('azul').getByLabelText('Código de Azul')).toHaveValue('#FF8800');
    });
  });

  describe('nova cor', () => {
    it('o botão só vale com nome e código de cor; o id nasce do nome', async () => {
      const { cores } = await abrir();
      const botao = screen.getByRole('button', { name: 'Adicionar cor' });
      expect(botao).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Verde Musgo' } });
      expect(botao).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#45' } });
      expect(botao).toBeDisabled();
      expect(screen.getByText('Use o formato #RRGGBB (por exemplo #1447C4).')).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '445522' } });
      expect(botao).toBeEnabled();
      fireEvent.click(botao);
      expect(cores().at(-1)).toEqual({ id: 'verde-musgo', nome: 'Verde Musgo', hex: '#445522' });
      expect(screen.getByLabelText('Nome da nova cor')).toHaveValue('');
      expect(screen.getByLabelText('Código da nova cor')).toHaveValue('');
    });

    it('um nome que já existe ganha id com sufixo', async () => {
      const { cores } = await abrir();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Preto' } });
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#000' } });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar cor' }));
      expect(cores().at(-1)).toEqual({ id: 'preto-2', nome: 'Preto', hex: '#000000' });
    });
  });

  describe('excluir', () => {
    it('uma cor em uso não se exclui, e a tela diz em que produtos ela está, com o link', async () => {
      const { linhaDa } = await abrir();
      const azul = linhaDa('azul');
      expect(azul.getByRole('button', { name: 'Excluir a cor Azul' })).toBeDisabled();
      expect(azul.getByText(/Em uso em 1 produto; para excluir, tire a cor da grade dele/)).toBeInTheDocument();
      expect(azul.getByRole('link', { name: 'Coleira Teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste#campo-grade');
    });

    it('uma cor sem uso se exclui depois de confirmar', async () => {
      const { linhaDa, cores, central } = await abrir();
      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Rosa' } });
      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#ff99aa' } });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar cor' }));
      fireEvent.click(linhaDa('rosa').getByRole('button', { name: 'Excluir a cor Rosa' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a cor "Rosa"?' })).getByRole('button', { name: 'Cancelar' }));
      expect(cores().some((c) => c.id === 'rosa')).toBe(true);
      fireEvent.click(linhaDa('rosa').getByRole('button', { name: 'Excluir a cor Rosa' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir a cor "Rosa"?' })).getByRole('button', { name: 'Excluir cor' }));
      expect(cores().some((c) => c.id === 'rosa')).toBe(false);
      expect(central.obter().alteracoes).toBe(0);
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/TelaDeCores.test.tsx`
Expected: FAIL, com `Failed to resolve import "./TelaDeCores"`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/TelaDeCores.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Cor } from '@/lib/conteudo/esquemas';
import { editarGlobal, normalizarHex, novaCor, usosDaCor } from '@/lib/painel/globais';
import { plural } from '@/lib/texto/plural';
import { BOTAO_PERIGO, BOTAO_PRIMARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

const MENSAGEM_DO_HEX = 'Use o formato #RRGGBB (por exemplo #1447C4).';

/**
 * O código da cor: vale quando a pessoa sai do campo (ou escolhe no seletor), não a cada letra, porque "#1" ainda não é uma cor.
 * Enquanto o texto não for uma cor, o campo avisa e a cor guardada continua a de antes.
 */
function CampoDeHex({ id, rotulo, valor, aoConfirmar }: { id: string; rotulo: string; valor: string; aoConfirmar: (hex: string) => void }) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  const hex = normalizarHex(texto);

  function confirmar() {
    if (hex) {
      setTexto(hex);
      if (hex !== valor) aoConfirmar(hex);
    }
  }

  return (
    <div>
      <label htmlFor={id} className={ROTULO}>
        {rotulo}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && confirmar()}
          aria-invalid={hex ? undefined : true}
          aria-describedby={hex ? undefined : `${id}-erro`}
          className="block min-h-11 w-full border-2 border-marinho bg-white px-3 font-mono text-base text-tinta aria-[invalid=true]:border-caramelo-acao"
        />
        <input
          type="color"
          aria-label={`${rotulo}, escolher no seletor de cores`}
          value={(hex ?? valor).toLowerCase()}
          onChange={(e) => {
            const escolhido = normalizarHex(e.target.value);
            if (escolhido) {
              setTexto(escolhido);
              aoConfirmar(escolhido);
            }
          }}
          className="size-11 shrink-0 border-2 border-marinho bg-white p-0.5"
        />
      </div>
      {!hex && (
        <p id={`${id}-erro`} className="mt-1 text-sm text-caramelo-acao">
          {MENSAGEM_DO_HEX}
        </p>
      )}
    </div>
  );
}

/** A tela "Cores" (spec §9.2): nome e código de cada cor; o id não muda, e uma cor que algum produto usa não se exclui. */
export function TelaDeCores() {
  const { conteudo } = usePainel();
  const central = useCentral();
  const [nome, setNome] = useState('');
  const [hex, setHex] = useState('');
  const [excluindo, setExcluindo] = useState<Cor | null>(null);
  if (!conteudo || !central) return null;

  const mudar = (id: string, parte: Partial<Cor>) => central.editar(editarGlobal('cores', (cores) => cores.map((c) => (c.id === id ? { ...c, ...parte } : c))));
  const hexNovo = normalizarHex(hex);

  function criar(evento: FormEvent) {
    evento.preventDefault();
    if (nome.trim() === '' || !hexNovo) return;
    central!.editar(editarGlobal('cores', (cores) => [...cores, novaCor(cores, { nome, hex: hexNovo })]));
    setNome('');
    setHex('');
  }

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Cores</h1>
      <p className="mt-1 text-sm text-cinza">As cores que os produtos podem usar na grade. O nome e o código podem mudar; o id, não.</p>

      <ul className="mt-4 grid gap-4">
        {conteudo.cores.map((cor) => {
          const usos = usosDaCor(conteudo, cor.id);
          const nomeVazio = cor.nome.trim() === '';
          return (
            <li key={cor.id} className={CARTAO}>
              <div className="grid gap-3 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
                <span role="img" aria-label={`Amostra da cor ${cor.nome || cor.id}`} className="block size-12 ring-1 ring-black/15" style={{ backgroundColor: cor.hex }} />
                <div>
                  <label htmlFor={`cor-${cor.id}-nome`} className={ROTULO}>
                    Nome da cor
                  </label>
                  <input
                    id={`cor-${cor.id}-nome`}
                    value={cor.nome}
                    onChange={(e) => mudar(cor.id, { nome: e.target.value })}
                    aria-invalid={nomeVazio ? true : undefined}
                    aria-describedby={nomeVazio ? `cor-${cor.id}-erro` : undefined}
                    className={CAMPO}
                  />
                  {nomeVazio && (
                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
                      O nome é obrigatório.
                    </p>
                  )}
                </div>
                <CampoDeHex id={`cor-${cor.id}-hex`} rotulo={`Código de ${cor.nome || cor.id}`} valor={cor.hex} aoConfirmar={(novo) => mudar(cor.id, { hex: novo })} />
                <button type="button" aria-label={`Excluir a cor ${cor.nome || cor.id}`} disabled={usos.length > 0} onClick={() => setExcluindo(cor)} className={`${BOTAO_PERIGO} px-3 sm:mt-5`}>
                  Excluir
                </button>
              </div>
              <p className="mt-2 font-mono text-[11px] uppercase text-cinza">Id: {cor.id} (não muda)</p>
              {usos.length > 0 && (
                <p className="mt-1 text-sm">
                  Em uso em {usos.length} {plural(usos.length, 'produto', 'produtos')}; para excluir, tire a cor da grade {usos.length === 1 ? 'dele' : 'de cada um'}:{' '}
                  {usos.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ', '}
                      <Link href={`/admin/produto?id=${encodeURIComponent(p.id)}#campo-grade`} className="font-bold text-marinho hover:underline">
                        {p.nome || p.id}
                      </Link>
                    </span>
                  ))}
                  .
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={criar} aria-labelledby="titulo-nova-cor" className={`${CARTAO} mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start`}>
        <h2 id="titulo-nova-cor" className={`${TITULO_DE_SECAO} sm:col-span-3`}>
          Nova cor
        </h2>
        <div>
          <label htmlFor="nova-cor-nome" className={ROTULO}>
            Nome da nova cor
          </label>
          <input id="nova-cor-nome" value={nome} onChange={(e) => setNome(e.target.value)} className={CAMPO} />
        </div>
        <div>
          <label htmlFor="nova-cor-hex" className={ROTULO}>
            Código da nova cor
          </label>
          <input
            id="nova-cor-hex"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#RRGGBB"
            aria-invalid={hex !== '' && !hexNovo ? true : undefined}
            aria-describedby={hex !== '' && !hexNovo ? 'nova-cor-erro' : undefined}
            className={`${CAMPO} font-mono`}
          />
          {hex !== '' && !hexNovo && (
            <p id="nova-cor-erro" className="mt-1 text-sm text-caramelo-acao">
              {MENSAGEM_DO_HEX}
            </p>
          )}
        </div>
        <button type="submit" disabled={nome.trim() === '' || !hexNovo} className={`${BOTAO_PRIMARIO} sm:mt-5`}>
          Adicionar cor
        </button>
      </form>

      <DialogoConfirmacao
        aberto={excluindo !== null}
        titulo={excluindo ? `Excluir a cor "${excluindo.nome || excluindo.id}"?` : 'Excluir cor'}
        confirmar="Excluir cor"
        aoConfirmar={() => {
          if (excluindo) central.editar(editarGlobal('cores', (cores) => (usosDaCor(conteudo, excluindo.id).length > 0 ? cores : cores.filter((c) => c.id !== excluindo.id))));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Nenhum produto usa esta cor. Ela sai da lista na próxima publicação; até lá, descartar o rascunho a traz de volta.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/app/admin/(painel)/cores/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { TelaDeCores } from '@/componentes/painel/TelaDeCores';

export const metadata: Metadata = { title: 'Cores' };

export default function PaginaDeCores() {
  return <TelaDeCores />;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1125 testes passando em 133 arquivos (1114 + 11 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel
git commit -m "feat: tela de cores (nome, código, nova cor e exclusão só sem uso)"
```

---

### Task 20: Configurações

**Files:**
- Create: `src/componentes/painel/TelaDeConfiguracoes.tsx`
- Test: `src/componentes/painel/TelaDeConfiguracoes.test.tsx`
- Create: `src/app/admin/(painel)/configuracoes/page.tsx`

**Interfaces:**
- Consumes: `editarGlobal`, `errosDaConfig`, `candidatosAoDestaque` (Tarefa 17).
- Produces: `TelaDeConfiguracoes` e a página `/admin/configuracoes`.

**Regras (Decisão 17):**
- **Dois cartões:** "A loja" (nome, telefone, WhatsApp, e-mail, endereço, links do Instagram e do Facebook, ano de fundação) e "O catálogo" (edição, título e subtítulo da página inicial, produto em destaque). Cada campo tem `<label>`, e o **erro do esquema aparece no campo na hora** (`aria-invalid`, `aria-describedby`): WhatsApp só com dígitos (`55` + DDD + número), e-mail, links (`https://…`), nome e textos obrigatórios.
- **O ano de fundação vale ao sair do campo** (como o código da cor): "19" ainda não é um ano. O que não é número avisa ("Use só números, por exemplo 1988.") e não muda nada; um ano fora de 1900–2100 entra no rascunho, mas o campo o aponta, e a publicação o recusaria.
- **O produto em destaque** só oferece produtos **ativos**. Se o destaque ficou inativo (ou foi excluído), a lista o mantém visível como "<id> (inativo ou excluído)", o campo fica `aria-invalid` e um aviso diz "O produto em destaque (…) não está ativo. Escolha outro antes de publicar."
- Mudar um campo altera **só** `config.json` no rascunho; voltar ao texto de antes tira a alteração. A publicação com um erro aqui é recusada e o problema aponta para `/admin/configuracoes`.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/painel/TelaDeConfiguracoes.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { definirProduto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { renderizarNoPainel } from './teste-central';
import { TelaDeConfiguracoes } from './TelaDeConfiguracoes';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/configuracoes' }));

async function abrir() {
  const painel = await renderizarNoPainel(<TelaDeConfiguracoes />);
  const config = () => painel.central.obter().conteudo!.config;
  return { ...painel, config };
}

describe('TelaDeConfiguracoes (spec §9.2)', () => {
  it('mostra os dados da loja e os textos da página inicial', async () => {
    await abrir();
    const loja = within(screen.getByRole('region', { name: 'A loja' }));
    expect(loja.getByLabelText('Nome da loja')).toHaveValue('Real Acessórios');
    expect(loja.getByLabelText('Telefone (como aparece no site)')).toHaveValue('(49) 3555-2636');
    expect(loja.getByLabelText('WhatsApp')).toHaveValue('554935552636');
    expect(loja.getByLabelText('E-mail')).toHaveValue('atendimento@realacessoriosloja.com.br');
    expect(loja.getByLabelText('Endereço')).toHaveValue('Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000');
    expect(loja.getByLabelText('Link do Instagram')).toHaveValue('https://www.instagram.com/realacessorios.sc/');
    expect(loja.getByLabelText('Link do Facebook')).toHaveValue('https://www.facebook.com/realacessorios.sc');
    expect(loja.getByLabelText('Ano de fundação')).toHaveValue('1988');
    const catalogo = within(screen.getByRole('region', { name: 'O catálogo' }));
    expect(catalogo.getByLabelText('Edição do catálogo')).toHaveValue('2026');
    expect(catalogo.getByLabelText('Título da página inicial')).toHaveValue('Feito para o trabalho.');
    expect(catalogo.getByLabelText('Subtítulo da página inicial')).toHaveValue('Subtítulo de teste.');
    expect(catalogo.getByLabelText('Produto em destaque na página inicial')).toHaveValue('cinto-teste');
  });

  it('mudar um campo altera só o arquivo de configurações', async () => {
    const { config, central } = await abrir();
    fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
    fireEvent.change(screen.getByLabelText('Título da página inicial'), { target: { value: 'Feito para durar.' } });
    expect(config().loja.telefone).toBe('(49) 3555-0000');
    expect(config().catalogo.titulo).toBe('Feito para durar.');
    expect(config().loja.nome).toBe('Real Acessórios');
    expect(central.obter().alteracoes).toBe(1);
    expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['config']);
  });

  it('voltar ao texto de antes tira a alteração do rascunho', async () => {
    const { central } = await abrir();
    fireEvent.change(screen.getByLabelText('Edição do catálogo'), { target: { value: '2027' } });
    expect(central.obter().alteracoes).toBe(1);
    fireEvent.change(screen.getByLabelText('Edição do catálogo'), { target: { value: '2026' } });
    expect(central.obter().alteracoes).toBe(0);
  });

  describe('os erros aparecem no campo, na hora', () => {
    it('WhatsApp fora do formato', async () => {
      await abrir();
      const campo = screen.getByLabelText('WhatsApp');
      fireEvent.change(campo, { target: { value: '(49) 99999-0000' } });
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('WhatsApp só com dígitos: 55 + DDD + número')).toBeInTheDocument();
      expect(campo.getAttribute('aria-describedby')).toContain('config-loja-whatsapp-erro');
      fireEvent.change(campo, { target: { value: '5549999990000' } });
      expect(campo).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByText('WhatsApp só com dígitos: 55 + DDD + número')).toBeNull();
    });

    it('e-mail, links e nome vazio', async () => {
      await abrir();
      fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'sem-arroba' } });
      fireEvent.change(screen.getByLabelText('Link do Instagram'), { target: { value: 'instagram' } });
      fireEvent.change(screen.getByLabelText('Nome da loja'), { target: { value: '  ' } });
      for (const rotulo of ['E-mail', 'Link do Instagram', 'Nome da loja']) expect(screen.getByLabelText(rotulo)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Link do Facebook')).not.toHaveAttribute('aria-invalid');
      expect(screen.getByText('Campo obrigatório')).toBeInTheDocument();
    });
  });

  describe('o ano de fundação', () => {
    it('só vale quando a pessoa sai do campo', async () => {
      const { config } = await abrir();
      const campo = screen.getByLabelText('Ano de fundação');
      fireEvent.change(campo, { target: { value: '19' } });
      expect(config().loja.fundacao).toBe(1988);
      fireEvent.change(campo, { target: { value: '1990' } });
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1990);
      fireEvent.change(campo, { target: { value: '1991' } });
      fireEvent.keyDown(campo, { key: 'Enter' });
      expect(config().loja.fundacao).toBe(1991);
    });

    it('o que não é número avisa e não muda nada; um ano fora de 1900–2100 é aceito no rascunho mas apontado', async () => {
      const { config, central } = await abrir();
      const campo = screen.getByLabelText('Ano de fundação');
      fireEvent.change(campo, { target: { value: 'mil' } });
      expect(screen.getByText('Use só números, por exemplo 1988.')).toBeInTheDocument();
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1988);
      expect(central.obter().alteracoes).toBe(0);
      fireEvent.change(campo, { target: { value: '1700' } });
      fireEvent.blur(campo);
      expect(config().loja.fundacao).toBe(1700);
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(document.getElementById('config-loja-fundacao-erro')).toHaveTextContent(/1900/);
    });
  });

  describe('o produto em destaque', () => {
    it('só lista os ativos e muda o destaque', async () => {
      const { config } = await abrir();
      const escolha = screen.getByLabelText('Produto em destaque na página inicial');
      expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['Bainha Teste', 'Cinto Teste', 'Coleira Teste']);
      fireEvent.change(escolha, { target: { value: 'bainha-teste' } });
      expect(config().catalogo.destaqueInicio).toBe('bainha-teste');
    });

    it('se o produto em destaque ficou inativo, avisa e mantém a escolha visível', async () => {
      const { central } = await abrir();
      act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos.find((p) => p.id === 'cinto-teste')!, ativo: false })));
      const escolha = screen.getByLabelText('Produto em destaque na página inicial');
      expect(escolha).toHaveAttribute('aria-invalid', 'true');
      expect(escolha).toHaveValue('cinto-teste');
      expect(within(escolha).getAllByRole('option').map((o) => o.textContent)).toEqual(['cinto-teste (inativo ou excluído)', 'Bainha Teste', 'Coleira Teste']);
      expect(screen.getByRole('status')).toHaveTextContent('O produto em destaque (cinto-teste) não está ativo. Escolha outro antes de publicar.');
      fireEvent.change(escolha, { target: { value: 'bainha-teste' } });
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  it('o que foi mudado vai para o site na publicação, com a mensagem certa', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<TelaDeConfiguracoes />, { servidor });
    fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
    expect(await central.publicar()).toMatchObject({ tipo: 'ok' });
    expect(JSON.parse(servidor.github.texto('content/config.json')!).loja.telefone).toBe('(49) 3555-0000');
    expect(servidor.github.historico()[0].mensagem).toBe('Painel: altera Configurações');
  });

  it('com um erro no formulário, a publicação é recusada e aponta para esta tela', async () => {
    const { central } = await abrir();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'sem-arroba' } });
    const resultado = await central.publicar();
    expect(resultado).toMatchObject({ tipo: 'invalido' });
    if (resultado.tipo !== 'invalido') throw new Error('esperava inválido');
    expect(resultado.problemas[0]).toMatchObject({ nivel: 'erro', onde: 'Configurações', href: '/admin/configuracoes' });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/painel/TelaDeConfiguracoes.test.tsx`
Expected: FAIL, com `Failed to resolve import "./TelaDeConfiguracoes"`.

- [ ] **Step 3: Implementar**

`src/componentes/painel/TelaDeConfiguracoes.tsx`:
```tsx
'use client';

import { useEffect, useState } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import { candidatosAoDestaque, editarGlobal, errosDaConfig } from '@/lib/painel/globais';
import { AVISO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

type CampoDeTexto = {
  caminho: string;
  rotulo: string;
  dica?: string;
  inputMode?: 'numeric' | 'email' | 'url' | 'tel';
};

const CAMPOS_DA_LOJA: CampoDeTexto[] = [
  { caminho: 'loja.nome', rotulo: 'Nome da loja' },
  { caminho: 'loja.telefone', rotulo: 'Telefone (como aparece no site)', inputMode: 'tel' },
  { caminho: 'loja.whatsapp', rotulo: 'WhatsApp', dica: 'Só dígitos: 55 + DDD + número, por exemplo 554935552636. É para este número que o pedido do lojista vai.', inputMode: 'numeric' },
  { caminho: 'loja.email', rotulo: 'E-mail', inputMode: 'email' },
  { caminho: 'loja.endereco', rotulo: 'Endereço' },
  { caminho: 'loja.instagram', rotulo: 'Link do Instagram', dica: 'O endereço completo, começando por https://', inputMode: 'url' },
  { caminho: 'loja.facebook', rotulo: 'Link do Facebook', dica: 'O endereço completo, começando por https://', inputMode: 'url' },
];

const CAMPOS_DO_CATALOGO: CampoDeTexto[] = [
  { caminho: 'catalogo.edicao', rotulo: 'Edição do catálogo', dica: 'Aparece na capa do PDF e no site, por exemplo 2026.' },
  { caminho: 'catalogo.titulo', rotulo: 'Título da página inicial' },
  { caminho: 'catalogo.subtitulo', rotulo: 'Subtítulo da página inicial' },
];

function valorDe(config: Config, caminho: string): string {
  const [grupo, chave] = caminho.split('.') as ['loja' | 'catalogo', string];
  return String((config[grupo] as Record<string, unknown>)[chave]);
}

function comValor(config: Config, caminho: string, valor: string | number): Config {
  const [grupo, chave] = caminho.split('.') as ['loja' | 'catalogo', string];
  return { ...config, [grupo]: { ...config[grupo], [chave]: valor } };
}

function Erro({ id, texto }: { id: string; texto: string | undefined }) {
  return texto ? (
    <p id={id} className="mt-1 text-sm text-caramelo-acao">
      {texto}
    </p>
  ) : null;
}

/** O ano de fundação: vale quando a pessoa sai do campo, porque "19" ainda não é um ano. */
function CampoDoAno({ valor, erro, aoConfirmar }: { valor: number; erro: string | undefined; aoConfirmar: (ano: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const soNumeros = /^\d{1,4}$/.test(texto.trim());
  const mensagem = soNumeros ? erro : 'Use só números, por exemplo 1988.';

  function confirmar() {
    if (soNumeros && Number(texto) !== valor) aoConfirmar(Number(texto));
  }

  return (
    <div>
      <label htmlFor="config-loja-fundacao" className={ROTULO}>
        Ano de fundação
      </label>
      <input
        id="config-loja-fundacao"
        inputMode="numeric"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => e.key === 'Enter' && confirmar()}
        aria-invalid={mensagem ? true : undefined}
        aria-describedby={mensagem ? 'config-loja-fundacao-erro' : undefined}
        className={`${CAMPO} font-mono`}
      />
      <Erro id="config-loja-fundacao-erro" texto={mensagem} />
    </div>
  );
}

/** A tela "Configurações" (spec §9.2): os dados da loja e os textos da página inicial. */
export function TelaDeConfiguracoes() {
  const { conteudo } = usePainel();
  const central = useCentral();
  if (!conteudo || !central) return null;

  const { config } = conteudo;
  const erros = errosDaConfig(config);
  const candidatos = candidatosAoDestaque(conteudo);
  const destaque = config.catalogo.destaqueInicio;
  const destaqueValido = candidatos.some((p) => p.id === destaque);
  const mudar = (caminho: string, valor: string | number) => central.editar(editarGlobal('config', (atual) => comValor(atual, caminho, valor)));

  const campo = ({ caminho, rotulo, dica, inputMode }: CampoDeTexto) => {
    const id = `config-${caminho.replace('.', '-')}`;
    const descricao = [dica ? `${id}-dica` : null, erros[caminho] ? `${id}-erro` : null].filter(Boolean).join(' ') || undefined;
    return (
      <div key={caminho}>
        <label htmlFor={id} className={ROTULO}>
          {rotulo}
        </label>
        <input id={id} inputMode={inputMode} value={valorDe(config, caminho)} onChange={(e) => mudar(caminho, e.target.value)} aria-invalid={erros[caminho] ? true : undefined} aria-describedby={descricao} className={CAMPO} />
        {dica && (
          <p id={`${id}-dica`} className="mt-1 text-xs text-cinza">
            {dica}
          </p>
        )}
        <Erro id={`${id}-erro`} texto={erros[caminho]} />
      </div>
    );
  };

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Configurações</h1>
      <p className="mt-1 text-sm text-cinza">Os dados da loja e os textos da página inicial. Valem para o site e para os PDFs.</p>

      <section aria-labelledby="titulo-loja" className={`${CARTAO} mt-4`}>
        <h2 id="titulo-loja" className={TITULO_DE_SECAO}>
          A loja
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {CAMPOS_DA_LOJA.map(campo)}
          <CampoDoAno valor={config.loja.fundacao} erro={erros['loja.fundacao']} aoConfirmar={(ano) => mudar('loja.fundacao', ano)} />
        </div>
      </section>

      <section aria-labelledby="titulo-catalogo" className={`${CARTAO} mt-6`}>
        <h2 id="titulo-catalogo" className={TITULO_DE_SECAO}>
          O catálogo
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {CAMPOS_DO_CATALOGO.map(campo)}
          <div>
            <label htmlFor="config-catalogo-destaque" className={ROTULO}>
              Produto em destaque na página inicial
            </label>
            <select id="config-catalogo-destaque" value={destaque} onChange={(e) => mudar('catalogo.destaqueInicio', e.target.value)} aria-invalid={destaqueValido ? undefined : true} className={CAMPO}>
              {!destaqueValido && <option value={destaque}>{destaque} (inativo ou excluído)</option>}
              {candidatos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome || p.id}
                </option>
              ))}
            </select>
            {!destaqueValido && (
              <p role="status" className={`${AVISO} mt-2`}>
                O produto em destaque ({destaque}) não está ativo. Escolha outro antes de publicar.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
```

`src/app/admin/(painel)/configuracoes/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { TelaDeConfiguracoes } from '@/componentes/painel/TelaDeConfiguracoes';

export const metadata: Metadata = { title: 'Configurações' };

export default function PaginaDeConfiguracoes() {
  return <TelaDeConfiguracoes />;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1136 testes passando em 134 arquivos (1125 + 11 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/componentes/painel
git commit -m "feat: tela de configurações (loja, catálogo e produto em destaque)"
```

---

### Task 21: Os testes que liam o `content/` real passam para uma cópia fixa

**Files:**
- Create: `scripts/fixtures/conteudo-inicial/` (cópia dos 16 produtos importados: 4 JSON globais, `produtos/` e `fotos/`, 36 arquivos)
- Modify: `scripts/pdf/gerar.test.ts`
- Modify: `scripts/importar/curadoria.test.ts`

**Interfaces:**
- Consumes: `obterConteudo(dir)` e `lerConteudo(dir)` (já aceitam uma pasta).
- Produces: a pasta `scripts/fixtures/conteudo-inicial/`, que a Tarefa 22 também usa como ponto de partida do repositório de mentira.

**Regras (Decisão 19):**
- **A cópia é do commit da importação (`fc37cea`), não do `content/` de hoje**: o painel passa a poder mudar o `content/` quando o João publicar, e dois testes (o de PDF com "os 16 produtos iniciais" e o da curadoria, que o comentário dele já dizia que sairia "quando o painel passar a editar `content/`") não podem depender disso. Hoje as duas pastas são idênticas (`diff -rq` não imprime nada).
- Os dois testes só trocam **de onde leem**: nenhuma expectativa muda. O de PDF continua conferindo 3 PDFs (12, 8 e 6 páginas) e o completo com no máximo 8 MB; o da curadoria, que o conteúdo inicial bate com a curadoria.
- **A prova é por ausência:** com o `content/` renomeado, os dois testes falham antes da troca e passam depois.
- **Não altere o `content/`.** A cópia entra no repositório (2,4 MB, 16 fotos); é uma pasta nova, não é `content/`.

- [ ] **Step 1: Criar a cópia fixa**

```bash
mkdir -p scripts/fixtures
git archive fc37cea content | tar -x -C scripts/fixtures
mv scripts/fixtures/content scripts/fixtures/conteudo-inicial
diff -rq content scripts/fixtures/conteudo-inicial && echo "iguais"
find scripts/fixtures/conteudo-inicial -type f | wc -l
```
Expected: `iguais` e `36`. Se o `diff` listar diferenças, alguém mudou o `content/` depois da importação: **pare e avise o João** (a cópia fixa tem de ser a da importação, mas o plano parte de um `content/` igual a ela).

- [ ] **Step 2: Provar que os testes dependem do `content/` de hoje**

Run: `mv content content.bak && npm test -- scripts/pdf/gerar.test.ts scripts/importar/curadoria.test.ts; mv content.bak content`
Expected: **2 testes falham** ("os 16 produtos iniciais: 3 PDFs…" e "bate com a curadoria: textos, fichas, grades, pontos e marcadores"), e os outros 15 dos dois arquivos passam (`2 failed | 15 passed (17)`). O `mv` final devolve a pasta: confira com `ls content | head -3`.

- [ ] **Step 3: Apontar os testes para a cópia**

`scripts/pdf/gerar.test.ts` (o que muda):
```diff
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -10,6 +10,8 @@
 import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './gerar';
 import { lerPdf } from './ler-pdf';
 
+/** Os 16 produtos do protótipo, como foram importados: uma cópia fixa. O `content/` de hoje muda pelo painel e não serve de gabarito. */
+const CONTEUDO_INICIAL = path.resolve('scripts/fixtures/conteudo-inicial');
 const GERADO_EM = new Date('2026-10-01T15:00:00-03:00');
 const ENV = { SITE_URL: 'https://realacessorios.pages.dev' };
 const RODAPE = 'REAL ACESSÓRIOS · EDIÇÃO 2026 · ATUALIZADO EM 01/10/2026';
@@ -181,11 +183,11 @@
   });
 });
 
-describe('gerarPdfs com o conteúdo real', () => {
+describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
   it('os 16 produtos iniciais: 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
-    const c = obterConteudo(path.resolve('content'));
+    const c = obterConteudo(CONTEUDO_INICIAL);
     const dir = criarDiretorioTemporario('pdfs-reais-');
-    const recursos = await prepararRecursosPdf(path.resolve('content/fotos'), path.resolve('public/marca/logo-clara.svg'), path.join(dir, 'cache'));
+    const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'), path.resolve('public/marca/logo-clara.svg'), path.join(dir, 'cache'));
     const destinoDir = path.join(dir, 'pdf');
     const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
     expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
```

`scripts/importar/curadoria.test.ts` (o que muda):
```diff
--- a/scripts/importar/curadoria.test.ts
+++ b/scripts/importar/curadoria.test.ts
@@ -77,10 +77,10 @@
   });
 });
 
-describe('content/ commitado', () => {
-  // Vale enquanto content/ só muda pela importação. Quando o painel (fase 5) passar a editar content/, este teste sai.
+describe('conteúdo inicial importado (cópia fixa em scripts/fixtures)', () => {
+  // O `content/` de hoje muda pelo painel; a cópia fixa é o que a importação gerou e é ela que tem de bater com a curadoria.
   it('bate com a curadoria: textos, fichas, grades, pontos e marcadores', () => {
-    const { conteudo, problemas } = lerConteudo(path.resolve('content'));
+    const { conteudo, problemas } = lerConteudo(path.resolve('scripts/fixtures/conteudo-inicial'));
     expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
     const { config, linhas, categorias, cores, produtos } = conteudo!;
     expect({ config, linhas, categorias, cores }).toEqual({
```

- [ ] **Step 4: Provar que já não dependem**

Run: `mv content content.bak && npm test -- scripts/pdf/gerar.test.ts scripts/importar/curadoria.test.ts; mv content.bak content`
Expected: `17 passed (17)` nos dois arquivos, sem `content/`. Depois `ls content | head -3` mostra a pasta de volta.

- [ ] **Step 5: Rodar a suíte inteira e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1136 testes passando em 134 arquivos (os mesmos 1136: nenhum teste novo), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add scripts/fixtures scripts/pdf/gerar.test.ts scripts/importar/curadoria.test.ts
git commit -m "test: PDF e curadoria leem uma cópia fixa do conteúdo inicial, não o content/ de hoje"
```

---

### Task 22: O servidor local entrega arquivos do repositório de mentira e parte do conteúdo inicial

**Files:**
- Modify: `scripts/painel/servidor.ts` (`/__teste/arquivo`)
- Test: `scripts/painel/servidor.test.ts`
- Modify: `scripts/servir-painel.ts` (`PAINEL_CONTEUDO`)
- Modify: `e2e/painel/apoio.ts` (`URL_DAS_TELAS`)
- Modify: `playwright.config.ts` (segundo servidor e projeto `telas`)

**Interfaces:**
- Consumes: `iniciarServidorDoPainel` e `arquivosDoDisco` (fase 5a), `scripts/fixtures/conteudo-inicial/` (Tarefa 21).
- Produces: `GET /__teste/arquivo?caminho=<caminho>` (bytes de um arquivo do repositório simulado, `no-store`, 404 se não existe), a variável `PAINEL_CONTEUDO`, `URL_DAS_TELAS` (`http://127.0.0.1:4176`) e o projeto `telas` do Playwright.

**Regras (Decisão 20):**
- **`/__teste/*` continua desligada por padrão** (só com `PAINEL_ROTAS_DE_TESTE=1`), e a nova rota também tem teste para isso. Ela devolve os bytes **como estão na branch agora**, para o ponta a ponta abrir a foto que foi publicada (a rota `/__teste/arquivos` só mostra "[N bytes]" para arquivos grandes).
- **`PAINEL_CONTEUDO`** é a pasta de onde o repositório de mentira parte (padrão: `content/`, como antes). O Playwright a aponta para `scripts/fixtures/conteudo-inicial`, para os ponta a ponta do painel não dependerem do `content/` de hoje.
- **Dois servidores do painel nos testes:** 4175 (os da API, projeto `painel`) e **4176** (os das telas, projeto `telas`, em `e2e/painel/telas/`). Cada um tem o seu repositório de mentira, porque publicar o muda e "No ar ✓" só vale se nenhuma outra publicação vier depois. O projeto `painel` passa a ignorar `painel/telas/`. Os projetos `desktop` e `celular` já ignoravam tudo em `painel/`.
- Nenhum servidor é reaproveitado (`reuseExistingServer: false`): guardam estado.

- [ ] **Step 1: Escrever os testes (falhando)**

`scripts/painel/servidor.test.ts` (o que muda: três testes novos):
```diff
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -118,6 +118,22 @@
     expect((await fetch(`${url}/__teste/arquivos`)).status).toBe(404);
   });
 
+  it('/__teste/arquivo entrega os bytes de um arquivo do repositório, sem cache, e 404 para o que não existe', async () => {
+    const { url, github } = await subir({ rotasDeTeste: true });
+    const caminho = 'content/fotos/cinto-teste-11111111.jpg';
+    const resposta = await fetch(`${url}/__teste/arquivo?caminho=${encodeURIComponent(caminho)}`);
+    expect(resposta.status).toBe(200);
+    expect(resposta.headers.get('cache-control')).toBe('no-store');
+    expect([...new Uint8Array(await resposta.arrayBuffer())]).toEqual([...github.arquivos()[caminho]]);
+    expect((await fetch(`${url}/__teste/arquivo?caminho=content/fotos/nao-existe.jpg`)).status).toBe(404);
+    expect((await fetch(`${url}/__teste/arquivo`)).status).toBe(404);
+  });
+
+  it('/__teste/arquivo também fica desligada por padrão', async () => {
+    const { url } = await subir();
+    expect((await fetch(`${url}/__teste/arquivo?caminho=content/config.json`)).status).toBe(404);
+  });
+
   it('com /__teste ligadas, mostram os arquivos e simulam um commit de outra pessoa', async () => {
     const { url, github } = await subir({ rotasDeTeste: true });
     const antes = (await (await fetch(`${url}/__teste/arquivos`)).json()) as { sha: string; arquivos: Record<string, string> };
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- scripts/painel/servidor.test.ts`
Expected: `1 failed | 9 passed (10)`: falha o teste novo de `/__teste/arquivo` (a rota ainda não existe: o servidor responde 404 onde o teste espera 200); o de "desligada por padrão" já passa.

- [ ] **Step 3: Implementar**

`scripts/painel/servidor.ts` (o que muda):
```diff
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -19,7 +19,7 @@
   arquivos: ArquivosIniciais;
   /** Quanto o "build" demora para colocar uma publicação no ar em `/versao.json`. */
   atrasoDoBuildMs?: number;
-  /** Liga `/__teste/*` (ver o que há no repositório de mentira e simular um commit de outra pessoa). */
+  /** Liga `/__teste/*` (ver o que há no repositório de mentira, baixar um arquivo dele e simular um commit de outra pessoa). */
   rotasDeTeste?: boolean;
 };
 
@@ -101,6 +101,12 @@
           historico: github.historico(),
         });
       }
+      if (rotasDeTeste && pathname === '/__teste/arquivo') {
+        // Os bytes de um arquivo do repositório de mentira, como estão na branch agora (para o teste abrir a foto publicada).
+        const dados = github.arquivos()[new URL(req.url ?? '/', 'http://localhost').searchParams.get('caminho') ?? ''];
+        if (!dados) return void res.writeHead(404).end();
+        return void res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' }).end(Buffer.from(dados));
+      }
       if (rotasDeTeste && pathname === '/__teste/commit-externo' && req.method === 'POST') {
         const corpo = (await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).json()) as { alteracoes: Record<string, string | null>; mensagem?: string };
         const sha = github.commitExterno(corpo.alteracoes, corpo.mensagem);
```

`scripts/servir-painel.ts` (o que muda):
```diff
--- a/scripts/servir-painel.ts
+++ b/scripts/servir-painel.ts
@@ -9,6 +9,7 @@
  *   PAINEL_SENHA=<senha> npm run painel:local          (porta 4175)
  *   PAINEL_ATRASO_BUILD_MS   quanto o "build" demora para atualizar /versao.json (padrão 0)
  *   PAINEL_ROTAS_DE_TESTE=1  liga /__teste/* (usado pelos testes ponta a ponta)
+ *   PAINEL_CONTEUDO          a pasta de onde o GitHub de mentira parte (padrão: content/)
  */
 const senha = process.env.PAINEL_SENHA;
 if (!senha) {
@@ -22,7 +23,7 @@
   raiz,
   porta,
   senha,
-  arquivos: arquivosDoDisco(path.resolve('content')),
+  arquivos: arquivosDoDisco(path.resolve(process.env.PAINEL_CONTEUDO ?? 'content')),
   atrasoDoBuildMs: Number(process.env.PAINEL_ATRASO_BUILD_MS ?? 0),
   rotasDeTeste: process.env.PAINEL_ROTAS_DE_TESTE === '1',
 });
```

`e2e/painel/apoio.ts` (o que muda):
```diff
--- a/e2e/painel/apoio.ts
+++ b/e2e/painel/apoio.ts
@@ -5,6 +5,8 @@
 /** Valores de mentira do servidor local do painel (`npm run painel:local`), usados só nos testes. */
 export const SENHA_DO_PAINEL = 'senha-de-teste-do-painel';
 export const URL_DO_PAINEL = 'http://127.0.0.1:4175';
+/** Um segundo servidor local só para os testes das telas (e2e/painel/telas): o repositório de mentira deles não se mistura com o da API. */
+export const URL_DAS_TELAS = 'http://127.0.0.1:4176';
 
 type ArquivosDoSimulador = { sha: string; arquivos: Record<string, string>; historico: { sha: string; mensagem: string }[] };
 
```

`playwright.config.ts` (o que muda):
```diff
--- a/playwright.config.ts
+++ b/playwright.config.ts
@@ -1,5 +1,7 @@
 import { defineConfig, devices } from '@playwright/test';
-import { SENHA_DO_PAINEL, URL_DO_PAINEL } from './e2e/painel/apoio';
+import { SENHA_DO_PAINEL, URL_DAS_TELAS, URL_DO_PAINEL } from './e2e/painel/apoio';
+
+const ENV_DO_PAINEL = { PAINEL_SENHA: SENHA_DO_PAINEL, PAINEL_ROTAS_DE_TESTE: '1', PAINEL_ATRASO_BUILD_MS: '300', PAINEL_CONTEUDO: 'scripts/fixtures/conteudo-inicial' };
 
 export default defineConfig({
   testDir: 'e2e',
@@ -17,12 +19,19 @@
       command: 'npm run painel:local',
       url: `${URL_DO_PAINEL}/versao.json`,
       reuseExistingServer: false,
-      env: { PAINEL_SENHA: SENHA_DO_PAINEL, PAINEL_ROTAS_DE_TESTE: '1', PAINEL_ATRASO_BUILD_MS: '300' },
+      env: ENV_DO_PAINEL,
+    },
+    {
+      command: 'tsx scripts/servir-painel.ts out 4176',
+      url: `${URL_DAS_TELAS}/versao.json`,
+      reuseExistingServer: false,
+      env: ENV_DO_PAINEL,
     },
   ],
   projects: [
     { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /painel\// },
     { name: 'celular', use: { ...devices['Pixel 7'] }, testIgnore: /painel\// },
-    { name: 'painel', use: { ...devices['Desktop Chrome'], baseURL: URL_DO_PAINEL }, testMatch: /painel\/.*\.spec\.ts/ },
+    { name: 'painel', use: { ...devices['Desktop Chrome'], baseURL: URL_DO_PAINEL }, testMatch: /painel\/.*\.spec\.ts/, testIgnore: /painel\/telas\// },
+    { name: 'telas', use: { ...devices['Desktop Chrome'], baseURL: URL_DAS_TELAS }, testMatch: /painel\/telas\/.*\.spec\.ts/ },
   ],
 });
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1138 testes passando em 134 arquivos (1136 + 2 novos), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add scripts e2e/painel/apoio.ts playwright.config.ts
git commit -m "test: servidor local entrega arquivos do repositório de mentira, parte do conteúdo inicial e ganha o projeto das telas"
```

---

### Task 23: Ponta a ponta das telas, no Chromium de verdade

**Files:**
- Create: `e2e/painel/telas/apoio-telas.ts`
- Create: `e2e/painel/telas/layout.spec.ts`
- Create: `e2e/painel/telas/rascunho.spec.ts`
- Create: `e2e/painel/telas/fluxo.spec.ts`

**Interfaces:**
- Consumes: o `out/` do build, o servidor da porta 4176 e `apoio.ts` (`repositorio`, `commitExterno`, `SENHA_DO_PAINEL`).
- Produces: `entrarNoPainel(page, destino?)`, `jpegDeTeste({ largura, altura, orientacao? })` (um JPEG de verdade, metade vermelha e metade azul, com EXIF opcional) e `ipDeTeste(n)` (um IP por arquivo de teste no limite de tentativas de senha).

**Regras:**
- **São testes de integração do que já existe:** não falham "primeiro" (as telas das tarefas anteriores já estão prontas); o que eles fazem é rodar tudo num navegador de verdade, que o jsdom não é. Foi assim que dois defeitos apareceram (o editor em 320 px e o rascunho perdido ao recarregar), e as Tarefas 7 e 15 já trazem as correções com teste.
- **`layout.spec.ts` (19 testes):** o `/admin/entrar` não tem banner, rodapé, link de PDF nem aviso do pedido, e pede `noindex`; o site público e a página que não existe **continuam com o molde**; senha errada avisa e a certa entra; uma tela de dentro sem sessão leva à entrada com `voltar=` e **volta para ela**; sair; **axe sem violações** na entrada e nas 6 telas; e **nenhuma rolagem para os lados em 320 px** nas 6 telas.
- **`rascunho.spec.ts` (3 testes):** recarregar 150 ms depois de editar **mantém** a alteração; uma foto nova também volta depois de recarregar (com a miniatura carregada); "Descartar rascunho" pede confirmação e traz o publicado.
- **`fluxo.spec.ts` (3 testes, em série, porque publicam):**
  - cria "Guia Reforçada" com **duas fotos de verdade** (uma 3000 × 1500 com EXIF 6, outra 800 × 600), reordena, cria um ponto de anatomia **tocando na foto e arrastando com o mouse**, monta uma grade de um eixo, confere a pré-visualização, **publica** e espera o "No ar ✓"; no repositório de mentira confere a mensagem do commit (`Painel: cria Guia Reforçada (+2 alterações)`), o JSON, e **abre a foto publicada com o `sharp`**: 1000 × 2000, JPEG, sem EXIF, vermelho em cima e azul embaixo (o EXIF 6 aplicado), e a outra 800 × 600; depois a lista mostra a foto como "processando";
  - uma alteração de outra pessoa (`commitExterno`) **no mesmo produto** vira conflito ao abrir, "Manter a minha versão" resolve e a publicação seguinte vale;
  - o histórico **desfaz a última publicação** e o catálogo volta ao que era.
- **O foco na legenda rola a página:** o teste mede o marcador e a foto de novo (`scrollIntoViewIfNeeded` + `boundingBox`) logo antes de arrastar, e usa a foto **horizontal**, que cabe inteira na janela, para o alvo do arrasto não sair da tela.
- Cada arquivo usa o seu IP (`cf-connecting-ip`), para uma senha errada de um não bloquear os outros.

- [ ] **Step 1: Escrever os testes**

`e2e/painel/telas/apoio-telas.ts`:
```ts
import { expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import { SENHA_DO_PAINEL } from '../apoio';

/** Cada arquivo de teste usa um IP próprio no limite de tentativas de senha, para um não bloquear o outro. */
export function ipDeTeste(final: number) {
  return { 'cf-connecting-ip': `10.20.30.${final}` };
}

/** Entra no painel pela tela de entrada, como a pessoa faria, e espera a lista de produtos. */
export async function entrarNoPainel(page: Page, destino = '/admin') {
  await page.goto(destino === '/admin' ? '/admin/entrar' : `/admin/entrar?voltar=${encodeURIComponent(destino)}`);
  await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('navigation', { name: 'Telas do painel' })).toBeVisible();
}

/**
 * Uma foto JPEG de verdade para enviar. `orientacao` é o valor do EXIF (6 = o celular tirou a foto em pé): o arquivo é
 * `largura × altura` nos pixels, mas deve ser mostrado girado. A esquerda é vermelha e a direita, azul, para a rotação ser visível.
 */
export async function jpegDeTeste({ largura, altura, orientacao }: { largura: number; altura: number; orientacao?: number }): Promise<Buffer> {
  const metade = Buffer.alloc(Math.floor(largura / 2) * altura * 3);
  const esquerda = Buffer.from(metade);
  for (let i = 0; i < esquerda.length; i += 3) esquerda.writeUIntBE(0xd02020, i, 3);
  const direita = Buffer.from(metade);
  for (let i = 0; i < direita.length; i += 3) direita.writeUIntBE(0x2040d0, i, 3);
  const metadeLargura = Math.floor(largura / 2);
  const imagem = sharp({ create: { width: largura, height: altura, channels: 3, background: '#d02020' } }).composite([
    { input: direita, raw: { width: metadeLargura, height: altura, channels: 3 }, left: metadeLargura, top: 0 },
  ]);
  return (orientacao ? imagem.withMetadata({ orientation: orientacao }) : imagem).jpeg({ quality: 90 }).toBuffer();
}
```

`e2e/painel/telas/layout.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SENHA_DO_PAINEL } from '../apoio';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

test.use({ extraHTTPHeaders: ipDeTeste(11) });

const TELAS = [
  { caminho: '/admin', titulo: 'Produtos' },
  { caminho: '/admin/produto?id=coleira-dupla-de-polipropileno', titulo: 'Coleira Dupla de Polipropileno' },
  { caminho: '/admin/linhas', titulo: 'Linhas e categorias' },
  { caminho: '/admin/cores', titulo: 'Cores' },
  { caminho: '/admin/configuracoes', titulo: 'Configurações' },
  { caminho: '/admin/historico', titulo: 'Histórico' },
];

test.describe('o painel não herda o molde do site', () => {
  test('a tela de entrada não tem cabeçalho, aviso do pedido nem rodapé do site, e pede para não ser indexada', async ({ page }) => {
    await page.goto('/admin/entrar');
    await expect(page.getByRole('heading', { name: /Painel|Entrar/ }).first()).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCount(0);
    await expect(page.getByRole('contentinfo')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Catálogo completo|PDF/i })).toHaveCount(0);
    await expect(page.getByText(/itens? no pedido/i)).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('o site público continua com o molde dele', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });

  test('uma página que não existe continua com o molde do site', async ({ page }) => {
    await page.goto('/nao-existe-mesmo');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
  });
});

test.describe('entrar', () => {
  test('a senha errada avisa e não entra; a certa leva para a lista de produtos', async ({ page }) => {
    await page.goto('/admin/entrar');
    await page.getByLabel('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#erro-de-entrada')).toContainText('Senha incorreta');
    await expect(page).toHaveURL(/\/admin\/entrar/);
    await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('heading', { name: 'Produtos', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('abrir uma tela de dentro sem sessão leva para a entrada e, depois de entrar, volta para ela', async ({ page }) => {
    await page.goto('/admin/linhas');
    await expect(page).toHaveURL(/\/admin\/entrar\?voltar=%2Fadmin%2Flinhas/);
    await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('heading', { name: 'Linhas e categorias', level: 1 })).toBeVisible();
  });

  test('sair volta para a entrada, e a lista deixa de abrir', async ({ page }) => {
    await entrarNoPainel(page);
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/admin\/entrar/);
    await page.goto('/admin/cores');
    await expect(page).toHaveURL(/\/admin\/entrar/);
  });
});

test.describe('acessibilidade e celular', () => {
  test('a tela de entrada não tem violações do axe', async ({ page }) => {
    await page.goto('/admin/entrar');
    await expect(page.getByLabel('Senha')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  for (const tela of TELAS) {
    test(`${tela.caminho}: sem violações do axe`, async ({ page }) => {
      await entrarNoPainel(page, tela.caminho);
      await expect(page.getByRole('heading', { name: tela.titulo, level: 1 })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });

    test(`${tela.caminho}: em 320 px não rola para os lados`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await entrarNoPainel(page, tela.caminho);
      await expect(page.getByRole('heading', { name: tela.titulo, level: 1 })).toBeVisible();
      const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
      expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
    });
  }
});
```

`e2e/painel/telas/rascunho.spec.ts`:
```ts
import { expect, test } from '@playwright/test';
import { entrarNoPainel, ipDeTeste, jpegDeTeste } from './apoio-telas';

test.use({ extraHTTPHeaders: ipDeTeste(31) });

const PRODUTO = '/admin/produto?id=coleira-dupla-de-polipropileno';

test.describe('o rascunho fica neste navegador', () => {
  test('recarregar a página logo depois de editar não perde a alteração', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    await page.getByLabel('Nome', { exact: true }).fill('Coleira Dupla Editada');
    await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
    // O IndexedDB não conclui uma escrita enquanto a página é descarregada: o que vale é ter gravado antes (rascunho leve: 50 ms).
    await page.waitForTimeout(150);
    await page.reload();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Coleira Dupla Editada');
    await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
    await expect(page.getByText('O rascunho tem 1 alteração, guardada neste navegador.')).toBeVisible();
  });

  test('uma foto nova também sobrevive a recarregar, e a miniatura volta a aparecer', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    const fotos = page.getByRole('region', { name: 'Fotos' });
    const antes = await fotos.getByRole('listitem').count();
    await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'nova.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 900, altura: 600 }) });
    await expect(fotos.getByText('Nova, ainda não publicada')).toBeVisible();
    await page.waitForTimeout(700); // com foto nova a gravação espera 300 ms
    await page.reload();
    await expect(fotos.getByRole('listitem')).toHaveCount(antes + 1);
    await expect(fotos.getByText('Nova, ainda não publicada')).toBeVisible();
    const miniatura = fotos.getByRole('listitem').last().locator('img').first();
    await expect.poll(() => miniatura.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  });

  test('descartar o rascunho pede confirmação e traz o catálogo publicado de volta', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    await page.getByLabel('Nome', { exact: true }).fill('Outro nome');
    await page.getByRole('button', { name: 'Descartar rascunho' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Descartar o rascunho?' });
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Outro nome');
    await page.getByRole('button', { name: 'Descartar rascunho' }).click();
    await dialogo.getByRole('button', { name: 'Descartar rascunho' }).click();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Coleira Dupla de Polipropileno');
    await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();
  });
});
```

`e2e/painel/telas/fluxo.spec.ts`:
```ts
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import sharp from 'sharp';
import { commitExterno, repositorio } from '../apoio';
import { entrarNoPainel, ipDeTeste, jpegDeTeste } from './apoio-telas';

// Estes testes publicam no mesmo repositório de mentira, e o "No ar" de uma publicação só vale se nenhuma outra vier depois dela:
// por isso rodam um de cada vez, na ordem.
test.describe.configure({ mode: 'serial' });
test.use({ extraHTTPHeaders: ipDeTeste(21) });

const ID = 'guia-reforcada';
const CAMINHO_DO_PRODUTO = `content/produtos/${ID}.json`;

type ProdutoPublicado = { nome: string; resumo: string; linha: string; categoria: string; ativo: boolean; fotos: { arquivo: string; alt: string; pontos: { x: number; y: number; texto: string }[] }[]; grade: { principal: { nome: string; valores: { id: string; rotulo?: string }[] } | null } };

async function produtoNoRepositorio(request: APIRequestContext): Promise<ProdutoPublicado> {
  const { arquivos } = await repositorio(request);
  return JSON.parse(arquivos[CAMINHO_DO_PRODUTO]) as ProdutoPublicado;
}

/** Publica pelo botão da barra de cima e espera o "No ar ✓" (o site de mentira atualiza `/versao.json` 300 ms depois). */
async function publicar(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Publicar agora' }).click();
  await expect(dialogo.getByText('No ar ✓ (site e PDFs atualizados)')).toBeVisible({ timeout: 45_000 });
  await dialogo.getByRole('button', { name: 'Fechar' }).click();
  // Fechado o aviso, a barra volta ao normal: nada para publicar.
  await expect(page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true })).toBeDisabled();
}

test('cria um produto com fotos de verdade, ponto de anatomia arrastado e grade, e publica', async ({ page, request }) => {
  await entrarNoPainel(page);

  // Novo produto
  await page.getByRole('button', { name: 'Novo produto' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo produto' });
  await novo.getByLabel('Nome do produto').fill('Guia Reforçada');
  await novo.getByLabel('Linha', { exact: true }).selectOption({ label: 'Linha Pet' });
  await novo.getByLabel('Categoria').selectOption({ label: 'Coleiras' });
  await novo.getByRole('button', { name: 'Criar produto' }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/produto\\?id=${ID}$`));
  await expect(page.getByRole('heading', { name: 'Guia Reforçada', level: 1 })).toBeVisible();

  // Textos obrigatórios
  await page.getByLabel('Resumo (aparece nos cartões e no PDF)').fill('Guia de couro reforçada com costura dupla.');
  await page.getByLabel(/^Descrição/).fill('Guia reforçada para cães de porte médio e grande.\n\nCostura dupla nas pontas.');

  // Fotos: uma em pé (EXIF 6, 3000×1500 nos pixels) e uma comum
  const fotos = page.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'em-pe.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 3000, altura: 1500, orientacao: 6 }) });
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia Reforçada');
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'comum.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 800, altura: 600 }) });
  await expect(fotos.getByLabel('Texto alternativo da foto 2')).toHaveValue('Guia Reforçada, foto 2');
  await expect(fotos.getByText('Nova, ainda não publicada')).toHaveCount(2);
  await fotos.getByLabel('Texto alternativo da foto 1').fill('Guia reforçada vista de frente');

  // A segunda sobe e passa a ser a capa; sobe de volta para a ordem original
  await fotos.getByRole('button', { name: 'Subir a foto 2' }).click();
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia Reforçada, foto 2');
  await fotos.getByRole('button', { name: 'Descer a foto 1' }).click();
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia reforçada vista de frente');

  // Ponto de anatomia na foto 2 (a horizontal, que cabe inteira na janela): toca para criar e arrasta com o mouse
  const primeira = fotos.getByRole('listitem').nth(1);
  await primeira.getByText('Pontos de anatomia (0/6)').click();
  const imagem = primeira.getByRole('img', { name: /^Foto para marcar os pontos/ });
  await expect(imagem).toBeVisible();
  await expect.poll(async () => (await imagem.boundingBox())?.height ?? 0).toBeGreaterThan(50);
  const caixa = (await imagem.boundingBox())!;
  await imagem.click({ position: { x: caixa.width * 0.5, y: caixa.height * 0.5 } });
  await expect(primeira.getByLabel('Legenda do ponto A')).toBeFocused();
  await primeira.getByLabel('Legenda do ponto A').fill('Argola de metal');
  await expect(primeira.getByText('Pontos de anatomia (1/6)')).toBeVisible();
  const marcador = primeira.getByRole('button', { name: /^Ponto A: Argola de metal/ });
  // As medidas valem para a rolagem de agora (o foco na legenda rolou a página): trago a foto de volta à janela e meço de novo.
  await imagem.scrollIntoViewIfNeeded();
  const centro = (await marcador.boundingBox())!;
  const atual = (await imagem.boundingBox())!;
  await page.mouse.move(centro.x + centro.width / 2, centro.y + centro.height / 2);
  await page.mouse.down();
  await page.mouse.move(atual.x + atual.width * 0.75, atual.y + atual.height * 0.25, { steps: 8 });
  await page.mouse.up();
  const x = Number(await primeira.getByLabel('Horizontal do ponto A (%)').inputValue());
  const y = Number(await primeira.getByLabel('Vertical do ponto A (%)').inputValue());
  expect(x).toBeGreaterThan(70);
  expect(x).toBeLessThan(80);
  expect(y).toBeGreaterThan(20);
  expect(y).toBeLessThan(30);

  // Grade com um eixo (dois tamanhos)
  await page.getByLabel('Um eixo').check();
  await page.getByLabel(/^Nome do eixo principal/).fill('Tamanho');
  await page.getByLabel(/^Colar lista de valores do eixo principal/).fill('Nº 02, Nº 03');
  await page.getByRole('button', { name: 'Criar valores da lista' }).click();
  await expect(page.getByRole('button', { name: 'Remover o valor 2 do eixo principal' })).toBeVisible();

  // A pré-visualização acompanha: o cartão mostra o nome e o resumo da grade
  const previa = page.getByRole('complementary', { name: 'Pré-visualização' });
  await expect(previa.getByRole('heading', { name: 'Guia Reforçada' })).toBeVisible();
  await expect(previa.getByText('Nº 02 a Nº 03')).toBeVisible();

  // Publicar
  await expect(page.getByRole('banner').getByText(/alterações não publicadas|alteração não publicada/)).toBeVisible();
  await publicar(page);
  await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();

  // No repositório: o commit, o produto e as fotos
  const { historico } = await repositorio(request);
  expect(historico[0].mensagem).toMatch(/^Painel: cria Guia Reforçada \(\+2 alterações\)$/);
  const produto = await produtoNoRepositorio(request);
  expect(produto).toMatchObject({ nome: 'Guia Reforçada', linha: 'pet', categoria: 'coleiras', ativo: true });
  expect(produto.fotos.map((f) => f.alt)).toEqual(['Guia reforçada vista de frente', 'Guia Reforçada, foto 2']);
  expect(produto.fotos[0].pontos).toEqual([]);
  expect(produto.fotos[1].pontos).toHaveLength(1);
  expect(produto.fotos[1].pontos[0].texto).toBe('Argola de metal');
  expect(produto.fotos[1].pontos[0].x).toBeCloseTo(x, 1);
  expect(produto.fotos[1].pontos[0].y).toBeCloseTo(y, 1);
  expect(produto.grade.principal?.valores.map((v) => v.rotulo)).toEqual(['Nº 02', 'Nº 03']);

  const bytes = async (arquivo: string) => Buffer.from(await (await request.get(`/__teste/arquivo?caminho=${encodeURIComponent(`content/fotos/${arquivo}`)}`)).body());
  const emPe = sharp(await bytes(produto.fotos[0].arquivo));
  const metadadosEmPe = await emPe.metadata();
  // 3000×1500 com EXIF 6 é uma foto em pé de 1500×3000: reduzida a 2000 de lado maior, sem EXIF, já girada (vermelho em cima, azul embaixo)
  expect(metadadosEmPe).toMatchObject({ format: 'jpeg', width: 1000, height: 2000 });
  expect(metadadosEmPe.orientation ?? 1).toBe(1);
  const { data, info } = await emPe.raw().toBuffer({ resolveWithObject: true });
  const pixel = (px: number, py: number) => [...data.subarray((py * info.width + px) * info.channels, (py * info.width + px) * info.channels + 3)];
  const [rCima, , bCima] = pixel(500, 150);
  const [rBaixo, , bBaixo] = pixel(500, 1850);
  expect(rCima).toBeGreaterThan(bCima + 60);
  expect(bBaixo).toBeGreaterThan(rBaixo + 60);
  expect(await sharp(await bytes(produto.fotos[1].arquivo)).metadata()).toMatchObject({ format: 'jpeg', width: 800, height: 600 });

  // Enquanto o build não gera as imagens do site, a lista mostra a foto como "processando"
  await page.getByRole('link', { name: 'Produtos', exact: true }).first().click();
  const linha = page.getByRole('link', { name: 'Guia Reforçada', exact: true }).locator('xpath=ancestor::li');
  await expect(linha.getByRole('img', { name: /\(processando\)$/ })).toBeVisible();
});

test('uma alteração de outra pessoa no mesmo produto vira conflito, resolvido ao abrir', async ({ page, request }) => {
  await entrarNoPainel(page, `/admin/produto?id=${ID}`);
  await page.getByLabel('Nome', { exact: true }).fill('Guia Reforçada Plus');
  await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
  // O rascunho leve é gravado em 50 ms; só então alguém publica a mesma ficha por outro caminho.
  await page.waitForTimeout(150);
  const atual = await produtoNoRepositorio(request);
  await commitExterno(request, { [CAMINHO_DO_PRODUTO]: `${JSON.stringify({ ...atual, resumo: 'Resumo mudado por outra pessoa.' }, null, 2)}\n` }, 'Ajuste feito por fora');

  await page.reload();
  const conflitos = page.getByRole('region', { name: /mudou no catálogo publicado|mudaram no catálogo publicado/ });
  await expect(conflitos).toBeVisible();
  await expect(conflitos.getByText('Outra publicação também alterou este item.')).toBeVisible();
  await conflitos.getByRole('button', { name: 'Manter a minha versão' }).click();
  await expect(conflitos).toHaveCount(0);
  await publicar(page);

  const produto = await produtoNoRepositorio(request);
  expect(produto.nome).toBe('Guia Reforçada Plus');
});

test('o histórico desfaz a última publicação e o catálogo volta ao que era', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/historico');
  await expect(page.getByRole('heading', { name: 'Histórico', level: 1 })).toBeVisible();
  await expect(page.getByText('Versão atual')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer a última publicação' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Desfazer a última publicação?' });
  await dialogo.getByRole('button', { name: 'Desfazer publicação' }).click();
  await expect(page.getByRole('main').getByText('No ar ✓ (site e PDFs atualizados)')).toBeVisible({ timeout: 45_000 });

  // Volta ao catálogo de antes: o nome de antes, e o resumo que a outra pessoa tinha posto
  const produto = await produtoNoRepositorio(request);
  expect(produto).toMatchObject({ nome: 'Guia Reforçada', resumo: 'Resumo mudado por outra pessoa.' });
  const { historico } = await repositorio(request);
  expect(historico[0].mensagem).toMatch(/^Painel: volta o catálogo para/);
});
```

- [ ] **Step 2: Fazer o build e conferir as portas**

O ponta a ponta usa o `out/` do último build.

Run: `npm run build`
Expected: o build termina (`(31/31)` páginas: as 24 de antes e as 7 do painel).

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done`
Expected: `4173 000`, `4175 000` e `4176 000`. Se algum der `200`, encerre o processo (Global Constraints).

- [ ] **Step 3: Rodar os ponta a ponta das telas**

Run: `npx playwright test --project=telas --workers=4`
Expected: 25 passed.

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 1138 testes passando em 134 arquivos (os mesmos 1138), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add e2e/painel/telas
git commit -m "test: ponta a ponta das telas do painel (molde, axe, 320 px, rascunho, publicação, conflito e histórico)"
```

---

### Task 24: Conferência final da branch

Esta tarefa não escreve código: confere tudo junto e, se algo falhar, a correção volta para a tarefa que o causou (com um teste que o pegue) e entra num commit próprio.

- [ ] **Step 1: A suíte, os tipos e o build**

Run: `npm test`
Expected: 1138 testes passando em 134 arquivos.

Run: `npm run typecheck`
Expected: sem erros (sem pipe).

Run: `npm run build`
Expected: `(31/31)` páginas e os 3 PDFs (`catalogo-completo.pdf` 12 páginas, `linha-profissional.pdf` 8, `linha-pet.pdf` 6).

- [ ] **Step 2: As páginas públicas não mudaram**

Run: `node /tmp/comparar-out.mjs /tmp/out-antes-5b out`
Expected: `22 páginas HTML comparadas, 0 diferentes`.

Confira também que **nada do painel entrou no JavaScript das páginas públicas** (o painel é um conjunto de rotas à parte). Salve em `/tmp/contar-js.mjs` (com a ferramenta de escrita de arquivos do agente, não com *heredoc*):

```js
// Soma os bytes de JavaScript que cada página carrega e confere que nenhum pacote cita o painel (`node contar-js.mjs <pasta do build> <pagina.html>...`).
import fs from 'node:fs';
import path from 'node:path';

const [pasta, ...paginas] = process.argv.slice(2);
if (!pasta || paginas.length === 0) {
  console.error('Uso: node contar-js.mjs <pasta do build> <pagina.html>...');
  process.exit(2);
}

let total = 0;
for (const pagina of paginas) {
  const html = fs.readFileSync(path.join(pasta, pagina), 'utf8');
  const arquivos = new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]));
  let bytes = 0;
  let doPainel = 0;
  for (const arquivo of arquivos) {
    bytes += fs.statSync(path.join(pasta, arquivo)).size;
    // 'ra-painel' é o nome do banco do rascunho e a chave da publicação em espera: só o código do painel os tem.
    if (fs.readFileSync(path.join(pasta, arquivo), 'utf8').includes('ra-painel')) doPainel += 1;
  }
  console.log(`${pagina}: ${bytes} bytes de JavaScript em ${arquivos.size} arquivos, ${doPainel} citam o painel`);
  total += bytes;
}
console.log(`total: ${total} bytes`);
```

Run: `node /tmp/contar-js.mjs /tmp/out-antes-5b index.html p/coleira-dupla-de-polipropileno.html && node /tmp/contar-js.mjs out index.html p/coleira-dupla-de-polipropileno.html`
Expected: as duas execuções imprimem `0 citam o painel` para as duas páginas, e os totais ficam muito próximos. No protótipo foram 593.178 → 593.668 bytes na página inicial e 609.457 → 609.934 na do produto, com um arquivo a mais: o Turbopack reparte os pacotes de outro jeito com o novo grupo de rotas, e nenhum deles cita o painel. **Uma diferença de dezenas de KB, ou qualquer pacote que cite o painel, quer dizer que código do painel entrou no pacote público:** ache o import (`@/componentes/painel` só pode ser usado dentro de `src/app/admin`). Para ver que o contador enxerga o painel quando ele está lá, `node /tmp/contar-js.mjs out admin.html` imprime `1 citam o painel`.

- [ ] **Step 3: Todos os ponta a ponta**

Run: `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done`
Expected: três `000`.

Run: `npx playwright test --workers=4`
Expected: 105 passed e 31 skipped. Se o `pedido.spec.ts` ("início → grade de três produtos…") falhar sozinho, rode de novo antes de investigar (é intermitente e **não** se aumenta timeout).

- [ ] **Step 4: O que não pode ter mudado**

Run: `git diff --stat 0191117 -- content package.json package-lock.json src/lib/api functions public`
Expected: só `src/lib/api/` aparece (`blob.ts`, `estado.ts`, `publicar.ts`, `tipos.ts` e o novo `limites.ts`, como a Tarefa 2 diz); nada em `content/`, `package.json`, `package-lock.json`, `functions/` nem `public/`.

Run: `git diff 0191117 -U0 -- src scripts e2e ':!scripts/fixtures' | grep '^+' | grep -i -E 'R\$|preço|price'`
Expected: nenhuma linha (o `grep` final sai com código 1): nenhuma linha que a branch **acrescentou** fala de preço. O texto "A loja responde com preços e condições" do rodapé e das capas é das fases anteriores e não aparece aqui.

- [ ] **Step 5: Conferência manual no navegador**

Suba o painel local com a cópia fixa e a senha de teste (nada vai para fora):

Run: `PAINEL_SENHA=senha-de-teste-do-painel PAINEL_CONTEUDO=scripts/fixtures/conteudo-inicial PAINEL_ATRASO_BUILD_MS=3000 npm run painel:local`

No Chrome da extensão (`http://127.0.0.1:4175/admin`, conferindo o título da aba), olhe o que o axe e o jsdom não pegam:
- [ ] os diálogos abertos (publicar com erro, com aviso e com conflito; excluir produto; excluir categoria; "Voltar para esta versão"), no teclado: o foco entra no diálogo e o Esc fecha (menos durante o envio);
- [ ] o editor de produto no celular (janela de 390 px e de 320 px): a pré-visualização fechada e o botão "Ver como vai ficar", o menu de baixo, os alvos de 44 px, nenhuma rolagem para os lados;
- [ ] os pontos de anatomia no toque (modo de dispositivo do navegador): criar, arrastar e escrever a legenda;
- [ ] **só pelo teclado**: criar um produto, subir e descer uma foto e um item da ficha (para onde vai o foco quando o item chega a uma ponta?), montar uma grade e publicar;
- [ ] a mensagem "Este navegador não permite guardar o rascunho" (janela anônima com o armazenamento bloqueado) e "Sem conexão" (desligue a rede com o painel aberto e tente publicar);
- [ ] a lista com um produto "processando" depois de publicar uma foto (o build de mentira leva 3 s).

Anote para o João o que achar; não corrija sem avisar.

- [ ] **Step 6: Nada a commitar**

Run: `git status --short`
Expected: vazio. A revisão independente da branch inteira (Review Focus) e o fechamento da branch vêm depois, por quem executa o plano.

---
