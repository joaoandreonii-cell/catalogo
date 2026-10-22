# Fase 7c: cores da Pacce e PDF novo (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o site, o painel e o PDF ganham o amarelo do logo da Pacce ao lado do azul-marinho de hoje, e o PDF ganha um produto por página, com letra e foto grandes para a tela do celular, as fotos das variantes com legenda e um botão que abre o produto no site.

**Arquitetura:** a paleta continua nos tokens do Tailwind (`src/app/globals.css`), espelhada para o PDF em `src/lib/pdf/tokens.ts`. O azul-marinho (`marinho`, `#133163`) fica, e o caramelo dá lugar ao amarelo, ao amarelo-claro e a um vermelho de erro, cada um com um papel. No PDF, `montarDocumento` dá uma página a cada produto (`tipo: 'produto'`), e `produtoPdf` traz as fotos das variantes com legenda e o endereço do produto no site. No desenho (`scripts/pdf`), a margem vai para o padding da página. A faixa azul, o rodapé e a grade do fundo são `fixed`: o que não couber continua na página seguinte, com a faixa repetida e o número de verdade. O painel perde a opção "Página inteira no PDF", e os avisos passam a valer para o layout novo, com limites medidos no gerador.

**Tecnologias:** Next.js 16 (export estático), React 19, Tailwind 4, zod 4, `@react-pdf/renderer` 4.9, `pdfjs-dist` (só nos testes), Vitest 5, Playwright 1.63 com axe. Todos já estão no projeto.

**Spec:** [docs/superpowers/specs/2026-10-20-melhorias-v1-design.md](../specs/2026-10-20-melhorias-v1-design.md), seção 4 (a fase 7c), com os detalhes decididos neste plano na §4.4. O João aprovou o desenho numa página de comparação montada com um protótipo dos 12 produtos reais (https://claude.ai/artifact/D3KDPmoBuvhjnt9sqAGosK, privada), com uma mudança: o azul fica o azul-marinho de hoje, e não o azul do logo (`#3E4095`) que a página mostra.

## Restrições globais

- Textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- Nenhuma dependência nova: `package.json` e `package-lock.json` não mudam.
- `content/` é do painel e não muda nesta fase. Os 12 produtos de hoje continuam com `"pdfPaginaInteira": false` até o painel regravar cada um. O esquema descarta o campo, e ninguém edita o `content/` à mão. A cópia fixa (`scripts/fixtures/conteudo-inicial`) também fica com o campo, de propósito: os testes que a leem provam que os arquivos antigos continuam valendo.
- **O amarelo `#FFEC17` nunca é letra sobre fundo claro**, onde o contraste é de 1,0:1. Ele só pode ser fundo com letra marinho, ou letra sobre o marinho. O axe dos e2e confere o contraste de todas as páginas que visita.
- O azul continua o azul-marinho de hoje (`--color-marinho: #133163`). O azul do logo (`#3E4095`) só existe no extrator do logo (`scripts/marca`), que não muda.
- No PDF, a página de produto não tem letra menor que 10 pt (o rodapé), e a capa, as aberturas e a contracapa não têm menor que 11 pt. No WhatsApp, 1 pt vira uns 0,63 px.
- Arquivo com barra invertida (regex, `\n`): edite com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Os blocos `diff` deste plano entram com `git apply`. Depois de editar um e2e, rode `npx tsc --noEmit`: o `next build` confere os tipos de `e2e/`.
- Não rode duas suítes ao mesmo tempo, e rode os e2e sempre com `--workers=4`. Se os testes de tela do painel falharem com `net::ERR_NETWORK_IO_SUSPENDED`, é a máquina: rode `npx playwright test --project=telas --workers=2` de novo.
- O `npm run conferir` continua com 12 conferências.
- Merge na `main` e `git push` só com o OK do João: o push publica o site.

## Foco da revisão

1. **Produto com um eixo de texto sem tabela, inclusive como eixo secundário** (um "Modelo: Simples, Duplo" ao lado dos tamanhos). O PDF de hoje lista esse eixo, e o novo não pode sumir com ele: os valores saem em caixinhas. É o teste "um eixo de texto sem tabela…" (Task 2).
2. **Produto que não cabe na página dele.** Ele continua na seguinte com a faixa e o rodapé repetidos e sem partir uma linha da tabela ao meio. O botão de pedido vai para a última página do produto, e as páginas depois dele mantêm o número de verdade. São os testes "o produto que não cabe continua…" (Tasks 2 e 4).
3. **Rascunho do painel guardado antes da 7c, com `pdfPaginaInteira`.** O IndexedDB devolve o produto como foi gravado, sem passar pelo zod. A publicação não pode dar erro por causa do campo que saiu. É o teste "um produto do rascunho guardado antes da 7c…" (Task 6).
4. **Os arquivos de produto de hoje, todos com `"pdfPaginaInteira": false`.** O build e o painel seguem lendo esses arquivos, e o campo some ao ler. Isso é provado pelo teste do esquema e pela cópia fixa, que mantém o campo (Task 6).
5. **Produto com variantes em que nem todas têm foto.** As fotos mostram as variantes fotografadas, e a tabela continua com todas as linhas, para a variante sem foto não sumir. São os testes "com uma variante sem foto…" e "mais de 3 variantes fotografadas…" (Task 3).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline 3bd205f..HEAD
git switch -c fase-7c-cores-e-pdf
```

Esperado: depois de `3bd205f` (o plano foi conferido sobre ele), só o commit da spec e deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  150 passed (150)` e `Tests  1391 passed (1391)`.

---

### Task 1: as cores da Pacce no site, no painel e no PDF

O azul-marinho de hoje (`marinho`, `#133163`) continua, e o caramelo sai. Ele tinha 5 papéis, e cada um ganha a sua cor (spec §4.1):

| Papel do caramelo hoje | Fica |
|---|---|
| Botão de ação (Adicionar ao pedido, Enviar pelo WhatsApp, `BOTAO_PRIMARIO` do painel) | amarelo com borda e letra marinho; ao passar o mouse, fundo marinho e letra amarela; desabilitado, cinza com letra branca |
| Erro, campo inválido, Excluir/Limpar/Remover (`DialogoConfirmacao`, `BOTAO_PERIGO`), selo "A revisar" e o contador que passou do limite | vermelho `erro` (`#B3261E`) |
| Realce claro (quantidades escolhidas, linha destacada, hover de menus, avisos) | `amarelo-claro` (`#FFF6B0`) com número ou borda marinho |
| Selo "No pedido" e o contador do botão Pedido | amarelo cheio com letra marinho |
| Detalhe sobre o marinho (rodapé, item atual do cabeçalho) e destaque do título "TRABALHO." | amarelo; no título, a faixa amarela com letra marinho (`marca-texto`) |

Também mudam: os selos informativos "Capa", "Versão atual" e "Em breve" passam a marinho, e os pontos A a D ficam amarelos com borda marinho. O amarelo sobre o marinho tem contraste de 10,5:1. A borda, a grade técnica do fundo e o item "Pecuária (em breve)" do menu ficam como estão. No PDF, só as cores trocam por enquanto, e o desenho novo vem nas Tasks 2 a 5. A abertura da linha ainda é clara até a Task 5, e por isso o destaque do título dela fica marinho por ora: amarelo sobre o claro não se lê.

**Arquivos:**
- Criar: `src/app/cores.test.ts` (o teste de guarda: o Tailwind não dá erro com uma classe de cor que não existe no tema, a cor só some da tela)
- Modificar: `src/app/globals.css`, `src/lib/pdf/tokens.ts`, `scripts/pdf/capas.tsx`, `scripts/pdf/estilos.ts`, `src/componentes/painel/classes.ts` e 30 componentes (a lista está no Passo 3)
- Testes que mudam: `src/lib/pdf/tokens.test.ts`, `src/componentes/inicio/Abertura.test.tsx`, `scripts/pdf/fotos-pdf.test.ts` (só o nome de duas fotos de teste, "caramelo.jpg", que o teste de guarda pegaria)

**Interfaces:**
- Produz: os tokens `--color-amarelo: #ffec17`, `--color-amarelo-claro: #fff6b0` e `--color-erro: #b3261e` (saem os 4 do caramelo; `--color-marinho: #133163`, a borda e a grade técnica continuam) e a utilidade `marca-texto`. No PDF, `CORES_PDF = { marinho, amarelo, amareloClaro, concreto, tinta, cinza, borda, fundoFoto, papel, branco }`; `GRADE_TECNICA` não muda.

- [ ] **Passo 1: escreva os testes**

````ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ESTE_TESTE = path.join('src', 'app', 'cores.test.ts');

/** Os arquivos de código do site, do painel, dos scripts e dos testes de ponta a ponta (menos este, que cita o nome antigo). */
function arquivosDeCodigo(): string[] {
  return ['src', 'scripts', 'e2e']
    .flatMap((pasta) => fs.readdirSync(pasta, { recursive: true, encoding: 'utf8' }).map((arquivo) => path.join(pasta, arquivo)))
    .filter((arquivo) => /\.(ts|tsx|css|mjs)$/.test(arquivo) && arquivo !== ESTE_TESTE);
}

const queCitam = (nome: string) => arquivosDeCodigo().filter((arquivo) => fs.readFileSync(arquivo, 'utf8').includes(nome));

/** Os nomes das cores do tema, na ordem de `globals.css` (`--color-<nome>: ...`). */
function coresDoTema(): string[] {
  const css = fs.readFileSync(path.join('src', 'app', 'globals.css'), 'utf8');
  return [...css.matchAll(/--color-([a-z-]+):/g)].map((achado) => achado[1]);
}

describe('cores do tema (spec §4.1)', () => {
  it('são o azul-marinho de sempre, o amarelo e o amarelo-claro do logo, o vermelho de erro e os neutros de antes', () => {
    expect(coresDoTema()).toEqual(['marinho', 'amarelo', 'amarelo-claro', 'erro', 'concreto', 'tinta', 'cinza', 'borda', 'fundo-foto', 'cartao', 'papel']);
  });

  // Uma classe com uma cor que não existe no tema não dá erro no Tailwind: a cor só some da tela.
  it('nenhum arquivo usa mais o caramelo, que saiu do tema', () => {
    expect(queCitam('caramelo')).toEqual([]);
  });
});
````

````diff
diff --git a/src/lib/pdf/tokens.test.ts b/src/lib/pdf/tokens.test.ts
index dfbcf33..8822c71 100644
--- a/src/lib/pdf/tokens.test.ts
+++ b/src/lib/pdf/tokens.test.ts
@@ -5,7 +5,7 @@ import { CORES_PDF, GRADE_TECNICA } from './tokens';
 
 const css = fs.readFileSync(path.resolve('src/app/globals.css'), 'utf8');
 
-/** "rgb(19 49 99 / 0.2)", "rgba(19, 49, 99, 0.2)" ou "#bf6429" → números comparáveis. */
+/** "rgb(19 49 99 / 0.2)", "rgba(19, 49, 99, 0.2)" ou "#133163" → números comparáveis. */
 function normalizar(cor: string): number[] {
   const hex = /^#([0-9a-f]{6})$/i.exec(cor.trim());
   if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
@@ -23,10 +23,8 @@ describe('CORES_PDF', () => {
   it('são as mesmas cores dos tokens do site', () => {
     const pares: [keyof typeof CORES_PDF, string][] = [
       ['marinho', 'marinho'],
-      ['caramelo', 'caramelo'],
-      ['carameloAcao', 'caramelo-acao'],
-      ['carameloClaro', 'caramelo-claro'],
-      ['carameloLuz', 'caramelo-luz'],
+      ['amarelo', 'amarelo'],
+      ['amareloClaro', 'amarelo-claro'],
       ['concreto', 'concreto'],
       ['tinta', 'tinta'],
       ['cinza', 'cinza'],
````

````diff
diff --git a/src/componentes/inicio/Abertura.test.tsx b/src/componentes/inicio/Abertura.test.tsx
index 8672751..f8f6af2 100644
--- a/src/componentes/inicio/Abertura.test.tsx
+++ b/src/componentes/inicio/Abertura.test.tsx
@@ -20,7 +20,8 @@ describe('Abertura', () => {
     );
     expect(screen.getByText('Catálogo atacado — Ed. 2026 — 16 produtos — 2 linhas')).toBeInTheDocument();
     expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feito para o trabalho.');
-    expect(screen.getByText('trabalho.')).toHaveClass('text-caramelo');
+    // Letra azul numa faixa amarela, como as letras no oval do logo (o amarelo nunca é letra sobre fundo claro).
+    expect(screen.getByText('trabalho.')).toHaveClass('marca-texto');
     expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
     expect(screen.getByText('1988')).toBeInTheDocument();
     expect(screen.getByText('02')).toBeInTheDocument();
````

````diff
diff --git a/scripts/pdf/fotos-pdf.test.ts b/scripts/pdf/fotos-pdf.test.ts
index cdb165a..a9468d1 100644
--- a/scripts/pdf/fotos-pdf.test.ts
+++ b/scripts/pdf/fotos-pdf.test.ts
@@ -21,11 +21,11 @@ describe('gerarFotoPdf', () => {
   it('pré-compõe em multiply: o branco vira o fundo das fotos (#E3E1DB) e as cores escurecem na proporção', async () => {
     const dir = criarDiretorioTemporario('fotos-pdf-');
     await criarJpg(path.join(dir, 'branca.jpg'), 400, 300, { r: 255, g: 255, b: 255 });
-    await criarJpg(path.join(dir, 'caramelo.jpg'), 400, 300, { r: 200, g: 100, b: 50 });
+    await criarJpg(path.join(dir, 'couro.jpg'), 400, 300, { r: 200, g: 100, b: 50 });
     await gerarFotoPdf(path.join(dir, 'branca.jpg'), path.join(dir, 'branca-pdf.jpg'));
-    await gerarFotoPdf(path.join(dir, 'caramelo.jpg'), path.join(dir, 'caramelo-pdf.jpg'));
+    await gerarFotoPdf(path.join(dir, 'couro.jpg'), path.join(dir, 'couro-pdf.jpg'));
     perto(await corDoCentro(path.join(dir, 'branca-pdf.jpg')), [0xe3, 0xe1, 0xdb]);
-    perto(await corDoCentro(path.join(dir, 'caramelo-pdf.jpg')), [Math.round((200 * 0xe3) / 255), Math.round((100 * 0xe1) / 255), Math.round((50 * 0xdb) / 255)]);
+    perto(await corDoCentro(path.join(dir, 'couro-pdf.jpg')), [Math.round((200 * 0xe3) / 255), Math.round((100 * 0xe1) / 255), Math.round((50 * 0xdb) / 255)]);
   });
 
   it('reduz para 1200 px de largura e não amplia foto pequena', async () => {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/app/cores.test.ts src/lib/pdf/tokens.test.ts src/componentes/inicio/Abertura.test.tsx scripts/pdf/fotos-pdf.test.ts
```

Esperado: `Test Files  3 failed | 1 passed (4)` e `Tests  4 failed | 8 passed (12)`. O tema ainda tem o caramelo, `CORES_PDF.amarelo` não existe e o "trabalho." ainda tem `text-caramelo`. O `fotos-pdf.test.ts` passa: só os nomes de duas fotos mudaram.

- [ ] **Passo 3: implemente**

Os tokens do site e do PDF:

````diff
diff --git a/src/app/globals.css b/src/app/globals.css
index 08dc30a..9463216 100644
--- a/src/app/globals.css
+++ b/src/app/globals.css
@@ -1,11 +1,11 @@
 @import "tailwindcss";
 
 @theme {
+  /* O azul-marinho de sempre e o amarelo do logo da Pacce (spec da 7c, §4.1). O amarelo nunca é letra sobre fundo claro: é fundo com letra marinho, ou letra sobre o marinho. */
   --color-marinho: #133163;
-  --color-caramelo: #bf6429;
-  --color-caramelo-acao: #a3521e;
-  --color-caramelo-claro: #fbebdd;
-  --color-caramelo-luz: #e89a62;
+  --color-amarelo: #ffec17;
+  --color-amarelo-claro: #fff6b0;
+  --color-erro: #b3261e;
   --color-concreto: #eeece6;
   --color-tinta: #15171c;
   --color-cinza: #5a5f6a;
@@ -21,10 +21,10 @@
 
   @keyframes pulso {
     0% {
-      box-shadow: 0 0 0 0 rgb(191 100 41 / 0.55);
+      box-shadow: 0 0 0 0 rgb(255 236 23 / 0.8);
     }
     100% {
-      box-shadow: 0 0 0 16px rgb(191 100 41 / 0);
+      box-shadow: 0 0 0 16px rgb(255 236 23 / 0);
     }
   }
 }
@@ -45,6 +45,16 @@
   background-size: 32px 32px;
 }
 
+/* A palavra de destaque em letra azul sobre uma faixa amarela, como as letras no oval do logo. */
+@utility marca-texto {
+  /* inline-block: com a linha de 0.86 dos títulos, o fundo de um inline sobe sobre a linha de cima. */
+  display: inline-block;
+  background-color: var(--color-amarelo);
+  color: var(--color-marinho);
+  padding: 0.1em 0.12em 0.02em;
+  margin-top: 0.06em;
+}
+
 /* Células indisponíveis da grade de pedido (spec §8.5). */
 @utility hachura {
   background-image: repeating-linear-gradient(135deg, var(--color-borda) 0 1px, transparent 1px 7px);
````

````diff
diff --git a/src/lib/pdf/tokens.ts b/src/lib/pdf/tokens.ts
index ee10fd2..b630016 100644
--- a/src/lib/pdf/tokens.ts
+++ b/src/lib/pdf/tokens.ts
@@ -1,13 +1,11 @@
 /**
- * Cores da identidade Oficina para o PDF (spec §7.1). O PDF não lê CSS, então os valores repetem os
- * tokens de `src/app/globals.css`; o teste ao lado garante que os dois continuam iguais.
+ * As cores da Pacce no PDF (spec da 7c, §4.1). O PDF não lê CSS, então os valores repetem os tokens de
+ * `src/app/globals.css`; o teste ao lado garante que os dois continuam iguais.
  */
 export const CORES_PDF = {
   marinho: '#133163',
-  caramelo: '#BF6429',
-  carameloAcao: '#A3521E',
-  carameloClaro: '#FBEBDD',
-  carameloLuz: '#E89A62',
+  amarelo: '#FFEC17',
+  amareloClaro: '#FFF6B0',
   concreto: '#EEECE6',
   tinta: '#15171C',
   cinza: '#5A5F6A',
````

As classes do painel:

````diff
diff --git a/src/componentes/painel/classes.ts b/src/componentes/painel/classes.ts
index c63c85d..4aef4c3 100644
--- a/src/componentes/painel/classes.ts
+++ b/src/componentes/painel/classes.ts
@@ -1,17 +1,17 @@
 /** As classes do painel: a família "Oficina" numa versão mais neutra e densa (spec §9.2). Só tokens de cor, cantos retos. */
 export const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
 export const CAMPO =
-  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta aria-[invalid=true]:border-caramelo-acao disabled:bg-concreto disabled:text-cinza';
+  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta aria-[invalid=true]:border-erro disabled:bg-concreto disabled:text-cinza';
 export const BOTAO_PRIMARIO =
-  'inline-flex min-h-11 items-center justify-center bg-caramelo-acao px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90 disabled:cursor-not-allowed disabled:bg-cinza';
+  'inline-flex min-h-11 items-center justify-center border-2 border-marinho bg-amarelo px-4 text-sm font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo disabled:cursor-not-allowed disabled:border-cinza disabled:bg-cinza disabled:text-white';
 export const BOTAO_SECUNDARIO =
   'inline-flex min-h-11 items-center justify-center border-2 border-marinho px-4 text-sm font-bold uppercase text-marinho [font-stretch:80%] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50';
 export const BOTAO_PERIGO =
-  'inline-flex min-h-11 items-center justify-center border-2 border-caramelo-acao px-4 text-sm font-bold uppercase text-caramelo-acao [font-stretch:80%] hover:bg-caramelo-claro disabled:cursor-not-allowed disabled:opacity-50';
+  'inline-flex min-h-11 items-center justify-center border-2 border-erro px-4 text-sm font-bold uppercase text-erro [font-stretch:80%] hover:bg-erro/10 disabled:cursor-not-allowed disabled:opacity-50';
 /** Botão quadrado de 44 px (ícone ou seta) das listas ordenáveis. */
 export const BOTAO_ICONE =
   'inline-flex size-11 shrink-0 items-center justify-center border border-borda bg-white text-marinho hover:border-marinho disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40';
 export const CARTAO = 'border-t-2 border-marinho bg-cartao p-4';
 export const TITULO_DE_SECAO = 'texto-secao text-xl text-marinho';
-export const AVISO = 'border-l-4 border-caramelo bg-caramelo-claro px-4 py-3 text-sm';
-export const ERRO = 'border-l-4 border-caramelo-acao bg-white px-4 py-3 text-sm text-tinta';
+export const AVISO = 'border-l-4 border-marinho bg-amarelo-claro px-4 py-3 text-sm';
+export const ERRO = 'border-l-4 border-erro bg-white px-4 py-3 text-sm text-tinta';
````

Os componentes, papel por papel (veja a tabela acima):

````diff
diff --git a/src/componentes/comum/DialogoConfirmacao.tsx b/src/componentes/comum/DialogoConfirmacao.tsx
index 54abf4e..4d54c0d 100644
--- a/src/componentes/comum/DialogoConfirmacao.tsx
+++ b/src/componentes/comum/DialogoConfirmacao.tsx
@@ -53,7 +53,7 @@ export function DialogoConfirmacao({ aberto, titulo, children, confirmar, cancel
           <button
             type="button"
             onClick={aoConfirmar}
-            className="min-h-11 bg-caramelo-acao px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
+            className="min-h-11 bg-erro px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-erro/90"
           >
             {confirmar}
           </button>
````

````diff
diff --git a/src/componentes/grade/BarraGrade.tsx b/src/componentes/grade/BarraGrade.tsx
index d72cc36..3a26fac 100644
--- a/src/componentes/grade/BarraGrade.tsx
+++ b/src/componentes/grade/BarraGrade.tsx
@@ -23,7 +23,7 @@ export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, avis
           type="button"
           onClick={aoConfirmar}
           disabled={desabilitado}
-          className="ml-auto min-h-12 bg-caramelo-acao px-5 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90 disabled:cursor-not-allowed disabled:bg-cinza"
+          className="ml-auto min-h-12 border-2 border-marinho bg-amarelo px-5 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo disabled:cursor-not-allowed disabled:border-cinza disabled:bg-cinza disabled:text-white"
         >
           {rotuloBotao}
         </button>
@@ -39,7 +39,7 @@ export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, avis
           </span>
         )}
       </p>
-      {!persistente && <p className="mt-1 text-xs text-caramelo-acao">O pedido não será salvo se você fechar a página.</p>}
+      {!persistente && <p className="mt-1 text-xs text-erro">O pedido não será salvo se você fechar a página.</p>}
     </div>
   );
 }
````

````diff
diff --git a/src/componentes/grade/ControleQuantidade.tsx b/src/componentes/grade/ControleQuantidade.tsx
index 01cbd85..7467594 100644
--- a/src/componentes/grade/ControleQuantidade.tsx
+++ b/src/componentes/grade/ControleQuantidade.tsx
@@ -6,7 +6,7 @@ import { selecionarAoFocar } from './selecionar';
 type Props = { rotulo: string; valor: number; aoMudar: (n: number) => void };
 
 const BOTAO =
-  'grid size-11 shrink-0 place-items-center border border-marinho bg-white text-lg font-bold text-marinho hover:bg-caramelo-claro disabled:cursor-not-allowed disabled:border-borda disabled:bg-white disabled:text-cinza';
+  'grid size-11 shrink-0 place-items-center border border-marinho bg-white text-lg font-bold text-marinho hover:bg-amarelo-claro disabled:cursor-not-allowed disabled:border-borda disabled:bg-white disabled:text-cinza';
 
 /** "− campo +" da grade (spec §8.5): botões de 44 px e campo numérico em que digitar substitui o valor. */
 export function ControleQuantidade({ rotulo, valor, aoMudar }: Props) {
@@ -24,7 +24,7 @@ export function ControleQuantidade({ rotulo, valor, aoMudar }: Props) {
         onChange={(e) => aoMudar(lerQuantidade(e.target.value))}
         {...selecionarAoFocar}
         className={`h-11 w-14 scroll-mt-20 scroll-mb-32 border-y border-marinho text-center font-mono text-sm ${
-          valor > 0 ? 'bg-caramelo-claro font-semibold text-caramelo-acao' : 'bg-white text-tinta'
+          valor > 0 ? 'bg-amarelo-claro font-semibold text-marinho' : 'bg-white text-tinta'
         }`}
       />
       <button
````

````diff
diff --git a/src/componentes/grade/ListaUmEixo.tsx b/src/componentes/grade/ListaUmEixo.tsx
index 9f5462a..a429807 100644
--- a/src/componentes/grade/ListaUmEixo.tsx
+++ b/src/componentes/grade/ListaUmEixo.tsx
@@ -26,7 +26,7 @@ export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props
           <li
             key={p.id}
             aria-current={destacada ? 'true' : undefined}
-            className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-caramelo-claro' : ''}`}
+            className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-amarelo-claro' : ''}`}
           >
             {comFotos && <Miniatura arquivo={p.foto} />}
             {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.tsx b/src/componentes/grade/PlanilhaGrade.tsx
index 3c5d030..dcca031 100644
--- a/src/componentes/grade/PlanilhaGrade.tsx
+++ b/src/componentes/grade/PlanilhaGrade.tsx
@@ -93,9 +93,9 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
               <tr
                 key={p.id}
                 aria-current={destacada ? 'true' : undefined}
-                className={`border-b border-borda ${destacada ? 'bg-caramelo-claro' : ''}`}
+                className={`border-b border-borda ${destacada ? 'bg-amarelo-claro' : ''}`}
               >
-                <th scope="row" className={`${FIXA} px-2 text-left font-semibold text-marinho ${destacada ? 'bg-caramelo-claro' : 'bg-papel'}`}>
+                <th scope="row" className={`${FIXA} px-2 text-left font-semibold text-marinho ${destacada ? 'bg-amarelo-claro' : 'bg-papel'}`}>
                   {comFotos ? (
                     <span className="flex items-center gap-2">
                       <Miniatura arquivo={p.foto} tamanho="size-8" />
@@ -135,7 +135,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                         onMouseUp={selecionarAoFocar.onMouseUp}
                         onBlur={selecionarAoFocar.onBlur}
                         className={`block h-9 w-full min-w-14 scroll-mt-20 scroll-mb-32 text-center placeholder:text-cinza ${
-                          n > 0 ? 'bg-caramelo-claro font-semibold text-caramelo-acao' : 'bg-white/70'
+                          n > 0 ? 'bg-amarelo-claro font-semibold text-marinho' : 'bg-white/70'
                         }`}
                       />
                     </td>
@@ -160,7 +160,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                 </td>
               );
             })}
-            <td className="px-2 py-2 text-right text-caramelo-acao">{totalDe(quantidades)}</td>
+            <td className="px-2 py-2 text-right font-semibold text-marinho">{totalDe(quantidades)}</td>
           </tr>
         </tfoot>
       </table>
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.tsx b/src/componentes/grade/SanfonaGrade.tsx
index daf78f0..2f85726 100644
--- a/src/componentes/grade/SanfonaGrade.tsx
+++ b/src/componentes/grade/SanfonaGrade.tsx
@@ -46,7 +46,7 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
               >
                 <Amostra valor={s} eixo={secundario} className="size-4 shrink-0" />
                 <span className="min-w-0 flex-1 text-sm font-bold uppercase text-marinho [font-stretch:80%]">{s.rotulo}</span>
-                <span className={`font-mono text-xs uppercase ${total > 0 ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
+                <span className={`font-mono text-xs uppercase ${total > 0 ? 'font-semibold text-marinho' : 'text-cinza'}`}>
                   {total > 0 ? `${total} un.` : '—'}
                 </span>
                 <span aria-hidden="true" className="text-marinho">
@@ -66,7 +66,7 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
                       key={p.id}
                       aria-current={destacada ? 'true' : undefined}
                       className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 last:border-b-0 ${
-                        destacada ? 'bg-caramelo-claro' : disponivel ? '' : 'hachura'
+                        destacada ? 'bg-amarelo-claro' : disponivel ? '' : 'hachura'
                       }`}
                     >
                       {comFotos && <Miniatura arquivo={p.foto} />}
````

````diff
diff --git a/src/componentes/inicio/Abertura.tsx b/src/componentes/inicio/Abertura.tsx
index 7426529..a9372bf 100644
--- a/src/componentes/inicio/Abertura.tsx
+++ b/src/componentes/inicio/Abertura.tsx
@@ -29,11 +29,11 @@ export function Abertura({ config, totalLinhas, totalProdutos, hrefPedido, desta
     <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-14">
       <div>
         <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
-          <span aria-hidden="true" className="size-2.5 shrink-0 bg-caramelo" />
+          <span aria-hidden="true" className="size-2.5 shrink-0 bg-amarelo ring-1 ring-marinho" />
           {meta}
         </p>
         <h1 className="texto-display mt-5 text-[clamp(3.25rem,9vw,6.5rem)] text-marinho">
-          {palavras.join(' ')} <span className="block text-caramelo">{ultima}</span>
+          {palavras.join(' ')} <span className="block"><span className="marca-texto">{ultima}</span></span>
         </h1>
         <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta/85">{config.catalogo.subtitulo}</p>
         <div className="relative mt-8 flex flex-wrap gap-3">
````

````diff
diff --git a/src/componentes/inicio/MenuPdf.tsx b/src/componentes/inicio/MenuPdf.tsx
index 1a354f0..521a591 100644
--- a/src/componentes/inicio/MenuPdf.tsx
+++ b/src/componentes/inicio/MenuPdf.tsx
@@ -40,7 +40,7 @@ export function MenuPdf({ pdfs }: { pdfs: PdfIndice[] }) {
       <ul className="absolute left-0 top-full z-30 mt-2 w-full max-w-sm border-t-2 border-marinho bg-papel py-1 shadow-xl">
         {pdfs.map((pdf) => (
           <li key={pdf.arquivo}>
-            <a href={urlDoPdf(pdf)} type="application/pdf" className="flex min-h-11 flex-col justify-center px-4 py-2 hover:bg-caramelo-claro">
+            <a href={urlDoPdf(pdf)} type="application/pdf" className="flex min-h-11 flex-col justify-center px-4 py-2 hover:bg-amarelo-claro">
               <span className="text-sm font-bold text-marinho">{pdf.titulo}</span>{' '}
               <span className="font-mono text-[11px] text-cinza">{descricaoPdf(pdf)}</span>
             </a>
````

````diff
diff --git a/src/componentes/layout/Busca.tsx b/src/componentes/layout/Busca.tsx
index 1266dde..a2a92a2 100644
--- a/src/componentes/layout/Busca.tsx
+++ b/src/componentes/layout/Busca.tsx
@@ -184,7 +184,7 @@ export function Busca() {
                 <Link
                   href={r.href}
                   onClick={() => setAberto(false)}
-                  className="flex min-h-11 items-center gap-3 p-2 hover:bg-caramelo-claro focus-visible:bg-caramelo-claro"
+                  className="flex min-h-11 items-center gap-3 p-2 hover:bg-amarelo-claro focus-visible:bg-amarelo-claro"
                 >
                   <span className="size-12 shrink-0 bg-fundo-foto">
                     <img
````

````diff
diff --git a/src/componentes/layout/Cabecalho.tsx b/src/componentes/layout/Cabecalho.tsx
index 69e1724..461a13e 100644
--- a/src/componentes/layout/Cabecalho.tsx
+++ b/src/componentes/layout/Cabecalho.tsx
@@ -6,7 +6,7 @@ import { Busca } from './Busca';
 import { LinkLinha } from './LinkLinha';
 import { MenuCelular } from './MenuCelular';
 
-const ATUAL = 'border-b-2 border-transparent aria-[current=page]:border-caramelo-luz aria-[current=page]:text-white';
+const ATUAL = 'border-b-2 border-transparent aria-[current=page]:border-amarelo aria-[current=page]:text-white';
 
 function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; vertical?: boolean }) {
   const item = `flex items-center gap-2 text-sm font-bold uppercase [font-stretch:75%] ${vertical ? 'min-h-11 px-4' : ''}`;
````

````diff
diff --git a/src/componentes/layout/Rodape.tsx b/src/componentes/layout/Rodape.tsx
index c906abd..63e2816 100644
--- a/src/componentes/layout/Rodape.tsx
+++ b/src/componentes/layout/Rodape.tsx
@@ -23,12 +23,12 @@ export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] })
       <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
         <section aria-labelledby="rodape-como-pedir">
           <h2 id="rodape-como-pedir" className="texto-secao text-3xl">
-            Como fazer seu <span className="text-caramelo-luz">pedido</span>
+            Como fazer seu <span className="text-amarelo">pedido</span>
           </h2>
           <ol className="mt-5 space-y-3 text-sm">
             {PASSOS.map((passo, i) => (
               <li key={passo} className="flex gap-3">
-                <span className="font-mono text-caramelo-luz">{String(i + 1).padStart(2, '0')}</span>
+                <span className="font-mono text-amarelo">{String(i + 1).padStart(2, '0')}</span>
                 <span>{passo}</span>
               </li>
             ))}
@@ -56,7 +56,7 @@ export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] })
           <h2 id="rodape-marca" className="font-mono text-xs uppercase tracking-wider text-papel/75">
             {loja.nome}
           </h2>
-          {loja.slogan.trim() && <p className="mt-3 text-sm font-semibold text-caramelo-luz">{loja.slogan.trim()}</p>}
+          {loja.slogan.trim() && <p className="mt-3 text-sm font-semibold text-amarelo">{loja.slogan.trim()}</p>}
           <p className="mt-3 text-sm text-papel/80">Fabricação própria em couro desde {loja.fundacao}.</p>
           {redes.length > 0 && (
             <ul className="mt-3 flex gap-4 text-sm">
````

````diff
diff --git a/src/app/(site)/linha/[linha]/page.tsx b/src/app/(site)/linha/[linha]/page.tsx
index c5c8f1d..a017f1a 100644
--- a/src/app/(site)/linha/[linha]/page.tsx
+++ b/src/app/(site)/linha/[linha]/page.tsx
@@ -48,7 +48,7 @@ export default async function PaginaLinha({ params }: Props) {
   return (
     <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
       <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
-        <span aria-hidden="true" className="size-2.5 shrink-0 bg-caramelo" />
+        <span aria-hidden="true" className="size-2.5 shrink-0 bg-amarelo ring-1 ring-marinho" />
         {visivel.numero} — {contagem(produtos.length, 'produto', 'produtos')}
       </p>
       <h1 className="texto-display mt-3 text-[clamp(2.75rem,7vw,5rem)] text-marinho">{visivel.linha.nome}</h1>
````

````diff
diff --git a/src/componentes/painel/CartaoDeLinha.tsx b/src/componentes/painel/CartaoDeLinha.tsx
index 4efdacf..cc84eca 100644
--- a/src/componentes/painel/CartaoDeLinha.tsx
+++ b/src/componentes/painel/CartaoDeLinha.tsx
@@ -50,7 +50,7 @@ export function CartaoDeLinha({ linha, conteudo, reduzir = reduzirNoNavegador }:
       <div className="flex flex-wrap items-center justify-between gap-3">
         <h2 id={`linha-${linha.id}-titulo`} className={`${TITULO_DE_SECAO} [overflow-wrap:anywhere]`}>
           {linha.nome || linha.id}
-          {linha.emBreve && <span className="ml-2 border border-current px-1.5 py-0.5 align-middle font-mono text-[10px] font-normal uppercase text-caramelo-acao">Em breve</span>}
+          {linha.emBreve && <span className="ml-2 border border-current px-1.5 py-0.5 align-middle font-mono text-[10px] font-normal uppercase text-marinho">Em breve</span>}
         </h2>
         <div className="flex gap-2">
           <BotaoDeOrdem sentido="subir" rotulo={`Subir a linha ${linha.nome || linha.id}`} naPonta={posicao <= 0} aoClicar={() => central?.editar(editarGlobal('linhas', (linhas) => moverLinha(linhas, linha.id, -1)))} />
@@ -78,7 +78,7 @@ export function CartaoDeLinha({ linha, conteudo, reduzir = reduzirNoNavegador }:
             className={CAMPO}
           />
           {nomeVazio && (
-            <p id={`linha-${linha.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
+            <p id={`linha-${linha.id}-erro`} className="mt-1 text-sm text-erro">
               O nome é obrigatório.
             </p>
           )}
````

````diff
diff --git a/src/componentes/painel/CategoriasDaLinha.tsx b/src/componentes/painel/CategoriasDaLinha.tsx
index cb9b481..cf4bce7 100644
--- a/src/componentes/painel/CategoriasDaLinha.tsx
+++ b/src/componentes/painel/CategoriasDaLinha.tsx
@@ -54,7 +54,7 @@ export function CategoriasDaLinha({ linha, conteudo }: Props) {
                     className={CAMPO}
                   />
                   {vazio && (
-                    <p id={`categoria-${categoria.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
+                    <p id={`categoria-${categoria.id}-erro`} className="mt-1 text-sm text-erro">
                       O nome é obrigatório.
                     </p>
                   )}
````

````diff
diff --git a/src/componentes/painel/Contador.tsx b/src/componentes/painel/Contador.tsx
index 55f7de8..ffb1cc2 100644
--- a/src/componentes/painel/Contador.tsx
+++ b/src/componentes/painel/Contador.tsx
@@ -14,7 +14,7 @@ export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
   const passou = tipo === 'aviso' && atual > limite;
   return (
     <>
-      <p id={id} className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
+      <p id={id} className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-erro' : 'text-cinza'}`}>
         {atual}/{limite}
         {passou && ` · acima de ${limite} o PDF pode estourar a página`}
       </p>
````

````diff
diff --git a/src/componentes/painel/ListaDeProdutos.tsx b/src/componentes/painel/ListaDeProdutos.tsx
index 3dff4fb..1d3c1e6 100644
--- a/src/componentes/painel/ListaDeProdutos.tsx
+++ b/src/componentes/painel/ListaDeProdutos.tsx
@@ -143,7 +143,7 @@ export function ListaDeProdutos() {
                         {novo && <span className={`${SELO} text-marinho`}>Novo</span>}
                         {!novo && alterados.has(produto.id) && <span className={`${SELO} text-marinho`}>Alterado</span>}
                         {produto.revisar.length > 0 && (
-                          <span className={`${SELO} text-caramelo-acao`} title={`A revisar: ${produto.revisar.join(', ')}`}>
+                          <span className={`${SELO} text-erro`} title={`A revisar: ${produto.revisar.join(', ')}`}>
                             A revisar
                           </span>
                         )}
````

````diff
diff --git a/src/componentes/painel/SecaoFotos.tsx b/src/componentes/painel/SecaoFotos.tsx
index 6f58f53..56f56f9 100644
--- a/src/componentes/painel/SecaoFotos.tsx
+++ b/src/componentes/painel/SecaoFotos.tsx
@@ -93,7 +93,7 @@ export function SecaoFotos({ produto, conteudo, alterar, reduzir = reduzirNoNave
                 className={CAMPO}
               />
               <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
-                {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Capa</span>}
+                {i === 0 && <span className={`${SELO} text-marinho`}>Capa</span>}
                 {foto.arquivo in novas && <span className={`${SELO} text-marinho`}>Nova, ainda não publicada</span>}
               </p>
               {eixo && (
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.tsx b/src/componentes/painel/TelaDeConfiguracoes.tsx
index 4753063..2796e83 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.tsx
@@ -42,7 +42,7 @@ function comValor(config: Config, caminho: string, valor: string | number): Conf
 
 function Erro({ id, texto }: { id: string; texto: string | undefined }) {
   return texto ? (
-    <p id={id} className="mt-1 text-sm text-caramelo-acao">
+    <p id={id} className="mt-1 text-sm text-erro">
       {texto}
     </p>
   ) : null;
````

````diff
diff --git a/src/componentes/painel/TelaDeCores.tsx b/src/componentes/painel/TelaDeCores.tsx
index 6a00126..c349474 100644
--- a/src/componentes/painel/TelaDeCores.tsx
+++ b/src/componentes/painel/TelaDeCores.tsx
@@ -41,7 +41,7 @@ function CampoDeHex({ id, rotulo, valor, aoConfirmar }: { id: string; rotulo: st
           onKeyDown={(e) => e.key === 'Enter' && confirmar()}
           aria-invalid={hex ? undefined : true}
           aria-describedby={hex ? undefined : `${id}-erro`}
-          className="block min-h-11 w-full border-2 border-marinho bg-white px-3 font-mono text-base text-tinta aria-[invalid=true]:border-caramelo-acao"
+          className="block min-h-11 w-full border-2 border-marinho bg-white px-3 font-mono text-base text-tinta aria-[invalid=true]:border-erro"
         />
         <input
           type="color"
@@ -58,7 +58,7 @@ function CampoDeHex({ id, rotulo, valor, aoConfirmar }: { id: string; rotulo: st
         />
       </div>
       {!hex && (
-        <p id={`${id}-erro`} className="mt-1 text-sm text-caramelo-acao">
+        <p id={`${id}-erro`} className="mt-1 text-sm text-erro">
           {MENSAGEM_DO_HEX}
         </p>
       )}
@@ -114,12 +114,12 @@ export function TelaDeCores() {
                     className={CAMPO}
                   />
                   {nomeVazio && (
-                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
+                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-erro">
                       O nome é obrigatório.
                     </p>
                   )}
                   {nomeDasSortidas && (
-                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
+                    <p id={`cor-${cor.id}-erro`} className="mt-1 text-sm text-erro">
                       As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.
                     </p>
                   )}
@@ -166,7 +166,7 @@ export function TelaDeCores() {
             className={CAMPO}
           />
           {reservado && (
-            <p id="nova-cor-nome-erro" className="mt-1 text-sm text-caramelo-acao">
+            <p id="nova-cor-nome-erro" className="mt-1 text-sm text-erro">
               As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.
             </p>
           )}
@@ -185,7 +185,7 @@ export function TelaDeCores() {
             className={`${CAMPO} font-mono`}
           />
           {hex !== '' && !hexNovo && (
-            <p id="nova-cor-erro" className="mt-1 text-sm text-caramelo-acao">
+            <p id="nova-cor-erro" className="mt-1 text-sm text-erro">
               {MENSAGEM_DO_HEX}
             </p>
           )}
````

````diff
diff --git a/src/componentes/painel/TelaDeHistorico.tsx b/src/componentes/painel/TelaDeHistorico.tsx
index 2adde4b..6997789 100644
--- a/src/componentes/painel/TelaDeHistorico.tsx
+++ b/src/componentes/painel/TelaDeHistorico.tsx
@@ -137,7 +137,7 @@ export function TelaDeHistorico({ api }: { api?: ClienteApi }) {
                 <p className="font-semibold text-marinho [overflow-wrap:anywhere]">{item.mensagem}</p>
                 <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                   <span className={`${SELO} ${item.origem === 'painel' ? 'text-marinho' : 'text-cinza'}`}>{item.origem === 'painel' ? 'Painel' : 'Outra origem'}</span>
-                  {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Versão atual</span>}
+                  {i === 0 && <span className={`${SELO} text-marinho`}>Versão atual</span>}
                 </p>
               </div>
               <button type="button" disabled={bloqueado || i === 0} onClick={() => setAlvo({ item, desfazer: false })} className={BOTAO_SECUNDARIO}>
````

````diff
diff --git a/src/componentes/pedido/AvisoPedido.tsx b/src/componentes/pedido/AvisoPedido.tsx
index e69654f..d428e57 100644
--- a/src/componentes/pedido/AvisoPedido.tsx
+++ b/src/componentes/pedido/AvisoPedido.tsx
@@ -44,9 +44,9 @@ export function AvisoPedido() {
   return (
     <div role="status">
       {remocoes.length > 0 && (
-        <div className="border-b-2 border-caramelo bg-caramelo-claro">
+        <div className="border-b-2 border-marinho bg-amarelo-claro">
           <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
-            <p className="font-mono text-xs font-semibold uppercase text-caramelo-acao">Atualizamos seu pedido</p>
+            <p className="font-mono text-xs font-semibold uppercase text-marinho">Atualizamos seu pedido</p>
             <ul className="mt-1 list-disc pl-5 text-sm">
               {remocoes.map((r) => (
                 <li key={r.produtoId}>{textoRemocao(r)}</li>
````

````diff
diff --git a/src/componentes/pedido/BotaoPedido.tsx b/src/componentes/pedido/BotaoPedido.tsx
index a6108fe..d61dc21 100644
--- a/src/componentes/pedido/BotaoPedido.tsx
+++ b/src/componentes/pedido/BotaoPedido.tsx
@@ -31,7 +31,7 @@ export function BotaoPedido() {
         Pedido
       </span>
       {quantidade > 0 && (
-        <span aria-hidden="true" className="min-w-5 bg-caramelo-acao px-1 text-center font-mono text-[11px] font-semibold leading-5 text-white">
+        <span aria-hidden="true" className="min-w-5 bg-amarelo px-1 text-center font-mono text-[11px] font-semibold leading-5 text-marinho">
           {quantidade}
         </span>
       )}
````

````diff
diff --git a/src/componentes/pedido/EnvioPedido.tsx b/src/componentes/pedido/EnvioPedido.tsx
index 2a4a682..bd3e3cf 100644
--- a/src/componentes/pedido/EnvioPedido.tsx
+++ b/src/componentes/pedido/EnvioPedido.tsx
@@ -104,7 +104,7 @@ export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem
       <div className="mt-6 flex flex-wrap gap-2">
         <button
           type="submit"
-          className="min-h-12 bg-caramelo-acao px-5 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
+          className="min-h-12 border-2 border-marinho bg-amarelo px-5 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo"
         >
           Enviar pelo WhatsApp
         </button>
@@ -124,7 +124,7 @@ export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem
         </button>
       </div>
       {temErros && (
-        <p role="alert" className="mt-3 text-sm text-caramelo-acao">
+        <p role="alert" className="mt-3 text-sm text-erro">
           Confira os campos destacados.
         </p>
       )}
````

````diff
diff --git a/src/componentes/pedido/FormularioLojista.tsx b/src/componentes/pedido/FormularioLojista.tsx
index 0507b6b..b801e9d 100644
--- a/src/componentes/pedido/FormularioLojista.tsx
+++ b/src/componentes/pedido/FormularioLojista.tsx
@@ -6,7 +6,7 @@ type Elemento = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
 
 const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
 const CAMPO =
-  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta placeholder:text-cinza aria-[invalid=true]:border-caramelo-acao';
+  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta placeholder:text-cinza aria-[invalid=true]:border-erro';
 
 /** Exemplos dentro das caixas: somem quando a pessoa digita; o rótulo continua em cima. A UF não tem. */
 const EXEMPLOS_LOJISTA: Partial<Record<CampoLojista, string>> = {
@@ -35,7 +35,7 @@ export function FormularioLojista({ dados, erros, aoMudar }: Props) {
 
   function erro(campo: CampoLojista) {
     return erros[campo] ? (
-      <p id={`lojista-${campo}-erro`} className="mt-1 text-sm text-caramelo-acao">
+      <p id={`lojista-${campo}-erro`} className="mt-1 text-sm text-erro">
         {erros[campo]}
       </p>
     ) : null;
````

````diff
diff --git a/src/componentes/pedido/PaginaPedido.tsx b/src/componentes/pedido/PaginaPedido.tsx
index c94dced..a286fd9 100644
--- a/src/componentes/pedido/PaginaPedido.tsx
+++ b/src/componentes/pedido/PaginaPedido.tsx
@@ -42,7 +42,7 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
   }, [temItens]);
 
   const avisoMemoria = !persistente && (
-    <p className="mt-4 border-l-2 border-caramelo bg-caramelo-claro px-3 py-2 text-sm">
+    <p className="mt-4 border-l-4 border-marinho bg-amarelo-claro px-3 py-2 text-sm">
       O pedido não será salvo se você fechar a página.
     </p>
   );
````

````diff
diff --git a/src/componentes/pedido/SeloNoPedido.tsx b/src/componentes/pedido/SeloNoPedido.tsx
index ddf66f2..dc1e77c 100644
--- a/src/componentes/pedido/SeloNoPedido.tsx
+++ b/src/componentes/pedido/SeloNoPedido.tsx
@@ -8,7 +8,7 @@ export function SeloNoPedido({ produtoId }: { produtoId: string }) {
   const item = itemDoPedido(usePedido(), produtoId);
   if (!item) return null;
   return (
-    <p className="mb-2 inline-block bg-caramelo-claro px-2 py-1 font-mono text-[11px] font-semibold uppercase text-caramelo-acao">
+    <p className="mb-2 inline-block bg-amarelo px-2 py-1 font-mono text-[11px] font-semibold uppercase text-marinho">
       No pedido · {totalDoItem(item)} un.
     </p>
   );
````

````diff
diff --git a/src/componentes/produto/Descricao.tsx b/src/componentes/produto/Descricao.tsx
index c17a62e..accac4e 100644
--- a/src/componentes/produto/Descricao.tsx
+++ b/src/componentes/produto/Descricao.tsx
@@ -30,7 +30,7 @@ export function Descricao({ texto, nivelDoSubtitulo = 2 }: Props) {
         }
         if (bloco.tipo === 'lista') {
           return (
-            <ul key={i} className="mt-3 list-disc space-y-1.5 pl-5 marker:text-caramelo first:mt-0">
+            <ul key={i} className="mt-3 list-disc space-y-1.5 pl-5 marker:text-marinho first:mt-0">
               {bloco.itens.map((item, j) => (
                 <li key={j}>
                   <Trechos trechos={item} />
````

````diff
diff --git a/src/componentes/produto/TabelaMedidas.tsx b/src/componentes/produto/TabelaMedidas.tsx
index 0259bec..566b41c 100644
--- a/src/componentes/produto/TabelaMedidas.tsx
+++ b/src/componentes/produto/TabelaMedidas.tsx
@@ -39,7 +39,7 @@ export function TabelaMedidas({ medidas, refDestacada }: Props) {
               <tr
                 key={linha.id}
                 aria-current={destacada ? 'true' : undefined}
-                className={`border-b border-borda ${destacada ? 'bg-caramelo-claro font-semibold' : ''}`}
+                className={`border-b border-borda ${destacada ? 'bg-amarelo-claro font-semibold' : ''}`}
               >
                 <th scope="row" className={`${CELULA} font-semibold text-marinho`}>
                   {linha.rotulo}
````

````diff
diff --git a/src/componentes/vitrine/CartaoProduto.tsx b/src/componentes/vitrine/CartaoProduto.tsx
index 81b97da..06b0da9 100644
--- a/src/componentes/vitrine/CartaoProduto.tsx
+++ b/src/componentes/vitrine/CartaoProduto.tsx
@@ -20,7 +20,7 @@ function Seta({ href, rotulo }: SetaDoCartao) {
     <Link
       href={href}
       aria-label={rotulo}
-      className="absolute -right-6 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-marinho text-papel shadow-lg ring-2 ring-papel hover:bg-caramelo-acao sm:-right-[38px]"
+      className="absolute -right-6 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-marinho text-papel shadow-lg ring-2 ring-papel hover:bg-amarelo hover:text-marinho sm:-right-[38px]"
     >
       <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
         <path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="square" />
````

````diff
diff --git a/src/componentes/vitrine/anatomia.tsx b/src/componentes/vitrine/anatomia.tsx
index 583f300..867b643 100644
--- a/src/componentes/vitrine/anatomia.tsx
+++ b/src/componentes/vitrine/anatomia.tsx
@@ -6,14 +6,14 @@ export function letraPonto(i: number): string {
 
 type PropsMarcador = { indice: number; tamanho?: 'grande' | 'pequeno'; ativo?: boolean };
 
-/** Círculo caramelo com a letra do ponto (spec §7.3). O grande pulsa uma vez ao aparecer. */
+/** Círculo amarelo, com a borda e a letra do ponto em azul (spec §7.3 e §4.1 da 7c). O grande pulsa uma vez ao aparecer. */
 export function Marcador({ indice, tamanho = 'grande', ativo = false }: PropsMarcador) {
   const medida = tamanho === 'grande' ? 'size-7 text-xs animate-pulso' : 'size-5 text-[10px]';
   return (
     <span
       aria-hidden="true"
-      className={`grid shrink-0 place-items-center rounded-full bg-caramelo-acao font-mono font-bold text-white ${medida} ${
-        ativo ? 'ring-4 ring-caramelo/40' : ''
+      className={`grid shrink-0 place-items-center rounded-full border-2 border-marinho bg-amarelo font-mono font-bold text-marinho ${medida} ${
+        ativo ? 'ring-4 ring-marinho/30' : ''
       }`}
     >
       {letraPonto(indice)}
@@ -29,7 +29,7 @@ export function LegendaPontos({ pontos, ativo = null }: { pontos: Ponto[]; ativo
         <li
           key={i}
           aria-current={ativo === i ? 'true' : undefined}
-          className={`flex items-center gap-2 px-1 py-0.5 ${ativo === i ? 'bg-caramelo-claro' : ''}`}
+          className={`flex items-center gap-2 px-1 py-0.5 ${ativo === i ? 'bg-amarelo-claro' : ''}`}
         >
           <Marcador indice={i} tamanho="pequeno" />
           {ponto.texto}
````

As cores do PDF (o desenho novo vem nas Tasks 2 a 5):

````diff
diff --git a/scripts/pdf/capas.tsx b/scripts/pdf/capas.tsx
index 7b3380f..2dd493a 100644
--- a/scripts/pdf/capas.tsx
+++ b/scripts/pdf/capas.tsx
@@ -33,7 +33,7 @@ export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosP
           <View style={e.quadradinho} />
           <Text style={e.metaClaro}>Catálogo de atacado</Text>
         </View>
-        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.carameloLuz} estilo={{ fontSize: 76, marginTop: mm(5) }} />
+        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 76, marginTop: mm(5) }} />
       </View>
       <View style={{ flexDirection: 'row', gap: mm(4) }}>
         {doc.fotosCapa.map((foto, i) => (
@@ -63,7 +63,7 @@ export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf,
           <View style={e.quadradinho} />
           <Text style={e.meta}>{secao.rotulo}</Text>
         </View>
-        <TituloDestacado texto={secao.nome} cor={C.marinho} corDestaque={C.caramelo} estilo={{ fontSize: 64, marginTop: mm(4) }} />
+        <TituloDestacado texto={secao.nome} cor={C.marinho} corDestaque={C.marinho} estilo={{ fontSize: 64, marginTop: mm(4) }} />
         <Text style={{ fontSize: 10.5, lineHeight: 1.45, marginTop: mm(5), maxWidth: mm(130) }}>{secao.abertura}</Text>
       </View>
       <RodapePagina texto={doc.rodape} numero={pagina.numero} />
@@ -96,11 +96,11 @@ export function Contracapa({ doc }: { doc: DocumentoPdf }) {
         <Text style={e.metaClaro}>Como pedir</Text>
       </View>
       <View style={{ flex: 1, justifyContent: 'center' }}>
-        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.carameloLuz} estilo={{ fontSize: 60 }} />
+        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 60 }} />
         <View style={{ marginTop: mm(9), gap: mm(3) }}>
           {PASSOS_PDF.map((passo, i) => (
             <View key={passo} style={{ flexDirection: 'row' }}>
-              <Text style={{ fontFamily: FONTE_MONO, fontSize: 9, color: C.carameloLuz, width: mm(8) }}>{String(i + 1).padStart(2, '0')}</Text>
+              <Text style={{ fontFamily: FONTE_MONO, fontSize: 9, color: C.amarelo, width: mm(8) }}>{String(i + 1).padStart(2, '0')}</Text>
               <Text style={{ flex: 1, fontSize: 10.5, color: C.papel }}>{passo}</Text>
             </View>
           ))}
````

````diff
diff --git a/scripts/pdf/estilos.ts b/scripts/pdf/estilos.ts
index 8a834b2..6cd97f2 100644
--- a/scripts/pdf/estilos.ts
+++ b/scripts/pdf/estilos.ts
@@ -30,7 +30,7 @@ export const e = StyleSheet.create({
   },
   meta: { fontFamily: FONTE_MONO, fontSize: 7, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
   metaClaro: { fontFamily: FONTE_MONO, fontSize: 7.5, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.75)' },
-  quadradinho: { width: mm(2.4), height: mm(2.4), backgroundColor: C.caramelo, marginRight: mm(2) },
+  quadradinho: { width: mm(2.4), height: mm(2.4), backgroundColor: C.amarelo, marginRight: mm(2) },
 
   etiqueta: { alignSelf: 'flex-start', backgroundColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(1.8) },
   etiquetaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: 7, color: C.branco, letterSpacing: 0.4 },
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/app/cores.test.ts src/lib/pdf/tokens.test.ts src/componentes/inicio/Abertura.test.tsx scripts/pdf/fotos-pdf.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  4 passed (4)` e `Tests  12 passed (12)`; `tsc` sem saída; suíte com `Test Files  151 passed (151)` e `Tests  1393 passed (1393)`.

- [ ] **Passo 5: o contraste nas telas de verdade (e2e com o axe)**

```bash
npm run build:teste
npx playwright test --workers=4
```

Esperado: `129 passed` e `39 skipped`. O axe das páginas do site, do pedido (com os erros do formulário à vista) e das telas do painel confere o contraste de cada texto. Se ele acusar algum, a cor está no papel errado: amarelo só como fundo com letra marinho, ou como letra sobre o marinho.

- [ ] **Passo 6: commit**

```bash
git add src scripts
git commit -m "feat: as cores da Pacce no site, no painel e no PDF (o amarelo do logo, o amarelo-claro e o vermelho de erro no lugar do caramelo; o azul-marinho continua)"
```

---

### Task 2: o PDF com um produto por página, letra para a tela do celular e a faixa azul

Cada produto ganha uma página A4 só dele (spec §4.2). No alto, a faixa azul vai de ponta a ponta com a linha, a categoria e o número da página. Depois vêm a etiqueta amarela da REF, o nome (30 pt; 25 pt acima de 48 caracteres) e o resumo (16 pt). A foto fica à esquerda: 100 mm, ou 118 mm quando não há nada embaixo, ou 90 mm com mais de 5 linhas por bloco de tabela. À direita ficam a ficha (o rótulo de 11 pt em cima e o valor de 16 pt embaixo) e as cores (amostras de 5,5 mm em duas colunas, e as Sortidas por último com uma amostra listrada). Embaixo vêm os eixos de texto em caixinhas, a tabela (até 5 linhas num bloco, depois em 2 blocos lado a lado, com a REF em azul; até 60 valores) e a nota dos indisponíveis (até 160 caracteres, 2 linhas).

A margem passa para o padding da página, que também reserva o lugar da faixa e do rodapé. A faixa, o rodapé e a grade do fundo são `fixed`, e o número da página vem do `render` do react-pdf. Assim, o produto que não cabe continua na página seguinte, abaixo da faixa repetida, sem partir uma linha da tabela (`wrap={false}`). O número de cada página depois dele continua certo, e o build avisa. O `src/lib/pdf/paginacao.ts` (a meia página) fica até a Task 6, porque o painel ainda o usa. Nesta tarefa, os produtos com variantes ainda saem só com a foto de capa: as fotos das variantes vêm na Task 3.

**Arquivos:**
- Modificar: `src/lib/pdf/produto.ts`, `src/lib/pdf/documento.ts`, `scripts/pdf/gerar.ts`, `scripts/pdf/renderizar.tsx`, `scripts/pdf/estilos.ts`, `scripts/pdf/moldura.tsx`, `scripts/pdf/produtos.tsx`, `scripts/pdf/capas.tsx` (só a abertura, que passa o rodapé à `Folha`), `src/lib/painel/limites-pdf.ts` (só o nome da constante)
- Testes que mudam: `src/lib/pdf/produto.test.ts`, `src/lib/pdf/documento.test.ts`, `scripts/pdf/gerar.test.ts`, e o ajudante de teste `scripts/pdf/ler-pdf.ts`, que passa a dar o tamanho da letra de cada pedaço de texto

**Interfaces:**
- Produz, em `src/lib/pdf/produto.ts`: `LINHAS_DE_UM_BLOCO = 5`, `LIMITE_VALORES_PDF = 60` (no lugar de `LIMITE_VALORES_PAGINA_INTEIRA`) e `LIMITE_NOTA_INDISPONIVEIS = 160`. O `ProdutoPdf` perde `paginaInteira`, traz a ficha inteira e `fotos: { arquivo; alt }[]` só com a capa. A assinatura continua `produtoPdf(produto, c)`.
- Em `src/lib/pdf/documento.ts`, `PaginaPdf` tem `{ tipo: 'produto'; numero: number; linha: string; produto: ProdutoPdf }` no lugar de `'produtos'`. A categoria da faixa é `produto.categoria`.
- Em `scripts/pdf/estilos.ts`: `PAGINA.margem = mm(12)`, `FAIXA = mm(14)`, `RODAPE = mm(10)`, `LARGURA_UTIL`, `VAO = mm(6)`, `FOTO = { normal: mm(100), semTabela: mm(118), comTabelaLonga: mm(90) }` e `T = { nome: 30, nomeLongo: 25, resumo: 16, dado: 15, rotulo: 11, faixa: 12, rodape: 10 }`.
- Em `scripts/pdf/moldura.tsx`: `Folha({ escura?, faixa?: string, rodape?: { texto: string; numerada: boolean }, children })`, e continuam `Etiqueta` e `TituloDestacado`. Saem `CabecalhoPagina` e o `RodapePagina` exportado.
- Em `scripts/pdf/produtos.tsx`, `PaginaProduto` substitui `PaginaProdutos`.
- Em `scripts/pdf/ler-pdf.ts`, `PdfLido.textos: TextoPdf[][]`, com `TextoPdf = { texto: string; tamanho: number }`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/pdf/produto.test.ts b/src/lib/pdf/produto.test.ts
index 4fa99f2..5f2c629 100644
--- a/src/lib/pdf/produto.test.ts
+++ b/src/lib/pdf/produto.test.ts
@@ -22,7 +22,7 @@ function gradeComTamanhos(n: number, comRef = true): Grade {
   };
 }
 
-describe('produtoPdf', () => {
+describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
   it('sem grade: REF geral, categoria, resumo, ficha e só a capa', () => {
     const cinto = produtoPdf(c.produtos[0], c);
     expect(cinto).toEqual({
@@ -33,7 +33,6 @@ describe('produtoPdf', () => {
       resumo: 'Coleira de teste.',
       ficha: c.produtos[0].ficha,
       fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' }],
-      paginaInteira: false,
       grade: { medidas: null, valores: null, secundario: null, indisponiveis: null },
     });
   });
@@ -73,10 +72,12 @@ describe('produtoPdf', () => {
     expect(coleira.grade.indisponiveis).toBe('Não disponível: Nº 02 Azul');
   });
 
-  it('meia página: até 14 valores em 2 blocos de até 7 linhas', () => {
-    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(13) }), c);
-    expect(p.paginaInteira).toBe(false);
-    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([7, 6]);
+  it('até 5 valores a tabela fica num bloco; acima disso, em 2 blocos lado a lado', () => {
+    const blocos = (n: number) => produtoPdf(produtoExemplo({ grade: gradeComTamanhos(n) }), c).grade.medidas?.blocos.map((b) => b.length);
+    expect(blocos(5)).toEqual([5]);
+    expect(blocos(6)).toEqual([3, 3]);
+    expect(blocos(13)).toEqual([7, 6]);
+    expect(blocos(60)).toEqual([30, 30]);
   });
 
   it('eixo principal sem medida nem ref: só a lista de valores', () => {
@@ -98,29 +99,30 @@ describe('produtoPdf', () => {
     });
   });
 
-  it('a nota dos indisponíveis segue a ordem da grade e vira o convite ao catálogo quando não cabe numa linha', () => {
+  it('a nota dos indisponíveis segue a ordem da grade e vira o convite ao catálogo quando passa de 2 linhas (160 caracteres)', () => {
     const grade = gradeTamanhoCor();
     grade.indisponiveis = ['n-04|preto', 'n-02|azul'];
     expect(produtoPdf(produtoExemplo({ grade }), c).grade.indisponiveis).toBe('Não disponível: Nº 02 Azul, Nº 04 Preto');
 
-    const muitas = gradeComTamanhos(12, false);
-    muitas.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] };
-    muitas.indisponiveis = muitas.principal!.valores.map((v) => `${v.id}|azul`);
-    expect(produtoPdf(produtoExemplo({ grade: muitas }), c).grade.indisponiveis).toBe(NOTA_CONSULTE_COMBINACOES);
+    const semAzul = (n: number) => {
+      const g = gradeComTamanhos(n, false);
+      g.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] };
+      g.indisponiveis = g.principal!.valores.map((v) => `${v.id}|azul`);
+      return produtoPdf(produtoExemplo({ grade: g }), c).grade.indisponiveis;
+    };
+    expect(semAzul(12)).toHaveLength(158); // "Não disponível: Nº 01 Azul, ..., Nº 12 Azul"
+    expect(semAzul(13)).toBe(NOTA_CONSULTE_COMBINACOES);
   });
 
-  it('página inteira: ficha completa, até 2 fotos e a tabela em 2 blocos', () => {
+  it('a ficha vem inteira e a foto é só a de capa', () => {
     const fotos = ['a', 'b', 'c'].map((x) => ({ arquivo: `coleira-teste-${x.repeat(8)}.jpg`, alt: `Foto ${x}`, pontos: [] }));
     const ficha = Array.from({ length: 9 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'x' }));
-    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(20), ficha, fotos }), c);
-    expect(p.paginaInteira).toBe(true);
+    const p = produtoPdf(produtoExemplo({ ficha, fotos }), c);
     expect(p.ficha).toHaveLength(9);
-    expect(p.fotos.map((f) => f.alt)).toEqual(['Foto a', 'Foto b']);
-    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([10, 10]);
-    expect(p.grade.medidas?.restantes).toBe(0);
+    expect(p.fotos).toEqual([{ arquivo: 'coleira-teste-aaaaaaaa.jpg', alt: 'Foto a' }]);
   });
 
-  it('página inteira com mais de 60 valores: mostra 60 e conta o resto', () => {
+  it('mais de 60 valores: mostra os 60 primeiros em 2 blocos e conta o resto', () => {
     const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(64) }), c);
     expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([30, 30]);
     expect(p.grade.medidas?.restantes).toBe(4);
````

````diff
diff --git a/src/lib/pdf/documento.test.ts b/src/lib/pdf/documento.test.ts
index 58dcc56..58cfec9 100644
--- a/src/lib/pdf/documento.test.ts
+++ b/src/lib/pdf/documento.test.ts
@@ -11,13 +11,11 @@ function documento(alvo: 'completo' | string, c = conteudoExemplo()): DocumentoP
   return montarDocumento(c, arquivo, { geradoEm: GERADO_EM, env: ENV });
 }
 
-/** Resume as páginas: "capa", "abertura pet", "cinto-teste+_", "[produto]" e "contracapa". */
+/** Resume as páginas: "capa", "abertura pet", o id do produto de cada página e "contracapa". */
 function resumo(paginas: PaginaPdf[]): string[] {
   return paginas.map((p) => {
     if (p.tipo === 'abertura') return `abertura ${p.secao.linhaId}`;
-    if (p.tipo !== 'produtos') return p.tipo;
-    const { conteudo } = p;
-    return conteudo.tipo === 'inteira' ? `[${conteudo.produto.id}]` : `${conteudo.cima.id}+${conteudo.baixo?.id ?? '_'}`;
+    return p.tipo === 'produto' ? p.produto.id : p.tipo;
   });
 }
 
@@ -38,17 +36,9 @@ describe('arquivosDePdf', () => {
 });
 
 describe('montarDocumento', () => {
-  it('completo: capa, cada linha com abertura e produtos, e contracapa, numeradas', () => {
+  it('completo: capa, cada linha com abertura e um produto por página, e contracapa, numeradas', () => {
     const doc = documento('completo');
-    expect(resumo(doc.paginas)).toEqual([
-      'capa',
-      'abertura profissional',
-      'cinto-teste+_', // a bainha é de outra categoria: começa noutra página
-      'bainha-teste+_',
-      'abertura pet',
-      'coleira-teste+_',
-      'contracapa',
-    ]);
+    expect(resumo(doc.paginas)).toEqual(['capa', 'abertura profissional', 'cinto-teste', 'bainha-teste', 'abertura pet', 'coleira-teste', 'contracapa']);
     expect(doc.paginas.map((p) => p.numero)).toEqual([1, 2, 3, 4, 5, 6, 7]);
   });
 
@@ -67,7 +57,7 @@ describe('montarDocumento', () => {
     });
   });
 
-  it('abertura e cabeçalho das páginas de produtos', () => {
+  it('abertura e a linha e a categoria da faixa das páginas de produto', () => {
     const [, abertura, paginaCinto] = documento('completo').paginas;
     expect(abertura).toEqual({
       tipo: 'abertura',
@@ -80,7 +70,7 @@ describe('montarDocumento', () => {
         foto: { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' },
       },
     });
-    expect(paginaCinto).toMatchObject({ tipo: 'produtos', linha: 'Linha Profissional', categoria: 'Cintos para Carpinteiro' });
+    expect(paginaCinto).toMatchObject({ tipo: 'produto', numero: 3, linha: 'Linha Profissional', produto: { id: 'cinto-teste', categoria: 'Cintos para Carpinteiro' } });
   });
 
   it('capa do completo: o destaque, o primeiro de cada linha e depois os seguintes, sem repetir', () => {
@@ -101,7 +91,7 @@ describe('montarDocumento', () => {
       produtoExemplo({ id: 'coleira-d', ordem: 40 }),
     );
     const doc = documento('pet', c);
-    expect(resumo(doc.paginas)).toEqual(['capa', 'abertura pet', 'coleira-teste+coleira-b', 'coleira-c+coleira-d', 'contracapa']);
+    expect(resumo(doc.paginas)).toEqual(['capa', 'abertura pet', 'coleira-teste', 'coleira-b', 'coleira-c', 'coleira-d', 'contracapa']);
     expect(doc.subtitulo).toBe('Linha Pet');
     expect(doc.rotuloProdutos).toBe('4 produtos');
     expect(doc.fotosCapa).toHaveLength(3);
@@ -146,7 +136,7 @@ describe('montarDocumento', () => {
     const c = conteudoExemplo();
     c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
     const doc = documento('pet', c);
-    expect(resumo(doc.paginas)).not.toContain('coleira-inativa+_');
+    expect(resumo(doc.paginas)).not.toContain('coleira-inativa');
     expect(doc.rotuloProdutos).toBe('1 produto');
   });
 
````

````diff
diff --git a/scripts/pdf/ler-pdf.ts b/scripts/pdf/ler-pdf.ts
index 7a50833..9e7a64a 100644
--- a/scripts/pdf/ler-pdf.ts
+++ b/scripts/pdf/ler-pdf.ts
@@ -1,10 +1,12 @@
 import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
 
-export type PdfLido = { paginas: string[]; titulo: string; idioma: string | null };
+/** Um pedaço de texto da página e o tamanho da letra, em pontos: no celular, cada ponto vira uns 0,63 px. */
+export type TextoPdf = { texto: string; tamanho: number };
+export type PdfLido = { paginas: string[]; textos: TextoPdf[][]; titulo: string; idioma: string | null };
 
 /**
  * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
- * normalizados, mais o título e o idioma dos metadados.
+ * normalizados; os pedaços de texto com o tamanho da letra; e o título e o idioma dos metadados.
  */
 export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
   // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
@@ -12,15 +14,21 @@ export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
   try {
     const pdf = await tarefa.promise;
     const paginas: string[] = [];
+    const textos: TextoPdf[][] = [];
     for (let n = 1; n <= pdf.numPages; n += 1) {
       const pagina = await pdf.getPage(n);
       const { items } = await pagina.getTextContent();
       const texto = items.map((item) => ('str' in item ? item.str : '')).join(' ');
       paginas.push(texto.replace(/\s+/g, ' ').trim());
+      textos.push(
+        items.flatMap((item) =>
+          'str' in item && item.str.trim() ? [{ texto: item.str, tamanho: Math.round(Math.hypot(item.transform[0], item.transform[1]) * 10) / 10 }] : [],
+        ),
+      );
     }
     const { info } = await pdf.getMetadata();
     const { Title, Language } = info as { Title?: string; Language?: string };
-    return { paginas, titulo: Title ?? '', idioma: Language ?? null };
+    return { paginas, textos, titulo: Title ?? '', idioma: Language ?? null };
   } finally {
     await tarefa.destroy();
   }
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 5ec5b97..ac14ced 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -8,7 +8,7 @@ import { conteudoExemplo, produtoExemplo } from '../../src/lib/conteudo/exemplo'
 import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
 import { prepararRecursosPdf, type RecursosPdf } from './fotos-pdf';
 import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './gerar';
-import { lerPdf } from './ler-pdf';
+import { lerPdf, type TextoPdf } from './ler-pdf';
 
 /** Os 16 produtos do protótipo, como foram importados: uma cópia fixa. O `content/` de hoje muda pelo painel e não serve de gabarito. */
 const CONTEUDO_INICIAL = path.resolve('scripts/fixtures/conteudo-inicial');
@@ -31,31 +31,21 @@ async function recursosDeTeste(c: Conteudo, dir: string): Promise<RecursosPdf> {
   return prepararRecursosPdf(fotos, logo, path.join(dir, 'cache'));
 }
 
-/** A Linha Pet com duas coleiras no limite da meia página (nome longo, resumo de 180 caracteres, 6 itens de ficha, 14 valores, 8 cores). */
-function conteudoComDuasColeirasPesadas(medida: string): Conteudo {
+/** O exemplo com um cinto de 40 tamanhos logo depois do cinto de teste: a tabela não cabe na página dele. */
+function conteudoComCintoLongo(): Conteudo {
   const c = conteudoExemplo();
-  const cores = ['amarelo', 'verde-musgo', 'vermelho', 'lilas', 'rosa', 'verde'];
-  c.cores.push(...cores.map((id, i) => ({ id, nome: `Cor ${id}`, hex: `#${String(i + 1).repeat(6)}` })));
-  const pesado = (id: string, ordem: number) =>
+  const valores = Array.from({ length: 40 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida: `${30 + i} cm`, ref: String(2000 + i) }));
+  c.produtos.push(
     produtoExemplo({
-      id,
-      ordem,
-      nome: 'Coleira Dupla de Polipropileno Reforçada com Fivela de Metal e Argola Soldada Extra',
-      resumo: 'Coleira resistente e durável, com camada dupla de polipropileno, fivela de metal e argola soldada, leve, confortável e fácil de limpar com um pano úmido, em 14 tamanhos e 8 cores.',
-      ficha: Array.from({ length: 6 }, (_, i) => ({ rotulo: `Característica ${i + 1}`, valor: 'Valor longo que ocupa quase a linha inteira da ficha técnica' })),
-      fotos: [{ arquivo: `${id}-em-pe-00000000.jpg`, alt: 'Foto em pé', pontos: [] }],
-      grade: {
-        principal: {
-          nome: 'Tamanho',
-          tipo: 'texto',
-          valores: Array.from({ length: 14 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida, ref: String(1590 + i) })),
-        },
-        secundario: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }, ...cores.map((idCor) => ({ id: idCor }))] },
-        indisponiveis: ['n-1|lilas', 'n-2|rosa', 'n-3|verde'],
-      },
-    });
-  c.produtos[2] = pesado('coleira-a', 10);
-  c.produtos.push(pesado('coleira-b', 20));
+      id: 'cinto-longo',
+      nome: 'Cinto Longo',
+      linha: 'profissional',
+      categoria: 'cintos-carpinteiro',
+      ordem: 20,
+      ref: null,
+      grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] },
+    }),
+  );
   return c;
 }
 
@@ -68,6 +58,9 @@ async function gerarDeTeste(c: Conteudo) {
   return { destinoDir, gerados, ler };
 }
 
+const tamanhoDe = (textos: TextoPdf[], trecho: string) => textos.find((t) => t.texto.includes(trecho))?.tamanho;
+const menorLetra = (textos: TextoPdf[]) => Math.min(...textos.map((t) => t.tamanho));
+
 describe('gerarPdfs com o conteúdo de exemplo', () => {
   it('gera o completo e um por linha, com as páginas, os textos e os metadados esperados', async () => {
     const { destinoDir, gerados, ler } = await gerarDeTeste(conteudoExemplo());
@@ -79,7 +72,7 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(fs.readdirSync(destinoDir).sort()).toEqual(['catalogo-completo.pdf', 'linha-pet.pdf', 'linha-profissional.pdf']);
 
     const completo = await ler('catalogo-completo.pdf');
-    expect(completo.paginas).toHaveLength(7); // nada transbordou para uma página a mais
+    expect(completo.paginas).toHaveLength(7); // nada continuou numa página a mais
     expect(completo.titulo).toBe('Pacce Coleiras · Catálogo completo · Edição 2026');
     expect(completo.idioma).toBe('pt-BR');
     const [capa, abertura, cinto, bainha, , coleira, contracapa] = completo.paginas;
@@ -87,12 +80,14 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(capa).toContain('FEITO PARA O TRABALHO.');
     expect(capa).toContain('COMPLETO · PROFISSIONAL + PET 3 PRODUTOS');
     expect(abertura).toContain('SEÇÃO 01 — 2 PRODUTOS LINHA PROFISSIONAL Abertura profissional.');
-    expect(cinto).toMatch(/^LINHA PROFISSIONAL CINTOS PARA CARPINTEIRO REF\. 1727 CINTO TESTE/);
-    expect(cinto).toContain(`${RODAPE} 03`);
-    expect(bainha).toMatch(/^LINHA PROFISSIONAL BAINHAS PARA FACÃO REF\. 23 BAINHA TESTE/);
-    expect(coleira).toContain('REFS. 1593 · 1594 · 1595 COLEIRA TESTE');
-    expect(coleira).toContain('COR Preto · Azul · ou sortidas TAMANHO REF. MEDIDA');
-    expect(coleira).toContain('TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
+    expect(abertura).toContain(`${RODAPE} 02`);
+    // A faixa azul: a linha, a categoria e o número da página; o rodapé, sem o número.
+    expect(cinto).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 03 REF\. 1727 CINTO TESTE/);
+    expect(cinto).toContain(RODAPE);
+    expect(bainha).toMatch(/^LINHA PROFISSIONAL · BAINHAS PARA FACÃO 04 REF\. 23 BAINHA TESTE/);
+    expect(coleira).toMatch(/^LINHA PET · COLEIRAS 06 REFS\. 1593 · 1594 · 1595 COLEIRA TESTE/);
+    expect(coleira).toContain('FICHA TÉCNICA MATERIAL Couro DESTORCEDOR Sim COR Natural');
+    expect(coleira).toContain('COR Preto Azul Sortidas TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
     expect(coleira).toContain('Não disponível: Nº 02 Azul');
     expect(contracapa).toContain('COMO FAZER SEU PEDIDO');
     expect(contracapa).toContain('CATÁLOGO ONLINE catalogo-3yn.pages.dev WHATSAPP (49) 3555-2636 ENDEREÇO Rua Fortunato Melotto');
@@ -111,6 +106,17 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(pet.paginas[3]).toContain('catalogo-3yn.pages.dev/linha/pet');
   });
 
+  it('a página do produto se lê no celular: o nome com 30 pt, os dados com 15 a 16 pt e nada menor que 10 pt', async () => {
+    const { ler } = await gerarDeTeste(conteudoExemplo());
+    const coleira = (await ler('linha-pet.pdf')).textos[2];
+    expect(tamanhoDe(coleira, 'COLEIRA TESTE')).toBe(30);
+    expect(tamanhoDe(coleira, 'Coleira de teste.')).toBe(16); // o resumo
+    expect(tamanhoDe(coleira, 'Couro')).toBe(16); // um valor da ficha
+    expect(tamanhoDe(coleira, 'Nº 02')).toBe(15); // a tabela de tamanhos
+    expect(tamanhoDe(coleira, '1593')).toBe(15);
+    expect(menorLetra(coleira)).toBe(10); // o rodapé
+  });
+
   it('a data dos arquivos é a do build, a mesma impressa no rodapé', async () => {
     const { destinoDir } = await gerarDeTeste(conteudoExemplo());
     expect(fs.statSync(path.join(destinoDir, 'linha-pet.pdf')).mtime.toISOString()).toBe(GERADO_EM.toISOString());
@@ -128,88 +134,70 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(fs.readdirSync(destinoDir).sort()).toEqual(['catalogo-completo.pdf', 'linha-profissional.pdf']);
   });
 
-  it('meia página no pior caso cabe na metade, nas duas metades, mesmo com foto em pé', async () => {
-    const c = conteudoComDuasColeirasPesadas('2,5 × 47 cm');
+  it('um eixo de texto sem tabela (como "Modelo") aparece em caixinhas, mesmo sendo o eixo secundário', async () => {
+    const c = conteudoExemplo();
+    const coleira = c.produtos[2];
+    const modelo = { nome: 'Modelo', tipo: 'texto' as const, valores: [{ id: 'simples', rotulo: 'Simples' }, { id: 'duplo', rotulo: 'Duplo' }] };
+    c.produtos[2] = { ...coleira, grade: { ...coleira.grade, secundario: modelo, indisponiveis: [] } };
     const { ler } = await gerarDeTeste(c);
-    const pet = await ler('linha-pet.pdf');
-    expect(pet.paginas).toHaveLength(4); // capa, abertura, as duas coleiras na mesma página, contracapa
-    expect(pet.paginas[2].match(/COLEIRA DUPLA DE POLIPROPILENO REFORÇADA/g)).toHaveLength(2);
-    expect(pet.paginas[2].match(/Não disponível: Nº 01 Cor lilas, Nº 02 Cor rosa, Nº 03 Cor verde/g)).toHaveLength(2);
-    expect(pet.paginas[2]).toContain(`${RODAPE} 03`);
+    expect((await ler('linha-pet.pdf')).paginas[2]).toContain('MODELO Simples Duplo TAMANHO REF. MEDIDA');
   });
 
   it('o build conta as páginas do arquivo gerado e não avisa quando são as do documento', async () => {
-    const { gerados } = await gerarDeTeste(conteudoComDuasColeirasPesadas('2,5 × 47 cm'));
+    const { gerados } = await gerarDeTeste(conteudoExemplo());
     for (const pdf of gerados) {
       expect(pdf.paginasNoArquivo, pdf.arquivo).toBe(pdf.paginas);
       expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();
     }
   });
 
-  it('conteúdo que transborda a meia página gera uma página a mais, e o build avisa em vez de seguir em silêncio', async () => {
-    // Medida de 22 caracteres: a coluna "Medida" quebra de linha e empurra o rodapé para uma página só dele.
-    const { gerados, ler } = await gerarDeTeste(conteudoComDuasColeirasPesadas('2,5 cm largura × 47 cm'));
-    const pet = gerados.find((p) => p.arquivo === 'linha-pet.pdf')!;
-    const lido = await ler('linha-pet.pdf');
-    expect(pet.paginas).toBe(4);
-    expect(lido.paginas.length).toBeGreaterThan(4); // a prova de que transbordou
-    expect(pet.paginasNoArquivo).toBe(lido.paginas.length);
-    expect(avisoDePaginas(pet)).toBe(`Aviso: linha-pet.pdf tem ${pet.paginasNoArquivo} páginas, mas o catálogo previa 4. Algum produto não coube na metade da página (nome, medida ou ficha longos): a numeração e o rodapé saem errados.`);
-  });
-
-  it('página inteira: fotos empilhadas, ficha completa e tabela em 2 blocos, sem transbordar', async () => {
-    const c = conteudoExemplo();
-    const valores = Array.from({ length: 20 }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida: `${30 + i} cm` }));
-    c.produtos.push(
-      produtoExemplo({
-        id: 'coleira-grande',
-        nome: 'Coleira Grande',
-        ordem: 20,
-        ficha: Array.from({ length: 8 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: `Valor ${i + 1}` })),
-        fotos: [
-          { arquivo: 'coleira-grande-aaaaaaaa.jpg', alt: 'Frente', pontos: [] },
-          { arquivo: 'coleira-grande-bbbbbbbb.jpg', alt: 'Verso', pontos: [] },
-        ],
-        grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] },
-      }),
+  it('o produto que não cabe continua na página seguinte, com a faixa repetida e a numeração certa, e o build avisa', async () => {
+    const { gerados, ler } = await gerarDeTeste(conteudoComCintoLongo());
+    const completo = gerados.find((p) => p.arquivo === 'catalogo-completo.pdf')!;
+    expect([completo.paginas, completo.paginasNoArquivo]).toEqual([8, 9]);
+    const { paginas } = await ler('catalogo-completo.pdf');
+    expect(paginas[3]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 04 REFS\. 2000–2039 CINTO LONGO/);
+    // A tabela continua na página seguinte, abaixo da faixa repetida e sem partir uma linha ao meio.
+    expect(paginas[4]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 05 Nº \d\d 20\d\d \d\d cm /);
+    expect(paginas[4]).toContain('Nº 40 2039 69 cm');
+    expect(paginas[4]).toContain(RODAPE);
+    // As páginas depois dele têm o número de verdade.
+    expect(paginas[5]).toMatch(/^LINHA PROFISSIONAL · BAINHAS PARA FACÃO 06 /);
+    expect(paginas[6]).toContain(`LINHA PET Abertura pet. ${RODAPE} 07`);
+    expect(avisoDePaginas(completo)).toBe(
+      'Aviso: catalogo-completo.pdf tem 9 páginas, mas o catálogo previa 8. Algum produto não coube na página dele (nome, ficha ou tabela longos) e continuou na seguinte.',
     );
-    const { ler } = await gerarDeTeste(c);
-    const pet = await ler('linha-pet.pdf');
-    expect(pet.paginas).toHaveLength(5); // capa, abertura, coleira-teste (só em cima), coleira grande, contracapa
-    const inteira = pet.paginas[3];
-    expect(inteira).toMatch(/^LINHA PET COLEIRAS REF\. 1000 COLEIRA GRANDE/);
-    expect(inteira).toContain('ITEM 8 Valor 8');
-    expect(inteira).toContain('Nº 01 30 cm');
-    expect(inteira).toContain('Nº 20 49 cm');
-    expect(inteira).toContain(`${RODAPE} 04`);
   });
 });
 
 describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
-  it('os 12 produtos da cópia fixa (16 iniciais, com os cintos mesclados): 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
+  it('os 12 produtos da cópia fixa: 3 PDFs com um produto por página, nada continuando e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
     const c = obterConteudo(CONTEUDO_INICIAL);
     const dir = criarDiretorioTemporario('pdfs-reais-');
     const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-completo-clara.svg'), path.join(dir, 'cache'));
     const destinoDir = path.join(dir, 'pdf');
     const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
     expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
-      ['catalogo-completo.pdf', 10],
-      ['linha-profissional.pdf', 6],
-      ['linha-pet.pdf', 6],
+      ['catalogo-completo.pdf', 16],
+      ['linha-profissional.pdf', 9],
+      ['linha-pet.pdf', 9],
     ]);
     expect(gerados[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
     for (const pdf of gerados) expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();
 
     const completo = await lerPdf(fs.readFileSync(path.join(destinoDir, 'catalogo-completo.pdf')));
-    expect(completo.paginas).toHaveLength(10);
+    expect(completo.paginas).toHaveLength(16);
     const texto = completo.paginas.join(' ');
     for (const produto of c.produtos) expect(texto, produto.id).toContain(produto.nome.toUpperCase());
     expect(texto).toContain('REFS. 1593–1782');
     expect(texto).toContain('Nº 14 1782 4 × 81 cm');
-    // O cinto mesclado sai com a tabela Cinta / Ref. (spec da 7b, §3.1); as fotos das variantes entram com o PDF novo (7c).
     expect(texto).toContain('REFS. 1727 · 1690 CINTO PARA CARPINTEIRO EM COURO CROMO');
     expect(texto).toContain('CINTA REF. Polipropileno 1727 Couro 1690');
-    expect(texto).toContain('COR Preto · Amarelo · Verde-musgo · Azul · Vermelho · Lilás · Rosa · Verde · ou sortidas');
+    expect(texto).toContain('COR Preto Amarelo Verde-musgo Azul Vermelho Lilás Rosa Verde Sortidas');
+    // Toda página de produto (as que começam pela faixa) se lê no celular.
+    completo.paginas.forEach((pagina, i) => {
+      if (pagina.startsWith('LINHA ')) expect(menorLetra(completo.textos[i]), `página ${i + 1}`).toBeGreaterThanOrEqual(10);
+    });
   });
 });
 
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pdf/produto.test.ts src/lib/pdf/documento.test.ts scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  12 failed | 20 passed (32)`. Os produtos ainda vão em meia página, dois por página, e a página não tem a faixa.

- [ ] **Passo 3: implemente**

Os dados do PDF:

````diff
diff --git a/src/lib/pdf/produto.ts b/src/lib/pdf/produto.ts
index dcc3bc4..2964440 100644
--- a/src/lib/pdf/produto.ts
+++ b/src/lib/pdf/produto.ts
@@ -5,18 +5,17 @@ import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
 import { faixaReferencias } from '../grade/resumo';
 import { ID_SORTIDAS } from '../grade/sortidas';
 import { visaoDaGrade, type EixoVisao } from '../grade/visao';
-import { LIMITE_FICHA_MEIA_PAGINA, usaPaginaInteira } from './paginacao';
 
-/** Spec §11: em meia página, a tabela tem 2 blocos de até 7 linhas. */
-export const LINHAS_POR_BLOCO_MEIA_PAGINA = 7;
-/** Na página inteira, a tabela tem 2 blocos lado a lado; acima disso, o resto fica para o catálogo online. */
-export const LIMITE_VALORES_PAGINA_INTEIRA = 60;
-/** Caracteres da nota de indisponíveis: 1 linha em meia página, até 3 na página inteira. */
-export const LIMITE_NOTA_INDISPONIVEIS = { meia: 76, inteira: 180 } as const;
+/** Spec da 7c, §4.2: até 5 linhas, a tabela fica num bloco só; acima disso, em 2 blocos lado a lado. */
+export const LINHAS_DE_UM_BLOCO = 5;
+/** A tabela mostra até 60 valores do eixo principal; o resto fica para o catálogo online (o painel avisa). */
+export const LIMITE_VALORES_PDF = 60;
+/** Caracteres da nota de indisponíveis: até 2 linhas na largura da página; mais, vira o convite ao catálogo online. */
+export const LIMITE_NOTA_INDISPONIVEIS = 160;
 export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';
 
 export type AmostraPdf = { rotulo: string; hex: string | null };
-/** `sortidas`: o eixo de cor tem as Sortidas, e a lista de cores termina com "ou sortidas" (spec da 7b, §3.2). */
+/** `sortidas`: o eixo de cor tem as Sortidas, que fecham a lista de cores (spec da 7b, §3.2). */
 export type EixoPdf = { nome: string; tipo: Eixo['tipo']; valores: AmostraPdf[]; sortidas: boolean };
 export type TabelaMedidasPdf = { nomeEixo: string; temRef: boolean; temMedida: boolean; blocos: LinhaMedida[][]; restantes: number };
 
@@ -36,8 +35,8 @@ export type ProdutoPdf = {
   rotuloRef: string | null;
   resumo: string;
   ficha: ItemFicha[];
+  /** A foto de capa do produto. */
   fotos: { arquivo: string; alt: string }[];
-  paginaInteira: boolean;
   grade: GradePdf;
 };
 
@@ -47,25 +46,24 @@ function emBlocos<T>(itens: T[], porBloco: number): T[][] {
   return blocos;
 }
 
-/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor: viram o "ou sortidas" no fim. */
+/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor comum: fecham a lista. */
 function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
   if (!eixo) return null;
   const valores = eixo.valores.filter((v) => v.id !== ID_SORTIDAS);
   return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })), sortidas: valores.length < eixo.valores.length };
 }
 
-function tabelaDeMedidas(produto: Produto, c: Conteudo, paginaInteira: boolean): TabelaMedidasPdf | null {
+function tabelaDeMedidas(produto: Produto, c: Conteudo): TabelaMedidasPdf | null {
   const medidas = medidasDaGrade(produto.grade, c.cores);
   if (!medidas) return null;
   const { linhas: todas, ...colunas } = medidas;
-  if (!paginaInteira) return { ...colunas, blocos: emBlocos(todas, LINHAS_POR_BLOCO_MEIA_PAGINA), restantes: 0 };
-  const linhas = todas.slice(0, LIMITE_VALORES_PAGINA_INTEIRA);
-  const porBloco = Math.max(LINHAS_POR_BLOCO_MEIA_PAGINA, Math.ceil(linhas.length / 2));
+  const linhas = todas.slice(0, LIMITE_VALORES_PDF);
+  const porBloco = linhas.length <= LINHAS_DE_UM_BLOCO ? LINHAS_DE_UM_BLOCO : Math.ceil(linhas.length / 2);
   return { ...colunas, blocos: emBlocos(linhas, porBloco), restantes: todas.length - linhas.length };
 }
 
 /** "Não disponível: Nº 02 Lilás, Nº 05 Rosa", na ordem da grade; longa demais, vira o convite ao catálogo online. */
-function notaIndisponiveis(produto: Produto, c: Conteudo, paginaInteira: boolean): string | null {
+function notaIndisponiveis(produto: Produto, c: Conteudo): string | null {
   const { principal, secundario } = visaoDaGrade(produto, c.cores);
   const fora = new Set(produto.grade.indisponiveis);
   if (!principal || !secundario || fora.size === 0) return null;
@@ -73,28 +71,27 @@ function notaIndisponiveis(produto: Produto, c: Conteudo, paginaInteira: boolean
     secundario.valores.filter((s) => fora.has(chaveCelula(p.id, s.id))).map((s) => `${p.rotulo} ${s.rotulo}`),
   );
   const nota = `Não disponível: ${nomes.join(', ')}`;
-  return nota.length <= LIMITE_NOTA_INDISPONIVEIS[paginaInteira ? 'inteira' : 'meia'] ? nota : NOTA_CONSULTE_COMBINACOES;
+  return nota.length <= LIMITE_NOTA_INDISPONIVEIS ? nota : NOTA_CONSULTE_COMBINACOES;
 }
 
-/** O que o PDF mostra de um produto (spec §11): meia página ou página inteira. */
+/** O que o PDF mostra de um produto, numa página só dele (spec da 7c, §4.2). */
 export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
-  const paginaInteira = usaPaginaInteira(produto);
   const visao = visaoDaGrade(produto, c.cores);
-  const medidas = tabelaDeMedidas(produto, c, paginaInteira);
+  const medidas = tabelaDeMedidas(produto, c);
+  const [capa] = produto.fotos;
   return {
     id: produto.id,
     nome: produto.nome,
     categoria: obterCategoria(c, produto.categoria)?.nome ?? produto.categoria,
     rotuloRef: faixaReferencias(produto),
     resumo: resumoTexto(produto),
-    ficha: paginaInteira ? produto.ficha : produto.ficha.slice(0, LIMITE_FICHA_MEIA_PAGINA),
-    fotos: produto.fotos.slice(0, paginaInteira ? 2 : 1).map(({ arquivo, alt }) => ({ arquivo, alt })),
-    paginaInteira,
+    ficha: produto.ficha,
+    fotos: [{ arquivo: capa.arquivo, alt: capa.alt }],
     grade: {
       medidas,
       valores: medidas ? null : eixoPdf(visao.principal),
       secundario: eixoPdf(visao.secundario),
-      indisponiveis: notaIndisponiveis(produto, c, paginaInteira),
+      indisponiveis: notaIndisponiveis(produto, c),
     },
   };
 }
````

````diff
diff --git a/src/lib/pdf/documento.ts b/src/lib/pdf/documento.ts
index a00f275..aa61519 100644
--- a/src/lib/pdf/documento.ts
+++ b/src/lib/pdf/documento.ts
@@ -1,9 +1,8 @@
-import { fotoDaLinha, linhasVisiveis, nomeCurto, obterCategoria, obterProduto, produtosDaLinha } from '../conteudo/consultas';
+import { fotoDaLinha, linhasVisiveis, nomeCurto, obterProduto, produtosDaLinha } from '../conteudo/consultas';
 import type { Conteudo, Produto } from '../conteudo/esquemas';
 import { urlAbsoluta } from '../site/url';
 import { dataCurta, mesAno } from '../texto/datas';
 import { plural } from '../texto/plural';
-import { paginarProdutos, type PaginaDeProdutos } from './paginacao';
 import { produtoPdf, type ProdutoPdf } from './produto';
 
 export type AlvoPdf = { tipo: 'completo' } | { tipo: 'linha'; linhaId: string };
@@ -16,7 +15,8 @@ export type SecaoPdf = { linhaId: string; nome: string; rotulo: string; abertura
 export type PaginaPdf =
   | { tipo: 'capa'; numero: number }
   | { tipo: 'abertura'; numero: number; secao: SecaoPdf }
-  | { tipo: 'produtos'; numero: number; linha: string; categoria: string; conteudo: PaginaDeProdutos<ProdutoPdf> }
+  /** Um produto por página (spec da 7c, §4.2); o que não couber continua na página seguinte. */
+  | { tipo: 'produto'; numero: number; linha: string; produto: ProdutoPdf }
   | { tipo: 'contracapa'; numero: number };
 
 export type ContatoPdf = {
@@ -112,19 +112,8 @@ export function montarDocumento(c: Conteudo, arquivoPdf: ArquivoPdf, { geradoEm,
         foto: fotoDaLinha(c, linha.id),
       },
     });
-    for (const pagina of paginarProdutos(produtos)) {
-      const primeiro = pagina.tipo === 'inteira' ? pagina.produto : pagina.cima;
-      const conteudo: PaginaDeProdutos<ProdutoPdf> =
-        pagina.tipo === 'inteira'
-          ? { tipo: 'inteira', produto: produtoPdf(pagina.produto, c) }
-          : { tipo: 'meia', cima: produtoPdf(pagina.cima, c), baixo: pagina.baixo ? produtoPdf(pagina.baixo, c) : null };
-      paginas.push({
-        tipo: 'produtos',
-        numero: paginas.length + 1,
-        linha: linha.nome,
-        categoria: obterCategoria(c, primeiro.categoria)?.nome ?? primeiro.categoria,
-        conteudo,
-      });
+    for (const produto of produtos) {
+      paginas.push({ tipo: 'produto', numero: paginas.length + 1, linha: linha.nome, produto: produtoPdf(produto, c) });
     }
   });
   paginas.push({ tipo: 'contracapa', numero: paginas.length + 1 });
````

````diff
diff --git a/src/lib/painel/limites-pdf.ts b/src/lib/painel/limites-pdf.ts
index 4db97ea..42c69ac 100644
--- a/src/lib/painel/limites-pdf.ts
+++ b/src/lib/painel/limites-pdf.ts
@@ -1,6 +1,6 @@
 import type { Produto } from '../conteudo/esquemas';
 import { LIMITE_FICHA_MEIA_PAGINA, LIMITE_VALORES_MEIA_PAGINA, usaPaginaInteira } from '../pdf/paginacao';
-import { LIMITE_VALORES_PAGINA_INTEIRA } from '../pdf/produto';
+import { LIMITE_VALORES_PDF } from '../pdf/produto';
 
 /**
  * O que cabe numa página do PDF (spec §11), medido com o gerador de verdade na fase 5a. O build só AVISA quando uma
@@ -18,8 +18,8 @@ export const LIMITES_PDF = {
   valorDaFicha: 59,
   /** O valor de um item da ficha técnica, na página inteira. */
   valorDaFichaPaginaInteira: 128,
-  /** A tabela da página inteira mostra até 60 valores. */
-  valores: LIMITE_VALORES_PAGINA_INTEIRA,
+  /** A tabela do PDF mostra até 60 valores. */
+  valores: LIMITE_VALORES_PDF,
 } as const;
 
 export const AJUDA_PAGINA_INTEIRA = `O produto já vai para a página inteira do PDF com mais de ${LIMITE_VALORES_MEIA_PAGINA} valores no eixo principal ou mais de ${LIMITE_FICHA_MEIA_PAGINA} itens de ficha técnica.`;
````

O aviso do build:

````diff
diff --git a/scripts/pdf/gerar.ts b/scripts/pdf/gerar.ts
index 5217584..73c9de6 100644
--- a/scripts/pdf/gerar.ts
+++ b/scripts/pdf/gerar.ts
@@ -15,7 +15,7 @@ export type OpcoesGeracao = RecursosPdf & {
   env?: Record<string, string | undefined>;
 };
 
-/** `paginas` são as do documento; `paginasNoArquivo`, as que o react-pdf de fato gravou (uma a mais = algo transbordou). */
+/** `paginas` são as do documento; `paginasNoArquivo`, as que o react-pdf de fato gravou (uma a mais = um produto continuou na seguinte). */
 export type PdfGerado = { arquivo: string; titulo: string; bytes: number; paginas: number; paginasNoArquivo: number };
 
 export function avisoDeTamanho(pdf: PdfGerado): string | null {
@@ -23,10 +23,13 @@ export function avisoDeTamanho(pdf: PdfGerado): string | null {
   return `Aviso: ${pdf.arquivo} tem ${tamanhoArquivo(pdf.bytes)}, acima de 15 MB. Reduza as fotos ou divida o catálogo.`;
 }
 
-/** Transbordar uma página não dá erro no react-pdf: o conteúdo vai para uma página extra e a numeração erra. O build avisa e segue. */
+/**
+ * O produto que não cabe na página dele continua na seguinte, com a faixa repetida e a numeração certa (spec da 7c,
+ * §4.2). Não é erro, mas o build avisa: o produto ficou em duas páginas.
+ */
 export function avisoDePaginas(pdf: PdfGerado): string | null {
   if (pdf.paginasNoArquivo === pdf.paginas) return null;
-  return `Aviso: ${pdf.arquivo} tem ${pdf.paginasNoArquivo} páginas, mas o catálogo previa ${pdf.paginas}. Algum produto não coube na metade da página (nome, medida ou ficha longos): a numeração e o rodapé saem errados.`;
+  return `Aviso: ${pdf.arquivo} tem ${pdf.paginasNoArquivo} páginas, mas o catálogo previa ${pdf.paginas}. Algum produto não coube na página dele (nome, ficha ou tabela longos) e continuou na seguinte.`;
 }
 
 /** Conta os objetos `/Type /Page` do arquivo (sem `/Pages`), para não depender do pdfjs-dist, que só roda nos testes. */
````

O desenho:

````diff
diff --git a/scripts/pdf/estilos.ts b/scripts/pdf/estilos.ts
index 6cd97f2..8d080f4 100644
--- a/scripts/pdf/estilos.ts
+++ b/scripts/pdf/estilos.ts
@@ -5,61 +5,85 @@ import { FONTE_MONO, FONTE_TEXTO, FONTE_TITULO } from './fontes';
 /** Milímetros em pontos (a unidade do PDF). */
 export const mm = (n: number) => (n * 72) / 25.4;
 
-/** A4 retrato com margens de 14 mm (spec §11). */
-export const PAGINA = { largura: mm(210), altura: mm(297), margem: mm(14) };
+/**
+ * A4 retrato, pensado para a tela do celular (spec da 7c, §4.2): no WhatsApp a página ocupa a largura da tela
+ * e 595 pt viram uns 375 px (0,63 px por ponto). 16 pt na página são 10 px no celular.
+ */
+export const PAGINA = { largura: mm(210), altura: mm(297), margem: mm(12) };
 /** A grade de desenho técnico do site tem 32 px; no papel, 8 mm. */
 export const PASSO_GRADE = mm(8);
-/** Foto de capa do produto em meia página (spec §11: ~70 mm, quadrada) e as da página inteira. */
-export const FOTO_MEIA = mm(70);
-export const FOTO_INTEIRA = mm(88);
+/** A faixa azul do alto da página de produto e o lugar do rodapé, reservados no padding da página. */
+export const FAIXA = mm(14);
+export const RODAPE = mm(10);
+export const LARGURA_UTIL = PAGINA.largura - 2 * PAGINA.margem;
+export const VAO = mm(6);
+/** Foto do produto, quadrada: pouco mais da metade da largura útil; maior sem nada embaixo, menor com a tabela longa. */
+export const FOTO = { normal: mm(100), semTabela: mm(118), comTabelaLonga: mm(90) };
+
+/** Tamanhos de letra, em pontos, com o equivalente no celular (×0,63) no comentário. */
+export const T = {
+  nome: 30, // 19 px
+  nomeLongo: 25, // 16 px
+  resumo: 16, // 10 px
+  dado: 15, // 9,5 px: ficha, tabela, cores e a REF
+  rotulo: 11, // 7 px: rótulos em caixa alta
+  faixa: 12, // 7,5 px
+  rodape: 10, // 6,3 px
+} as const;
 
 export const e = StyleSheet.create({
-  // A página não tem padding: a grade técnica cobre o A4 inteiro e a margem fica no miolo.
   pagina: { backgroundColor: C.concreto, fontFamily: FONTE_TEXTO, color: C.tinta },
   paginaEscura: { backgroundColor: C.marinho, fontFamily: FONTE_TEXTO, color: C.papel },
-  miolo: { flex: 1, padding: PAGINA.margem },
 
-  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: mm(4) },
-  rodape: {
+  faixa: {
+    position: 'absolute',
+    top: 0,
+    left: 0,
+    right: 0,
+    height: FAIXA,
+    backgroundColor: C.marinho,
     flexDirection: 'row',
+    alignItems: 'center',
     justifyContent: 'space-between',
-    borderTopWidth: 0.75,
-    borderTopColor: C.marinho,
-    paddingTop: mm(2),
-    marginTop: mm(3),
+    paddingHorizontal: PAGINA.margem,
   },
-  meta: { fontFamily: FONTE_MONO, fontSize: 7, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
-  metaClaro: { fontFamily: FONTE_MONO, fontSize: 7.5, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.75)' },
-  quadradinho: { width: mm(2.4), height: mm(2.4), backgroundColor: C.amarelo, marginRight: mm(2) },
+  faixaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.faixa, textTransform: 'uppercase', letterSpacing: 0.5, color: C.amarelo },
+  faixaNumero: { fontFamily: FONTE_MONO, fontSize: T.faixa, color: C.papel },
+
+  rodape: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.marinho, paddingTop: mm(2), marginTop: mm(3) },
+  rodapeFixo: { position: 'absolute', bottom: PAGINA.margem, left: PAGINA.margem, right: PAGINA.margem, marginTop: 0 },
+  meta: { fontFamily: FONTE_MONO, fontSize: T.rodape, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
+  metaClaro: { fontFamily: FONTE_MONO, fontSize: T.rodape + 1, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.8)' },
+  quadradinho: { width: mm(3), height: mm(3), backgroundColor: C.amarelo, marginRight: mm(2.5) },
 
-  etiqueta: { alignSelf: 'flex-start', backgroundColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(1.8) },
-  etiquetaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: 7, color: C.branco, letterSpacing: 0.4 },
-  nome: { fontFamily: FONTE_TITULO, fontWeight: 800, fontSize: 16, lineHeight: 0.95, textTransform: 'uppercase', color: C.marinho, marginTop: mm(2) },
-  resumo: { fontSize: 7.5, lineHeight: 1.35, marginTop: mm(1.5) },
+  etiqueta: { alignSelf: 'flex-start', backgroundColor: C.amarelo, paddingVertical: mm(1.2), paddingHorizontal: mm(2.5) },
+  etiquetaTexto: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado, color: C.marinho, letterSpacing: 0.3 },
+  nome: { fontFamily: FONTE_TITULO, fontWeight: 800, lineHeight: 0.95, textTransform: 'uppercase', color: C.marinho, marginTop: mm(3) },
+  resumo: { fontSize: T.resumo, lineHeight: 1.35, marginTop: mm(2.5) },
 
   quadroFoto: { backgroundColor: C.fundoFoto },
   foto: { width: '100%', height: '100%', objectFit: 'contain' },
 
-  ficha: { marginTop: mm(2.5), borderTopWidth: 1.5, borderTopColor: C.marinho },
-  fichaLinha: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.borda, paddingVertical: mm(0.7) },
-  fichaRotulo: { width: mm(28), fontFamily: FONTE_MONO, fontSize: 6.5, textTransform: 'uppercase', color: C.cinza },
-  fichaValor: { flex: 1, fontFamily: FONTE_MONO, fontSize: 6.5 },
+  secao: { borderTopWidth: 2, borderTopColor: C.marinho, paddingTop: mm(1.5) },
+  rotulo: { fontFamily: FONTE_MONO, fontSize: T.rotulo, textTransform: 'uppercase', letterSpacing: 0.4, color: C.cinza },
+  tituloSecao: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.rotulo + 1, textTransform: 'uppercase', letterSpacing: 0.6, color: C.marinho, marginBottom: mm(1.5) },
+
+  fichaItem: { borderBottomWidth: 0.75, borderBottomColor: C.borda, paddingVertical: mm(0.9) },
+  fichaValor: { fontSize: T.dado + 1, lineHeight: 1.2, marginTop: mm(0.3) },
+
+  tabelaLinha: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: C.borda, paddingVertical: mm(0.85) },
+  tabelaCelula: { fontFamily: FONTE_MONO, fontSize: T.dado },
+  tabelaRef: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado, color: C.marinho },
+  colValor: { flex: 1 },
+  colRef: { flex: 0.85 },
+  colMedida: { flex: 1.45 },
+
+  amostraLinha: { flexDirection: 'row', alignItems: 'center', width: '50%', marginBottom: mm(1.1) },
+  amostra: { width: mm(5.5), height: mm(5.5), borderWidth: 0.75, borderColor: C.borda, marginRight: mm(2) },
+  amostraNome: { fontSize: T.dado - 1 },
+  valorChip: { borderWidth: 1, borderColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(2), marginRight: mm(2), marginBottom: mm(2) },
 
-  grade: { marginTop: mm(2.5) },
-  eixoNome: { fontFamily: FONTE_MONO, fontSize: 6.5, textTransform: 'uppercase', color: C.cinza, marginBottom: mm(1) },
-  eixoValores: { fontFamily: FONTE_MONO, fontSize: 6.5 },
-  amostras: { flexDirection: 'row', flexWrap: 'wrap', gap: mm(1) },
-  amostra: { width: mm(3.4), height: mm(3.4), borderWidth: 0.5, borderColor: C.borda },
-  nomesCores: { fontFamily: FONTE_MONO, fontSize: 6, color: C.cinza, marginTop: mm(1) },
-  blocos: { flexDirection: 'row', gap: mm(4), marginTop: mm(2) },
-  bloco: { flex: 1, borderTopWidth: 1.5, borderTopColor: C.marinho },
-  tabelaLinha: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.borda, paddingVertical: mm(0.6) },
-  tabelaCabeca: { fontFamily: FONTE_MONO, fontSize: 6, textTransform: 'uppercase', color: C.cinza },
-  tabelaCelula: { fontFamily: FONTE_MONO, fontSize: 6.5 },
-  colValor: { flex: 1.1 },
-  colRef: { flex: 0.9 },
-  colMedida: { flex: 1.6 },
-  nota: { fontFamily: FONTE_MONO, fontSize: 6, color: C.cinza, marginTop: mm(1.5) },
+  nota: { fontFamily: FONTE_MONO, fontSize: T.rotulo, color: C.cinza, marginTop: mm(1.5) },
 
   tituloGrande: { fontFamily: FONTE_TITULO, fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.86 },
 });
````

````diff
diff --git a/scripts/pdf/moldura.tsx b/scripts/pdf/moldura.tsx
index 70e1696..e4a9032 100644
--- a/scripts/pdf/moldura.tsx
+++ b/scripts/pdf/moldura.tsx
@@ -1,7 +1,7 @@
 import { Page, Path, Svg, Text, View, type Styles } from '@react-pdf/renderer';
 import type { ReactNode } from 'react';
 import { GRADE_TECNICA } from '../../src/lib/pdf/tokens';
-import { e, PAGINA, PASSO_GRADE } from './estilos';
+import { e, FAIXA, PAGINA, PASSO_GRADE, RODAPE } from './estilos';
 
 type Estilo = Styles[string];
 
@@ -14,51 +14,60 @@ function caminhoDaGrade(): string {
 
 const CAMINHO_GRADE = caminhoDaGrade();
 
-/** Grade de desenho técnico no fundo da página inteira (spec §7.3). */
+/** Grade de desenho técnico no fundo da página inteira (spec §7.3), repetida na página em que um produto continua. */
 export function GradeTecnica({ escura = false }: { escura?: boolean }) {
   const { cor, opacidade } = escura ? GRADE_TECNICA.escura : GRADE_TECNICA.clara;
   return (
-    <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={PAGINA.largura} height={PAGINA.altura}>
+    <Svg fixed style={{ position: 'absolute', top: 0, left: 0 }} width={PAGINA.largura} height={PAGINA.altura}>
       <Path d={CAMINHO_GRADE} stroke={cor} strokeOpacity={opacidade} strokeWidth={0.6} />
     </Svg>
   );
 }
 
-/**
- * Uma página A4 (spec §11) com a grade técnica no fundo e o conteúdo dentro das margens de 14 mm.
- * A página fica sem padding de propósito: com padding, a grade (do tamanho do A4) não cabe na área útil
- * e o react-pdf a joga numa página só dela.
- */
-export function Folha({ escura = false, children }: { escura?: boolean; children: ReactNode }) {
+/** O número de verdade da página: se um produto continuar na página seguinte, os das páginas depois dele não se perdem. */
+const numeroDaPagina = ({ pageNumber }: { pageNumber: number }) => String(pageNumber).padStart(2, '0');
+
+/** A faixa azul do alto da página de produto, de ponta a ponta: no celular, marca onde cada produto começa. */
+function Faixa({ texto }: { texto: string }) {
   return (
-    <Page size="A4" style={escura ? e.paginaEscura : e.pagina}>
-      <GradeTecnica escura={escura} />
-      <View style={e.miolo}>{children}</View>
-    </Page>
+    <View fixed style={e.faixa}>
+      <Text style={e.faixaTexto}>{texto}</Text>
+      <Text style={e.faixaNumero} render={numeroDaPagina} />
+    </View>
   );
 }
 
-/** Spec §11: "LINHA <X>" e a categoria. */
-export function CabecalhoPagina({ esquerda, direita }: { esquerda: string; direita: string }) {
+/** "<loja> · Edição <edicao> · atualizado em <data>" e, nas páginas sem a faixa, o número da página. */
+function RodapePagina({ texto, numerada }: { texto: string; numerada: boolean }) {
   return (
-    <View style={e.cabecalho}>
-      <Text style={e.meta}>{esquerda}</Text>
-      <Text style={e.meta}>{direita}</Text>
+    <View fixed style={[e.rodape, e.rodapeFixo]}>
+      <Text style={e.meta}>{texto}</Text>
+      {numerada ? <Text style={e.meta} render={numeroDaPagina} /> : null}
     </View>
   );
 }
 
-/** Spec §11: "<nome da loja> · Edição <edicao> · atualizado em <data>" e o número da página. */
-export function RodapePagina({ texto, numero }: { texto: string; numero: number }) {
+type PropsFolha = { escura?: boolean; faixa?: string; rodape?: { texto: string; numerada: boolean }; children: ReactNode };
+
+/**
+ * Uma página A4 com a grade técnica no fundo. A margem fica no padding da página, que também reserva o lugar
+ * da faixa e do rodapé: o que não couber continua na página seguinte, com a grade, a faixa e o rodapé repetidos
+ * (`fixed`) e o número certo (spec da 7c, §4.2).
+ */
+export function Folha({ escura = false, faixa, rodape, children }: PropsFolha) {
+  const { margem } = PAGINA;
+  const espaco = { paddingTop: faixa ? FAIXA + margem : margem, paddingBottom: rodape ? RODAPE + margem : margem, paddingHorizontal: margem };
   return (
-    <View style={e.rodape}>
-      <Text style={e.meta}>{texto}</Text>
-      <Text style={e.meta}>{String(numero).padStart(2, '0')}</Text>
-    </View>
+    <Page size="A4" style={[escura ? e.paginaEscura : e.pagina, espaco]}>
+      <GradeTecnica escura={escura} />
+      {faixa ? <Faixa texto={faixa} /> : null}
+      <View style={{ flex: 1 }}>{children}</View>
+      {rodape ? <RodapePagina texto={rodape.texto} numerada={rodape.numerada} /> : null}
+    </Page>
   );
 }
 
-/** Etiqueta de referência: caixa marinho com texto mono branco (spec §7.3). */
+/** Etiqueta de referência: o amarelo do logo com a letra azul (spec da 7c, §4.1). */
 export function Etiqueta({ texto }: { texto: string }) {
   return (
     <View style={e.etiqueta}>
````

````diff
diff --git a/scripts/pdf/produtos.tsx b/scripts/pdf/produtos.tsx
index 88c4324..c2e9455 100644
--- a/scripts/pdf/produtos.tsx
+++ b/scripts/pdf/produtos.tsx
@@ -1,11 +1,15 @@
 import { Image, Text, View } from '@react-pdf/renderer';
+import type { ItemFicha } from '../../src/lib/conteudo/esquemas';
 import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
-import type { EixoPdf, GradePdf, ProdutoPdf, TabelaMedidasPdf } from '../../src/lib/pdf/produto';
+import { LINHAS_DE_UM_BLOCO, type EixoPdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
 import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
 import { plural } from '../../src/lib/texto/plural';
-import { e, FOTO_INTEIRA, FOTO_MEIA, mm } from './estilos';
+import { e, FOTO, mm, T, VAO } from './estilos';
 import { srcDaFoto, type RecursosPdf } from './fotos-pdf';
-import { CabecalhoPagina, Etiqueta, Folha, RodapePagina } from './moldura';
+import { Etiqueta, Folha } from './moldura';
+
+/** Acima disso o nome usa a letra menor, para caber em 2 ou 3 linhas. */
+const NOME_LONGO = 48;
 
 function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
   return (
@@ -15,13 +19,15 @@ function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
   );
 }
 
-function Ficha({ itens }: { itens: ProdutoPdf['ficha'] }) {
+/** Ficha técnica: o rótulo pequeno em cima e o valor grande embaixo (a coluna é estreita para os dois lado a lado). */
+function Ficha({ itens }: { itens: ItemFicha[] }) {
   if (itens.length === 0) return null;
   return (
-    <View style={e.ficha}>
+    <View style={e.secao}>
+      <Text style={e.tituloSecao}>Ficha técnica</Text>
       {itens.map((item, i) => (
-        <View key={i} style={e.fichaLinha}>
-          <Text style={e.fichaRotulo}>{item.rotulo}</Text>
+        <View key={i} wrap={false} style={e.fichaItem}>
+          <Text style={e.rotulo}>{item.rotulo}</Text>
           <Text style={e.fichaValor}>{item.valor}</Text>
         </View>
       ))}
@@ -29,44 +35,69 @@ function Ficha({ itens }: { itens: ProdutoPdf['ficha'] }) {
   );
 }
 
-/** Eixo sem tabela: amostras de cor com os nomes (tipo cor) ou a lista de valores (tipo texto). As cores terminam com "ou sortidas". */
-function Eixo({ eixo }: { eixo: EixoPdf }) {
-  const nomes = [...eixo.valores.map((v) => v.rotulo), ...(eixo.sortidas ? ['ou sortidas'] : [])].join(' · ');
+/** Cores em duas colunas, com a amostra e o nome; as Sortidas fecham a lista com uma amostra listrada das primeiras cores. */
+function Cores({ eixo }: { eixo: EixoPdf }) {
+  const listras = eixo.valores.slice(0, 4).map((v) => v.hex ?? C.fundoFoto);
   return (
-    <View style={{ marginBottom: mm(1.5) }}>
-      <Text style={e.eixoNome}>{eixo.nome}</Text>
-      {eixo.tipo === 'cor' ? (
-        <>
-          <View style={e.amostras}>
-            {eixo.valores.map((v, i) => (
-              <View key={i} style={[e.amostra, { backgroundColor: v.hex ?? C.fundoFoto }]} />
-            ))}
+    <View style={[e.secao, { marginTop: mm(4) }]}>
+      <Text style={e.tituloSecao}>{eixo.nome}</Text>
+      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: mm(1) }}>
+        {eixo.valores.map((v, i) => (
+          <View key={i} style={e.amostraLinha}>
+            <View style={[e.amostra, { backgroundColor: v.hex ?? C.fundoFoto }]} />
+            <Text style={e.amostraNome}>{v.rotulo}</Text>
+          </View>
+        ))}
+        {eixo.sortidas ? (
+          <View style={e.amostraLinha}>
+            <View style={[e.amostra, { flexDirection: 'row' }]}>
+              {listras.map((cor, i) => (
+                <View key={i} style={{ flex: 1, backgroundColor: cor }} />
+              ))}
+            </View>
+            <Text style={[e.amostraNome, { fontWeight: 600 }]}>Sortidas</Text>
+          </View>
+        ) : null}
+      </View>
+    </View>
+  );
+}
+
+/** Eixo de texto sem tabela (sem REF nem medida, como o tamanho do facão): os valores em caixinhas. */
+function Valores({ eixo }: { eixo: EixoPdf }) {
+  return (
+    <View style={[e.secao, { marginTop: mm(5) }]}>
+      <Text style={e.tituloSecao}>{eixo.nome}</Text>
+      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: mm(1) }}>
+        {eixo.valores.map((v, i) => (
+          <View key={i} style={e.valorChip}>
+            <Text style={e.tabelaCelula}>{v.rotulo}</Text>
           </View>
-          <Text style={e.nomesCores}>{nomes}</Text>
-        </>
-      ) : (
-        <Text style={e.eixoValores}>{nomes}</Text>
-      )}
+        ))}
+      </View>
     </View>
   );
 }
 
-/** Spec §11: colunas Valor · Ref. · Medida, em blocos lado a lado (a mesma ordem da página de produto). */
+/**
+ * Valor · Ref. · Medida em até 2 blocos lado a lado, com a REF em azul (a mesma ordem da página do produto no site).
+ * Uma tabela que não cabe continua na página seguinte, sem partir uma linha ao meio.
+ */
 function TabelaMedidas({ tabela }: { tabela: TabelaMedidasPdf }) {
   return (
-    <View>
-      <View style={e.blocos}>
+    <View style={[e.secao, { marginTop: mm(5) }]}>
+      <View style={{ flexDirection: 'row', gap: mm(8) }}>
         {tabela.blocos.map((linhas, i) => (
-          <View key={i} style={e.bloco}>
-            <View style={e.tabelaLinha}>
-              <Text style={[e.tabelaCabeca, e.colValor]}>{tabela.nomeEixo}</Text>
-              {tabela.temRef ? <Text style={[e.tabelaCabeca, e.colRef]}>Ref.</Text> : null}
-              {tabela.temMedida ? <Text style={[e.tabelaCabeca, e.colMedida]}>Medida</Text> : null}
+          <View key={i} style={{ flex: 1 }}>
+            <View wrap={false} style={e.tabelaLinha}>
+              <Text style={[e.rotulo, e.colValor]}>{tabela.nomeEixo}</Text>
+              {tabela.temRef ? <Text style={[e.rotulo, e.colRef]}>Ref.</Text> : null}
+              {tabela.temMedida ? <Text style={[e.rotulo, e.colMedida]}>Medida</Text> : null}
             </View>
             {linhas.map((linha) => (
-              <View key={linha.id} style={e.tabelaLinha}>
+              <View key={linha.id} wrap={false} style={e.tabelaLinha}>
                 <Text style={[e.tabelaCelula, e.colValor]}>{linha.rotulo}</Text>
-                {tabela.temRef ? <Text style={[e.tabelaCelula, e.colRef]}>{linha.ref ?? '—'}</Text> : null}
+                {tabela.temRef ? <Text style={[e.tabelaRef, e.colRef]}>{linha.ref ?? '—'}</Text> : null}
                 {tabela.temMedida ? <Text style={[e.tabelaCelula, e.colMedida]}>{linha.medida ?? '—'}</Text> : null}
               </View>
             ))}
@@ -83,84 +114,60 @@ function TabelaMedidas({ tabela }: { tabela: TabelaMedidasPdf }) {
   );
 }
 
-function Grade({ grade }: { grade: GradePdf }) {
-  const { medidas, valores, secundario, indisponiveis } = grade;
-  if (!medidas && !valores && !secundario) return null;
-  return (
-    <View style={e.grade}>
-      {valores ? <Eixo eixo={valores} /> : null}
-      {secundario ? <Eixo eixo={secundario} /> : null}
-      {medidas ? <TabelaMedidas tabela={medidas} /> : null}
-      {indisponiveis ? <Text style={e.nota}>{indisponiveis}</Text> : null}
-    </View>
-  );
-}
-
-function Textos({ produto, grande = false }: { produto: ProdutoPdf; grande?: boolean }) {
+function Cabeca({ produto }: { produto: ProdutoPdf }) {
   return (
     <>
       {produto.rotuloRef ? <Etiqueta texto={produto.rotuloRef} /> : null}
-      <Text style={[e.nome, grande ? { fontSize: 24 } : {}]}>{produto.nome}</Text>
-      <Text style={[e.resumo, grande ? { fontSize: 9 } : {}]}>{produto.resumo}</Text>
-      <Ficha itens={produto.ficha} />
-      <Grade grade={produto.grade} />
+      <Text style={[e.nome, { fontSize: produto.nome.length > NOME_LONGO ? T.nomeLongo : T.nome }]}>{produto.nome}</Text>
+      <Text style={e.resumo}>{produto.resumo}</Text>
     </>
   );
 }
 
-function MeiaPagina({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
-  return (
-    <View style={{ flex: 1, flexDirection: 'row' }}>
-      <QuadroFoto src={srcDaFoto(recursos, produto.fotos[0])} tamanho={FOTO_MEIA} />
-      <View style={{ flex: 1, paddingLeft: mm(6) }}>
-        <Textos produto={produto} />
-      </View>
-    </View>
-  );
+/** Sem nada embaixo da foto, ela cresce; com a tabela longa (mais de 5 linhas por bloco), encolhe para tudo caber na página. */
+function tamanhoDaFoto({ grade }: ProdutoPdf, textos: EixoPdf[]): number {
+  if (!grade.medidas && textos.length === 0) return FOTO.semTabela;
+  if ((grade.medidas?.blocos[0]?.length ?? 0) > LINHAS_DE_UM_BLOCO) return FOTO.comTabelaLonga;
+  return FOTO.normal;
 }
 
-/** Decisão 3: fotos empilhadas à esquerda; a coluna da direita usa a altura toda para a ficha e a tabela. */
-function PaginaInteira({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
+/** A foto grande à esquerda, a ficha e as cores à direita; embaixo, os eixos de texto, a tabela e a nota dos indisponíveis. */
+function Corpo({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
+  const { grade } = produto;
+  const eixos = [grade.valores, grade.secundario].filter((eixo): eixo is EixoPdf => eixo !== null);
+  const textos = eixos.filter((eixo) => eixo.tipo === 'texto');
+  const tamanho = tamanhoDaFoto(produto, textos);
   return (
-    <View style={{ flex: 1, flexDirection: 'row' }}>
-      <View style={{ width: FOTO_INTEIRA, gap: mm(6) }}>
-        {produto.fotos.map((foto, i) => (
-          <QuadroFoto key={i} src={srcDaFoto(recursos, foto)} tamanho={FOTO_INTEIRA} />
-        ))}
-      </View>
-      <View style={{ flex: 1, paddingLeft: mm(7) }}>
-        <Textos produto={produto} grande />
+    <>
+      <View style={{ flexDirection: 'row', marginTop: mm(5) }}>
+        <QuadroFoto src={srcDaFoto(recursos, produto.fotos[0])} tamanho={tamanho} />
+        <View style={{ flex: 1, paddingLeft: VAO }}>
+          <Ficha itens={produto.ficha} />
+          {eixos
+            .filter((eixo) => eixo.tipo === 'cor')
+            .map((eixo) => (
+              <Cores key={eixo.nome} eixo={eixo} />
+            ))}
+        </View>
       </View>
-    </View>
+      {textos.map((eixo) => (
+        <Valores key={eixo.nome} eixo={eixo} />
+      ))}
+      {grade.medidas ? <TabelaMedidas tabela={grade.medidas} /> : null}
+      {grade.indisponiveis ? <Text style={e.nota}>{grade.indisponiveis}</Text> : null}
+    </>
   );
 }
 
-type Props = { pagina: Extract<PaginaPdf, { tipo: 'produtos' }>; doc: DocumentoPdf; recursos: RecursosPdf };
+type Props = { pagina: Extract<PaginaPdf, { tipo: 'produto' }>; doc: DocumentoPdf; recursos: RecursosPdf };
 
-/** Uma página de produtos: duas metades (spec §11) ou um produto em página inteira. */
-export function PaginaProdutos({ pagina, doc, recursos }: Props) {
-  const { conteudo } = pagina;
+/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, a foto, a ficha, as cores e a tabela. */
+export function PaginaProduto({ pagina, doc, recursos }: Props) {
+  const { produto } = pagina;
   return (
-    <Folha>
-      <CabecalhoPagina esquerda={pagina.linha} direita={pagina.categoria} />
-      <View style={{ flex: 1 }}>
-        {conteudo.tipo === 'inteira' ? (
-          <PaginaInteira produto={conteudo.produto} recursos={recursos} />
-        ) : (
-          <>
-            <MeiaPagina produto={conteudo.cima} recursos={recursos} />
-            {conteudo.baixo ? (
-              <>
-                <View style={{ borderTopWidth: 2, borderTopColor: C.marinho, marginVertical: mm(4) }} />
-                <MeiaPagina produto={conteudo.baixo} recursos={recursos} />
-              </>
-            ) : (
-              <View style={{ flex: 1 }} />
-            )}
-          </>
-        )}
-      </View>
-      <RodapePagina texto={doc.rodape} numero={pagina.numero} />
+    <Folha faixa={`${pagina.linha} · ${produto.categoria}`} rodape={{ texto: doc.rodape, numerada: false }}>
+      <Cabeca produto={produto} />
+      <Corpo produto={produto} recursos={recursos} />
     </Folha>
   );
 }
````

````diff
diff --git a/scripts/pdf/capas.tsx b/scripts/pdf/capas.tsx
index 2dd493a..e584aa8 100644
--- a/scripts/pdf/capas.tsx
+++ b/scripts/pdf/capas.tsx
@@ -4,7 +4,7 @@ import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
 import { e, mm } from './estilos';
 import { FONTE_MONO } from './fontes';
 import { srcDaFoto, srcDoArquivo, type RecursosPdf } from './fotos-pdf';
-import { Folha, RodapePagina, TituloDestacado } from './moldura';
+import { Folha, TituloDestacado } from './moldura';
 import { desenharQr } from './qr';
 
 /** Os 3 passos da contracapa (spec §11), como os do rodapé do site, com o QR code no lugar do primeiro. */
@@ -54,7 +54,7 @@ export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosP
 export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf, { tipo: 'abertura' }>; doc: DocumentoPdf; recursos: RecursosPdf }) {
   const { secao } = pagina;
   return (
-    <Folha>
+    <Folha rodape={{ texto: doc.rodape, numerada: true }}>
       <View style={[e.quadroFoto, { height: mm(140) }]}>
         {secao.foto ? <Image src={srcDaFoto(recursos, secao.foto)} style={e.foto} /> : null}
       </View>
@@ -66,7 +66,6 @@ export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf,
         <TituloDestacado texto={secao.nome} cor={C.marinho} corDestaque={C.marinho} estilo={{ fontSize: 64, marginTop: mm(4) }} />
         <Text style={{ fontSize: 10.5, lineHeight: 1.45, marginTop: mm(5), maxWidth: mm(130) }}>{secao.abertura}</Text>
       </View>
-      <RodapePagina texto={doc.rodape} numero={pagina.numero} />
     </Folha>
   );
 }
````

````diff
diff --git a/scripts/pdf/renderizar.tsx b/scripts/pdf/renderizar.tsx
index b847c52..68c8058 100644
--- a/scripts/pdf/renderizar.tsx
+++ b/scripts/pdf/renderizar.tsx
@@ -3,7 +3,7 @@ import type { DocumentoPdf } from '../../src/lib/pdf/documento';
 import { Abertura, Capa, Contracapa } from './capas';
 import { registrarFontes } from './fontes';
 import type { RecursosPdf } from './fotos-pdf';
-import { PaginaProdutos } from './produtos';
+import { PaginaProduto } from './produtos';
 
 export function CatalogoPdf({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosPdf }) {
   return (
@@ -22,8 +22,8 @@ export function CatalogoPdf({ doc, recursos }: { doc: DocumentoPdf; recursos: Re
             return <Capa key={pagina.numero} doc={doc} recursos={recursos} />;
           case 'abertura':
             return <Abertura key={pagina.numero} pagina={pagina} doc={doc} recursos={recursos} />;
-          case 'produtos':
-            return <PaginaProdutos key={pagina.numero} pagina={pagina} doc={doc} recursos={recursos} />;
+          case 'produto':
+            return <PaginaProduto key={pagina.numero} pagina={pagina} doc={doc} recursos={recursos} />;
           case 'contracapa':
             return <Contracapa key={pagina.numero} doc={doc} />;
         }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/pdf/produto.test.ts src/lib/pdf/documento.test.ts scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  3 passed (3)` e `Tests  32 passed (32)`; `tsc` sem saída; suíte com `Test Files  151 passed (151)` e `Tests  1393 passed (1393)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/pdf src/lib/painel/limites-pdf.ts scripts/pdf
git commit -m "feat: o PDF com um produto por página, letra para a tela do celular e a faixa azul; o produto que não cabe continua na página seguinte"
```

---

### Task 3: no PDF, cada variante fotografada na sua foto, com o nome e a REF

Nos cintos, cada cinta tem a sua foto, ligada à variante desde a 7b. Quando o produto tem 2 variantes fotografadas ou mais, o PDF mostra a primeira foto de cada uma, na ordem das fotos e até 3, lado a lado na largura da página. Embaixo de cada foto fica uma legenda azul com o nome em papel e a "REF. 1690" em amarelo. A ficha vai para baixo das fotos, em 2 colunas. Quando todas as variantes do eixo principal têm foto, a tabela e a lista de valores somem, porque as legendas já mostram tudo. Se faltar foto de alguma, a tabela fica com todas as linhas.

**Arquivos:**
- Modificar: `src/lib/pdf/produto.ts`, `scripts/pdf/estilos.ts`, `scripts/pdf/produtos.tsx`
- Testes que mudam: `src/lib/pdf/produto.test.ts`, `scripts/pdf/gerar.test.ts`

**Interfaces:**
- Consome: `variantesDasFotos(produto, cores): (VarianteDaFoto | null)[]` e `type VarianteDaFoto = { id; rotulo; ref: string | null }`, de `src/lib/grade/variantes.ts` (7b).
- Produz: `MAXIMO_FOTOS_DE_VARIANTE = 3`, `type FotoProdutoPdf = { arquivo: string; alt: string; legenda: VarianteDaFoto | null }` e `ProdutoPdf.fotos: FotoProdutoPdf[]`. No desenho, `UmaFoto` (o layout da Task 2) e `ComVariantes` escolhem pelo número de fotos.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/pdf/produto.test.ts b/src/lib/pdf/produto.test.ts
index 5f2c629..75a3241 100644
--- a/src/lib/pdf/produto.test.ts
+++ b/src/lib/pdf/produto.test.ts
@@ -32,7 +32,7 @@ describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
       rotuloRef: 'REF. 1727',
       resumo: 'Coleira de teste.',
       ficha: c.produtos[0].ficha,
-      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' }],
+      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', legenda: null }],
       grade: { medidas: null, valores: null, secundario: null, indisponiveis: null },
     });
   });
@@ -119,7 +119,7 @@ describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
     const ficha = Array.from({ length: 9 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'x' }));
     const p = produtoPdf(produtoExemplo({ ficha, fotos }), c);
     expect(p.ficha).toHaveLength(9);
-    expect(p.fotos).toEqual([{ arquivo: 'coleira-teste-aaaaaaaa.jpg', alt: 'Foto a' }]);
+    expect(p.fotos).toEqual([{ arquivo: 'coleira-teste-aaaaaaaa.jpg', alt: 'Foto a', legenda: null }]);
   });
 
   it('mais de 60 valores: mostra os 60 primeiros em 2 blocos e conta o resto', () => {
@@ -128,3 +128,46 @@ describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
     expect(p.grade.medidas?.restantes).toBe(4);
   });
 });
+
+describe('fotos das variantes no PDF (spec da 7c §4.2)', () => {
+  /** Um eixo "Cinta" com n valores, cada um com a sua REF e sem medida. */
+  function cintas(n: number): Grade {
+    const nomes = ['Polipropileno', 'Couro', 'Lona', 'Nylon'];
+    return {
+      principal: { nome: 'Cinta', tipo: 'texto', valores: nomes.slice(0, n).map((rotulo, i) => ({ id: rotulo.toLowerCase(), rotulo, ref: String(1700 + i) })) },
+      secundario: null,
+      indisponiveis: [],
+    };
+  }
+  const foto = (letra: string, variante?: string) => ({ arquivo: `cinto-${letra.repeat(8)}.jpg`, alt: `Foto ${letra}`, pontos: [], ...(variante ? { variante } : {}) });
+
+  it('com 2 variantes fotografadas ou mais, a primeira foto de cada uma, com o nome e a REF; sem tabela quando todas têm foto', () => {
+    const fotos = [foto('a'), foto('b', 'polipropileno'), foto('c', 'couro'), foto('d', 'couro')];
+    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(2), fotos }), c);
+    expect(p.fotos).toEqual([
+      { arquivo: 'cinto-bbbbbbbb.jpg', alt: 'Foto b', legenda: { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1700' } },
+      { arquivo: 'cinto-cccccccc.jpg', alt: 'Foto c', legenda: { id: 'couro', rotulo: 'Couro', ref: '1701' } },
+    ]);
+    expect(p.grade.medidas).toBeNull();
+    expect(p.grade.valores).toBeNull();
+  });
+
+  it('com uma variante sem foto, a tabela continua, com todas as linhas', () => {
+    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(3), fotos: [foto('b', 'polipropileno'), foto('c', 'couro')] }), c);
+    expect(p.fotos.map((f) => f.legenda?.id)).toEqual(['polipropileno', 'couro']);
+    expect(p.grade.medidas?.blocos.map((bloco) => bloco.map((linha) => linha.id))).toEqual([['polipropileno', 'couro', 'lona']]);
+  });
+
+  it('só uma variante fotografada: fica a foto de capa, sem legenda', () => {
+    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(2), fotos: [foto('a'), foto('b', 'polipropileno')] }), c);
+    expect(p.fotos).toEqual([{ arquivo: 'cinto-aaaaaaaa.jpg', alt: 'Foto a', legenda: null }]);
+    expect(p.grade.medidas).not.toBeNull();
+  });
+
+  it('mais de 3 variantes fotografadas: as 3 primeiras fotos, e a tabela mostra a que ficou de fora', () => {
+    const fotos = [foto('a', 'polipropileno'), foto('b', 'couro'), foto('c', 'lona'), foto('d', 'nylon')];
+    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(4), fotos }), c);
+    expect(p.fotos.map((f) => f.legenda?.rotulo)).toEqual(['Polipropileno', 'Couro', 'Lona']);
+    expect(p.grade.medidas?.blocos.flat().map((linha) => linha.id)).toEqual(['polipropileno', 'couro', 'lona', 'nylon']);
+  });
+});
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index ac14ced..a926a5e 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -191,8 +191,11 @@ describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoj
     for (const produto of c.produtos) expect(texto, produto.id).toContain(produto.nome.toUpperCase());
     expect(texto).toContain('REFS. 1593–1782');
     expect(texto).toContain('Nº 14 1782 4 × 81 cm');
+    // Nos cintos, cada cinta na sua foto, com o nome e a REF embaixo; sem a tabela "Cinta / Ref.", que as legendas já cobrem.
     expect(texto).toContain('REFS. 1727 · 1690 CINTO PARA CARPINTEIRO EM COURO CROMO');
-    expect(texto).toContain('CINTA REF. Polipropileno 1727 Couro 1690');
+    expect(texto).toContain('Polipropileno REF. 1727 Couro REF. 1690 FICHA TÉCNICA');
+    expect(texto).toContain('Polipropileno com fivela REF. 894 Couro REF. 1548 Polipropileno com fecho, cor pinhão REF. 1549 FICHA TÉCNICA');
+    expect(texto).not.toContain('CINTA REF.');
     expect(texto).toContain('COR Preto Amarelo Verde-musgo Azul Vermelho Lilás Rosa Verde Sortidas');
     // Toda página de produto (as que começam pela faixa) se lê no celular.
     completo.paginas.forEach((pagina, i) => {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  7 failed | 15 passed (22)`. As fotos ainda vêm sem `legenda` e os cintos ainda saem com a tabela "Cinta / Ref.".

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/pdf/produto.ts b/src/lib/pdf/produto.ts
index 2964440..7564698 100644
--- a/src/lib/pdf/produto.ts
+++ b/src/lib/pdf/produto.ts
@@ -4,6 +4,7 @@ import { chaveCelula } from '../grade/celulas';
 import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
 import { faixaReferencias } from '../grade/resumo';
 import { ID_SORTIDAS } from '../grade/sortidas';
+import { variantesDasFotos, type VarianteDaFoto } from '../grade/variantes';
 import { visaoDaGrade, type EixoVisao } from '../grade/visao';
 
 /** Spec da 7c, §4.2: até 5 linhas, a tabela fica num bloco só; acima disso, em 2 blocos lado a lado. */
@@ -13,6 +14,11 @@ export const LIMITE_VALORES_PDF = 60;
 /** Caracteres da nota de indisponíveis: até 2 linhas na largura da página; mais, vira o convite ao catálogo online. */
 export const LIMITE_NOTA_INDISPONIVEIS = 160;
 export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';
+/** Nos produtos com variantes fotografadas, até 3 fotos lado a lado, cada uma com a legenda. */
+export const MAXIMO_FOTOS_DE_VARIANTE = 3;
+
+/** Uma foto do PDF e, quando ela mostra uma variante, a legenda com o nome e a REF (como na galeria do site). */
+export type FotoProdutoPdf = { arquivo: string; alt: string; legenda: VarianteDaFoto | null };
 
 export type AmostraPdf = { rotulo: string; hex: string | null };
 /** `sortidas`: o eixo de cor tem as Sortidas, que fecham a lista de cores (spec da 7b, §3.2). */
@@ -35,8 +41,8 @@ export type ProdutoPdf = {
   rotuloRef: string | null;
   resumo: string;
   ficha: ItemFicha[];
-  /** A foto de capa do produto. */
-  fotos: { arquivo: string; alt: string }[];
+  /** A foto de capa ou, com 2 variantes fotografadas ou mais, a primeira foto de cada uma (até 3), com a legenda. */
+  fotos: FotoProdutoPdf[];
   grade: GradePdf;
 };
 
@@ -53,6 +59,21 @@ function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
   return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })), sortidas: valores.length < eixo.valores.length };
 }
 
+/** Com 2 variantes fotografadas ou mais, a primeira foto de cada uma, na ordem das fotos; senão, só a capa. */
+function fotosPdf(produto: Produto, c: Conteudo): FotoProdutoPdf[] {
+  const variantes = variantesDasFotos(produto, c.cores);
+  const vistas = new Set<string>();
+  const deVariantes = produto.fotos.flatMap((foto, i) => {
+    const variante = variantes[i];
+    if (!variante || vistas.has(variante.id)) return [];
+    vistas.add(variante.id);
+    return [{ arquivo: foto.arquivo, alt: foto.alt, legenda: variante }];
+  });
+  if (deVariantes.length >= 2) return deVariantes.slice(0, MAXIMO_FOTOS_DE_VARIANTE);
+  const [capa] = produto.fotos;
+  return [{ arquivo: capa.arquivo, alt: capa.alt, legenda: null }];
+}
+
 function tabelaDeMedidas(produto: Produto, c: Conteudo): TabelaMedidasPdf | null {
   const medidas = medidasDaGrade(produto.grade, c.cores);
   if (!medidas) return null;
@@ -77,8 +98,12 @@ function notaIndisponiveis(produto: Produto, c: Conteudo): string | null {
 /** O que o PDF mostra de um produto, numa página só dele (spec da 7c, §4.2). */
 export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
   const visao = visaoDaGrade(produto, c.cores);
-  const medidas = tabelaDeMedidas(produto, c);
-  const [capa] = produto.fotos;
+  const fotos = fotosPdf(produto, c);
+  // Quando cada valor do eixo principal já está numa legenda (as cintas dos cintos), a tabela e a lista de valores somem.
+  const legendados = new Set(fotos.flatMap((f) => (f.legenda ? [f.legenda.id] : [])));
+  const principal = produto.grade.principal?.valores ?? [];
+  const tudoNasLegendas = principal.length > 0 && principal.every((v) => legendados.has(v.id));
+  const medidas = tudoNasLegendas ? null : tabelaDeMedidas(produto, c);
   return {
     id: produto.id,
     nome: produto.nome,
@@ -86,10 +111,10 @@ export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
     rotuloRef: faixaReferencias(produto),
     resumo: resumoTexto(produto),
     ficha: produto.ficha,
-    fotos: [{ arquivo: capa.arquivo, alt: capa.alt }],
+    fotos,
     grade: {
       medidas,
-      valores: medidas ? null : eixoPdf(visao.principal),
+      valores: medidas || tudoNasLegendas ? null : eixoPdf(visao.principal),
       secundario: eixoPdf(visao.secundario),
       indisponiveis: notaIndisponiveis(produto, c),
     },
````

````diff
diff --git a/scripts/pdf/estilos.ts b/scripts/pdf/estilos.ts
index 8d080f4..bc24cb8 100644
--- a/scripts/pdf/estilos.ts
+++ b/scripts/pdf/estilos.ts
@@ -83,6 +83,10 @@ export const e = StyleSheet.create({
   amostraNome: { fontSize: T.dado - 1 },
   valorChip: { borderWidth: 1, borderColor: C.marinho, paddingVertical: mm(1), paddingHorizontal: mm(2), marginRight: mm(2), marginBottom: mm(2) },
 
+  legenda: { backgroundColor: C.marinho, paddingVertical: mm(1.6), paddingHorizontal: mm(2.2) },
+  legendaNome: { fontSize: T.dado - 1, fontWeight: 600, lineHeight: 1.2, color: C.papel },
+  legendaRef: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado - 1, color: C.amarelo, marginTop: mm(0.6) },
+
   nota: { fontFamily: FONTE_MONO, fontSize: T.rotulo, color: C.cinza, marginTop: mm(1.5) },
 
   tituloGrande: { fontFamily: FONTE_TITULO, fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.86 },
````

````diff
diff --git a/scripts/pdf/produtos.tsx b/scripts/pdf/produtos.tsx
index c2e9455..313f96d 100644
--- a/scripts/pdf/produtos.tsx
+++ b/scripts/pdf/produtos.tsx
@@ -1,10 +1,10 @@
 import { Image, Text, View } from '@react-pdf/renderer';
 import type { ItemFicha } from '../../src/lib/conteudo/esquemas';
 import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
-import { LINHAS_DE_UM_BLOCO, type EixoPdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
+import { LINHAS_DE_UM_BLOCO, type EixoPdf, type FotoProdutoPdf, type GradePdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
 import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
 import { plural } from '../../src/lib/texto/plural';
-import { e, FOTO, mm, T, VAO } from './estilos';
+import { e, FOTO, LARGURA_UTIL, mm, T, VAO } from './estilos';
 import { srcDaFoto, type RecursosPdf } from './fotos-pdf';
 import { Etiqueta, Folha } from './moldura';
 
@@ -19,18 +19,44 @@ function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
   );
 }
 
+/** A foto e, se for de uma variante, a legenda azul com o nome e a REF embaixo (como na galeria do site). */
+function FotoComLegenda({ foto, recursos, tamanho }: { foto: FotoProdutoPdf; recursos: RecursosPdf; tamanho: number }) {
+  return (
+    <View wrap={false} style={{ width: tamanho }}>
+      <QuadroFoto src={srcDaFoto(recursos, foto)} tamanho={tamanho} />
+      {foto.legenda ? (
+        <View style={e.legenda}>
+          <Text style={e.legendaNome}>{foto.legenda.rotulo}</Text>
+          {foto.legenda.ref ? <Text style={e.legendaRef}>REF. {foto.legenda.ref}</Text> : null}
+        </View>
+      ) : null}
+    </View>
+  );
+}
+
+function emColunas<T>(itens: T[], colunas: number): T[][] {
+  const porColuna = Math.ceil(itens.length / colunas);
+  return Array.from({ length: colunas }, (_, i) => itens.slice(i * porColuna, (i + 1) * porColuna)).filter((coluna) => coluna.length > 0);
+}
+
 /** Ficha técnica: o rótulo pequeno em cima e o valor grande embaixo (a coluna é estreita para os dois lado a lado). */
-function Ficha({ itens }: { itens: ItemFicha[] }) {
+function Ficha({ itens, colunas = 1 }: { itens: ItemFicha[]; colunas?: number }) {
   if (itens.length === 0) return null;
   return (
     <View style={e.secao}>
       <Text style={e.tituloSecao}>Ficha técnica</Text>
-      {itens.map((item, i) => (
-        <View key={i} wrap={false} style={e.fichaItem}>
-          <Text style={e.rotulo}>{item.rotulo}</Text>
-          <Text style={e.fichaValor}>{item.valor}</Text>
-        </View>
-      ))}
+      <View style={{ flexDirection: 'row', gap: VAO }}>
+        {emColunas(itens, colunas).map((coluna, i) => (
+          <View key={i} style={{ flex: 1 }}>
+            {coluna.map((item, j) => (
+              <View key={j} wrap={false} style={e.fichaItem}>
+                <Text style={e.rotulo}>{item.rotulo}</Text>
+                <Text style={e.fichaValor}>{item.valor}</Text>
+              </View>
+            ))}
+          </View>
+        ))}
+      </View>
     </View>
   );
 }
@@ -124,6 +150,25 @@ function Cabeca({ produto }: { produto: ProdutoPdf }) {
   );
 }
 
+/** Os eixos sem tabela: os de cor viram amostras; os de texto, caixinhas. */
+function eixosSemTabela(grade: GradePdf) {
+  const eixos = [grade.valores, grade.secundario].filter((eixo): eixo is EixoPdf => eixo !== null);
+  return { cores: eixos.filter((eixo) => eixo.tipo === 'cor'), textos: eixos.filter((eixo) => eixo.tipo === 'texto') };
+}
+
+/** O que vem embaixo das fotos nos dois layouts: os eixos de texto, a tabela e a nota dos indisponíveis. */
+function Complementos({ grade, textos }: { grade: GradePdf; textos: EixoPdf[] }) {
+  return (
+    <>
+      {textos.map((eixo) => (
+        <Valores key={eixo.nome} eixo={eixo} />
+      ))}
+      {grade.medidas ? <TabelaMedidas tabela={grade.medidas} /> : null}
+      {grade.indisponiveis ? <Text style={e.nota}>{grade.indisponiveis}</Text> : null}
+    </>
+  );
+}
+
 /** Sem nada embaixo da foto, ela cresce; com a tabela longa (mais de 5 linhas por bloco), encolhe para tudo caber na página. */
 function tamanhoDaFoto({ grade }: ProdutoPdf, textos: EixoPdf[]): number {
   if (!grade.medidas && textos.length === 0) return FOTO.semTabela;
@@ -131,43 +176,57 @@ function tamanhoDaFoto({ grade }: ProdutoPdf, textos: EixoPdf[]): number {
   return FOTO.normal;
 }
 
-/** A foto grande à esquerda, a ficha e as cores à direita; embaixo, os eixos de texto, a tabela e a nota dos indisponíveis. */
-function Corpo({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
-  const { grade } = produto;
-  const eixos = [grade.valores, grade.secundario].filter((eixo): eixo is EixoPdf => eixo !== null);
-  const textos = eixos.filter((eixo) => eixo.tipo === 'texto');
-  const tamanho = tamanhoDaFoto(produto, textos);
+/** Produto de uma foto: a foto grande à esquerda, a ficha e as cores à direita, o resto embaixo. */
+function UmaFoto({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
+  const { cores, textos } = eixosSemTabela(produto.grade);
   return (
     <>
       <View style={{ flexDirection: 'row', marginTop: mm(5) }}>
-        <QuadroFoto src={srcDaFoto(recursos, produto.fotos[0])} tamanho={tamanho} />
+        <FotoComLegenda foto={produto.fotos[0]} recursos={recursos} tamanho={tamanhoDaFoto(produto, textos)} />
         <View style={{ flex: 1, paddingLeft: VAO }}>
           <Ficha itens={produto.ficha} />
-          {eixos
-            .filter((eixo) => eixo.tipo === 'cor')
-            .map((eixo) => (
-              <Cores key={eixo.nome} eixo={eixo} />
-            ))}
+          {cores.map((eixo) => (
+            <Cores key={eixo.nome} eixo={eixo} />
+          ))}
         </View>
       </View>
-      {textos.map((eixo) => (
-        <Valores key={eixo.nome} eixo={eixo} />
+      <Complementos grade={produto.grade} textos={textos} />
+    </>
+  );
+}
+
+/** Produto com 2 ou 3 variantes fotografadas: as fotos lado a lado, cada uma com a legenda; a ficha em 2 colunas embaixo. */
+function ComVariantes({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
+  const { cores, textos } = eixosSemTabela(produto.grade);
+  const n = produto.fotos.length;
+  const tamanho = (LARGURA_UTIL - VAO * (n - 1)) / n;
+  return (
+    <>
+      <View style={{ flexDirection: 'row', gap: VAO, marginTop: mm(5) }}>
+        {produto.fotos.map((foto) => (
+          <FotoComLegenda key={foto.arquivo} foto={foto} recursos={recursos} tamanho={tamanho} />
+        ))}
+      </View>
+      <View style={{ marginTop: mm(6) }}>
+        <Ficha itens={produto.ficha} colunas={2} />
+      </View>
+      {cores.map((eixo) => (
+        <Cores key={eixo.nome} eixo={eixo} />
       ))}
-      {grade.medidas ? <TabelaMedidas tabela={grade.medidas} /> : null}
-      {grade.indisponiveis ? <Text style={e.nota}>{grade.indisponiveis}</Text> : null}
+      <Complementos grade={produto.grade} textos={textos} />
     </>
   );
 }
 
 type Props = { pagina: Extract<PaginaPdf, { tipo: 'produto' }>; doc: DocumentoPdf; recursos: RecursosPdf };
 
-/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, a foto, a ficha, as cores e a tabela. */
+/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, as fotos, a ficha, as cores e a tabela. */
 export function PaginaProduto({ pagina, doc, recursos }: Props) {
   const { produto } = pagina;
   return (
     <Folha faixa={`${pagina.linha} · ${produto.categoria}`} rodape={{ texto: doc.rodape, numerada: false }}>
       <Cabeca produto={produto} />
-      <Corpo produto={produto} recursos={recursos} />
+      {produto.fotos.length > 1 ? <ComVariantes produto={produto} recursos={recursos} /> : <UmaFoto produto={produto} recursos={recursos} />}
     </Folha>
   );
 }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  2 passed (2)` e `Tests  22 passed (22)`; `tsc` sem saída; suíte com `Test Files  151 passed (151)` e `Tests  1397 passed (1397)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/pdf scripts/pdf
git commit -m "feat: no PDF, cada variante fotografada na sua foto, com o nome e a REF embaixo; a tabela some quando as legendas já mostram todas"
```

---

### Task 4: o botão "Ver no catálogo online e fazer o pedido"

Cada página de produto termina com um botão amarelo, de borda e letra marinho, que abre a página do produto no site (`<SITE_URL>/p/<id>`), onde se monta o pedido. Foi sugestão do agente, e o João aprovou junto com o desenho. O botão fica no pé do conteúdo, logo acima do rodapé (`marginTop: 'auto'`). No produto que continua, ele vai para a última página dele.

**Arquivos:**
- Modificar: `src/lib/pdf/produto.ts`, `src/lib/pdf/documento.ts`, `scripts/pdf/estilos.ts`, `scripts/pdf/produtos.tsx`
- Testes que mudam: `src/lib/pdf/produto.test.ts`, `src/lib/pdf/documento.test.ts`, `scripts/pdf/gerar.test.ts`, e o ajudante `scripts/pdf/ler-pdf.ts`, que passa a dar os endereços dos links de cada página

**Interfaces:**
- Consome: `urlAbsoluta(caminho, env?)`, de `src/lib/site/url.ts`. Ela falha no build da Cloudflare sem `SITE_URL`, como o QR code.
- Produz: `ProdutoPdf.url: string` e `produtoPdf(produto, c, env?: Record<string, string | undefined>)`. O `montarDocumento` passa o `env` dele, e `PdfLido.links: string[][]`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/pdf/produto.test.ts b/src/lib/pdf/produto.test.ts
index 75a3241..e8229d6 100644
--- a/src/lib/pdf/produto.test.ts
+++ b/src/lib/pdf/produto.test.ts
@@ -4,6 +4,7 @@ import type { Grade } from '../conteudo/esquemas';
 import { NOTA_CONSULTE_COMBINACOES, produtoPdf } from './produto';
 
 const c = conteudoExemplo();
+const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
 
 function gradeComTamanhos(n: number, comRef = true): Grade {
   return {
@@ -23,8 +24,8 @@ function gradeComTamanhos(n: number, comRef = true): Grade {
 }
 
 describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
-  it('sem grade: REF geral, categoria, resumo, ficha e só a capa', () => {
-    const cinto = produtoPdf(c.produtos[0], c);
+  it('sem grade: REF geral, categoria, resumo, ficha, só a capa e o endereço do produto no site', () => {
+    const cinto = produtoPdf(c.produtos[0], c, ENV);
     expect(cinto).toEqual({
       id: 'cinto-teste',
       nome: 'Cinto Teste',
@@ -34,6 +35,7 @@ describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
       ficha: c.produtos[0].ficha,
       fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', legenda: null }],
       grade: { medidas: null, valores: null, secundario: null, indisponiveis: null },
+      url: 'https://catalogo-3yn.pages.dev/p/cinto-teste',
     });
   });
 
````

````diff
diff --git a/src/lib/pdf/documento.test.ts b/src/lib/pdf/documento.test.ts
index 58cfec9..1fdee3c 100644
--- a/src/lib/pdf/documento.test.ts
+++ b/src/lib/pdf/documento.test.ts
@@ -70,7 +70,12 @@ describe('montarDocumento', () => {
         foto: { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' },
       },
     });
-    expect(paginaCinto).toMatchObject({ tipo: 'produto', numero: 3, linha: 'Linha Profissional', produto: { id: 'cinto-teste', categoria: 'Cintos para Carpinteiro' } });
+    expect(paginaCinto).toMatchObject({
+      tipo: 'produto',
+      numero: 3,
+      linha: 'Linha Profissional',
+      produto: { id: 'cinto-teste', categoria: 'Cintos para Carpinteiro', url: 'https://catalogo-3yn.pages.dev/p/cinto-teste' },
+    });
   });
 
   it('capa do completo: o destaque, o primeiro de cada linha e depois os seguintes, sem repetir', () => {
````

````diff
diff --git a/scripts/pdf/ler-pdf.ts b/scripts/pdf/ler-pdf.ts
index 9e7a64a..9e7631d 100644
--- a/scripts/pdf/ler-pdf.ts
+++ b/scripts/pdf/ler-pdf.ts
@@ -2,11 +2,12 @@ import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
 
 /** Um pedaço de texto da página e o tamanho da letra, em pontos: no celular, cada ponto vira uns 0,63 px. */
 export type TextoPdf = { texto: string; tamanho: number };
-export type PdfLido = { paginas: string[]; textos: TextoPdf[][]; titulo: string; idioma: string | null };
+export type PdfLido = { paginas: string[]; textos: TextoPdf[][]; links: string[][]; titulo: string; idioma: string | null };
 
 /**
  * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
- * normalizados; os pedaços de texto com o tamanho da letra; e o título e o idioma dos metadados.
+ * normalizados; os pedaços de texto com o tamanho da letra; os endereços dos links de cada página;
+ * e o título e o idioma dos metadados.
  */
 export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
   // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
@@ -15,6 +16,7 @@ export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
     const pdf = await tarefa.promise;
     const paginas: string[] = [];
     const textos: TextoPdf[][] = [];
+    const links: string[][] = [];
     for (let n = 1; n <= pdf.numPages; n += 1) {
       const pagina = await pdf.getPage(n);
       const { items } = await pagina.getTextContent();
@@ -25,10 +27,12 @@ export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
           'str' in item && item.str.trim() ? [{ texto: item.str, tamanho: Math.round(Math.hypot(item.transform[0], item.transform[1]) * 10) / 10 }] : [],
         ),
       );
+      const anotacoes = (await pagina.getAnnotations()) as { subtype: string; url?: string }[];
+      links.push(anotacoes.flatMap((a) => (a.subtype === 'Link' && a.url ? [a.url] : [])));
     }
     const { info } = await pdf.getMetadata();
     const { Title, Language } = info as { Title?: string; Language?: string };
-    return { paginas, textos, titulo: Title ?? '', idioma: Language ?? null };
+    return { paginas, textos, links, titulo: Title ?? '', idioma: Language ?? null };
   } finally {
     await tarefa.destroy();
   }
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index a926a5e..351f208 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -88,7 +88,14 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(coleira).toMatch(/^LINHA PET · COLEIRAS 06 REFS\. 1593 · 1594 · 1595 COLEIRA TESTE/);
     expect(coleira).toContain('FICHA TÉCNICA MATERIAL Couro DESTORCEDOR Sim COR Natural');
     expect(coleira).toContain('COR Preto Azul Sortidas TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
-    expect(coleira).toContain('Não disponível: Nº 02 Azul');
+    expect(coleira).toContain('Não disponível: Nº 02 Azul Ver no catálogo online e fazer o pedido →');
+    // O botão de cada página de produto abre o produto no site, onde se monta o pedido.
+    expect(completo.links.slice(2, 6)).toEqual([
+      ['https://catalogo-3yn.pages.dev/p/cinto-teste'],
+      ['https://catalogo-3yn.pages.dev/p/bainha-teste'],
+      [],
+      ['https://catalogo-3yn.pages.dev/p/coleira-teste'],
+    ]);
     expect(contracapa).toContain('COMO FAZER SEU PEDIDO');
     expect(contracapa).toContain('CATÁLOGO ONLINE catalogo-3yn.pages.dev WHATSAPP (49) 3555-2636 ENDEREÇO Rua Fortunato Melotto');
     expect(contracapa).not.toContain('INSTAGRAM');
@@ -155,12 +162,14 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     const { gerados, ler } = await gerarDeTeste(conteudoComCintoLongo());
     const completo = gerados.find((p) => p.arquivo === 'catalogo-completo.pdf')!;
     expect([completo.paginas, completo.paginasNoArquivo]).toEqual([8, 9]);
-    const { paginas } = await ler('catalogo-completo.pdf');
+    const { paginas, links } = await ler('catalogo-completo.pdf');
     expect(paginas[3]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 04 REFS\. 2000–2039 CINTO LONGO/);
     // A tabela continua na página seguinte, abaixo da faixa repetida e sem partir uma linha ao meio.
     expect(paginas[4]).toMatch(/^LINHA PROFISSIONAL · CINTOS PARA CARPINTEIRO 05 Nº \d\d 20\d\d \d\d cm /);
     expect(paginas[4]).toContain('Nº 40 2039 69 cm');
     expect(paginas[4]).toContain(RODAPE);
+    // O botão de pedido fica no fim do produto, na página em que ele termina.
+    expect([links[3], links[4]]).toEqual([[], ['https://catalogo-3yn.pages.dev/p/cinto-longo']]);
     // As páginas depois dele têm o número de verdade.
     expect(paginas[5]).toMatch(/^LINHA PROFISSIONAL · BAINHAS PARA FACÃO 06 /);
     expect(paginas[6]).toContain(`LINHA PET Abertura pet. ${RODAPE} 07`);
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pdf/produto.test.ts src/lib/pdf/documento.test.ts scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  4 failed | 32 passed (36)`. Ainda não há `url`, nem o texto e o link do botão.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/pdf/produto.ts b/src/lib/pdf/produto.ts
index 7564698..2e2ac06 100644
--- a/src/lib/pdf/produto.ts
+++ b/src/lib/pdf/produto.ts
@@ -6,6 +6,7 @@ import { faixaReferencias } from '../grade/resumo';
 import { ID_SORTIDAS } from '../grade/sortidas';
 import { variantesDasFotos, type VarianteDaFoto } from '../grade/variantes';
 import { visaoDaGrade, type EixoVisao } from '../grade/visao';
+import { urlAbsoluta } from '../site/url';
 
 /** Spec da 7c, §4.2: até 5 linhas, a tabela fica num bloco só; acima disso, em 2 blocos lado a lado. */
 export const LINHAS_DE_UM_BLOCO = 5;
@@ -44,6 +45,8 @@ export type ProdutoPdf = {
   /** A foto de capa ou, com 2 variantes fotografadas ou mais, a primeira foto de cada uma (até 3), com a legenda. */
   fotos: FotoProdutoPdf[];
   grade: GradePdf;
+  /** A página do produto no site, onde se monta o pedido: o botão "Ver no catálogo online e fazer o pedido". */
+  url: string;
 };
 
 function emBlocos<T>(itens: T[], porBloco: number): T[][] {
@@ -96,7 +99,7 @@ function notaIndisponiveis(produto: Produto, c: Conteudo): string | null {
 }
 
 /** O que o PDF mostra de um produto, numa página só dele (spec da 7c, §4.2). */
-export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
+export function produtoPdf(produto: Produto, c: Conteudo, env?: Record<string, string | undefined>): ProdutoPdf {
   const visao = visaoDaGrade(produto, c.cores);
   const fotos = fotosPdf(produto, c);
   // Quando cada valor do eixo principal já está numa legenda (as cintas dos cintos), a tabela e a lista de valores somem.
@@ -118,5 +121,6 @@ export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
       secundario: eixoPdf(visao.secundario),
       indisponiveis: notaIndisponiveis(produto, c),
     },
+    url: urlAbsoluta(`/p/${produto.id}`, env),
   };
 }
````

````diff
diff --git a/src/lib/pdf/documento.ts b/src/lib/pdf/documento.ts
index aa61519..80e4402 100644
--- a/src/lib/pdf/documento.ts
+++ b/src/lib/pdf/documento.ts
@@ -113,7 +113,7 @@ export function montarDocumento(c: Conteudo, arquivoPdf: ArquivoPdf, { geradoEm,
       },
     });
     for (const produto of produtos) {
-      paginas.push({ tipo: 'produto', numero: paginas.length + 1, linha: linha.nome, produto: produtoPdf(produto, c) });
+      paginas.push({ tipo: 'produto', numero: paginas.length + 1, linha: linha.nome, produto: produtoPdf(produto, c, env) });
     }
   });
   paginas.push({ tipo: 'contracapa', numero: paginas.length + 1 });
````

````diff
diff --git a/scripts/pdf/estilos.ts b/scripts/pdf/estilos.ts
index bc24cb8..4629ea5 100644
--- a/scripts/pdf/estilos.ts
+++ b/scripts/pdf/estilos.ts
@@ -89,5 +89,20 @@ export const e = StyleSheet.create({
 
   nota: { fontFamily: FONTE_MONO, fontSize: T.rotulo, color: C.cinza, marginTop: mm(1.5) },
 
+  // O botão de pedido fica no pé do conteúdo, logo acima do rodapé.
+  pedido: { marginTop: 'auto', paddingTop: mm(5), textDecoration: 'none' },
+  pedidoBotao: {
+    flexDirection: 'row',
+    alignItems: 'center',
+    justifyContent: 'space-between',
+    backgroundColor: C.amarelo,
+    borderWidth: 1.5,
+    borderColor: C.marinho,
+    paddingVertical: mm(2.2),
+    paddingHorizontal: mm(4),
+  },
+  pedidoTexto: { fontFamily: FONTE_TEXTO, fontWeight: 600, fontSize: T.dado, color: C.marinho },
+  pedidoSeta: { fontFamily: FONTE_MONO, fontWeight: 600, fontSize: T.dado + 2, color: C.marinho },
+
   tituloGrande: { fontFamily: FONTE_TITULO, fontWeight: 800, textTransform: 'uppercase', lineHeight: 0.86 },
 });
````

````diff
diff --git a/scripts/pdf/produtos.tsx b/scripts/pdf/produtos.tsx
index 313f96d..6b5cf56 100644
--- a/scripts/pdf/produtos.tsx
+++ b/scripts/pdf/produtos.tsx
@@ -1,4 +1,4 @@
-import { Image, Text, View } from '@react-pdf/renderer';
+import { Image, Link, Text, View } from '@react-pdf/renderer';
 import type { ItemFicha } from '../../src/lib/conteudo/esquemas';
 import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
 import { LINHAS_DE_UM_BLOCO, type EixoPdf, type FotoProdutoPdf, type GradePdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
@@ -218,15 +218,28 @@ function ComVariantes({ produto, recursos }: { produto: ProdutoPdf; recursos: Re
   );
 }
 
+/** O botão amarelo que abre a página do produto no site, onde se monta o pedido (no celular, é só tocar). */
+function LinkPedido({ url }: { url: string }) {
+  return (
+    <Link src={url} style={e.pedido}>
+      <View wrap={false} style={e.pedidoBotao}>
+        <Text style={e.pedidoTexto}>Ver no catálogo online e fazer o pedido</Text>
+        <Text style={e.pedidoSeta}>→</Text>
+      </View>
+    </Link>
+  );
+}
+
 type Props = { pagina: Extract<PaginaPdf, { tipo: 'produto' }>; doc: DocumentoPdf; recursos: RecursosPdf };
 
-/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, as fotos, a ficha, as cores e a tabela. */
+/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, as fotos, a ficha, as cores, a tabela e o botão de pedido. */
 export function PaginaProduto({ pagina, doc, recursos }: Props) {
   const { produto } = pagina;
   return (
     <Folha faixa={`${pagina.linha} · ${produto.categoria}`} rodape={{ texto: doc.rodape, numerada: false }}>
       <Cabeca produto={produto} />
       {produto.fotos.length > 1 ? <ComVariantes produto={produto} recursos={recursos} /> : <UmaFoto produto={produto} recursos={recursos} />}
+      <LinkPedido url={produto.url} />
     </Folha>
   );
 }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/pdf/produto.test.ts src/lib/pdf/documento.test.ts scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  3 passed (3)` e `Tests  36 passed (36)`; `tsc` sem saída; suíte com `Test Files  151 passed (151)` e `Tests  1397 passed (1397)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/pdf scripts/pdf
git commit -m "feat: em cada página de produto do PDF, o botão amarelo \"Ver no catálogo online e fazer o pedido\" abre o produto no site"
```

---

### Task 5: a capa, as aberturas das linhas e a contracapa no azul-marinho

A abertura de cada linha, hoje clara, passa ao azul-marinho como a capa: rolando no celular, ela separa bem uma linha da outra. O título dela é papel com a última palavra amarela (72 pt), e o texto tem 16 pt. Na capa, o logo passa a 58 mm, o título a 84 pt e as 3 fotos ocupam a largura útil; o número de produtos fica em amarelo. Na contracapa, os passos têm 16 pt, os números são amarelos de 15 pt, o QR code tem 38 mm e os contatos 16 pt. Nada nessas páginas fica menor que 11 pt.

**Arquivos:**
- Modificar: `scripts/pdf/capas.tsx`, `scripts/pdf/estilos.ts`, `scripts/pdf/moldura.tsx` (o rodapé numerado da página escura)
- Testes que mudam: `scripts/pdf/gerar.test.ts`, e o ajudante `scripts/pdf/ler-pdf.ts`, que passa a dar a cor de fundo de cada página: a primeira cor de preenchimento, a do retângulo da página inteira

**Interfaces:**
- Produz: `PdfLido.fundos: (string | null)[]` (por exemplo, `'#133163'`) e os estilos `rodapeClaro` (a borda clara do rodapé nas páginas marinho) e `metaClaroGrande` (13 pt). A `Folha` passa o `escura` ao rodapé.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/scripts/pdf/ler-pdf.ts b/scripts/pdf/ler-pdf.ts
index 9e7631d..8c51981 100644
--- a/scripts/pdf/ler-pdf.ts
+++ b/scripts/pdf/ler-pdf.ts
@@ -1,13 +1,21 @@
-import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
+import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
 
 /** Um pedaço de texto da página e o tamanho da letra, em pontos: no celular, cada ponto vira uns 0,63 px. */
 export type TextoPdf = { texto: string; tamanho: number };
-export type PdfLido = { paginas: string[]; textos: TextoPdf[][]; links: string[][]; titulo: string; idioma: string | null };
+export type PdfLido = {
+  paginas: string[];
+  textos: TextoPdf[][];
+  links: string[][];
+  /** A cor de fundo de cada página ("#133163"): a primeira cor de preenchimento, a do retângulo da página inteira. */
+  fundos: (string | null)[];
+  titulo: string;
+  idioma: string | null;
+};
 
 /**
  * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
- * normalizados; os pedaços de texto com o tamanho da letra; os endereços dos links de cada página;
- * e o título e o idioma dos metadados.
+ * normalizados; os pedaços de texto com o tamanho da letra; os endereços dos links e a cor de
+ * fundo de cada página; e o título e o idioma dos metadados.
  */
 export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
   // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
@@ -17,6 +25,7 @@ export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
     const paginas: string[] = [];
     const textos: TextoPdf[][] = [];
     const links: string[][] = [];
+    const fundos: (string | null)[] = [];
     for (let n = 1; n <= pdf.numPages; n += 1) {
       const pagina = await pdf.getPage(n);
       const { items } = await pagina.getTextContent();
@@ -29,10 +38,13 @@ export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
       );
       const anotacoes = (await pagina.getAnnotations()) as { subtype: string; url?: string }[];
       links.push(anotacoes.flatMap((a) => (a.subtype === 'Link' && a.url ? [a.url] : [])));
+      const { fnArray, argsArray } = await pagina.getOperatorList();
+      const primeira = fnArray.indexOf(OPS.setFillRGBColor);
+      fundos.push(primeira >= 0 ? String(argsArray[primeira][0]) : null);
     }
     const { info } = await pdf.getMetadata();
     const { Title, Language } = info as { Title?: string; Language?: string };
-    return { paginas, textos, links, titulo: Title ?? '', idioma: Language ?? null };
+    return { paginas, textos, links, fundos, titulo: Title ?? '', idioma: Language ?? null };
   } finally {
     await tarefa.destroy();
   }
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 351f208..55fc071 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -124,6 +124,17 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(menorLetra(coleira)).toBe(10); // o rodapé
   });
 
+  it('capa, aberturas e contracapa no azul-marinho, entre as páginas de produto claras, e nada nelas menor que 11 pt', async () => {
+    const { ler } = await gerarDeTeste(conteudoExemplo());
+    const { fundos, textos } = await ler('catalogo-completo.pdf');
+    // capa, abertura da Profissional, cinto, bainha, abertura da Pet, coleira, contracapa
+    expect(fundos).toEqual(['#133163', '#133163', '#eeece6', '#eeece6', '#133163', '#eeece6', '#133163']);
+    for (const i of [0, 1, 4, 6]) expect(menorLetra(textos[i]), `página ${i + 1}`).toBeGreaterThanOrEqual(11);
+    expect(tamanhoDe(textos[1], 'Abertura profissional.')).toBe(16);
+    expect(tamanhoDe(textos[6], 'Monte a grade de tamanhos e cores de cada produto.')).toBe(16);
+    expect(tamanhoDe(textos[6], '(49) 3555-2636')).toBe(16);
+  });
+
   it('a data dos arquivos é a do build, a mesma impressa no rodapé', async () => {
     const { destinoDir } = await gerarDeTeste(conteudoExemplo());
     expect(fs.statSync(path.join(destinoDir, 'linha-pet.pdf')).mtime.toISOString()).toBe(GERADO_EM.toISOString());
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  1 failed | 10 passed (11)`. A abertura ainda é clara (`#eeece6`), e a contracapa ainda tem letra de 6,5 pt.

- [ ] **Passo 3: implemente**

````diff
diff --git a/scripts/pdf/estilos.ts b/scripts/pdf/estilos.ts
index 4629ea5..f369396 100644
--- a/scripts/pdf/estilos.ts
+++ b/scripts/pdf/estilos.ts
@@ -52,8 +52,10 @@ export const e = StyleSheet.create({
 
   rodape: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.marinho, paddingTop: mm(2), marginTop: mm(3) },
   rodapeFixo: { position: 'absolute', bottom: PAGINA.margem, left: PAGINA.margem, right: PAGINA.margem, marginTop: 0 },
+  rodapeClaro: { borderTopColor: 'rgba(244, 241, 234, 0.4)' },
   meta: { fontFamily: FONTE_MONO, fontSize: T.rodape, textTransform: 'uppercase', letterSpacing: 0.4, color: C.marinho },
   metaClaro: { fontFamily: FONTE_MONO, fontSize: T.rodape + 1, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.8)' },
+  metaClaroGrande: { fontFamily: FONTE_MONO, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.4, color: 'rgba(244, 241, 234, 0.8)' },
   quadradinho: { width: mm(3), height: mm(3), backgroundColor: C.amarelo, marginRight: mm(2.5) },
 
   etiqueta: { alignSelf: 'flex-start', backgroundColor: C.amarelo, paddingVertical: mm(1.2), paddingHorizontal: mm(2.5) },
````

````diff
diff --git a/scripts/pdf/moldura.tsx b/scripts/pdf/moldura.tsx
index e4a9032..8782ed0 100644
--- a/scripts/pdf/moldura.tsx
+++ b/scripts/pdf/moldura.tsx
@@ -38,11 +38,12 @@ function Faixa({ texto }: { texto: string }) {
 }
 
 /** "<loja> · Edição <edicao> · atualizado em <data>" e, nas páginas sem a faixa, o número da página. */
-function RodapePagina({ texto, numerada }: { texto: string; numerada: boolean }) {
+function RodapePagina({ texto, numerada, escura }: { texto: string; numerada: boolean; escura: boolean }) {
+  const estilo = escura ? e.metaClaro : e.meta;
   return (
-    <View fixed style={[e.rodape, e.rodapeFixo]}>
-      <Text style={e.meta}>{texto}</Text>
-      {numerada ? <Text style={e.meta} render={numeroDaPagina} /> : null}
+    <View fixed style={[e.rodape, e.rodapeFixo, ...(escura ? [e.rodapeClaro] : [])]}>
+      <Text style={estilo}>{texto}</Text>
+      {numerada ? <Text style={estilo} render={numeroDaPagina} /> : null}
     </View>
   );
 }
@@ -62,7 +63,7 @@ export function Folha({ escura = false, faixa, rodape, children }: PropsFolha) {
       <GradeTecnica escura={escura} />
       {faixa ? <Faixa texto={faixa} /> : null}
       <View style={{ flex: 1 }}>{children}</View>
-      {rodape ? <RodapePagina texto={rodape.texto} numerada={rodape.numerada} /> : null}
+      {rodape ? <RodapePagina texto={rodape.texto} numerada={rodape.numerada} escura={escura} /> : null}
     </Page>
   );
 }
````

````diff
diff --git a/scripts/pdf/capas.tsx b/scripts/pdf/capas.tsx
index e584aa8..f3da0a9 100644
--- a/scripts/pdf/capas.tsx
+++ b/scripts/pdf/capas.tsx
@@ -1,7 +1,7 @@
 import { Image, Link, Path, Svg, Text, View } from '@react-pdf/renderer';
 import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
 import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
-import { e, mm } from './estilos';
+import { e, LARGURA_UTIL, mm } from './estilos';
 import { FONTE_MONO } from './fontes';
 import { srcDaFoto, srcDoArquivo, type RecursosPdf } from './fotos-pdf';
 import { Folha, TituloDestacado } from './moldura';
@@ -14,15 +14,17 @@ export const PASSOS_PDF = [
   'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
 ];
 
-const BORDA_CLARA = 'rgba(244, 241, 234, 0.4)';
 const linhaCentro = { flexDirection: 'row', alignItems: 'center' } as const;
+/** As 3 fotos da capa, lado a lado na largura útil. */
+const VAO_CAPA = mm(4);
+const FOTO_CAPA = (LARGURA_UTIL - 2 * VAO_CAPA) / 3;
 
-/** Spec §11: fundo marinho com grade, logo, edição, título, subtítulo do arquivo, até 3 fotos e o número de produtos. */
+/** Capa (spec da 7c, §4.2): fundo marinho com grade, logo, edição, título com a última palavra em amarelo, até 3 fotos e o número de produtos. */
 export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosPdf }) {
   return (
     <Folha escura>
       <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
-        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(46) }} />
+        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(58) }} />
         <View style={{ alignItems: 'flex-end' }}>
           <Text style={e.metaClaro}>{doc.edicao}</Text>
           <Text style={e.metaClaro}>{doc.mesAno}</Text>
@@ -31,40 +33,40 @@ export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosP
       <View style={{ flex: 1, justifyContent: 'center' }}>
         <View style={linhaCentro}>
           <View style={e.quadradinho} />
-          <Text style={e.metaClaro}>Catálogo de atacado</Text>
+          <Text style={e.metaClaroGrande}>Catálogo de atacado</Text>
         </View>
-        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 76, marginTop: mm(5) }} />
+        <TituloDestacado texto={doc.tituloCatalogo} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 84, marginTop: mm(5) }} />
       </View>
-      <View style={{ flexDirection: 'row', gap: mm(4) }}>
+      <View style={{ flexDirection: 'row', gap: VAO_CAPA }}>
         {doc.fotosCapa.map((foto, i) => (
-          <View key={i} style={[e.quadroFoto, { width: mm(58), height: mm(58) }]}>
+          <View key={i} style={[e.quadroFoto, { width: FOTO_CAPA, height: FOTO_CAPA }]}>
             <Image src={srcDaFoto(recursos, foto)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
           </View>
         ))}
       </View>
-      <View style={[e.rodape, { borderTopColor: BORDA_CLARA, marginTop: mm(8) }]}>
-        <Text style={e.metaClaro}>{doc.subtitulo}</Text>
-        <Text style={e.metaClaro}>{doc.rotuloProdutos}</Text>
+      <View style={[e.rodape, e.rodapeClaro, { marginTop: mm(8) }]}>
+        <Text style={e.metaClaroGrande}>{doc.subtitulo}</Text>
+        <Text style={[e.metaClaroGrande, { color: C.amarelo }]}>{doc.rotuloProdutos}</Text>
       </View>
     </Folha>
   );
 }
 
-/** Spec §11: foto de abertura, "SEÇÃO 0N — N PRODUTOS", nome da linha e texto de abertura. */
+/** Abertura da linha (spec da 7c, §4.2): marinho como a capa, para separar bem uma linha da outra rolando no celular. */
 export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf, { tipo: 'abertura' }>; doc: DocumentoPdf; recursos: RecursosPdf }) {
   const { secao } = pagina;
   return (
-    <Folha rodape={{ texto: doc.rodape, numerada: true }}>
-      <View style={[e.quadroFoto, { height: mm(140) }]}>
+    <Folha escura rodape={{ texto: doc.rodape, numerada: true }}>
+      <View style={[e.quadroFoto, { height: mm(130) }]}>
         {secao.foto ? <Image src={srcDaFoto(recursos, secao.foto)} style={e.foto} /> : null}
       </View>
       <View style={{ flex: 1, justifyContent: 'flex-end' }}>
         <View style={linhaCentro}>
           <View style={e.quadradinho} />
-          <Text style={e.meta}>{secao.rotulo}</Text>
+          <Text style={e.metaClaroGrande}>{secao.rotulo}</Text>
         </View>
-        <TituloDestacado texto={secao.nome} cor={C.marinho} corDestaque={C.marinho} estilo={{ fontSize: 64, marginTop: mm(4) }} />
-        <Text style={{ fontSize: 10.5, lineHeight: 1.45, marginTop: mm(5), maxWidth: mm(130) }}>{secao.abertura}</Text>
+        <TituloDestacado texto={secao.nome} cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 72, marginTop: mm(4) }} />
+        <Text style={{ fontSize: 16, lineHeight: 1.45, marginTop: mm(5), color: C.papel }}>{secao.abertura}</Text>
       </View>
     </Folha>
   );
@@ -73,19 +75,19 @@ export function Abertura({ pagina, doc, recursos }: { pagina: Extract<PaginaPdf,
 function Contato({ rotulo, valor, href }: { rotulo: string; valor: string; href?: string }) {
   return (
     <View>
-      <Text style={[e.metaClaro, { fontSize: 6.5 }]}>{rotulo}</Text>
+      <Text style={e.metaClaro}>{rotulo}</Text>
       {href ? (
-        <Link src={href} style={{ fontSize: 10, color: C.papel, textDecoration: 'none' }}>
+        <Link src={href} style={{ fontSize: 16, color: C.papel, textDecoration: 'none' }}>
           {valor}
         </Link>
       ) : (
-        <Text style={{ fontSize: 10, color: C.papel }}>{valor}</Text>
+        <Text style={{ fontSize: 16, color: C.papel }}>{valor}</Text>
       )}
     </View>
   );
 }
 
-/** Spec §11: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram (se a loja tiver) e endereço. */
+/** Contracapa: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram (se a loja tiver) e endereço, em letra de celular. */
 export function Contracapa({ doc }: { doc: DocumentoPdf }) {
   const qr = desenharQr(doc.contato.url);
   return (
@@ -95,22 +97,22 @@ export function Contracapa({ doc }: { doc: DocumentoPdf }) {
         <Text style={e.metaClaro}>Como pedir</Text>
       </View>
       <View style={{ flex: 1, justifyContent: 'center' }}>
-        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 60 }} />
-        <View style={{ marginTop: mm(9), gap: mm(3) }}>
+        <TituloDestacado texto="Como fazer seu pedido" cor={C.papel} corDestaque={C.amarelo} estilo={{ fontSize: 64 }} />
+        <View style={{ marginTop: mm(9), gap: mm(4) }}>
           {PASSOS_PDF.map((passo, i) => (
             <View key={passo} style={{ flexDirection: 'row' }}>
-              <Text style={{ fontFamily: FONTE_MONO, fontSize: 9, color: C.amarelo, width: mm(8) }}>{String(i + 1).padStart(2, '0')}</Text>
-              <Text style={{ flex: 1, fontSize: 10.5, color: C.papel }}>{passo}</Text>
+              <Text style={{ fontFamily: FONTE_MONO, fontWeight: 600, fontSize: 15, color: C.amarelo, width: mm(11) }}>{String(i + 1).padStart(2, '0')}</Text>
+              <Text style={{ flex: 1, fontSize: 16, lineHeight: 1.35, color: C.papel }}>{passo}</Text>
             </View>
           ))}
         </View>
         <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: mm(12) }}>
           <Link src={doc.contato.url} style={{ backgroundColor: C.branco, padding: mm(5) }}>
-            <Svg width={mm(34)} height={mm(34)} viewBox={`0 0 ${qr.tamanho} ${qr.tamanho}`}>
+            <Svg width={mm(38)} height={mm(38)} viewBox={`0 0 ${qr.tamanho} ${qr.tamanho}`}>
               <Path d={qr.caminho} fill={C.marinho} />
             </Svg>
           </Link>
-          <View style={{ marginLeft: mm(7), gap: mm(3), flex: 1 }}>
+          <View style={{ marginLeft: mm(7), gap: mm(3.5), flex: 1 }}>
             <Contato rotulo="Catálogo online" valor={doc.contato.urlVisivel} href={doc.contato.url} />
             <Contato rotulo="WhatsApp" valor={doc.contato.whatsapp} href={doc.contato.linkWhatsapp} />
             {doc.contato.instagram ? <Contato rotulo="Instagram" valor={doc.contato.instagram} /> : null}
@@ -118,7 +120,7 @@ export function Contracapa({ doc }: { doc: DocumentoPdf }) {
           </View>
         </View>
       </View>
-      <View style={[e.rodape, { borderTopColor: BORDA_CLARA }]}>
+      <View style={[e.rodape, e.rodapeClaro]}>
         <Text style={e.metaClaro}>{doc.marca}</Text>
         <Text style={e.metaClaro}>{doc.edicao}</Text>
       </View>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  1 passed (1)` e `Tests  11 passed (11)`; `tsc` sem saída; suíte com `Test Files  151 passed (151)` e `Tests  1398 passed (1398)`.

- [ ] **Passo 5: olhe o PDF**

```bash
npm run pdfs
```

Esperado: `catalogo-completo.pdf: 16 páginas, 1,7 MB`, `linha-profissional.pdf: 9 páginas`, `linha-pet.pdf: 9 páginas`, sem nenhuma linha "Aviso". Abra o `public/pdf/catalogo-completo.pdf` (ou desenhe as páginas em PNG com o `pdfjs-dist` e o `@napi-rs/canvas` do projeto) e confira com a página de comparação aprovada, agora com o azul-marinho no lugar do azul do logo. A capa, as duas aberturas e a contracapa devem estar no marinho. Na página 5, o eletricista em couro atanado tem 3 fotos com as legendas "Polipropileno com fivela / REF. 894", "Couro / REF. 1548" e "Polipropileno com fecho, cor pinhão / REF. 1549". Na página 15, a coleira dupla tem os 13 tamanhos em 2 blocos, as 8 cores com as Sortidas e o botão amarelo, tudo numa página só.

- [ ] **Passo 6: commit**

```bash
git add scripts/pdf
git commit -m "feat: a capa, as aberturas das linhas e a contracapa do PDF no azul-marinho, com os destaques em amarelo e letra de celular"
```

---

### Task 6: o painel sem "Página inteira no PDF" e com os avisos do PDF novo

Todo produto tem a sua página, então a opção sai (spec §4.3). O campo `pdfPaginaInteira` sai do esquema, e um arquivo ou rascunho antigo com ele continua valendo, porque o zod descarta o campo ao ler. A seção "PDF" do editor passa a dizer "No PDF, cada produto tem uma página só dele. O que não couber continua na página seguinte." e lista os avisos. Os limites foram medidos com o gerador de verdade num produto comum (foto, 3 itens de ficha, nome de 1 ou 2 linhas), e o teste novo no `gerar.test.ts` os amarra ao PDF:

| Limite | Valor | Acima dele |
|---|---|---|
| Nome | 90 caracteres | vai para a 3ª linha (25 pt) |
| Medida | 13 caracteres | quebra a linha na tabela (com a coluna Ref.) |
| Valor da ficha | 88 caracteres | passa de 3 linhas na coluna ao lado da foto |
| Itens da ficha | 7 | a ficha fica mais alta que a foto (com 13 tamanhos) |
| Valores numa página | 18 | a tabela não cabe e o produto ocupa 2 páginas |
| Valores no PDF | 60 | o PDF mostra os 60 primeiros e avisa "+ N valores no catálogo online" |

O contador passa a dizer "acima de 90 o produto pode ocupar 2 páginas no PDF". Ele continua só avisando, sem bloquear. O `paginacao.ts` sai junto com o teste dele.

**Arquivos:**
- Modificar: `src/lib/conteudo/esquemas.ts`, `src/lib/conteudo/exemplo.ts`, `src/lib/painel/limites-pdf.ts`, `src/lib/painel/validar.ts`, `src/lib/painel/produtos.ts`, `src/componentes/painel/SecaoPdfERevisao.tsx`, `src/componentes/painel/SecaoFicha.tsx`, `src/componentes/painel/Contador.tsx`, `scripts/importar/transformar.ts`, `scripts/conteudo/mesclar-cintos.ts`, `docs/guia-do-painel.md`
- Apagar: `src/lib/pdf/paginacao.ts` e `src/lib/pdf/paginacao.test.ts`
- Testes que mudam: `src/lib/conteudo/esquemas.test.ts`, `src/lib/painel/limites-pdf.test.ts`, `src/lib/painel/validar.test.ts`, `src/lib/painel/produtos.test.ts`, `src/componentes/painel/Contador.test.tsx`, `src/componentes/painel/EditorDeProduto.test.tsx`, `src/componentes/painel/DialogoPublicar.test.tsx`, `scripts/pdf/gerar.test.ts`, `scripts/importar/transformar.test.ts`, `scripts/importar/curadoria.test.ts`, `scripts/conteudo/mesclar-cintos.test.ts`, `e2e/painel/telas/acessibilidade.spec.ts`

**Interfaces:**
- Consome: `LIMITE_VALORES_PDF = 60`, de `src/lib/pdf/produto.ts` (Task 2).
- Produz: `LIMITES_PDF = { nome: 90, medida: 13, valorDaFicha: 88, itensDaFicha: 7, valoresNumaPagina: 18, valores: 60 }` e `avisosDePdf(produto): AvisoDePdf[]`, com `campo: 'nome' | 'ficha' | 'grade'`. Saem `AJUDA_PAGINA_INTEIRA`, `maximoDeItensDeFicha`, `usaPaginaInteira`, `paginarProdutos` e os limites da meia página. O `esquemaProduto` fica sem `pdfPaginaInteira`, e a seção do editor se chama `secao-pdf`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/conteudo/esquemas.test.ts b/src/lib/conteudo/esquemas.test.ts
index 590079c..79011f0 100644
--- a/src/lib/conteudo/esquemas.test.ts
+++ b/src/lib/conteudo/esquemas.test.ts
@@ -26,6 +26,14 @@ describe('esquemaProduto', () => {
     expect(r.success).toBe(false);
     expect(r.error?.issues[0].message).toBe('Cadastre pelo menos uma foto');
   });
+
+  it('um arquivo de antes da 7c, com "pdfPaginaInteira", continua valendo e o campo some ao ler', () => {
+    for (const pdfPaginaInteira of [false, true]) {
+      const r = esquemaProduto.safeParse({ ...produtoExemplo(), pdfPaginaInteira });
+      expect(r.success).toBe(true);
+      expect(r.data).not.toHaveProperty('pdfPaginaInteira');
+    }
+  });
 });
 
 describe('esquemaFoto', () => {
````

````diff
diff --git a/src/lib/painel/limites-pdf.test.ts b/src/lib/painel/limites-pdf.test.ts
index 88d083c..0cce7d8 100644
--- a/src/lib/painel/limites-pdf.test.ts
+++ b/src/lib/painel/limites-pdf.test.ts
@@ -1,7 +1,7 @@
 import { describe, expect, it } from 'vitest';
 import { produtoExemplo } from '../conteudo/exemplo';
 import type { Grade, Produto } from '../conteudo/esquemas';
-import { AJUDA_PAGINA_INTEIRA, avisosDePdf, LIMITES_PDF, maximoDeItensDeFicha } from './limites-pdf';
+import { avisosDePdf, LIMITES_PDF } from './limites-pdf';
 
 function comValores(n: number, medida = '2 × 40 cm'): Grade {
   return {
@@ -14,72 +14,61 @@ const ficha = (n: number, valor = 'Couro') => Array.from({ length: n }, (_, i) =
 const produto = (sobrescrever: Partial<Produto> = {}) => produtoExemplo({ ficha: ficha(3), grade: comValores(5), ...sobrescrever });
 const campos = (p: Produto) => avisosDePdf(p).map((a) => a.campo);
 
-describe('limites do PDF (medidos na fase 5a)', () => {
+describe('limites do PDF (uma página por produto, medidos na fase 7c)', () => {
   it('são os números medidos com o gerador de verdade', () => {
-    expect(LIMITES_PDF).toEqual({ nome: 86, medida: 18, medidaComMuitosValores: 15, valorDaFicha: 59, valorDaFichaPaginaInteira: 128, valores: 60 });
+    expect(LIMITES_PDF).toEqual({ nome: 90, medida: 13, valorDaFicha: 88, itensDaFicha: 7, valoresNumaPagina: 18, valores: 60 });
   });
 
   it('um produto dentro dos limites não tem aviso', () => {
     expect(avisosDePdf(produto())).toEqual([]);
   });
 
-  it('o texto de ajuda diz quando o produto vai sozinho para a página inteira', () => {
-    expect(AJUDA_PAGINA_INTEIRA).toBe('O produto já vai para a página inteira do PDF com mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica.');
+  it('nome: 90 caracteres cabem em 2 linhas; 91 avisam', () => {
+    expect(avisosDePdf(produto({ nome: 'a'.repeat(90) }))).toEqual([]);
+    expect(avisosDePdf(produto({ nome: 'a'.repeat(91) }))).toEqual([
+      { campo: 'nome', mensagem: 'O nome tem 91 caracteres. Acima de 90, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.' },
+    ]);
   });
 
-  describe('nome', () => {
-    it('86 caracteres cabem; 87 avisam', () => {
-      expect(avisosDePdf(produto({ nome: 'a'.repeat(86) }))).toEqual([]);
-      expect(avisosDePdf(produto({ nome: 'a'.repeat(87) }))).toEqual([{ campo: 'nome', mensagem: 'O nome tem 87 caracteres. Acima de 86, o PDF pode estourar a página.' }]);
-    });
+  it('medida: 13 caracteres cabem numa linha da tabela; 14 avisam, citando a primeira e contando as outras', () => {
+    expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(13)) }))).toEqual([]);
+    expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(14)) }))).toEqual([
+      { campo: 'grade', mensagem: `A medida "${'x'.repeat(14)}" tem 14 caracteres (e mais 4 valores com medida longa). Acima de 13, ela quebra a linha na tabela do PDF.` },
+    ]);
   });
 
-  describe('medida', () => {
-    it('18 caracteres cabem; 19 avisam, citando a primeira e contando as outras', () => {
-      expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(18)) }))).toEqual([]);
-      const [aviso] = avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(19)) }));
-      expect(aviso.campo).toBe('grade');
-      expect(aviso.mensagem).toBe(`A medida "${'x'.repeat(19)}" tem 19 caracteres (e mais 4 valores com medida longa). Acima de 18, a tabela do PDF pode estourar a página.`);
-    });
-
-    it('na página inteira com mais de 40 valores o limite cai para 15', () => {
-      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(15)) }))).toEqual([]);
-      expect(campos(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(16)) }))).toEqual(['grade']);
-      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(30, 'x'.repeat(18)), pdfPaginaInteira: true }))).toEqual([]);
-    });
+  it('valores: até 18 cabem na tabela da página; acima disso o produto ocupa 2 páginas', () => {
+    expect(avisosDePdf(produto({ grade: comValores(18) }))).toEqual([]);
+    expect(avisosDePdf(produto({ grade: comValores(19) }))).toEqual([
+      { campo: 'grade', mensagem: 'São 19 valores no eixo principal. Acima de 18, a tabela não cabe na página do PDF e o produto ocupa 2 páginas.' },
+    ]);
   });
 
-  describe('ficha técnica', () => {
-    it('na meia página, 59 caracteres cabem e 60 avisam', () => {
-      expect(avisosDePdf(produto({ ficha: ficha(6, 'x'.repeat(59)) }))).toEqual([]);
-      expect(campos(produto({ ficha: ficha(6, 'x'.repeat(60)) }))).toEqual(['ficha']);
-    });
-
-    it('na página inteira o limite do valor sobe para 128', () => {
-      expect(avisosDePdf(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(128)) }))).toEqual([]);
-      expect(campos(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(129)) }))).toEqual(['ficha']);
-    });
-
-    it('mais de 6 itens leva o produto para a página inteira, onde o limite do valor é outro', () => {
-      expect(avisosDePdf(produto({ ficha: ficha(7, 'x'.repeat(100)) }))).toEqual([]);
-    });
+  it('mais de 60 valores: o PDF mostra os 60 primeiros (e esse é o único aviso de tamanho da tabela)', () => {
+    expect(avisosDePdf(produto({ grade: comValores(64) }))).toEqual([
+      { campo: 'grade', mensagem: 'São 64 valores no eixo principal. O PDF mostra os 60 primeiros e avisa "+ 4 valores no catálogo online".' },
+    ]);
+  });
 
-    it('quantos itens cabem depende do tamanho da tabela: 20, 15, 12 ou 6', () => {
-      expect([5, 14, 15, 30, 31, 40, 41, 60].map(maximoDeItensDeFicha)).toEqual([20, 20, 15, 15, 12, 12, 6, 6]);
-      expect(avisosDePdf(produto({ ficha: ficha(6), grade: comValores(60) }))).toEqual([]);
-      const [aviso] = avisosDePdf(produto({ ficha: ficha(7), grade: comValores(60) }));
-      expect(aviso).toEqual({ campo: 'ficha', mensagem: 'Com 60 valores na grade, cabem até 6 itens de ficha técnica no PDF (são 7).' });
-      expect(avisosDePdf(produto({ ficha: ficha(12), grade: comValores(40) }))).toEqual([]);
-      expect(campos(produto({ ficha: ficha(13), grade: comValores(40) }))).toEqual(['ficha']);
-    });
+  it('valor da ficha: 88 caracteres cabem em 3 linhas; 89 avisam', () => {
+    expect(avisosDePdf(produto({ ficha: ficha(3, 'x'.repeat(88)) }))).toEqual([]);
+    expect(avisosDePdf(produto({ ficha: ficha(3, 'x'.repeat(89)) }))).toEqual([
+      {
+        campo: 'ficha',
+        mensagem: `O valor de "Item 1" tem 89 caracteres (e mais 2 itens longos). Acima de 88, ele passa de 3 linhas na ficha do PDF e o produto pode ocupar 2 páginas.`,
+      },
+    ]);
   });
 
-  it('mais de 60 valores: o PDF mostra os 60 primeiros', () => {
-    const [aviso] = avisosDePdf(produto({ ficha: ficha(2), grade: comValores(64) }));
-    expect(aviso).toEqual({ campo: 'grade', mensagem: 'São 64 valores no eixo principal. O PDF mostra os 60 primeiros e avisa "+ 4 valores no catálogo online".' });
+  it('itens da ficha: 7 cabem ao lado da foto; 8 avisam', () => {
+    expect(avisosDePdf(produto({ ficha: ficha(7) }))).toEqual([]);
+    expect(avisosDePdf(produto({ ficha: ficha(8) }))).toEqual([
+      { campo: 'ficha', mensagem: 'São 8 itens de ficha técnica. Acima de 7, a ficha fica mais alta que a foto e o produto pode ocupar 2 páginas no PDF.' },
+    ]);
   });
 
   it('produto sem grade só confere nome e ficha', () => {
     expect(avisosDePdf(produto({ grade: { principal: null, secundario: null, indisponiveis: [] } }))).toEqual([]);
+    expect(campos(produto({ grade: { principal: null, secundario: null, indisponiveis: [] }, nome: 'a'.repeat(91), ficha: ficha(8) }))).toEqual(['nome', 'ficha']);
   });
 });
````

````diff
diff --git a/src/lib/painel/validar.test.ts b/src/lib/painel/validar.test.ts
index ed3a71e..145bc51 100644
--- a/src/lib/painel/validar.test.ts
+++ b/src/lib/painel/validar.test.ts
@@ -19,6 +19,12 @@ describe('validarTrabalho', () => {
     expect(temErro([])).toBe(false);
   });
 
+  it('um produto do rascunho guardado antes da 7c, ainda com "pdfPaginaInteira", não tem problema', () => {
+    // O IndexedDB devolve o rascunho como foi gravado, sem passar pelo zod: o campo que saiu do esquema pode vir junto.
+    const antigo = { ...coleira, nome: 'Coleira Antiga', pdfPaginaInteira: true } as Produto;
+    expect(validarTrabalho(base, definirProduto(vazio, base, antigo))).toEqual([]);
+  });
+
   it('campo obrigatório vazio: o nome do produto, a mensagem com o campo e o link para ele', () => {
     expect(erros(editar({ nome: '' }))).toEqual([
       { nivel: 'erro', onde: 'coleira-teste', mensagem: 'Nome: Campo obrigatório', href: '/admin/produto?id=coleira-teste#campo-nome' },
@@ -153,10 +159,15 @@ describe('validarTrabalho', () => {
       expect(avisos(r).map((p) => p.mensagem)).toEqual(['Referência 1727 usada mais de uma vez: cinto-teste, coleira-teste']);
     });
 
-    it('o que pode estourar a página do PDF, com link para o campo', () => {
+    it('o que pode fazer o produto ocupar 2 páginas no PDF, com link para o campo', () => {
       const r = editar({ nome: 'a'.repeat(100) });
       expect(avisos(r)).toEqual([
-        { nivel: 'aviso', onde: 'a'.repeat(100), mensagem: 'O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.', href: '/admin/produto?id=coleira-teste#campo-nome' },
+        {
+          nivel: 'aviso',
+          onde: 'a'.repeat(100),
+          mensagem: 'O nome tem 100 caracteres. Acima de 90, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.',
+          href: '/admin/produto?id=coleira-teste#campo-nome',
+        },
       ]);
       expect(temErro(validarTrabalho(base, r))).toBe(false);
     });
````

````diff
diff --git a/src/lib/painel/produtos.test.ts b/src/lib/painel/produtos.test.ts
index 93449f4..45d24c5 100644
--- a/src/lib/painel/produtos.test.ts
+++ b/src/lib/painel/produtos.test.ts
@@ -26,7 +26,7 @@ describe('idParaProduto e novoProduto', () => {
   it('um produto novo vem vazio, ativo, no fim da categoria (de 10 em 10) e só falta o que o editor pede', () => {
     const c = conteudoComColeiras();
     const p = novoProduto(c, { nome: '  Guia Nova ', linha: 'pet', categoria: 'coleiras' });
-    expect(p).toMatchObject({ id: 'guia-nova', nome: 'Guia Nova', linha: 'pet', categoria: 'coleiras', ordem: 40, ativo: true, ref: null, resumo: '', descricao: '', ficha: [], fotos: [], pdfPaginaInteira: false, revisar: [] });
+    expect(p).toMatchObject({ id: 'guia-nova', nome: 'Guia Nova', linha: 'pet', categoria: 'coleiras', ordem: 40, ativo: true, ref: null, resumo: '', descricao: '', ficha: [], fotos: [], revisar: [] });
     expect(p.grade).toEqual({ principal: null, secundario: null, indisponiveis: [] });
     const erros = esquemaProduto.safeParse(p);
     expect(erros.success).toBe(false);
````

````diff
diff --git a/src/componentes/painel/Contador.test.tsx b/src/componentes/painel/Contador.test.tsx
index e2771d7..80346dc 100644
--- a/src/componentes/painel/Contador.test.tsx
+++ b/src/componentes/painel/Contador.test.tsx
@@ -5,20 +5,20 @@ import { Contador } from './Contador';
 
 describe('Contador', () => {
   it('o número não é anunciado a cada tecla (não é uma região ao vivo); o campo o lê pela descrição', () => {
-    render(<Contador id="contador-nome" atual={12} limite={86} />);
-    const numero = screen.getByText('12/86');
+    render(<Contador id="contador-nome" atual={12} limite={90} />);
+    const numero = screen.getByText('12/90');
     expect(numero).toHaveAttribute('id', 'contador-nome');
     expect(numero).not.toHaveAttribute('aria-live');
     expect(numero).not.toHaveAttribute('role');
   });
 
   it('passar do limite do PDF é anunciado uma vez, numa região à parte; voltar para dentro do limite a esvazia', () => {
-    const { rerender } = render(<Contador id="c" atual={86} limite={86} />);
+    const { rerender } = render(<Contador id="c" atual={90} limite={90} />);
     expect(screen.getByRole('status')).toHaveTextContent(/^$/);
-    rerender(<Contador id="c" atual={87} limite={86} />);
-    expect(screen.getByRole('status')).toHaveTextContent('Passou de 86 caracteres: o PDF pode estourar a página.');
-    expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
-    rerender(<Contador id="c" atual={80} limite={86} />);
+    rerender(<Contador id="c" atual={91} limite={90} />);
+    expect(screen.getByRole('status')).toHaveTextContent('Passou de 90 caracteres: o produto pode ocupar 2 páginas no PDF.');
+    expect(screen.getByText('91/90 · acima de 90 o produto pode ocupar 2 páginas no PDF')).toBeInTheDocument();
+    rerender(<Contador id="c" atual={80} limite={90} />);
     expect(screen.getByRole('status')).toHaveTextContent(/^$/);
   });
 
````

````diff
diff --git a/src/componentes/painel/EditorDeProduto.test.tsx b/src/componentes/painel/EditorDeProduto.test.tsx
index 17b8d47..29e2fc7 100644
--- a/src/componentes/painel/EditorDeProduto.test.tsx
+++ b/src/componentes/painel/EditorDeProduto.test.tsx
@@ -37,15 +37,15 @@ describe('EditorDeProduto', () => {
       escrever('Nome', 'Coleira Dupla de Polipropileno');
       expect(produtoAtual(central).nome).toBe('Coleira Dupla de Polipropileno');
       expect(screen.getByRole('heading', { level: 1, name: 'Coleira Dupla de Polipropileno' })).toBeInTheDocument();
-      expect(screen.getByText('30/86')).toBeInTheDocument();
+      expect(screen.getByText('30/90')).toBeInTheDocument();
       expect(central.obter().alteracoes).toBe(1);
     });
 
-    it('nome acima de 86 caracteres avisa que o PDF pode estourar a página, sem impedir', async () => {
+    it('nome acima de 90 caracteres avisa que o produto pode ocupar 2 páginas no PDF, sem impedir', async () => {
       const { central } = await renderizarNoPainel(<EditorDeProduto />);
-      escrever('Nome', 'a'.repeat(87));
-      expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
-      expect(produtoAtual(central).nome).toHaveLength(87);
+      escrever('Nome', 'a'.repeat(91));
+      expect(screen.getByText('91/90 · acima de 90 o produto pode ocupar 2 páginas no PDF')).toBeInTheDocument();
+      expect(produtoAtual(central).nome).toHaveLength(91);
     });
 
     it('o resumo para em 180 caracteres e conta', async () => {
@@ -165,10 +165,10 @@ describe('EditorDeProduto', () => {
       expect(document.activeElement).toBe(descer);
     });
 
-    it('valor de ficha acima do limite da meia página avisa', async () => {
+    it('valor de ficha acima do limite do PDF avisa', async () => {
       await renderizarNoPainel(<EditorDeProduto />);
-      escrever('Valor do item 1', 'x'.repeat(60));
-      expect(screen.getByText('60/59 · acima de 59 o PDF pode estourar a página')).toBeInTheDocument();
+      escrever('Valor do item 1', 'x'.repeat(89));
+      expect(screen.getByText('89/88 · acima de 88 o produto pode ocupar 2 páginas no PDF')).toBeInTheDocument();
     });
 
     it('sem itens, sugere um exemplo', async () => {
@@ -181,19 +181,18 @@ describe('EditorDeProduto', () => {
   });
 
   describe('PDF', () => {
-    it('"Página inteira no PDF" liga e desliga, com o texto de ajuda e o que o PDF faz hoje', async () => {
-      const { central } = await renderizarNoPainel(<EditorDeProduto />);
-      expect(screen.getByText(/mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica/)).toBeInTheDocument();
-      expect(screen.getByText('Neste produto, o PDF usa meia página.')).toBeInTheDocument();
-      fireEvent.click(screen.getByLabelText('Página inteira no PDF'));
-      expect(produtoAtual(central).pdfPaginaInteira).toBe(true);
-      expect(screen.getByText('Neste produto, o PDF usa a página inteira.')).toBeInTheDocument();
+    it('diz que cada produto tem a sua página e não tem mais a opção "Página inteira no PDF"', async () => {
+      await renderizarNoPainel(<EditorDeProduto />);
+      const pdf = within(screen.getByRole('region', { name: 'PDF' }));
+      expect(pdf.getByText('No PDF, cada produto tem uma página só dele. O que não couber continua na página seguinte.')).toBeInTheDocument();
+      expect(pdf.queryByRole('checkbox')).toBeNull();
+      expect(screen.queryByLabelText('Página inteira no PDF')).toBeNull();
     });
 
-    it('lista o que pode estourar a página', async () => {
+    it('lista o que pode fazer o produto ocupar 2 páginas', async () => {
       await renderizarNoPainel(<EditorDeProduto />);
       escrever('Nome', 'a'.repeat(100));
-      const aviso = screen.getByText('O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.');
+      const aviso = screen.getByText('O nome tem 100 caracteres. Acima de 90, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.');
       // Um item de uma lista de verdade (a `ul` sem `role`), dentro da região ao vivo.
       expect(aviso.tagName).toBe('LI');
       expect(aviso.closest('ul')).not.toHaveAttribute('role');
````

````diff
diff --git a/src/componentes/painel/DialogoPublicar.test.tsx b/src/componentes/painel/DialogoPublicar.test.tsx
index 1f65175..f9cda7d 100644
--- a/src/componentes/painel/DialogoPublicar.test.tsx
+++ b/src/componentes/painel/DialogoPublicar.test.tsx
@@ -65,7 +65,7 @@ describe('DialogoPublicar', () => {
     expect(aoFechar).toHaveBeenCalled();
   });
 
-  it('um aviso (PDF pode estourar) aparece, mas não impede', async () => {
+  it('um aviso (o produto pode ocupar 2 páginas no PDF) aparece, mas não impede', async () => {
     await abrir({
       editar: (central) => {
         const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 55fc071..0c0e772 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -3,9 +3,10 @@ import path from 'node:path';
 import sharp from 'sharp';
 import { describe, expect, it } from 'vitest';
 import { obterConteudo } from '../../src/lib/conteudo/carregar';
-import type { Conteudo } from '../../src/lib/conteudo/esquemas';
+import type { Conteudo, Grade, Produto } from '../../src/lib/conteudo/esquemas';
 import { conteudoExemplo, produtoExemplo } from '../../src/lib/conteudo/exemplo';
 import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
+import { LIMITES_PDF } from '../../src/lib/painel/limites-pdf';
 import { prepararRecursosPdf, type RecursosPdf } from './fotos-pdf';
 import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './gerar';
 import { lerPdf, type TextoPdf } from './ler-pdf';
@@ -190,6 +191,62 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
   });
 });
 
+describe('os limites do painel (spec da 7c, §4.3) valem no PDF', () => {
+  const tamanhos = (n: number, medida = '4 × 81 cm'): Grade => ({
+    principal: { nome: 'Tamanho', tipo: 'texto', valores: Array.from({ length: n }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${String(i + 1).padStart(2, '0')}`, medida, ref: String(1590 + i) })) },
+    secundario: null,
+    indisponiveis: [],
+  });
+  const itens = (n: number) => Array.from({ length: n }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'Valor curto' }));
+
+  /** A Linha Pet só com um produto comum, como os do catálogo: nome de 1 linha, resumo de 1 linha, 3 itens de ficha e sem cores. */
+  async function lerProdutoComum(sobrescrever: Partial<Produto>) {
+    const c = conteudoExemplo();
+    c.produtos = [
+      ...c.produtos.filter((p) => p.linha !== 'pet'),
+      produtoExemplo({
+        id: 'coleira-comum',
+        nome: 'Coleira de couro cromo sem destorcedor',
+        resumo: 'Coleira clássica em couro cromo, resistente à água, à sujeira e ao desgaste.',
+        ficha: [
+          { rotulo: 'Couro', valor: 'Cromo' },
+          { rotulo: 'Destorcedor', valor: 'Não' },
+          { rotulo: 'Resistência', valor: 'Água, sujeira e desgaste' },
+        ],
+        grade: tamanhos(6),
+        ...sobrescrever,
+      }),
+    ];
+    const { ler } = await gerarDeTeste(c);
+    const pet = await ler('linha-pet.pdf');
+    // Sem a capa, a abertura e a contracapa: as páginas do produto.
+    return { paginas: pet.paginas.length - 3, textos: pet.textos[2] };
+  }
+
+  it('no limite, o nome fica em 2 linhas, a medida numa linha da tabela e o valor da ficha em 3 linhas', async () => {
+    const frase = 'Coleira de couro natural atanado dupla com destorcedor fivela de metal argola soldada reforçada';
+    const nome = await lerProdutoComum({ nome: frase.slice(0, LIMITES_PDF.nome) });
+    expect(nome.textos.filter((t) => t.tamanho === 25)).toHaveLength(2);
+    const medidaNoLimite = '2,5 × 47,5 cm';
+    expect(medidaNoLimite).toHaveLength(LIMITES_PDF.medida);
+    const medida = await lerProdutoComum({ grade: tamanhos(6, medidaNoLimite) });
+    expect(medida.textos.filter((t) => t.texto === medidaNoLimite)).toHaveLength(6); // as 6 linhas, sem quebrar
+    const texto = 'Couro atanado natural curtido em tanino, sem tingimento, costurado com linha sintética resistente à umidade';
+    const ficha = await lerProdutoComum({ ficha: [{ rotulo: 'Material', valor: texto.slice(0, LIMITES_PDF.valorDaFicha) }] });
+    expect(ficha.textos.filter((t) => t.tamanho === 16 && texto.includes(t.texto.trim()))).toHaveLength(3);
+  });
+
+  it(`até ${LIMITES_PDF.valoresNumaPagina} tamanhos o produto comum cabe numa página; com um a mais, ocupa 2`, async () => {
+    expect((await lerProdutoComum({ grade: tamanhos(LIMITES_PDF.valoresNumaPagina) })).paginas).toBe(1);
+    expect((await lerProdutoComum({ grade: tamanhos(LIMITES_PDF.valoresNumaPagina + 1) })).paginas).toBe(2);
+  });
+
+  it(`com 13 tamanhos, até ${LIMITES_PDF.itensDaFicha} itens de ficha cabem ao lado da foto; com um a mais, o produto ocupa 2 páginas`, async () => {
+    expect((await lerProdutoComum({ grade: tamanhos(13), ficha: itens(LIMITES_PDF.itensDaFicha) })).paginas).toBe(1);
+    expect((await lerProdutoComum({ grade: tamanhos(13), ficha: itens(LIMITES_PDF.itensDaFicha + 1) })).paginas).toBe(2);
+  });
+});
+
 describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
   it('os 12 produtos da cópia fixa: 3 PDFs com um produto por página, nada continuando e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
     const c = obterConteudo(CONTEUDO_INICIAL);
````

````diff
diff --git a/scripts/importar/transformar.test.ts b/scripts/importar/transformar.test.ts
index 680dd60..691b0c9 100644
--- a/scripts/importar/transformar.test.ts
+++ b/scripts/importar/transformar.test.ts
@@ -99,7 +99,6 @@ describe('planejarImportacao', () => {
       ref: '1656',
       revisar: ['referencia'],
       ativo: true,
-      pdfPaginaInteira: false,
     });
     expect(coleira.descricao).not.toMatch(/Tam\./);
   });
````

````diff
diff --git a/scripts/importar/curadoria.test.ts b/scripts/importar/curadoria.test.ts
index aac798a..644485a 100644
--- a/scripts/importar/curadoria.test.ts
+++ b/scripts/importar/curadoria.test.ts
@@ -20,7 +20,6 @@ function produtosDaCuradoria(): Produto[] {
     ficha: c.ficha,
     fotos: [{ arquivo: `${id}-00000000.jpg`, alt: c.nome, pontos: c.pontos ?? [] }],
     grade: c.grade ?? { principal: null, secundario: null, indisponiveis: [] },
-    pdfPaginaInteira: false,
     revisar: c.revisar,
   }));
 }
````

````diff
diff --git a/scripts/conteudo/mesclar-cintos.test.ts b/scripts/conteudo/mesclar-cintos.test.ts
index 259dc21..518219c 100644
--- a/scripts/conteudo/mesclar-cintos.test.ts
+++ b/scripts/conteudo/mesclar-cintos.test.ts
@@ -69,7 +69,6 @@ describe('mesclarProdutos', () => {
       ref: null,
       resumo: 'Cinto com cinta de polipropileno.',
       descricao: 'Cinto profissional.\n\nCuidados:\nLimpe com pano úmido;\nGuarde seco.',
-      pdfPaginaInteira: false,
     });
     expect(mesclado.grade).toEqual({
       principal: {
````

````diff
diff --git a/e2e/painel/telas/acessibilidade.spec.ts b/e2e/painel/telas/acessibilidade.spec.ts
index 9224577..622248f 100644
--- a/e2e/painel/telas/acessibilidade.spec.ts
+++ b/e2e/painel/telas/acessibilidade.spec.ts
@@ -6,7 +6,7 @@ import { entrarNoPainel, ipDeTeste } from './apoio-telas';
 test.use({ extraHTTPHeaders: ipDeTeste(31) });
 
 const COLEIRA = '/admin/produto?id=coleira-dupla-de-polipropileno';
-const NOME_LONGO = 'Coleira Dupla de Polipropileno com um Nome Comprido Demais para Caber na Meia Página do PDF';
+const NOME_LONGO = 'Coleira Dupla de Polipropileno com um Nome Comprido Demais para Caber em Duas Linhas do PDF';
 
 async function semViolacoes(page: Page) {
   expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
@@ -15,7 +15,7 @@ async function semViolacoes(page: Page) {
 test('o editor com avisos na tela: nome acima do limite do PDF, lembrete da grade, foto recusada e pontos de anatomia abertos', async ({ page }) => {
   await entrarNoPainel(page, COLEIRA);
   await page.getByLabel('Nome', { exact: true }).fill(NOME_LONGO);
-  await expect(page.getByText('acima de 86 o PDF pode estourar a página').first()).toBeVisible();
+  await expect(page.getByText('acima de 90 o produto pode ocupar 2 páginas no PDF').first()).toBeVisible();
   await page.getByLabel('Nome do eixo principal').fill('');
   await expect(page.getByText('Dê um nome ao eixo principal.')).toBeVisible();
   const fotos = page.getByRole('region', { name: 'Fotos' });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/conteudo/esquemas.test.ts src/lib/painel/limites-pdf.test.ts src/lib/painel/validar.test.ts src/lib/painel/produtos.test.ts src/componentes/painel/Contador.test.tsx src/componentes/painel/EditorDeProduto.test.tsx src/componentes/painel/DialogoPublicar.test.tsx scripts/pdf/gerar.test.ts scripts/importar/transformar.test.ts scripts/importar/curadoria.test.ts scripts/conteudo/mesclar-cintos.test.ts
```

Esperado: `Test Files  7 failed | 4 passed (11)` e `Tests  19 failed | 124 passed (143)`. Os limites, as mensagens e a seção PDF ainda são os da meia página. O campo antigo ainda é lido pelo esquema. Os testes que só tiram `pdfPaginaInteira` das expectativas já passam.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/conteudo/esquemas.ts b/src/lib/conteudo/esquemas.ts
index 8c348c0..dcb1d09 100644
--- a/src/lib/conteudo/esquemas.ts
+++ b/src/lib/conteudo/esquemas.ts
@@ -70,6 +70,10 @@ export const esquemaItemFicha = z.object({
 
 export const MARCADORES_REVISAR = ['cores', 'medidas', 'referencia', 'grade', 'ficha', 'fotos'] as const;
 
+/**
+ * Os arquivos gravados antes da fase 7c ainda têm `pdfPaginaInteira` (a opção "Página inteira no PDF" saiu: todo produto
+ * tem a sua página). O esquema descarta o campo ao ler, e o painel grava o produto sem ele na próxima publicação.
+ */
 export const esquemaProduto = z.object({
   id: esquemaId,
   nome: textoObrigatorio,
@@ -83,7 +87,6 @@ export const esquemaProduto = z.object({
   ficha: z.array(esquemaItemFicha),
   fotos: z.array(esquemaFoto).min(1, 'Cadastre pelo menos uma foto'),
   grade: esquemaGrade,
-  pdfPaginaInteira: z.boolean(),
   revisar: z.array(z.enum(MARCADORES_REVISAR)),
 });
 
````

````diff
diff --git a/src/lib/conteudo/exemplo.ts b/src/lib/conteudo/exemplo.ts
index b15aeee..3a1f283 100644
--- a/src/lib/conteudo/exemplo.ts
+++ b/src/lib/conteudo/exemplo.ts
@@ -35,7 +35,6 @@ export function produtoExemplo(sobrescrever: Partial<Produto> = {}): Produto {
     ],
     fotos: [{ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Coleira de teste', pontos: [] }],
     grade: { principal: null, secundario: null, indisponiveis: [] },
-    pdfPaginaInteira: false,
     revisar: [],
     ...sobrescrever,
   };
````

````diff
diff --git a/src/lib/painel/limites-pdf.ts b/src/lib/painel/limites-pdf.ts
index 42c69ac..ad072bb 100644
--- a/src/lib/painel/limites-pdf.ts
+++ b/src/lib/painel/limites-pdf.ts
@@ -1,78 +1,72 @@
 import type { Produto } from '../conteudo/esquemas';
-import { LIMITE_FICHA_MEIA_PAGINA, LIMITE_VALORES_MEIA_PAGINA, usaPaginaInteira } from '../pdf/paginacao';
 import { LIMITE_VALORES_PDF } from '../pdf/produto';
 
 /**
- * O que cabe numa página do PDF (spec §11), medido com o gerador de verdade na fase 5a. O build só AVISA quando uma
- * página transborda, e o painel faz o mesmo: contadores com aviso, nunca bloqueio. Os limites não são independentes
- * (é a soma das alturas que estoura), então cada número vale com o resto do produto no pior caso.
+ * O que cabe na página de um produto no PDF (spec da 7c, §4.3), medido com o gerador de verdade num produto comum
+ * (foto, 3 itens de ficha, nome de 1 ou 2 linhas). O PDF não quebra quando passa: o produto continua na página
+ * seguinte. Por isso o painel só avisa, com contadores e avisos, e nunca bloqueia.
  */
 export const LIMITES_PDF = {
-  /** O nome do produto, em 2 linhas da meia página (53 com um nome só de letras largas, como W e M). */
-  nome: 86,
-  /** A medida de um valor do eixo principal, na meia página. */
-  medida: 18,
-  /** A medida, na página inteira com muitos valores. */
-  medidaComMuitosValores: 15,
-  /** O valor de um item da ficha técnica, na meia página com 6 itens. */
-  valorDaFicha: 59,
-  /** O valor de um item da ficha técnica, na página inteira. */
-  valorDaFichaPaginaInteira: 128,
-  /** A tabela do PDF mostra até 60 valores. */
+  /** O nome em até 2 linhas (25 pt); acima disso, vai para a 3ª. */
+  nome: 90,
+  /** A medida numa linha da tabela, com a coluna Ref. */
+  medida: 13,
+  /** O valor de um item da ficha em até 3 linhas, na coluna ao lado da foto. */
+  valorDaFicha: 88,
+  /** Itens de ficha ao lado da foto, com uma tabela de 13 tamanhos embaixo. */
+  itensDaFicha: 7,
+  /** Valores do eixo principal que cabem na tabela da página. */
+  valoresNumaPagina: 18,
+  /** A tabela mostra até 60 valores; o resto fica para o catálogo online. */
   valores: LIMITE_VALORES_PDF,
 } as const;
 
-export const AJUDA_PAGINA_INTEIRA = `O produto já vai para a página inteira do PDF com mais de ${LIMITE_VALORES_MEIA_PAGINA} valores no eixo principal ou mais de ${LIMITE_FICHA_MEIA_PAGINA} itens de ficha técnica.`;
-
-/** Quantos itens de ficha cabem na página inteira, conforme o tamanho da tabela da grade. */
-export function maximoDeItensDeFicha(valores: number): number {
-  if (valores <= 14) return 20;
-  if (valores <= 30) return 15;
-  if (valores <= 40) return 12;
-  return 6;
-}
-
 export type AvisoDePdf = { campo: 'nome' | 'ficha' | 'grade'; mensagem: string };
 
-/** O que o produto tem a mais para o PDF. Só avisa: quem decide se publica assim é a pessoa. */
+/** O que o produto tem a mais para a página dele no PDF. Só avisa: quem decide se publica assim é a pessoa. */
 export function avisosDePdf(produto: Produto): AvisoDePdf[] {
   const avisos: AvisoDePdf[] = [];
   const valores = produto.grade.principal?.valores ?? [];
-  const inteira = usaPaginaInteira(produto);
 
   if (produto.nome.length > LIMITES_PDF.nome) {
-    avisos.push({ campo: 'nome', mensagem: `O nome tem ${produto.nome.length} caracteres. Acima de ${LIMITES_PDF.nome}, o PDF pode estourar a página.` });
+    avisos.push({
+      campo: 'nome',
+      mensagem: `O nome tem ${produto.nome.length} caracteres. Acima de ${LIMITES_PDF.nome}, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.`,
+    });
   }
 
-  const limiteDaMedida = inteira && valores.length > 40 ? LIMITES_PDF.medidaComMuitosValores : LIMITES_PDF.medida;
-  const medidaLonga = valores.filter((v) => (v.medida ?? '').length > limiteDaMedida);
+  const medidaLonga = valores.filter((v) => (v.medida ?? '').length > LIMITES_PDF.medida);
   if (medidaLonga.length > 0) {
     avisos.push({
       campo: 'grade',
-      mensagem: `A medida "${medidaLonga[0].medida}" tem ${medidaLonga[0].medida?.length} caracteres${medidaLonga.length > 1 ? ` (e mais ${medidaLonga.length - 1} valores com medida longa)` : ''}. Acima de ${limiteDaMedida}, a tabela do PDF pode estourar a página.`,
+      mensagem: `A medida "${medidaLonga[0].medida}" tem ${medidaLonga[0].medida?.length} caracteres${medidaLonga.length > 1 ? ` (e mais ${medidaLonga.length - 1} valores com medida longa)` : ''}. Acima de ${LIMITES_PDF.medida}, ela quebra a linha na tabela do PDF.`,
     });
   }
 
-  if (inteira && valores.length > LIMITES_PDF.valores) {
+  if (valores.length > LIMITES_PDF.valores) {
     avisos.push({
       campo: 'grade',
       mensagem: `São ${valores.length} valores no eixo principal. O PDF mostra os ${LIMITES_PDF.valores} primeiros e avisa "+ ${valores.length - LIMITES_PDF.valores} valores no catálogo online".`,
     });
+  } else if (valores.length > LIMITES_PDF.valoresNumaPagina) {
+    avisos.push({
+      campo: 'grade',
+      mensagem: `São ${valores.length} valores no eixo principal. Acima de ${LIMITES_PDF.valoresNumaPagina}, a tabela não cabe na página do PDF e o produto ocupa 2 páginas.`,
+    });
   }
 
-  const limiteDaFicha = inteira ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;
-  const fichaLonga = produto.ficha.filter((item) => item.valor.length > limiteDaFicha);
+  const fichaLonga = produto.ficha.filter((item) => item.valor.length > LIMITES_PDF.valorDaFicha);
   if (fichaLonga.length > 0) {
     avisos.push({
       campo: 'ficha',
-      mensagem: `O valor de "${fichaLonga[0].rotulo}" tem ${fichaLonga[0].valor.length} caracteres${fichaLonga.length > 1 ? ` (e mais ${fichaLonga.length - 1} itens longos)` : ''}. Acima de ${limiteDaFicha}, o PDF pode estourar a página.`,
+      mensagem: `O valor de "${fichaLonga[0].rotulo}" tem ${fichaLonga[0].valor.length} caracteres${fichaLonga.length > 1 ? ` (e mais ${fichaLonga.length - 1} itens longos)` : ''}. Acima de ${LIMITES_PDF.valorDaFicha}, ele passa de 3 linhas na ficha do PDF e o produto pode ocupar 2 páginas.`,
     });
   }
 
-  if (inteira && produto.ficha.length > maximoDeItensDeFicha(valores.length)) {
+  if (produto.ficha.length > LIMITES_PDF.itensDaFicha) {
     avisos.push({
       campo: 'ficha',
-      mensagem: `Com ${valores.length} valores na grade, cabem até ${maximoDeItensDeFicha(valores.length)} itens de ficha técnica no PDF (são ${produto.ficha.length}).`,
+      mensagem: `São ${produto.ficha.length} itens de ficha técnica. Acima de ${LIMITES_PDF.itensDaFicha}, a ficha fica mais alta que a foto e o produto pode ocupar 2 páginas no PDF.`,
     });
   }
   return avisos;
````

````diff
diff --git a/src/lib/painel/validar.ts b/src/lib/painel/validar.ts
index f70eea5..ac969e9 100644
--- a/src/lib/painel/validar.ts
+++ b/src/lib/painel/validar.ts
@@ -23,7 +23,6 @@ const ROTULO_CAMPO: Record<string, string> = {
   ficha: 'Ficha técnica',
   fotos: 'Fotos',
   grade: 'Grade',
-  pdfPaginaInteira: 'Página inteira no PDF',
   revisar: 'Revisão',
   principal: 'eixo principal',
   secundario: 'eixo secundário',
@@ -139,7 +138,7 @@ function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo)
  * Tudo o que impede (erro) ou merece atenção (aviso) no que o rascunho vai publicar: os esquemas e as regras do spec §6.4,
  * as mesmas do build, e os limites da API. A API só confere a forma do pedido, então esta é a defesa contra um conteúdo
  * que o build recusaria (e deixaria o site sem atualizar). Os avisos só cobrem o que o rascunho mexeu, para não repetir
- * o que já está publicado: "a revisar", referências repetidas e o que pode estourar a página do PDF.
+ * o que já está publicado: "a revisar", referências repetidas e o que pode fazer o produto ocupar 2 páginas no PDF.
  */
 export function validarTrabalho(base: Base, r: Rascunho): ProblemaDoPainel[] {
   const c = conteudoDeTrabalho(base, r);
````

````diff
diff --git a/src/lib/painel/produtos.ts b/src/lib/painel/produtos.ts
index 436b47d..6238853 100644
--- a/src/lib/painel/produtos.ts
+++ b/src/lib/painel/produtos.ts
@@ -31,7 +31,6 @@ export function novoProduto(conteudo: Conteudo, { nome, linha, categoria }: { no
     ficha: [],
     fotos: [],
     grade: { principal: null, secundario: null, indisponiveis: [] },
-    pdfPaginaInteira: false,
     revisar: [],
   };
 }
````

````diff
diff --git a/src/componentes/painel/SecaoPdfERevisao.tsx b/src/componentes/painel/SecaoPdfERevisao.tsx
index 31ec147..469c9b9 100644
--- a/src/componentes/painel/SecaoPdfERevisao.tsx
+++ b/src/componentes/painel/SecaoPdfERevisao.tsx
@@ -1,8 +1,7 @@
 'use client';
 
 import { MARCADORES_REVISAR, type MarcadorRevisar } from '@/lib/conteudo/esquemas';
-import { AJUDA_PAGINA_INTEIRA, avisosDePdf } from '@/lib/painel/limites-pdf';
-import { usaPaginaInteira } from '@/lib/pdf/paginacao';
+import { avisosDePdf } from '@/lib/painel/limites-pdf';
 import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
 import type { PropsDaSecao } from './SecaoBasico';
 
@@ -15,30 +14,15 @@ const ROTULO_DO_MARCADOR: Record<MarcadorRevisar, string> = {
   fotos: 'Fotos',
 };
 
-/** Seção "PDF" (spec §9.3): "Página inteira no PDF", com o que o PDF aguenta deste produto. */
-export function SecaoPdf({ produto, alterar }: PropsDaSecao) {
+/** Seção "PDF" (spec da 7c, §4.3): cada produto tem a sua página no PDF; aqui ficam os avisos do que pode não caber nela. */
+export function SecaoPdf({ produto }: PropsDaSecao) {
   const avisos = avisosDePdf(produto);
-  const inteira = usaPaginaInteira(produto);
   return (
-    <section id="campo-pdfPaginaInteira" aria-labelledby="titulo-pdf" className={CARTAO}>
+    <section id="secao-pdf" aria-labelledby="titulo-pdf" className={CARTAO}>
       <h2 id="titulo-pdf" className={TITULO_DE_SECAO}>
         PDF
       </h2>
-      <label htmlFor="campo-pagina-inteira" className="mt-3 flex min-h-11 items-start gap-3 text-sm">
-        <input
-          id="campo-pagina-inteira"
-          type="checkbox"
-          checked={produto.pdfPaginaInteira}
-          onChange={(e) => alterar((p) => ({ ...p, pdfPaginaInteira: e.target.checked }))}
-          aria-describedby="ajuda-pagina-inteira"
-          className="mt-0.5 size-5 shrink-0 accent-marinho"
-        />
-        <strong>Página inteira no PDF</strong>
-      </label>
-      <p id="ajuda-pagina-inteira" className="text-sm text-cinza">
-        {AJUDA_PAGINA_INTEIRA}
-      </p>
-      <p className="mt-2 font-mono text-xs uppercase text-marinho">{inteira ? 'Neste produto, o PDF usa a página inteira.' : 'Neste produto, o PDF usa meia página.'}</p>
+      <p className="mt-1 text-sm text-cinza">No PDF, cada produto tem uma página só dele. O que não couber continua na página seguinte.</p>
       {avisos.length > 0 && (
         // A região ao vivo fica em volta da lista: com o `role` na própria `ul`, ela deixa de ser lista e os itens ficam soltos.
         <div role="status" className={`${AVISO} mt-3`}>
````

````diff
diff --git a/src/componentes/painel/SecaoFicha.tsx b/src/componentes/painel/SecaoFicha.tsx
index 980c5ba..6a4aab3 100644
--- a/src/componentes/painel/SecaoFicha.tsx
+++ b/src/componentes/painel/SecaoFicha.tsx
@@ -2,7 +2,6 @@
 
 import { comItem, semItem, trocar } from '@/lib/painel/listas';
 import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
-import { usaPaginaInteira } from '@/lib/pdf/paginacao';
 import { BotaoDeOrdem } from './BotaoDeOrdem';
 import { BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
 import { Contador } from './Contador';
@@ -12,7 +11,6 @@ import { useChavesEstaveis } from './useChavesEstaveis';
 /** Seção "Ficha técnica" (spec §9.3): pares rótulo/valor que se adicionam, removem e reordenam. */
 export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
   const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(produto.ficha.length);
-  const limiteDoValor = usaPaginaInteira(produto) ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;
 
   return (
     <section id="campo-ficha" aria-labelledby="titulo-ficha" className={CARTAO}>
@@ -45,7 +43,7 @@ export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
                 aria-describedby={`ficha-contador-${chaves[i]}`}
                 className={CAMPO}
               />
-              <Contador id={`ficha-contador-${chaves[i]}`} atual={item.valor.length} limite={limiteDoValor} />
+              <Contador id={`ficha-contador-${chaves[i]}`} atual={item.valor.length} limite={LIMITES_PDF.valorDaFicha} />
             </div>
             <div className="flex gap-2 sm:mt-5">
               <BotaoDeOrdem
````

````diff
diff --git a/src/componentes/painel/Contador.tsx b/src/componentes/painel/Contador.tsx
index ffb1cc2..004811d 100644
--- a/src/componentes/painel/Contador.tsx
+++ b/src/componentes/painel/Contador.tsx
@@ -2,12 +2,12 @@ type Props = {
   id: string;
   atual: number;
   limite: number;
-  /** "aviso": passar do limite só avisa (o PDF pode estourar a página). "duro": o campo já impede (`maxLength`). */
+  /** "aviso": passar do limite só avisa (o produto pode ocupar 2 páginas no PDF). "duro": o campo já impede (`maxLength`). */
   tipo?: 'aviso' | 'duro';
 };
 
 /**
- * O contador "12/86" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. O número não é
+ * O contador "12/90" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. O número não é
  * uma região ao vivo (seria lido a cada tecla): o campo o lê pela descrição, e só a passagem do limite é anunciada, à parte.
  */
 export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
@@ -16,11 +16,11 @@ export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
     <>
       <p id={id} className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-erro' : 'text-cinza'}`}>
         {atual}/{limite}
-        {passou && ` · acima de ${limite} o PDF pode estourar a página`}
+        {passou && ` · acima de ${limite} o produto pode ocupar 2 páginas no PDF`}
       </p>
       {tipo === 'aviso' && (
         <span role="status" className="sr-only">
-          {passou ? `Passou de ${limite} caracteres: o PDF pode estourar a página.` : ''}
+          {passou ? `Passou de ${limite} caracteres: o produto pode ocupar 2 páginas no PDF.` : ''}
         </span>
       )}
     </>
````

````diff
diff --git a/scripts/importar/transformar.ts b/scripts/importar/transformar.ts
index 6d14bd8..2ce89fa 100644
--- a/scripts/importar/transformar.ts
+++ b/scripts/importar/transformar.ts
@@ -47,7 +47,6 @@ function montarProduto(
     ficha: cur.ficha,
     fotos: [{ arquivo, alt: cur.nome, pontos: cur.pontos ?? [] }],
     grade: cur.grade ?? { principal: null, secundario: null, indisponiveis: [] },
-    pdfPaginaInteira: false,
     revisar: cur.revisar,
   };
 }
````

````diff
diff --git a/scripts/conteudo/mesclar-cintos.ts b/scripts/conteudo/mesclar-cintos.ts
index e040a50..6b970f0 100644
--- a/scripts/conteudo/mesclar-cintos.ts
+++ b/scripts/conteudo/mesclar-cintos.ts
@@ -73,7 +73,6 @@ function mesclar(mescla: Mescla, absorvidos: Produto[]): Produto {
       secundario: null,
       indisponiveis: [],
     },
-    pdfPaginaInteira: absorvidos.some((p) => p.pdfPaginaInteira),
     revisar: MARCADORES_REVISAR.filter((m) => m === 'ficha' || absorvidos.some((p) => p.revisar.includes(m))),
   };
 }
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index de7a029..3730f94 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -38,7 +38,7 @@ Na descrição, deixe uma linha em branco entre os parágrafos e use os botões
 
 ![A seção Básico do editor, com nome, linha, categoria, REF, resumo e descrição](guia-do-painel/04-dados-basicos.png)
 
-Os contadores ao lado dos campos ("15/86") avisam quando um texto pode não caber na página do PDF. É só um aviso: dá para publicar mesmo assim.
+No PDF, cada produto tem uma página só dele. Os contadores ao lado dos campos ("15/90") avisam quando um texto pode fazer o produto ocupar 2 páginas, e a seção **PDF**, no fim do produto, lista os avisos. É só um aviso: dá para publicar mesmo assim, e o que não couber continua na página seguinte do PDF.
 
 ## 4. Fotos
 
````

E apague a meia página:

```bash
git rm src/lib/pdf/paginacao.ts src/lib/pdf/paginacao.test.ts
```

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/conteudo/esquemas.test.ts src/lib/painel/limites-pdf.test.ts src/lib/painel/validar.test.ts src/lib/painel/produtos.test.ts src/componentes/painel/Contador.test.tsx src/componentes/painel/EditorDeProduto.test.tsx src/componentes/painel/DialogoPublicar.test.tsx scripts/pdf/gerar.test.ts scripts/importar/transformar.test.ts scripts/importar/curadoria.test.ts scripts/conteudo/mesclar-cintos.test.ts
npx tsc --noEmit
npx vitest run
git grep -n "pdfPaginaInteira" -- src scripts e2e ":!scripts/fixtures"
```

Esperado: `Test Files  11 passed (11)` e `Tests  143 passed (143)`; `tsc` sem saída; suíte com `Test Files  150 passed (150)` e `Tests  1394 passed (1394)`. O `git grep` só acha o comentário do `esquemas.ts` e os 2 testes que conferem o campo antigo (`esquemas.test.ts` e `validar.test.ts`).

- [ ] **Passo 5: o editor no navegador (e2e)**

```bash
npm run build:teste
npx playwright test --project=telas --workers=4
```

Esperado: `31 passed`, inclusive o "o editor com avisos na tela…", com o contador novo e sem violação do axe.

- [ ] **Passo 6: commit**

```bash
git add src scripts e2e docs/guia-do-painel.md
git commit -m "feat: o painel sem a opção \"Página inteira no PDF\" e com os avisos do PDF novo (medidos no gerador); arquivos antigos com o campo continuam valendo"
```

---

### Task 7: as capturas do guia do painel

As 14 capturas do guia mostram o painel com as cores velhas. Elas são refeitas pelo painel de verdade, sobre a cópia fixa. O texto do guia já mudou na Task 6, com o contador "15/90".

**Arquivos:**
- Capturas refeitas: as 14 de `docs/guia-do-painel/` (`01-entrar.png` a `14-celular.png`)

**Interfaces:** nenhuma (imagens).

- [ ] **Passo 1: refaça as capturas**

```bash
npm run build:teste
npm run guia:capturas
git status --short docs/guia-do-painel
```

Esperado: as 14 capturas listadas e as 14 com `M` no `git status`.

- [ ] **Passo 2: olhe as capturas**

Abra e confira: em `02-produtos.png`, o cabeçalho azul-marinho, o botão "Novo produto" amarelo com letra marinho e os selos "A revisar" e os botões "Excluir" vermelhos. Em `04-dados-basicos.png`, o contador do nome "15/90". Em `07-ficha.png`, os contadores "5/88" e "6/88" e os botões "Remover" vermelhos.

- [ ] **Passo 3: commit**

```bash
git add docs/guia-do-painel
git commit -m "docs: as capturas do guia do painel com as cores da Pacce e os contadores novos"
```

---

### Task 8: conferência final, revisão, merge e push (com o OK do João)

- [ ] **Passo 1: tudo de novo, do zero**

```bash
npx tsc --noEmit
npx vitest run
npm run build
npm run build:teste
npx playwright test --workers=4
git diff --stat main -- package.json package-lock.json functions content scripts/fixtures
```

Esperado: `tsc` sem saída; suíte com `Test Files  150 passed (150)` e `Tests  1394 passed (1394)`; os dois builds passam, e o `npm run build` lista os 3 PDFs (`catalogo-completo.pdf: 16 páginas`) sem nenhuma linha "Aviso"; e2e com `129 passed` e `39 skipped`; o último comando sem saída (nada muda em `package.json`, lockfile, `functions/`, `content/` e na cópia fixa).

- [ ] **Passo 2: olhe as telas e o PDF**

Com o `npm run build` (o conteúdo de verdade), rode `npm run servir` e abra `http://127.0.0.1:4173`. Use `127.0.0.1`: o `localhost:4173` desta máquina pode ser outro sistema. Confira no computador e com 320 e 390 px:
- `/`: o "TRABALHO." na faixa amarela com letra marinho, sem invadir a linha de cima; os pontos A a D amarelos com borda marinho; o contador do botão Pedido amarelo depois de pôr um item;
- `/p/coleira-dupla-de-polipropileno`: as quantidades escolhidas com fundo amarelo-claro e número marinho, e o botão "Adicionar ao pedido" amarelo (ao passar o mouse, marinho com letra amarela);
- `/pedido` com os erros do formulário à vista: as mensagens em vermelho;
- o painel (`npm run painel:local`, como no guia): "Novo produto" e "Publicar agora" amarelos, e "Excluir" e "A revisar" vermelhos;
- o PDF completo (`out/pdf/catalogo-completo.pdf`): 16 páginas, como na página de comparação aprovada.

Encerre o `npm run servir` e o painel local depois, porque o Playwright reaproveita um servidor que fique na 4173.

- [ ] **Passo 3: revisão independente**

Peça a revisão da branch inteira (`git diff main...HEAD`), com este plano e a spec. Corrija o que ela achar, cada correção com o seu teste, e rode o Passo 1 de novo.

- [ ] **Passo 4: merge e push, com o OK do João**

Mostre ao João o resumo e peça o OK: o site e o painel nas cores da Pacce, o PDF novo com 16 páginas e o fim da opção "Página inteira". Com o OK:

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-7c-cores-e-pdf
git push
git branch -d fase-7c-cores-e-pdf
```

- [ ] **Passo 5: confira o site no ar**

Espere o build da Cloudflare (1 a 3 minutos) e:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o commit do merge no `versao.json` e `12 de 12 conferências passaram.` Se o `conferir` falhar com `fetch failed`, use `NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev`. Baixe o `https://catalogo-3yn.pages.dev/pdf/catalogo-completo.pdf` e confira as 16 páginas.

---

## Depois do merge

- **O João abre o PDF novo no celular**, pelo WhatsApp como o cliente, e confere: letra, fotos, os botões de pedido e as aberturas no azul-marinho.
- **Os 12 arquivos de produto continuam com `"pdfPaginaInteira": false`** até o painel regravar cada um. O campo não faz mais nada, e ninguém edita o `content/` à mão.
- **Testes em aparelho real** (Android e iPhone), junto com os da 7a e da 7b: o botão amarelo de adicionar, os erros em vermelho e o PDF no WhatsApp.
- **Próximo:** a fase 8 (área do cliente), que precisa de spec própria (spec §5).
