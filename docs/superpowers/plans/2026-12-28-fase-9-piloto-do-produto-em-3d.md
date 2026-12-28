# Fase 9: piloto de um produto em 3D (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:executing-plans ou superpowers:subagent-driven-development para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** na página do **Cinto para Carpinteiro em Couro Cromo**, o botão **Ver em 3D** troca a foto por um modelo que o lojista gira em 360°, aproxima e explora por seis destaques com texto. O resto do catálogo não muda.

**Arquitetura:** um programa em `modelos/` monta o cinto em milímetros e grava em `public/modelos/` os arquivos prontos (modelo, luz e miniatura, com hash no nome) e, em `src/lib/modelos/prontos.json`, a ficha deles. A página liga a ficha ao produto e à variante pelo id e a entrega à `Galeria`. Só no toque a `Galeria` monta o `Quadro3D`, que baixa o visualizador e o modelo.

**Tecnologias:** as do projeto (Next.js 16.3.8 com export estático, React 19, Tailwind 4, Vitest 5, Playwright 1.63, `sharp`, `tsx`) e quatro pacotes novos, gratuitos: `@google/model-viewer` 4.4.0 e `three` 0.183.2, que o navegador só baixa no toque, e `@types/three` 0.183.1 e `three-mesh-bvh` 0.10.1, só para gerar o modelo.

**Spec:** [2026-12-26-produto-em-3d-design.md](../specs/2026-12-26-produto-em-3d-design.md), aprovada pelo João em 26/12/2026. Leia os dois.

**Anexo:** a pasta [2026-12-28-fase-9-anexo](2026-12-28-fase-9-anexo) tem os testes e o código desta fase, já escritos e rodados num protótipo descartável. Cada tarefa usa `tN-testes.patch` e `tN-codigo.patch`, que entram com `git apply`. O plano diz o que cada parte faz, o que ela decide e como provar; o anexo é o texto exato. Na Task 6 o anexo sai do repositório, porque tudo já está no lugar.

## Decisões do agente

A spec deixou estes pontos para quem constrói. Estão aqui para o João conferir lendo:

1. **A textura do couro é desenhada por cálculo.** A spec dizia "tiradas das fotos". Uma foto já tem brilho e sombra dentro dela: ao girar, eles ficariam no lugar errado, e de perto o couro sairia borrado. A cor foi ajustada lado a lado com a foto da Ref. 1727.
2. **Num computador sem placa de vídeo, o 3D abre parado**, e a câmera vai direto ao destaque, sem deslizar. Medido no Chrome: com o giro contínuo, a página inteira caía para 3 quadros por segundo.
3. **Três avisos de falha, um para cada causa.** Em todos, a foto continua no lugar:
   - o aparelho não desenha 3D: "Este aparelho não consegue mostrar o 3D. A foto continua aqui.";
   - a internet falhou: "O 3D não abriu. Confira a conexão e toque de novo em “Ver em 3D”.";
   - o aparelho fechou o desenho com o 3D aberto: "O 3D parou. Toque de novo em “Ver em 3D”.".
4. **Clique duplo em "Ver em 3D" não fecha o 3D.** O segundo clique cairia no "Voltar à foto", que fica no mesmo lugar.
5. **O `npm run conferir` passa de 17 para 18 conferências:** a nova confere que os arquivos do 3D estão no ar, guardados por um ano.
6. **O guia do painel ganha um parágrafo** explicando que o 3D não se edita no painel e o que o faz sumir.

**Tempo para abrir, medido no protótipo:** de 1 a 4 s no computador (com e sem placa de vídeo) e até 10 s num celular simples no 4G, com a barra de progresso andando. Se a pessoa troca de aba no meio, o navegador quase para o desenho, e ele termina quando ela volta.

## Restrições globais

- **Custo de R$ 0 por mês,** e nada vem de outro site: o modelo não usa Draco nem KTX2, que buscariam peças no Google.
- **`content/` não muda.** O 3D nunca derruba uma publicação do painel: sem o produto ou sem a variante, o botão some e o site publica.
- **Antes do toque, nada do 3D é baixado,** a não ser a miniatura (9 KB).
- **O modelo tem até 2 MB,** e o PageSpeed da página no celular continua com 90 ou mais em desempenho e acessibilidade.
- **Os textos dos seis destaques são os da §4 da spec,** sem mudar uma palavra.
- **Versões fixas** no `package.json`, sem `^`.
- **Idioma:** telas, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Barra invertida no Windows:** arquivo com regex ou `\n` se edita com a ferramenta de edição, nunca com `sed` ou `node -e` no Bash. No Bash, nunca rode `python`.
- **Ao fim de cada tarefa:** `npx tsc --noEmit` e a suíte, nesta ordem. A suíte roda em dois comandos, porque três arquivos estouram o limite de tempo quando rodam junto com o resto (medido nesta máquina):

  ```bash
  npx vitest run --exclude scripts/pdf/gerar.test.ts --exclude src/componentes/painel/DialogoPublicar.test.tsx --exclude src/componentes/painel/TelaDeHistorico.test.tsx
  npx vitest run scripts/pdf/gerar.test.ts src/componentes/painel/DialogoPublicar.test.tsx src/componentes/painel/TelaDeHistorico.test.tsx
  ```

  Os números da suíte aparecem no plano como a soma dos dois.

- **Uma suíte de cada vez, com o notebook na tomada:** na bateria o processador fica lento e testes bons falham por tempo. Os testes de ponta a ponta rodam com `--workers=4`. Se um teste falhar por tempo, rode o arquivo dele de novo, sozinho, antes de mexer no código.
- **`git push` e merge só com o OK do João.** O agente não cria conta, chave nem segredo.

## Foco da revisão

1. **A internet cai no meio do download.** A foto fica, com um aviso, e tocar de novo abre. O visualizador guarda a falha de um endereço, então a nova tentativa pede o modelo por outro (`?1`). Testes na Task 4 (o modelo e o próprio visualizador) e, no navegador, na Task 5.
2. **A loja apaga o produto ou a variante no painel.** O botão some, e a página e a publicação continuam. Testes na Task 1.
3. **O dedo que rola a página passa por cima do 3D.** A página rola; só o arrasto para o lado gira o cinto. Teste na Task 5, com toque simulado.
4. **O destaque é tocado depois de o modelo ter girado sozinho.** A câmera chega na frente da peça, e não no lugar em que ela estava. Teste na Task 4.
5. **Aparelho fraco:** sem WebGL 2, sem placa de vídeo, ou que perde o desenho com o 3D aberto. Testes na Task 4.

**O que nenhum teste vê:** se o modelo parece o cinto de verdade, e como ele se comporta num iPhone e num Android reais. Isso é a Task 7 e a conferência do João.

---

## Antes de começar

- [ ] Atualize a branch com o que o painel publicou desde o plano:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git fetch origin
git switch fase-9-produto-em-3d
git rebase origin/main
git status --short
```

Esperado: `git status` só mostra os arquivos soltos do João (`TURNSTILE WIDGETS.txt`, `image.png`, `lista_de_melhorias_V1.md`, `logo pdf.pdf`). Eles não são do projeto: não os adicione. Se o painel publicou algo depois do plano, só `content/` muda, e os anexos entram igual. Se o código da `main` tiver mudado e um anexo não entrar, use `git apply --3way` e resolva o conflito olhando o que o plano diz daquela parte.

- [ ] Rode a linha de base, com os dois comandos da suíte e o `npx tsc --noEmit`.

Esperado: `tsc` sem saída e 2041 testes passando em 208 arquivos (1996 + 45).

Nos passos abaixo, `ANEXO` é `docs/superpowers/plans/2026-12-28-fase-9-anexo`.

---

### Task 1: a ficha do modelo, ligada ao produto e à variante

A página precisa saber se o produto tem modelo 3D e com que legenda. A ligação é pelos ids, para a loja poder mudar nome, REF, fotos e textos sem desligar o 3D.

**Arquivos:**
- Criar: `src/lib/modelos/modelos.ts` e `src/lib/modelos/prontos.json` (vazio; a Task 2 preenche)
- Modificar: `src/lib/grade/variantes.ts`
- Teste: criar `src/lib/modelos/modelos.test.ts`

**Interfaces:**
- Consome: `Produto` e `Cor` (`src/lib/conteudo/esquemas.ts`), `VarianteDaFoto` (`src/lib/grade/variantes.ts`).
- Produz, em `variantes.ts`: `varianteDoProduto(produto: Produto, cores: readonly Cor[], valorId: string | undefined): VarianteDaFoto | null`, tirada de dentro de `variantesDasFotos`, que passa a usá-la.
- Produz, em `modelos.ts` (graus e metros):

```ts
export type Camera3D = { giro: number; altura: number; distancia: number; campo: number; alvo: readonly number[] };
export type Destaque3D = { titulo: string; texto: string; posicao: readonly number[]; normal: readonly number[]; camera: Camera3D };
export type Modelo3D = { produto: string; variante: string; descricao: string; glb: string; luz: string; miniatura: string; camera: Camera3D; destaques: Destaque3D[] };
export type ModeloDaPagina = Modelo3D & { legenda: VarianteDaFoto };
export function modeloDaPagina(produto: Produto, cores: readonly Cor[], modelos: readonly Modelo3D[] = PRONTOS.modelos): ModeloDaPagina | null;
```

- [ ] **Passo 1: aplique os testes**

```bash
git apply ANEXO/t1-testes.patch
```

São 3: "o produto que tem modelo leva a ficha dele e a legenda da variante"; "produto sem modelo não tem 3D"; "se a loja apagar a variante, ou a grade inteira, o 3D some e a página continua".

- [ ] **Passo 2: veja falhar**

```bash
npx vitest run src/lib/modelos src/lib/grade
```

Esperado: `Cannot find module './modelos'`. Os 48 testes que já existiam nas duas pastas passam.

- [ ] **Passo 3: aplique o código**

```bash
git apply ANEXO/t1-codigo.patch
```

- [ ] **Passo 4: veja passar**

Rode o comando do passo 2. Esperado: 51 testes passando. Depois, `tsc` e a suíte: 2044 testes (1999 + 45).

- [ ] **Passo 5: commit**

```bash
git add src/lib/modelos src/lib/grade/variantes.ts
git commit -m "feat: a ficha do modelo 3D, ligada ao produto e à variante pelo id"
```

---

### Task 2: o programa que monta o cinto

Monta as peças da §5 da spec (cinta com ilhoses, fivela, passador, porta-martelo, porta-trena com o tubo do lápis e porta-pregos), calcula a sombra, desenha as texturas e grava um `.glb`. É determinístico: o mesmo código dá os mesmos arquivos, byte a byte.

**Arquivos:**

| Onde | O que faz |
|---|---|
| `modelos/comum/vetor.ts`, `ruido.ts` | contas de vetor; ruído fixo, sem sorteio |
| `modelos/comum/malha.ts`, `folha.ts`, `metal.ts` | malha com normais; couro e cinta (peça plana que se dobra); arame e peças torneadas |
| `modelos/comum/luz.ts`, `oclusao.ts`, `texturas.ts` | luz de estúdio e o arquivo `.hdr`; sombra gravada no modelo; grão, manchas e trama |
| `modelos/comum/glb.ts` | grava o `.glb` |
| `modelos/cinto-carpinteiro/medidas.ts` | todas as medidas, em mm, com a origem de cada uma |
| `modelos/cinto-carpinteiro/contorno.ts`, `pecas.ts`, `bolsa.ts`, `martelo.ts`, `lapis.ts`, `cinta.ts`, `modelo.ts` | o cinto, peça por peça, e onde cada uma fica |
| `modelos/cinto-carpinteiro/destaques.ts`, `gerar.ts`, `index.ts` | os seis destaques; as cores (`MATERIAIS`); a ficha do modelo |
| `modelos/fontes.ts`, `gerar.ts`, `miniatura.ts` | a lista de modelos e a impressão digital das fontes; o comando; a miniatura |

- Modificar: `package.json` e `package-lock.json` (os quatro pacotes e o script `modelos`), `.gitattributes` (`*.glb` e `*.hdr` como binários) e `vitest.config.mts` (inclui `modelos/**/*.test.ts`; vem com os testes, senão o Vitest não os acha)
- Gerados: três arquivos em `public/modelos/` e `src/lib/modelos/prontos.json`
- Testes: criar `modelos/cinto-carpinteiro/modelo.test.ts`, `modelos/cinto-carpinteiro/destaques.test.ts` e `modelos/prontos.test.ts`

**Interfaces:**
- Consome: `Camera3D`, `Destaque3D` e `Modelo3D` da Task 1.
- Produz: `npm run modelos`; e `prontos.json` no formato `{ fonte: string, modelos: Modelo3D[] }`, com um modelo (`produto: "cinto-para-carpinteiro-couro-cromo"`, `variante: "polipropileno"`, seis destaques, caminhos `/modelos/<nome>-<hash>.<extensão>`).

- [ ] **Passo 1: aplique os testes**

```bash
git apply ANEXO/t2-testes.patch
```

O que eles provam:
- **`modelo.test.ts` (5):** toda peça de couro e a cinta são fechadas; 34 rebites (16 no porta-pregos, 12 no porta-trena, 6 no porta-martelo); 11 ilhoses; as medidas batem com a tabela; sai igual toda vez.
- **`destaques.test.ts` (7):** os seis títulos da spec, na ordem, e cada marcador encostado na peça de que fala.
- **`prontos.test.ts` (3):** os prontos são os do código de hoje, então quem muda uma medida e esquece de gerar de novo descobre aqui; cada arquivo tem o hash do próprio conteúdo e nada sobra na pasta; o `.glb` tem até 2 MB e não busca nada fora.

- [ ] **Passo 2: veja falhar**

```bash
npx vitest run modelos
```

Esperado: os três arquivos novos falham com `Cannot find module`. Os 3 testes da Task 1, que o filtro também pega, passam.

- [ ] **Passo 3: aplique o código, instale os pacotes e gere**

```bash
git apply ANEXO/t2-codigo.patch
npm install
npm run modelos
```

Esperado, em perto de um minuto:

```
cinto-carpinteiro-b8f9bcea.glb: 1599 KB
estudio-58ce489b.hdr: 15 KB
cinto-carpinteiro-9d26a1a4.webp: 9 KB
```

Outro hash quer dizer outra versão do `sharp` ou do Chromium do Playwright. Não é erro se os testes passarem e o passo 5 estiver certo.

O `npm install` termina avisando de 3 vulnerabilidades (`next`, `zod` e `semver`). Elas já existiam e não vêm dos pacotes novos: não rode `npm audit fix` nesta fase. O passo 8 da Task 7 cuida delas.

- [ ] **Passo 4: veja passar**

Rode o comando do passo 2. Esperado: 18 testes passando (os 15 novos e os 3 da Task 1).

- [ ] **Passo 5: olhe a miniatura**

Abra o `.webp` de `public/modelos/`: o cinto inteiro, com as três bolsas dentro do quadro e folga nas bordas. Depois, `tsc` e a suíte: 2059 testes (2014 + 45).

- [ ] **Passo 6: commit**

```bash
git add modelos public/modelos src/lib/modelos/prontos.json package.json package-lock.json .gitattributes vitest.config.mts
git commit -m "feat: o cinto de carpinteiro em 3D, montado por um programa do projeto (npm run modelos)"
```

---

### Task 3: os arquivos do 3D guardados por um ano e conferidos no ar

**Arquivos:**
- Modificar: `public/_headers` (`/modelos/*` com `Cache-Control: public, max-age=31536000, immutable`), `scripts/conferir/conferir.ts`, e a contagem de 17 para 18 em `README.md` e `docs/operacao.md` (um teste compara a contagem dos documentos com a do programa)
- Testes: modificar `src/lib/site/cabecalhos.test.ts` e `scripts/conferir/conferir.test.ts`

**Interfaces:**
- Consome: `prontos.json` da Task 2.
- Produz: a conferência **`Modelos em 3D guardados por um ano`**, logo depois de `Fotos guardadas por um ano`. Ela pede com `HEAD` cada `glb`, `luz` e `miniatura` da ficha e acusa, por exemplo, `/modelos/x.glb respondeu 404, esperado 200`.

- [ ] **Passo 1: aplique os testes:** `git apply ANEXO/t3-testes.patch`

As regras de cache do site são uma lista fechada, que agora inclui `/modelos/*`; a conferência nova está na lista; e há dois casos de falha: "o modelo em 3D que não subiu" e "a luz do 3D sem o cache longo".

- [ ] **Passo 2: veja falhar**

```bash
npx vitest run src/lib/site scripts/conferir scripts/documentos.test.ts
```

Esperado: 5 falhas em 71 testes, todas pela conferência nova e pela regra `/modelos/*`, que ainda não existem.

- [ ] **Passo 3: aplique o código:** `git apply ANEXO/t3-codigo.patch`

- [ ] **Passo 4: veja passar.** Mesmo comando. Esperado: 71 testes passando. Depois, `tsc` e a suíte: 2061 testes (2016 + 45).

- [ ] **Passo 5: commit**

```bash
git add public/_headers scripts/conferir src/lib/site/cabecalhos.test.ts README.md docs/operacao.md
git commit -m "feat: os arquivos do 3D ficam guardados por um ano, e o conferir olha se eles estão no ar (18 conferências)"
```

---

### Task 4: o 3D na galeria

**Arquivos:**
- Criar: `src/componentes/produto/Quadro3D.tsx`, `src/lib/modelos/visualizador.ts`, `src/lib/modelos/model-viewer.d.ts` (só tipos: a tag `<model-viewer>` no JSX)
- Modificar: `src/componentes/produto/Galeria.tsx`, `src/app/(site)/p/[id]/page.tsx`
- Teste: criar `src/componentes/produto/Galeria3D.test.tsx`

**Interfaces:**
- Consome: `modeloDaPagina` e `ModeloDaPagina` (Task 1); `Marcador`, `letraPonto`, `LegendaDaVariante` e `ouvirVariante`, que já existem.
- Produz:
  - `baixarVisualizador(): Promise<unknown>`, que é o `import('@google/model-viewer')`, num arquivo à parte para o teste trocar o download;
  - `Galeria` com a prop opcional `modelo?: ModeloDaPagina | null`; sem ela, a galeria é a de hoje;
  - `Quadro3D({ modelo, falhas, aberto, ativo, aoAbrir, aoFalhar, aoTocar, aoFechar })` e `type FalhaDo3D = 'aparelho' | 'conexao' | 'parou'`.

**Como se comporta** (fases `foto`, `abrindo` e `3d`):
- **Botão** no canto de cima, à direita: "Ver em 3D" na foto da variante do modelo, "Voltar à foto" nas outras duas fases.
- **Miniatura "3D"** sempre depois das fotos, com o nome acessível `Modelo em 3D: <variante>`.
- **`abrindo`:** a foto fica embaixo da barra "Abrindo o 3D…" até o evento `load`, que só chega com o desenho pronto.
- **`3d`:** seis marcadores na peça e a lista "Partes do produto" embaixo, que faz o mesmo para o teclado e o leitor de tela. O marcador da peça que está atrás fica quase transparente (é o padrão do visualizador, pela `normal` de cada destaque). O destaque leva a câmera à peça e abre o cartão, e a legenda da variante sai enquanto ele está aberto. "Fechar" e Esc devolvem o foco ao item da lista.
- **Grade:** mexer em outra variante volta para a foto dela; mexer na do modelo deixa o 3D aberto.

**O que o `<model-viewer>` 4.4.0 não diz na documentação** (verificado no protótipo e já tratado no código):
- depois de uma falha, o mesmo endereço devolve um modelo vazio: a nova tentativa usa `?1`, `?2`;
- pedir o mesmo zoom duas vezes não faz nada: o código pede `auto` antes;
- o ângulo da câmera não conta o quanto o modelo já girou sozinho: soma-se `turntableRotation`;
- sem WebGL 2 ele só avisa no console, sem evento: o código testa antes de baixar;
- o aviso do `RGBELoader` no console é do próprio visualizador e não atrapalha.

- [ ] **Passo 1: aplique os testes:** `git apply ANEXO/t4-testes.patch`

São 18, sobre a `Galeria` com um `<model-viewer>` de mentira: abre na foto e não baixa nada; botão e miniatura; progresso; destaque depois de o modelo girar; o mesmo zoom pedido de novo; "Fechar" e Esc; o giro para no primeiro toque; menos movimento e computador sem placa de vídeo; a grade; "Voltar à foto" cancela o que estava baixando; as falhas de conexão, do visualizador, do vídeo e do aparelho; o clique duplo.

- [ ] **Passo 2: veja falhar**

```bash
npx vitest run src/componentes/produto
```

Esperado: `Galeria3D.test.tsx` falha com `Failed to resolve import "@/lib/modelos/visualizador"`. Os 29 testes que já existiam na pasta passam.

- [ ] **Passo 3: aplique o código:** `git apply ANEXO/t4-codigo.patch`

- [ ] **Passo 4: veja passar.** Mesmo comando. Esperado: 47 testes passando. Depois, `tsc` e a suíte: 2079 testes (2034 + 45).

- [ ] **Passo 5: commit**

```bash
git add src/componentes/produto src/lib/modelos "src/app/(site)/p/[id]/page.tsx"
git commit -m "feat: ver o produto em 3D na galeria, com destaques que levam a câmera à peça"
```

---

### Task 5: de ponta a ponta, no computador e no celular

**Arquivos:**
- Teste: criar `e2e/produto-3d.spec.ts`

Aqui o navegador desenha o modelo de verdade, com o processador no lugar da placa de vídeo. Por isso os testes pedem "menos movimento" e rodam um de cada vez.

- [ ] **Passo 1: aplique os testes e gere o site de teste**

```bash
git apply ANEXO/t5-testes.patch
npx tsc --noEmit
npm run build:teste
```

São 5: só baixa no toque, desenha o cinto (conta os pixels da cor do couro), abre um destaque, passa no axe e volta à foto; a grade leva de volta à foto do couro; a conexão cai no meio e tocar de novo abre; no celular, arrastar para cima rola a página e para o lado gira o cinto; e a 320 px nada passa da largura e nenhum cartão cobre o próprio marcador. Os dois últimos só rodam no projeto `celular`.

- [ ] **Passo 2: rode**

```bash
npx playwright test produto-3d --workers=2
```

Esperado: `8 passed` e `2 skipped`.

- [ ] **Passo 3: prove que eles pegam o defeito.** Em `Quadro3D.tsx`, troque `touch-action="pan-y"` por `touch-action={'none' as never}` (o tipo só aceita `pan-y`, então sem o `as never` o build para antes), refaça o build e rode só o do arrasto (`npx playwright test produto-3d -g "arrastar para cima" --project=celular`): tem de falhar com `Expected: > 100` e `Received: 0`, porque a página deixa de rolar. Desfaça com `git checkout -- src/componentes/produto/Quadro3D.tsx` e refaça o build.

- [ ] **Passo 4: rode tudo:** `npx playwright test --workers=4`. Esperado: `181 passed` e `45 skipped`, em uns 3 minutos.

- [ ] **Passo 5: commit**

```bash
git add e2e/produto-3d.spec.ts
git commit -m "test: o 3D de ponta a ponta, no computador e no celular"
```

---

### Task 6: documentação

**Arquivos:**
- Modificar: `docs/operacao.md` (seção "13. O produto em 3D", o sumário e três linhas em "Problemas comuns"), `docs/guia-do-painel.md` (§5, "O cinto em 3D"), `README.md`
- Teste: modificar `scripts/documentos.test.ts`
- Apagar: a pasta do anexo

- [ ] **Passo 1: aplique o teste e veja falhar**

```bash
git apply ANEXO/t6-testes.patch
npx vitest run scripts/documentos.test.ts
```

Esperado: 1 falha em 24 testes: a seção 13 do `docs/operacao.md` ainda não existe.

- [ ] **Passo 2: aplique os textos e veja passar**

```bash
git apply ANEXO/t6-codigo.patch
npx vitest run scripts/documentos.test.ts
```

Esperado: 24 testes passando.

- [ ] **Passo 3: tire o anexo e faça o commit**

```bash
git rm -r -q docs/superpowers/plans/2026-12-28-fase-9-anexo
git add docs README.md scripts/documentos.test.ts
git commit -m "docs: o produto em 3D na operação, no guia do painel e no README"
```

O anexo continua no histórico do Git. Na suíte: 2080 testes em 213 arquivos (2035 + 45).

---

### Task 7: conferência visual, revisão independente e fechamento

- [ ] **Passo 1: verificação final.** `npx tsc --noEmit`, a suíte, `npm run build:teste` e `npx playwright test --workers=4`, com os números das Tasks 5 e 6. Confira também o que não podia mudar:

```bash
git diff --stat origin/main -- content functions src/componentes/painel src/componentes/pedido
```

Esperado: nenhuma linha.

- [ ] **Passo 2: olhe a página.** `npm run servir`, abra `http://127.0.0.1:4173/p/cinto-para-carpinteiro-couro-cromo` num navegador com placa de vídeo, nas larguras de 1280, 390 e 320 px. No Playwright, a placa entra com `--use-angle=d3d11 --ignore-gpu-blocklist`; na extensão do Chrome, uma aba fora da vista roda a 1 quadro por segundo e parece travada, sem ser defeito. Confira: o giro automático para no primeiro toque; os seis destaques mostram a peça de que falam, com o cartão sem cobrir o marcador; a legenda some com o cartão aberto; e nada parece brinquedo ou plástico. Encerre o servidor depois: o Playwright reaproveita o que estiver na porta 4173.

- [ ] **Passo 3: mande ao João as imagens do modelo ao lado das fotos** (spec, §10.1), se algo mudou desde as que ele recebeu com este plano. O trabalho segue sem esperar resposta; se ele apontar algo, corrija.

- [ ] **Passo 4: revisão independente.** Peça a um revisor novo, com o modelo mais capaz disponível, uma revisão do diff inteiro da branch (`git diff origin/main...HEAD`), com a spec, as "Decisões do agente" e o "Foco da revisão" na mão. Peça que ele procure o que o plano não exercita e reproduza cada achado antes de classificá-lo. Corrija os importantes **e os menores**, cada um com um teste que falha antes. Rode tudo de novo.

- [ ] **Passo 5: peça o OK do João para o link de prévia** (spec, §10.2), dizendo que quem tiver o endereço consegue abrir. Só com o OK:

```bash
git push -u origin fase-9-produto-em-3d
```

A Cloudflare publica a branch em `https://fase-9-produto-em-3d.catalogo-3yn.pages.dev`, sem mexer no site no ar. Se o build da prévia parar em "Defina a variável de build SITE_URL", ela falta em **Preview**: é o João quem cadastra (`docs/operacao.md`, 2.5, item 5). Com o link no ar, meça o PageSpeed da página do cinto no celular, pelo navegador (a API sem chave responde 429). Meta: 90 ou mais em desempenho e acessibilidade.

- [ ] **Passo 6: o João confere** no computador, no Chrome do Android e no Safari do iPhone: girar, inclinar, aproximar com a pinça, abrir os seis destaques, rolar a página com o dedo sobre o 3D e ler os textos. Da §12 da spec, só falta a resposta dele sobre as medidas das bolsas, que é opcional: os rebites são pretos, confirmado em 28/12/2026.

- [ ] **Passo 7: peça o OK para ir ao ar** (spec, §10.3). Só com o OK:

```bash
git fetch origin
git rebase origin/main
git switch main
git pull --ff-only
git merge --ff-only fase-9-produto-em-3d
git push origin main
```

Uns 80 s depois:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o `versao.json` com o commit do merge e `18 de 18 conferências passaram.`.

- [ ] **Passo 8: feche.** Registre na memória do projeto o estado, os números, o PageSpeed e as lições. Leve ao João duas perguntas:
  - a da §13 da spec: o 3D vai para os outros produtos? Para 9 dos 12, faltam fotos;
  - se ele quer atualizar, num trabalho à parte e sem urgência, o `next` (16.5.3) e o `zod` (4.6.7). As falhas que o `npm audit` aponta não atingem o site publicado: as do `next` são do servidor dele, que o export estático não usa, e o `zod` só roda no build e no painel.
