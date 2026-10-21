# Fase 7a: ajustes rápidos (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** os quatro itens pequenos da lista de melhorias V1. No pedido, "Comprador" vira "Contato", com exemplos nas caixas. A foto do destaque da página inicial passa a aparecer só no computador. O último cartão de cada linha ganha uma seta redonda "ver todos". E entra a marca **Pacce Coleiras**: o nome vem de Configurações, o logo vem do PDF da loja, Instagram e Facebook viram opcionais e há um campo de slogan.

**Arquitetura:** nada muda na forma do site (export estático do Next, Functions do painel, Git como banco). O nome da loja deixa de ser escrito no código: tudo o que o mostra lê `config.loja.nome`, que o painel edita. O esquema de `config.json` ganha `slogan` (opcional, padrão vazio) e aceita Instagram e Facebook vazios. O logo sai de `assets/marca/logo-pacce.pdf` por um extrator novo (`scripts/marca/logo-do-pdf.ts`, com o `pdfjs-dist` que o projeto já tem), e o `npm run logos` grava os SVGs e os ícones.

**Tecnologias:** Next.js 16 (export estático), React 19, Tailwind 4, zod 4, Vitest 5 (jsdom), Playwright 1.63, `pdfjs-dist` 6.3.289, `sharp` e `svgo` (todos já no projeto).

**Spec:** [docs/superpowers/specs/2026-10-20-melhorias-v1-design.md](../specs/2026-10-20-melhorias-v1-design.md), seção 2 (a fase 7a). O desenho original do catálogo continua valendo: [2026-10-01-catalogo-real-acessorios-design.md](../specs/2026-10-01-catalogo-real-acessorios-design.md).

## Restrições globais

- Textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- Nenhuma dependência nova: `package.json` e `package-lock.json` não mudam.
- `content/` é do painel: não edite nada lá. Antes de começar, `git fetch` e `git pull --ff-only` na `main`.
- Nenhum nome de marca escrito no código que roda: o nome vem de `config.loja.nome`; o logo, de `assets/marca/logo-pacce.pdf` pelo `npm run logos`.
- As cores do site e do PDF não mudam nesta fase (as da Pacce ficam para a fase 7c).
- Nada rola de lado com 320 px e todo alvo de toque tem pelo menos 44 px (os e2e de celular conferem).
- O `npm run conferir` continua com 12 conferências.
- Não rode duas suítes ao mesmo tempo (os testes de tela do painel ficam lentos e estouram tempo); e2e sempre com `--workers=4` (com 8, o antivírus da máquina causa timeouts).
- Merge na `main` e `git push` só com o OK do João: o push publica o site.

## Foco da revisão

1. **Celular de 320 px com o pedido cheio:** com itens, o botão do pedido ganha a contagem e fica 28 px mais largo. O cabeçalho não pode rolar de lado: o oval encolhe, sem deformar, e o link continua com 44 px. Quem confere é o e2e "o pedido com itens cabe em 320 px", na tarefa 9, sobre o cabeçalho da tarefa 7.
2. **O `content/config.json` de hoje não tem `slogan`:** o build e o painel têm de abrir com o slogan vazio, e a primeira publicação pelo painel grava `"slogan": ""`. Teste "o slogan é opcional", na tarefa 4.
3. **Instagram vazio no PDF:** `new URL('')` derrubaria o build inteiro ("Invalid URL"). Teste "loja sem Instagram", na tarefa 4.
4. **Celular baixando a foto do destaque escondida:** `display: none` não impede o download de um `<img>`. O e2e confere que o `currentSrc` é o GIF vazio (tarefa 2).
5. **A seta por cima do link esticado do cartão:** tocar na seta tem de levar à linha, e não ao produto. O e2e clica na seta e confere a URL (tarefa 3).

---

## Antes de começar

- [ ] Atualize a `main` e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git switch -c fase-7a-ajustes-rapidos
```

- [ ] Confira o PDF do logo que a loja mandou. Ele está na raiz da pasta principal do repositório e ainda não é versionado; a tarefa 7 o copia para `assets/marca/`. Use o caminho completo: se a branch estiver noutra pasta (um worktree), o arquivo não vai junto.

```bash
sha256sum "C:/APPs/PACCE COLEIRAS/catalogo/logo pdf.pdf"
```

Esperado: `ee7643f671454486306d667648164c4e0011c6a93cc0aa6da88437ba01e555f7 *C:/APPs/PACCE COLEIRAS/catalogo/logo pdf.pdf`.

- [ ] Rode a suíte uma vez, para ter o ponto de partida:

```bash
npx vitest run
```

Esperado: `Test Files  142 passed (142)` e `Tests  1271 passed (1271)`.

---

### Tarefa 1: "Comprador" vira "Contato", com exemplos dentro das caixas

**Arquivos:**
- Modificar: `src/lib/pedido/lojista.ts`, `src/lib/pedido/mensagem.ts`, `src/componentes/pedido/FormularioLojista.tsx`
- Criar: `src/componentes/pedido/FormularioLojista.test.tsx`
- Testes que mudam: `src/lib/pedido/lojista.test.ts`, `src/lib/pedido/mensagem.test.ts`, `src/componentes/pedido/EnvioPedido.test.tsx`, `e2e/pedido.spec.ts`

**Interfaces:**
- Consome: `DadosLojista` e `lojistaVazio()` de `src/lib/pedido/lojista.ts` (o campo continua `comprador`: os pedidos guardados nos navegadores seguem valendo).
- Produz: o campo `comprador` tem o rótulo (nome acessível) **"Contato"**; o erro dele é `'Informe o nome do contato.'`; a mensagem do WhatsApp tem `Cidade: <cidade>/<UF> · Contato: <nome>`. Cada caixa, menos a UF, tem um exemplo no `placeholder`.

- [ ] **Passo 1: escreva os testes**

Crie `src/componentes/pedido/FormularioLojista.test.tsx`:

````tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lojistaVazio } from '@/lib/pedido/lojista';
import { FormularioLojista } from './FormularioLojista';

const formulario = () => render(<FormularioLojista dados={lojistaVazio()} erros={{}} aoMudar={vi.fn()} />);

describe('FormularioLojista', () => {
  it('chama o comprador de "Contato", sem mudar o nome do campo guardado', () => {
    formulario();
    expect(screen.getByRole('textbox', { name: 'Contato' })).toHaveAttribute('name', 'comprador');
    expect(screen.queryByText('Comprador')).toBeNull();
  });

  it('mostra um exemplo dentro de cada caixa, e o rótulo continua dando o nome do campo', () => {
    formulario();
    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toHaveAttribute('placeholder', 'Ex.: Agropecuária Boa Vista');
    expect(screen.getByRole('textbox', { name: /^CNPJ/ })).toHaveAttribute('placeholder', 'Ex.: 12.345.678/0001-90');
    expect(screen.getByRole('textbox', { name: 'Cidade' })).toHaveAttribute('placeholder', 'Ex.: Chapecó');
    expect(screen.getByRole('textbox', { name: 'Contato' })).toHaveAttribute('placeholder', 'Ex.: Maria Souza');
    expect(screen.getByRole('textbox', { name: /^Observações/ })).toHaveAttribute(
      'placeholder',
      'Ex.: prazo de entrega, transportadora, forma de pagamento',
    );
    expect(screen.getByRole('combobox', { name: 'UF' })).not.toHaveAttribute('placeholder');
  });
});
````

Troque o erro esperado em `src/lib/pedido/lojista.test.ts`:

````diff
diff --git a/src/lib/pedido/lojista.test.ts b/src/lib/pedido/lojista.test.ts
index 9780e85..ba156f5 100644
--- a/src/lib/pedido/lojista.test.ts
+++ b/src/lib/pedido/lojista.test.ts
@@ -20,7 +20,7 @@ describe('validarLojista', () => {
       loja: 'Informe o nome da loja ou a razão social.',
       cidade: 'Informe a cidade.',
       uf: 'Escolha a UF.',
-      comprador: 'Informe o nome de quem está comprando.',
+      comprador: 'Informe o nome do contato.',
     });
   });
 
````

E "Comprador" por "Contato" na mensagem e nos campos dos testes:

````diff
diff --git a/src/lib/pedido/mensagem.test.ts b/src/lib/pedido/mensagem.test.ts
index a307c8a..1a02e11 100644
--- a/src/lib/pedido/mensagem.test.ts
+++ b/src/lib/pedido/mensagem.test.ts
@@ -73,7 +73,7 @@ describe('montarMensagem', () => {
         '*PEDIDO · Real Acessórios*',
         'Gerado em 01/10/2026 14:32 pelo catálogo online',
         'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
-        'Cidade: Chapecó/SC · Comprador: Maria',
+        'Cidade: Chapecó/SC · Contato: Maria',
         '',
         '*1) Coleira Teste*',
         'Nº 03 (Ref. 1594): Preto 10 · Azul 5',
@@ -102,7 +102,7 @@ describe('montarMensagem', () => {
         '*PEDIDO · Real Acessórios*',
         'Gerado em 01/10/2026 14:32 pelo catálogo online',
         'Loja: Pet Shop Exemplo Ltda',
-        'Cidade: Chapecó/SC · Comprador: Maria',
+        'Cidade: Chapecó/SC · Contato: Maria',
         '',
         '*1) Cinto Teste* (Ref. 1727)',
         'Quantidade: 6 un.',
````

````diff
diff --git a/src/componentes/pedido/EnvioPedido.test.tsx b/src/componentes/pedido/EnvioPedido.test.tsx
index 9ea30dd..918a0ad 100644
--- a/src/componentes/pedido/EnvioPedido.test.tsx
+++ b/src/componentes/pedido/EnvioPedido.test.tsx
@@ -33,14 +33,14 @@ function preencher() {
   digitar('Nome da loja ou razão social', 'Pet Shop Exemplo Ltda');
   digitar('Cidade', 'Chapecó');
   fireEvent.change(screen.getByRole('combobox', { name: 'UF' }), { target: { value: 'SC' } });
-  digitar('Comprador', 'Maria');
+  digitar('Contato', 'Maria');
 }
 
 const MENSAGEM = [
   '*PEDIDO · Real Acessórios*',
   'Gerado em 01/10/2026 14:32 pelo catálogo online',
   'Loja: Pet Shop Exemplo Ltda',
-  'Cidade: Chapecó/SC · Comprador: Maria',
+  'Cidade: Chapecó/SC · Contato: Maria',
   '',
   '*1) Cinto Teste* (Ref. 1727)',
   'Quantidade: 6 un.',
@@ -161,7 +161,7 @@ describe('EnvioPedido', () => {
 
   it('"Limpar pedido" pede confirmação e mantém os dados da loja', () => {
     render(<Envio />);
-    digitar('Comprador', 'Maria');
+    digitar('Contato', 'Maria');
     fireEvent.click(screen.getByRole('button', { name: 'Limpar pedido' }));
     const dialogo = screen.getByRole('dialog', { name: 'Limpar o pedido?' });
     fireEvent.click(within(dialogo).getByRole('button', { name: 'Limpar pedido' }));
````

````diff
diff --git a/e2e/pedido.spec.ts b/e2e/pedido.spec.ts
index 47cff40..d61df49 100644
--- a/e2e/pedido.spec.ts
+++ b/e2e/pedido.spec.ts
@@ -9,7 +9,7 @@ const MENSAGEM = [
   '*PEDIDO · Real Acessórios*',
   'Gerado em 01/10/2026 14:32 pelo catálogo online',
   'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
-  'Cidade: Chapecó/SC · Comprador: Maria',
+  'Cidade: Chapecó/SC · Contato: Maria',
   '',
   `*1) ${CINTO}* (Ref. 1690)`,
   'Quantidade: 6 un.',
@@ -122,7 +122,7 @@ test.describe('pedido do lojista', () => {
     await page.getByRole('textbox', { name: /^CNPJ/ }).fill('11.222.333/0001-81');
     await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
     await page.getByRole('combobox', { name: 'UF' }).selectOption('SC');
-    await page.getByRole('textbox', { name: 'Comprador' }).fill('Maria');
+    await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
     await page.getByRole('textbox', { name: /^Observações/ }).fill('entregar junto com o pedido anterior');
     await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
 
@@ -145,9 +145,9 @@ test.describe('pedido do lojista', () => {
     await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();
 
     await page.goto('/pedido');
-    await page.getByRole('textbox', { name: 'Comprador' }).fill('Maria');
+    await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
     await page.reload();
-    await expect(page.getByRole('textbox', { name: 'Comprador' })).toHaveValue('Maria');
+    await expect(page.getByRole('textbox', { name: 'Contato' })).toHaveValue('Maria');
   });
 
   test('trocar de layout preserva o que foi digitado e ainda não foi adicionado', async ({ page, isMobile }) => {
````

(O e2e roda na conferência final, tarefa 9.)

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/FormularioLojista.test.tsx src/lib/pedido/lojista.test.ts src/lib/pedido/mensagem.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  12 failed | 13 passed (25)`. O erro de `lojista.test.ts` não bate, a mensagem ainda sai com "Comprador: Maria" e os testes de tela não acham o campo: `Unable to find an accessible element with the role "textbox" and name "Contato"`.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/pedido/lojista.ts b/src/lib/pedido/lojista.ts
index 390cdf5..35aea8f 100644
--- a/src/lib/pedido/lojista.ts
+++ b/src/lib/pedido/lojista.ts
@@ -30,7 +30,7 @@ export function validarLojista(dados: DadosLojista): ErrosLojista {
   if (dados.cnpj.trim() && !cnpjValido(dados.cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números e as letras.';
   if (!dados.cidade.trim()) erros.cidade = 'Informe a cidade.';
   if (!(UFS as readonly string[]).includes(dados.uf)) erros.uf = 'Escolha a UF.';
-  if (!dados.comprador.trim()) erros.comprador = 'Informe o nome de quem está comprando.';
+  if (!dados.comprador.trim()) erros.comprador = 'Informe o nome do contato.';
   if (dados.observacoes.length > LIMITE_OBSERVACOES) erros.observacoes = `Use no máximo ${LIMITE_OBSERVACOES} caracteres.`;
   return erros;
 }
````

````diff
diff --git a/src/lib/pedido/mensagem.ts b/src/lib/pedido/mensagem.ts
index 723ab0e..c2e6754 100644
--- a/src/lib/pedido/mensagem.ts
+++ b/src/lib/pedido/mensagem.ts
@@ -19,7 +19,7 @@ export function montarMensagem({ nomeLoja, lojista, itens, agora }: DadosMensage
     `*PEDIDO · ${nomeLoja}*`,
     `Gerado em ${dataHora(agora)} pelo catálogo online`,
     `Loja: ${lojista.loja.trim()}${cnpj}`,
-    `Cidade: ${lojista.cidade.trim()}/${lojista.uf} · Comprador: ${lojista.comprador.trim()}`,
+    `Cidade: ${lojista.cidade.trim()}/${lojista.uf} · Contato: ${lojista.comprador.trim()}`,
   ];
   itens.forEach((item, i) => {
     const ref = item.produto.ref ? ` (Ref. ${item.produto.ref})` : '';
````

````diff
diff --git a/src/componentes/pedido/FormularioLojista.tsx b/src/componentes/pedido/FormularioLojista.tsx
index abbf6a1..0507b6b 100644
--- a/src/componentes/pedido/FormularioLojista.tsx
+++ b/src/componentes/pedido/FormularioLojista.tsx
@@ -6,7 +6,16 @@ type Elemento = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
 
 const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
 const CAMPO =
-  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta aria-[invalid=true]:border-caramelo-acao';
+  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta placeholder:text-cinza aria-[invalid=true]:border-caramelo-acao';
+
+/** Exemplos dentro das caixas: somem quando a pessoa digita; o rótulo continua em cima. A UF não tem. */
+const EXEMPLOS_LOJISTA: Partial<Record<CampoLojista, string>> = {
+  loja: 'Ex.: Agropecuária Boa Vista',
+  cnpj: 'Ex.: 12.345.678/0001-90',
+  cidade: 'Ex.: Chapecó',
+  comprador: 'Ex.: Maria Souza',
+  observacoes: 'Ex.: prazo de entrega, transportadora, forma de pagamento',
+};
 
 /** Campos do lojista (spec §8.7). Os ids `lojista-<campo>` recebem o foco quando há erro. */
 export function FormularioLojista({ dados, erros, aoMudar }: Props) {
@@ -17,6 +26,7 @@ export function FormularioLojista({ dados, erros, aoMudar }: Props) {
       id: `lojista-${campo}`,
       name: campo,
       value: dados[campo],
+      placeholder: EXEMPLOS_LOJISTA[campo],
       'aria-invalid': erros[campo] ? true : undefined,
       'aria-describedby': descritoPor,
       onChange: (e: ChangeEvent<Elemento>) => aoMudar(campo, e.target.value),
@@ -81,7 +91,7 @@ export function FormularioLojista({ dados, erros, aoMudar }: Props) {
       </div>
       <div>
         <label htmlFor="lojista-comprador" className={ROTULO}>
-          Comprador
+          Contato
         </label>
         <input {...ligar('comprador')} type="text" required autoComplete="name" className={CAMPO} />
         {erro('comprador')}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/FormularioLojista.test.tsx src/lib/pedido/lojista.test.ts src/lib/pedido/mensagem.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  25 passed (25)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1273 passed (1273)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/pedido src/componentes/pedido e2e/pedido.spec.ts
git commit -m "feat: no pedido, \"Comprador\" vira \"Contato\" (formulário, erro e WhatsApp), com exemplos dentro das caixas"
```

---

### Tarefa 2: a foto do destaque só no computador

**Arquivos:**
- Modificar: `src/componentes/inicio/Destaque.tsx`
- Testes que mudam: `src/componentes/inicio/Destaque.test.tsx`, `e2e/vitrine.spec.ts`

**Interfaces:**
- Produz, em `src/componentes/inicio/Destaque.tsx`: `MIDIA_DO_DESTAQUE = '(min-width: 1024px)'` e `GIF_VAZIO` (o GIF transparente de 1 px, em `data:`). A `<figure>` ganha `hidden lg:block`; a foto vem só por `<picture><source media={MIDIA_DO_DESTAQUE} srcSet=… sizes="50vw" type="image/webp">`, e o `<img>` fica com `src={GIF_VAZIO}`, sem `srcset`, com `fetchPriority="high"`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/componentes/inicio/Destaque.test.tsx b/src/componentes/inicio/Destaque.test.tsx
index d4ed382..f33f198 100644
--- a/src/componentes/inicio/Destaque.test.tsx
+++ b/src/componentes/inicio/Destaque.test.tsx
@@ -2,7 +2,7 @@
 import { render, screen } from '@testing-library/react';
 import { describe, expect, it, vi } from 'vitest';
 import { conteudoExemplo } from '@/lib/conteudo/exemplo';
-import { Destaque } from './Destaque';
+import { Destaque, GIF_VAZIO, MIDIA_DO_DESTAQUE } from './Destaque';
 
 const { produtos } = conteudoExemplo();
 const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
@@ -14,7 +14,6 @@ describe('Destaque', () => {
     const img = screen.getByAltText('Cinto de teste');
     expect(img).toHaveAttribute('width', '1000');
     expect(img).toHaveAttribute('height', '800');
-    expect(img).toHaveAttribute('src', '/img/cinto-teste-11111111-1200.webp');
     expect(screen.getByRole('link', { name: 'Ver Cinto Teste' })).toHaveAttribute('href', '/p/cinto-teste');
     const ponto = screen.getByTestId('ponto-0');
     expect(ponto).toHaveTextContent('A');
@@ -23,6 +22,23 @@ describe('Destaque', () => {
     expect(screen.getByText('REF. 1727')).toBeInTheDocument();
   });
 
+  it('só aparece no computador: abaixo de 1024 px a figura some e o <img> fica com o GIF vazio, sem baixar a foto', () => {
+    const { container } = render(<Destaque produto={cinto} dimensoes={{ largura: 1000, altura: 800 }} rotuloRef={null} />);
+    expect(container.querySelector('figure')).toHaveClass('hidden', 'lg:block');
+    expect(MIDIA_DO_DESTAQUE).toBe('(min-width: 1024px)');
+    const fonte = container.querySelector('picture > source');
+    expect(fonte).toHaveAttribute('media', MIDIA_DO_DESTAQUE);
+    expect(fonte).toHaveAttribute(
+      'srcset',
+      '/img/cinto-teste-11111111-400.webp 400w, /img/cinto-teste-11111111-800.webp 800w, /img/cinto-teste-11111111-1200.webp 1200w',
+    );
+    expect(fonte).toHaveAttribute('sizes', '50vw');
+    const img = screen.getByAltText('Cinto de teste');
+    expect(img).toHaveAttribute('src', GIF_VAZIO);
+    expect(img).not.toHaveAttribute('srcset');
+    expect(img).toHaveAttribute('fetchpriority', 'high');
+  });
+
   it('não mostra legenda quando a foto não tem pontos', () => {
     render(<Destaque produto={bainha} dimensoes={{ largura: 1000, altura: 1000 }} rotuloRef={null} />);
     expect(screen.queryByRole('list')).toBeNull();
````

No e2e, o teste do início se divide em três: as linhas (nos dois aparelhos), o destaque no computador e o destaque escondido no celular, com o `currentSrc` do GIF provando que a foto nem foi escolhida para baixar:

````diff
diff --git a/e2e/vitrine.spec.ts b/e2e/vitrine.spec.ts
index d0d5bf0..6e9a907 100644
--- a/e2e/vitrine.spec.ts
+++ b/e2e/vitrine.spec.ts
@@ -8,15 +8,31 @@ async function semViolacoesGraves(page: Page) {
 }
 
 test.describe('início', () => {
-  test('mostra a abertura, o destaque e as duas linhas com 4 cartões cada', async ({ page }) => {
+  test('mostra a abertura e as duas linhas com 4 cartões cada', async ({ page }) => {
     await page.goto('/');
     await expect(page.getByRole('heading', { level: 1 })).toContainText(/feito para o/i);
-    await expect(page.getByText('REF. 1727').first()).toBeVisible();
     await expect(page.getByRole('region', { name: /linha profissional/i }).getByRole('article')).toHaveCount(4);
     await expect(page.getByRole('region', { name: /linha pet/i }).getByRole('article')).toHaveCount(4);
     await semViolacoesGraves(page);
   });
 
+  test('no computador, mostra o destaque com a foto, os pontos e a REF', async ({ page, isMobile }) => {
+    test.skip(isMobile, 'o destaque é só do computador');
+    await page.goto('/');
+    const destaque = page.locator('figure').filter({ has: page.getByRole('link', { name: /^Ver (?!todos)/ }) });
+    await expect(destaque).toBeVisible();
+    await expect(destaque.getByText('REF. 1727')).toBeVisible();
+    await expect.poll(() => destaque.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/-\d+\.webp$/);
+  });
+
+  test('no celular, o destaque some e a foto dele nem é escolhida para baixar', async ({ page, isMobile }) => {
+    test.skip(!isMobile, 'a foto some só abaixo de 1024 px');
+    await page.goto('/');
+    const destaque = page.locator('figure').filter({ has: page.getByRole('link', { name: /^Ver (?!todos)/, includeHidden: true }) });
+    await expect(destaque).toBeHidden();
+    await expect.poll(() => destaque.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/^data:image\/gif/);
+  });
+
   test('no desktop, o menu numera as linhas e marca Pecuária como "em breve"', async ({ page, isMobile }) => {
     test.skip(isMobile, 'menu de desktop');
     await page.goto('/');
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/inicio/Destaque.test.tsx
```

Esperado: `Tests  1 failed | 3 passed (4)`. O teste novo falha em `toHaveClass("hidden lg:block")`.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/componentes/inicio/Destaque.tsx b/src/componentes/inicio/Destaque.tsx
index 25c839b..c689237 100644
--- a/src/componentes/inicio/Destaque.tsx
+++ b/src/componentes/inicio/Destaque.tsx
@@ -2,28 +2,37 @@ import Link from 'next/link';
 import { LegendaPontos, Marcador } from '@/componentes/vitrine/anatomia';
 import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
 import type { Produto } from '@/lib/conteudo/esquemas';
-import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';
+import { srcSetWebp } from '@/lib/imagens/variantes';
 
 type Props = { produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null };
 
-/** Foto do produto em destaque com réguas decorativas e pontos de anatomia (spec §7.3 e §8.2). */
+/** A partir daqui (o `lg` do Tailwind) a abertura tem duas colunas e o destaque aparece. */
+export const MIDIA_DO_DESTAQUE = '(min-width: 1024px)';
+/** Um GIF transparente de 1 px: é o que o `<img>` carrega quando a `<source>` não vale (celular e tablet em pé). */
+export const GIF_VAZIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
+
+/**
+ * Foto do produto em destaque com réguas decorativas e pontos de anatomia (spec §7.3 e §8.2). Só no computador: abaixo de
+ * 1024 px a figura some e, como a foto vem só pela `<source>` com `media`, o celular nem a baixa.
+ */
 export function Destaque({ produto, dimensoes, rotuloRef }: Props) {
   const foto = produto.fotos[0];
   return (
-    <figure className="relative pl-5 pt-5">
+    <figure className="relative hidden pl-5 pt-5 lg:block">
       <div aria-hidden="true" className="regua-horizontal absolute left-5 right-0 top-0 h-3" />
       <div aria-hidden="true" className="regua-vertical absolute bottom-0 left-0 top-5 w-3" />
       <Link href={`/p/${produto.id}`} aria-label={`Ver ${produto.nome}`} className="relative block bg-fundo-foto">
-        <img
-          src={urlWebp(foto.arquivo, 1200)}
-          srcSet={srcSetWebp(foto.arquivo)}
-          sizes="(min-width: 1024px) 50vw, 100vw"
-          width={dimensoes.largura}
-          height={dimensoes.altura}
-          alt={foto.alt}
-          fetchPriority="high"
-          className="block h-auto w-full mix-blend-multiply"
-        />
+        <picture>
+          <source media={MIDIA_DO_DESTAQUE} srcSet={srcSetWebp(foto.arquivo)} sizes="50vw" type="image/webp" />
+          <img
+            src={GIF_VAZIO}
+            width={dimensoes.largura}
+            height={dimensoes.altura}
+            alt={foto.alt}
+            fetchPriority="high"
+            className="block h-auto w-full mix-blend-multiply"
+          />
+        </picture>
         {foto.pontos.map((ponto, i) => (
           <span
             key={i}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/inicio/Destaque.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  4 passed (4)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1274 passed (1274)`.

- [ ] **Passo 5: commit**

```bash
git add src/componentes/inicio e2e/vitrine.spec.ts
git commit -m "feat: a foto do destaque da página inicial fica só no computador; abaixo de 1024 px some e o celular nem a baixa"
```

---

### Tarefa 3: a seta redonda "ver todos" no último cartão

**Arquivos:**
- Modificar: `src/componentes/vitrine/CartaoProduto.tsx`, `src/componentes/vitrine/SecaoLinha.tsx`
- Testes que mudam: `src/componentes/vitrine/SecaoLinha.test.tsx`, `e2e/vitrine.spec.ts`, `e2e/celular.spec.ts`

**Interfaces:**
- Produz, em `CartaoProduto.tsx`: `export type SetaDoCartao = { href: string; rotulo: string }` e a prop opcional `seta?: SetaDoCartao` de `CartaoProduto`. A seta é um `<Link>` com `aria-label={rotulo}`, `z-10` (por cima do link esticado do cartão), centrado na altura da foto (`-right-6`, e `sm:-right-[38px]` do `sm` em diante).
- `SecaoLinha` passa a seta ao último cartão só quando `quantidade > produtos.length`, com `rotulo` "Ver todos os N produtos da <nome da linha>" e `href` `/linha/<id>`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/componentes/vitrine/SecaoLinha.test.tsx b/src/componentes/vitrine/SecaoLinha.test.tsx
index c70b0ba..84d6dca 100644
--- a/src/componentes/vitrine/SecaoLinha.test.tsx
+++ b/src/componentes/vitrine/SecaoLinha.test.tsx
@@ -1,11 +1,32 @@
 // @vitest-environment jsdom
-import { render, screen } from '@testing-library/react';
+import { render, screen, within } from '@testing-library/react';
 import { describe, expect, it } from 'vitest';
 import { linhasVisiveis, produtosDaLinha } from '@/lib/conteudo/consultas';
 import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { SecaoLinha } from './SecaoLinha';
 
 describe('SecaoLinha', () => {
+  it('quando a linha tem mais produtos do que os mostrados, só o último cartão ganha a seta "ver todos"', () => {
+    const c = conteudoExemplo();
+    const profissional = linhasVisiveis(c)[0];
+    // A página inicial corta a lista: aqui a linha tem 2 produtos e só 1 aparece.
+    render(<SecaoLinha linhaVisivel={profissional} produtos={produtosDaLinha(c, 'profissional').slice(0, 1)} categorias={c.categorias} cores={c.cores} />);
+    const setas = screen.getAllByRole('link', { name: 'Ver todos os 2 produtos da Linha Profissional' });
+    expect(setas).toHaveLength(1);
+    expect(setas[0]).toHaveAttribute('href', '/linha/profissional');
+    const cartoes = screen.getAllByRole('article');
+    expect(within(cartoes[cartoes.length - 1]).getByRole('link', { name: /^Ver todos os/ })).toBe(setas[0]);
+    // Acima do link esticado do cartão (o resto do cartão continua abrindo o produto).
+    expect(setas[0]).toHaveClass('z-10');
+  });
+
+  it('sem produto escondido, não há seta', () => {
+    const c = conteudoExemplo();
+    const profissional = linhasVisiveis(c)[0];
+    render(<SecaoLinha linhaVisivel={profissional} produtos={produtosDaLinha(c, 'profissional')} categorias={c.categorias} cores={c.cores} />);
+    expect(screen.queryByRole('link', { name: /^Ver todos os/ })).toBeNull();
+  });
+
   it('mostra o número, o nome, o link "ver todos" e um cartão por produto', () => {
     const c = conteudoExemplo();
     const profissional = linhasVisiveis(c)[0];
````

````diff
diff --git a/e2e/vitrine.spec.ts b/e2e/vitrine.spec.ts
index 6e9a907..fa46b40 100644
--- a/e2e/vitrine.spec.ts
+++ b/e2e/vitrine.spec.ts
@@ -16,6 +16,20 @@ test.describe('início', () => {
     await semViolacoesGraves(page);
   });
 
+  test('a seta "ver todos" fica no último cartão de cada linha e leva para a linha', async ({ page }) => {
+    await page.goto('/');
+    const profissional = page.getByRole('region', { name: /linha profissional/i });
+    const seta = profissional.getByRole('article').last().getByRole('link', { name: 'Ver todos os 10 produtos da Linha Profissional' });
+    await expect(seta).toBeVisible();
+    await expect(page.getByRole('region', { name: /linha pet/i }).getByRole('link', { name: 'Ver todos os 6 produtos da Linha Pet' })).toBeVisible();
+    // A seta fica por cima da borda direita do cartão, centrada na altura da foto.
+    const cartao = await profissional.getByRole('article').last().boundingBox();
+    const caixa = await seta.boundingBox();
+    expect(caixa!.x + caixa!.width).toBeGreaterThan(cartao!.x + cartao!.width);
+    await seta.click();
+    await expect(page).toHaveURL(/\/linha\/profissional$/);
+  });
+
   test('no computador, mostra o destaque com a foto, os pontos e a REF', async ({ page, isMobile }) => {
     test.skip(isMobile, 'o destaque é só do computador');
     await page.goto('/');
````

````diff
diff --git a/e2e/celular.spec.ts b/e2e/celular.spec.ts
index 2c63380..ef8f6b8 100644
--- a/e2e/celular.spec.ts
+++ b/e2e/celular.spec.ts
@@ -40,6 +40,7 @@ test.describe('celular', () => {
       page.getByRole('link', { name: 'Instagram' }),
       page.getByRole('link', { name: 'Facebook' }),
       page.getByRole('link', { name: /ver todos/ }).first(),
+      page.getByRole('link', { name: /^Ver todos os/ }).first(),
     ];
     for (const link of links) {
       const caixa = await link.boundingBox();
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/vitrine/SecaoLinha.test.tsx
```

Esperado: `Tests  1 failed | 3 passed (4)`, com `Unable to find an accessible element with the role "link" and name "Ver todos os 2 produtos da Linha Profissional"`.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/componentes/vitrine/CartaoProduto.tsx b/src/componentes/vitrine/CartaoProduto.tsx
index 28be8ab..1a9d1b6 100644
--- a/src/componentes/vitrine/CartaoProduto.tsx
+++ b/src/componentes/vitrine/CartaoProduto.tsx
@@ -6,9 +6,29 @@ import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
 import { AmostrasCor } from './AmostrasCor';
 import { Foto } from './Foto';
 
-type Props = { produto: Produto; categoriaNome: string; cores: Cor[]; nivelTitulo?: 2 | 3 };
+/** A seta redonda "ver todos" que a página inicial põe no último cartão da linha. */
+export type SetaDoCartao = { href: string; rotulo: string };
+type Props = { produto: Produto; categoriaNome: string; cores: Cor[]; nivelTitulo?: 2 | 3; seta?: SetaDoCartao };
 export type Informacao = { rotulo: string; valor: ReactNode };
 
+/**
+ * Centrada na altura da foto, sobre a borda direita do cartão. No celular passa só 12 px da borda (a margem da página é de
+ * 16 px e não pode rolar de lado); do `sm` em diante, metade dela (22 px, numa margem de 24 px).
+ */
+function Seta({ href, rotulo }: SetaDoCartao) {
+  return (
+    <Link
+      href={href}
+      aria-label={rotulo}
+      className="absolute -right-6 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-marinho text-papel shadow-lg ring-2 ring-papel hover:bg-caramelo-acao sm:-right-[38px]"
+    >
+      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
+        <path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="square" />
+      </svg>
+    </Link>
+  );
+}
+
 export function informacoesDoCartao(produto: Produto, cores: Cor[]): Informacao[] {
   if (!produto.grade.principal) {
     return produto.ficha.slice(0, 2).map((item) => ({ rotulo: item.rotulo, valor: item.valor }));
@@ -21,7 +41,7 @@ export function informacoesDoCartao(produto: Produto, cores: Cor[]): Informacao[
   return lista;
 }
 
-export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3 }: Props) {
+export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3, seta }: Props) {
   const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
   const foto = produto.fotos[0];
   const lista = informacoesDoCartao(produto, cores);
@@ -32,7 +52,10 @@ export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3 }
         <span className="font-semibold text-marinho">{faixaReferencias(produto)}</span>
         <span className="text-right text-cinza">{categoriaNome}</span>
       </div>
-      <Foto arquivo={foto.arquivo} alt={foto.alt} sizes="(min-width: 1024px) 22vw, 46vw" />
+      <div className="relative">
+        <Foto arquivo={foto.arquivo} alt={foto.alt} sizes="(min-width: 1024px) 22vw, 46vw" />
+        {seta && <Seta {...seta} />}
+      </div>
       <Titulo className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">
         {/* Link esticado: o cartão todo, foto incluída, abre a página do produto. */}
         <Link href={`/p/${produto.id}`} className="after:absolute after:inset-0 hover:underline">
````

````diff
diff --git a/src/componentes/vitrine/SecaoLinha.tsx b/src/componentes/vitrine/SecaoLinha.tsx
index aaddf0f..e207ee8 100644
--- a/src/componentes/vitrine/SecaoLinha.tsx
+++ b/src/componentes/vitrine/SecaoLinha.tsx
@@ -1,15 +1,20 @@
 import Link from 'next/link';
 import type { LinhaVisivel } from '@/lib/conteudo/consultas';
 import type { Categoria, Cor, Produto } from '@/lib/conteudo/esquemas';
-import { contagem } from '@/lib/texto/plural';
-import { CartaoProduto } from './CartaoProduto';
+import { contagem, plural } from '@/lib/texto/plural';
+import { CartaoProduto, type SetaDoCartao } from './CartaoProduto';
 import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from './classes';
 
 type Props = { linhaVisivel: LinhaVisivel; produtos: Produto[]; categorias: Categoria[]; cores: Cor[] };
 
+/** Uma linha na página inicial. Se a linha tem mais produtos do que os mostrados, o último cartão ganha a seta "ver todos". */
 export function SecaoLinha({ linhaVisivel, produtos, categorias, cores }: Props) {
   const { linha, numero, quantidade } = linhaVisivel;
   const nomeCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
+  const seta: SetaDoCartao | undefined =
+    quantidade > produtos.length
+      ? { href: `/linha/${linha.id}`, rotulo: `Ver todos os ${quantidade} ${plural(quantidade, 'produto', 'produtos')} da ${linha.nome}` }
+      : undefined;
   return (
     <section aria-labelledby={`linha-${linha.id}`} className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
       <div className="flex flex-wrap items-baseline justify-between gap-2">
@@ -21,9 +26,14 @@ export function SecaoLinha({ linhaVisivel, produtos, categorias, cores }: Props)
         </Link>
       </div>
       <ul className={`mt-4 ${CLASSE_GRADE_CARTOES}`}>
-        {produtos.map((produto) => (
+        {produtos.map((produto, i) => (
           <li key={produto.id} className={CLASSE_CELULA_CARTAO}>
-            <CartaoProduto produto={produto} categoriaNome={nomeCategoria.get(produto.categoria) ?? ''} cores={cores} />
+            <CartaoProduto
+              produto={produto}
+              categoriaNome={nomeCategoria.get(produto.categoria) ?? ''}
+              cores={cores}
+              seta={i === produtos.length - 1 ? seta : undefined}
+            />
           </li>
         ))}
       </ul>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/vitrine/SecaoLinha.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  4 passed (4)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1276 passed (1276)`.

- [ ] **Passo 5: commit**

```bash
git add src/componentes/vitrine e2e/vitrine.spec.ts e2e/celular.spec.ts
git commit -m "feat: na página inicial, o último cartão de cada linha ganha a seta redonda \"ver todos\" quando a linha tem mais produtos"
```

---

### Tarefa 4: Instagram e Facebook opcionais, e o slogan em Configurações

**Arquivos:**
- Modificar: `src/lib/conteudo/esquemas.ts`, `src/lib/conteudo/exemplo.ts`, `scripts/importar/curadoria.ts`, `src/componentes/layout/Rodape.tsx`, `src/componentes/painel/TelaDeConfiguracoes.tsx`, `src/lib/pdf/documento.ts`, `scripts/pdf/capas.tsx`
- Testes que mudam: `src/lib/conteudo/esquemas.test.ts`, `src/componentes/layout/Rodape.test.tsx`, `src/componentes/painel/TelaDeConfiguracoes.test.tsx`, `src/lib/pdf/documento.test.ts`

**Interfaces:**
- Produz: `esquemaConfig.loja.instagram` e `.facebook` aceitam `''` ou um endereço (`z.union([z.literal(''), z.url()])`; o erro de um texto que não é endereço continua `'Formato do URL inválido'`). `esquemaConfig.loja.slogan` é `z.string().default('')`, então `Config['loja']['slogan']` é `string` e um `config.json` sem o campo vale com `''`.
- Produz: `ContatoPdf['instagram']: string | null` (null quando a loja não tem). `DocumentoPdf['marca']` vira `"<nome> · desde <ano>"` mais `" · <slogan>"` quando o slogan não está vazio.
- Rodapé do site: mostra o slogan (se houver) no bloco da marca e só as redes preenchidas. Painel: campo "Slogan (opcional)" e a dica das redes "O endereço completo, começando por https://. Deixe vazio se a loja não tiver."

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/conteudo/esquemas.test.ts b/src/lib/conteudo/esquemas.test.ts
index 40d87b5..a3ef184 100644
--- a/src/lib/conteudo/esquemas.test.ts
+++ b/src/lib/conteudo/esquemas.test.ts
@@ -50,4 +50,18 @@ describe('esquemaConfig', () => {
     const formatado = { ...config, loja: { ...config.loja, whatsapp: '(49) 3555-2636' } };
     expect(esquemaConfig.safeParse(formatado).success).toBe(false);
   });
+
+  it('Instagram e Facebook aceitam vazio (a loja não tem a rede), mas não um texto que não é endereço', () => {
+    const config = conteudoExemplo().config;
+    const semRedes = { ...config, loja: { ...config.loja, instagram: '', facebook: '' } };
+    expect(esquemaConfig.safeParse(semRedes).success).toBe(true);
+    const errado = esquemaConfig.safeParse({ ...config, loja: { ...config.loja, instagram: 'instagram' } });
+    expect(errado.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([['loja.instagram', 'Formato do URL inválido']]);
+  });
+
+  it('o slogan é opcional: um arquivo antigo, sem o campo, vale com o slogan vazio', () => {
+    const { slogan: _semSlogan, ...lojaAntiga } = conteudoExemplo().config.loja;
+    const lido = esquemaConfig.parse({ ...conteudoExemplo().config, loja: lojaAntiga });
+    expect(lido.loja.slogan).toBe('');
+  });
 });
````

````diff
diff --git a/src/componentes/layout/Rodape.test.tsx b/src/componentes/layout/Rodape.test.tsx
index 0b5b4be..10b16e4 100644
--- a/src/componentes/layout/Rodape.test.tsx
+++ b/src/componentes/layout/Rodape.test.tsx
@@ -20,6 +20,24 @@ describe('Rodape', () => {
     expect(screen.queryByRole('heading', { name: 'Catálogo em PDF' })).toBeNull();
   });
 
+  it('esconde a rede social que a loja não tem e mostra o slogan quando há', () => {
+    const config = conteudoExemplo().config;
+    render(<Rodape config={{ ...config, loja: { ...config.loja, instagram: '', facebook: '', slogan: 'Procurando fazer melhor' } }} pdfs={[]} />);
+    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
+    expect(screen.queryByRole('link', { name: 'Facebook' })).toBeNull();
+    expect(screen.getByText('Procurando fazer melhor')).toBeInTheDocument();
+  });
+
+  it('com só uma rede, mostra só ela; sem slogan, não há parágrafo vazio', () => {
+    const config = conteudoExemplo().config;
+    const { container } = render(
+      <Rodape config={{ ...config, loja: { ...config.loja, instagram: '', facebook: 'https://www.facebook.com/loja-teste', slogan: '' } }} pdfs={[]} />,
+    );
+    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
+    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute('href', 'https://www.facebook.com/loja-teste');
+    expect([...container.querySelectorAll('p')].filter((p) => p.textContent === '')).toEqual([]);
+  });
+
   it('tem os links dos PDFs com o tamanho', () => {
     render(<Rodape config={conteudoExemplo().config} pdfs={PDFS} />);
     expect(screen.getByRole('heading', { name: 'Catálogo em PDF' })).toBeInTheDocument();
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.test.tsx b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
index 34b9a0d..7b6f25e 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.test.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
@@ -65,6 +65,18 @@ describe('TelaDeConfiguracoes (spec §9.2)', () => {
       expect(screen.queryByText('WhatsApp só com dígitos: 55 + DDD + número')).toBeNull();
     });
 
+    it('Instagram e Facebook podem ficar vazios (a loja sem a rede), e o slogan é opcional', async () => {
+      const { config } = await abrir();
+      fireEvent.change(screen.getByLabelText('Link do Instagram'), { target: { value: '' } });
+      fireEvent.change(screen.getByLabelText('Link do Facebook'), { target: { value: '' } });
+      fireEvent.change(screen.getByLabelText('Slogan (opcional)'), { target: { value: 'Procurando fazer melhor' } });
+      for (const rotulo of ['Link do Instagram', 'Link do Facebook', 'Slogan (opcional)']) {
+        expect(screen.getByLabelText(rotulo)).not.toHaveAttribute('aria-invalid');
+      }
+      expect(config().loja).toMatchObject({ instagram: '', facebook: '', slogan: 'Procurando fazer melhor' });
+      expect(screen.getAllByText('O endereço completo, começando por https://. Deixe vazio se a loja não tiver.')).toHaveLength(2);
+    });
+
     it('e-mail, links e nome vazio', async () => {
       await abrir();
       fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'sem-arroba' } });
````

````diff
diff --git a/src/lib/pdf/documento.test.ts b/src/lib/pdf/documento.test.ts
index 62892a0..60dc1c8 100644
--- a/src/lib/pdf/documento.test.ts
+++ b/src/lib/pdf/documento.test.ts
@@ -120,6 +120,20 @@ describe('montarDocumento', () => {
     });
   });
 
+  it('loja sem Instagram: a contracapa fica sem a linha; com slogan, ele entra na marca do rodapé', () => {
+    const c = conteudoExemplo();
+    c.config.loja = { ...c.config.loja, nome: 'Loja Teste', instagram: '', facebook: '', slogan: 'Procurando fazer melhor' };
+    const doc = documento('completo', c);
+    expect(doc.contato.instagram).toBeNull();
+    expect(doc.marca).toBe('Loja Teste · desde 1988 · Procurando fazer melhor');
+  });
+
+  it('slogan vazio ou só com espaços não entra na marca', () => {
+    const c = conteudoExemplo();
+    c.config.loja = { ...c.config.loja, nome: 'Loja Teste', slogan: '   ' };
+    expect(documento('completo', c).marca).toBe('Loja Teste · desde 1988');
+  });
+
   it('produto inativo fica fora do PDF e da contagem', () => {
     const c = conteudoExemplo();
     c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/lib/conteudo/esquemas.test.ts src/lib/pdf/documento.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  5 failed | 34 passed (39)`:
- o esquema recusa o Instagram vazio (`expected false to be true`);
- o slogan não existe no esquema (`expected undefined to be ''`);
- o painel não tem o campo ("Unable to find a label with the text of: Slogan (opcional)");
- o rodapé não mostra o slogan;
- o PDF quebra com o Instagram vazio (`TypeError: Invalid URL`).

- [ ] **Passo 3: implemente**

O esquema, e o slogan vazio no exemplo e na curadoria (o tipo `Config` passa a exigir o campo):

````diff
diff --git a/src/lib/conteudo/esquemas.ts b/src/lib/conteudo/esquemas.ts
index 438653d..c60002f 100644
--- a/src/lib/conteudo/esquemas.ts
+++ b/src/lib/conteudo/esquemas.ts
@@ -85,6 +85,9 @@ export const esquemaProduto = z.object({
   revisar: z.array(z.enum(MARCADORES_REVISAR)),
 });
 
+/** Link de rede social: o endereço completo ou vazio, quando a loja não tem a rede (site e PDF escondem o vazio). */
+const linkOpcional = z.union([z.literal(''), z.url()]);
+
 export const esquemaConfig = z.object({
   loja: z.object({
     nome: textoObrigatorio,
@@ -93,8 +96,10 @@ export const esquemaConfig = z.object({
     telefone: textoObrigatorio,
     email: z.email(),
     endereco: textoObrigatorio,
-    instagram: z.url(),
-    facebook: z.url(),
+    instagram: linkOpcional,
+    facebook: linkOpcional,
+    /** Frase da marca no rodapé do site e na contracapa do PDF; vazia, não aparece. Arquivos antigos não têm o campo. */
+    slogan: z.string().default(''),
   }),
   catalogo: z.object({
     edicao: textoObrigatorio,
````

````diff
diff --git a/src/lib/conteudo/exemplo.ts b/src/lib/conteudo/exemplo.ts
index d5065b8..23b5f2c 100644
--- a/src/lib/conteudo/exemplo.ts
+++ b/src/lib/conteudo/exemplo.ts
@@ -53,6 +53,7 @@ export function conteudoExemplo(): Conteudo {
         endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
         instagram: 'https://www.instagram.com/realacessorios.sc/',
         facebook: 'https://www.facebook.com/realacessorios.sc',
+        slogan: '',
       },
       catalogo: {
         edicao: '2026',
````

````diff
diff --git a/scripts/importar/curadoria.ts b/scripts/importar/curadoria.ts
index 76b51c1..33b1b38 100644
--- a/scripts/importar/curadoria.ts
+++ b/scripts/importar/curadoria.ts
@@ -117,6 +117,7 @@ export const curadoria: Curadoria = {
       endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
       instagram: 'https://www.instagram.com/realacessorios.sc/',
       facebook: 'https://www.facebook.com/realacessorios.sc',
+      slogan: '',
     },
     catalogo: {
       edicao: '2026',
````

O rodapé, o painel e o PDF:

````diff
diff --git a/src/componentes/layout/Rodape.tsx b/src/componentes/layout/Rodape.tsx
index db656b8..c70f287 100644
--- a/src/componentes/layout/Rodape.tsx
+++ b/src/componentes/layout/Rodape.tsx
@@ -11,6 +11,13 @@ const PASSOS = [
 
 export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] }) {
   const { loja } = config;
+  // Rede que a loja não tem fica vazia em Configurações e não aparece.
+  const redes = (
+    [
+      ['Instagram', loja.instagram],
+      ['Facebook', loja.facebook],
+    ] as const
+  ).filter(([, href]) => href !== '');
   return (
     <footer className="fundo-tecnico-escuro mt-16 text-papel">
       <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
@@ -49,19 +56,19 @@ export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] })
           <h2 id="rodape-marca" className="font-mono text-xs uppercase tracking-wider text-papel/75">
             {loja.nome}
           </h2>
+          {loja.slogan && <p className="mt-3 text-sm font-semibold text-caramelo-luz">{loja.slogan}</p>}
           <p className="mt-3 text-sm text-papel/80">Fabricação própria em couro desde {loja.fundacao}.</p>
-          <ul className="mt-3 flex gap-4 text-sm">
-            <li>
-              <a className="inline-flex min-h-11 items-center hover:underline" href={loja.instagram}>
-                Instagram
-              </a>
-            </li>
-            <li>
-              <a className="inline-flex min-h-11 items-center hover:underline" href={loja.facebook}>
-                Facebook
-              </a>
-            </li>
-          </ul>
+          {redes.length > 0 && (
+            <ul className="mt-3 flex gap-4 text-sm">
+              {redes.map(([nome, href]) => (
+                <li key={nome}>
+                  <a className="inline-flex min-h-11 items-center hover:underline" href={href}>
+                    {nome}
+                  </a>
+                </li>
+              ))}
+            </ul>
+          )}
         </section>
         {pdfs.length > 0 ? (
           <section aria-labelledby="rodape-pdfs">
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.tsx b/src/componentes/painel/TelaDeConfiguracoes.tsx
index 2e17d43..4753063 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.tsx
@@ -19,8 +19,9 @@ const CAMPOS_DA_LOJA: CampoDeTexto[] = [
   { caminho: 'loja.whatsapp', rotulo: 'WhatsApp', dica: 'Só dígitos: 55 + DDD + número, por exemplo 554935552636. É para este número que o pedido do lojista vai.', inputMode: 'numeric' },
   { caminho: 'loja.email', rotulo: 'E-mail', inputMode: 'email' },
   { caminho: 'loja.endereco', rotulo: 'Endereço' },
-  { caminho: 'loja.instagram', rotulo: 'Link do Instagram', dica: 'O endereço completo, começando por https://', inputMode: 'url' },
-  { caminho: 'loja.facebook', rotulo: 'Link do Facebook', dica: 'O endereço completo, começando por https://', inputMode: 'url' },
+  { caminho: 'loja.instagram', rotulo: 'Link do Instagram', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
+  { caminho: 'loja.facebook', rotulo: 'Link do Facebook', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
+  { caminho: 'loja.slogan', rotulo: 'Slogan (opcional)', dica: 'Aparece no rodapé do site e na contracapa do PDF. Vazio, não aparece.' },
 ];
 
 const CAMPOS_DO_CATALOGO: CampoDeTexto[] = [
````

````diff
diff --git a/src/lib/pdf/documento.ts b/src/lib/pdf/documento.ts
index 5c24e59..a00f275 100644
--- a/src/lib/pdf/documento.ts
+++ b/src/lib/pdf/documento.ts
@@ -24,7 +24,8 @@ export type ContatoPdf = {
   urlVisivel: string;
   whatsapp: string;
   linkWhatsapp: string;
-  instagram: string;
+  /** "@perfil", ou null quando a loja não tem Instagram (a contracapa esconde a linha). */
+  instagram: string | null;
   endereco: string;
 };
 
@@ -83,7 +84,7 @@ function contato(c: Conteudo, alvo: AlvoPdf, env: OpcoesDocumento['env']): Conta
     urlVisivel: url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
     whatsapp: loja.telefone,
     linkWhatsapp: `https://wa.me/${loja.whatsapp}`,
-    instagram: `@${new URL(loja.instagram).pathname.replace(/\//g, '')}`,
+    instagram: loja.instagram ? `@${new URL(loja.instagram).pathname.replace(/\//g, '')}` : null,
     endereco: loja.endereco,
   };
 }
@@ -140,7 +141,7 @@ export function montarDocumento(c: Conteudo, arquivoPdf: ArquivoPdf, { geradoEm,
     rotuloProdutos: `${total} ${plural(total, 'produto', 'produtos')}`,
     fotosCapa: fotosDaCapa(c, alvo, porLinha),
     rodape: `${loja.nome} · Edição ${catalogo.edicao} · atualizado em ${atualizadoEm}`,
-    marca: `${loja.nome} · desde ${loja.fundacao}`,
+    marca: [`${loja.nome} · desde ${loja.fundacao}`, loja.slogan.trim()].filter(Boolean).join(' · '),
     contato: contato(c, alvo, env),
     paginas,
     geradoEm,
````

````diff
diff --git a/scripts/pdf/capas.tsx b/scripts/pdf/capas.tsx
index f101ead..3402dac 100644
--- a/scripts/pdf/capas.tsx
+++ b/scripts/pdf/capas.tsx
@@ -86,7 +86,7 @@ function Contato({ rotulo, valor, href }: { rotulo: string; valor: string; href?
   );
 }
 
-/** Spec §11: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram e endereço. */
+/** Spec §11: "Como fazer seu pedido", 3 passos, QR code, link, WhatsApp, Instagram (se a loja tiver) e endereço. */
 export function Contracapa({ doc }: { doc: DocumentoPdf }) {
   const qr = desenharQr(doc.contato.url);
   return (
@@ -114,7 +114,7 @@ export function Contracapa({ doc }: { doc: DocumentoPdf }) {
           <View style={{ marginLeft: mm(7), gap: mm(3), flex: 1 }}>
             <Contato rotulo="Catálogo online" valor={doc.contato.urlVisivel} href={doc.contato.url} />
             <Contato rotulo="WhatsApp" valor={doc.contato.whatsapp} href={doc.contato.linkWhatsapp} />
-            <Contato rotulo="Instagram" valor={doc.contato.instagram} />
+            {doc.contato.instagram ? <Contato rotulo="Instagram" valor={doc.contato.instagram} /> : null}
             <Contato rotulo="Endereço" valor={doc.contato.endereco} />
           </View>
         </View>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/lib/conteudo/esquemas.test.ts src/lib/pdf/documento.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  39 passed (39)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1283 passed (1283)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/conteudo src/componentes/layout src/componentes/painel src/lib/pdf scripts/importar scripts/pdf
git commit -m "feat: Instagram e Facebook ficam opcionais (site e PDF escondem o vazio) e Configurações ganha o slogan, no rodapé e na contracapa"
```

---

### Tarefa 5: o nome da loja vem de Configurações

**Arquivos:**
- Modificar (reescrever): `src/lib/site/metadados.ts`, `src/componentes/marca/Logo.tsx`
- Modificar: `src/app/layout.tsx`, `src/app/(site)/page.tsx`, `src/app/(site)/linha/[linha]/page.tsx`, `src/app/(site)/p/[id]/page.tsx`, `src/app/(site)/pedido/page.tsx`, `src/componentes/layout/Cabecalho.tsx`, `src/componentes/layout/MoldeDoSite.tsx`
- Testes que mudam (reescrever): `src/lib/site/metadados.test.ts`, `src/componentes/marca/Logo.test.tsx`; (mudar) `src/componentes/layout/Cabecalho.test.tsx`

**Interfaces:**
- Produz, em `src/lib/site/metadados.ts`: `export type TextosDoSite = { nome: string; tituloPadrao: string; descricaoPadrao: string }`, `textosDoSite(config: Config): TextosDoSite` e a assinatura nova `metadadosDaPagina(pagina, textos: TextosDoSite)`. Saem `NOME_SITE`, `TITULO_PADRAO` e `DESCRICAO_PADRAO`.
- Produz: `Cabecalho({ linhas, nomeDaLoja })`, com o link do logo chamado "<nomeDaLoja>, página inicial". O `Logo` fica com `alt=""` (decorativo).
- O layout raiz troca `export const metadata` por `generateMetadata()`, com o modelo de título `%s | <nome>`; a página do pedido também passa a `generateMetadata()`.

- [ ] **Passo 1: escreva os testes**

Reescreva `src/lib/site/metadados.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { imagemOg, metadadosDaPagina, textosDoSite } from './metadados';

const config = conteudoExemplo().config;
const textos = textosDoSite({ ...config, loja: { ...config.loja, nome: 'Loja Teste', fundacao: 1990 } });

describe('textosDoSite', () => {
  it('monta o nome, o título padrão e a descrição padrão com o nome e a fundação de Configurações', () => {
    expect(textos).toEqual({
      nome: 'Loja Teste',
      tituloPadrao: 'Loja Teste | Catálogo de atacado',
      descricaoPadrao: 'Catálogo de atacado da Loja Teste: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde 1990.',
    });
  });
});

describe('imagemOg', () => {
  it('usa a variante -og.jpg com o tamanho real gerado pelo pipeline (até 1200 px de largura)', () => {
    const foto = { arquivo: 'coleira-1a2b3c4d.jpg', alt: 'Coleira' };
    expect(imagemOg(foto, { largura: 1000, altura: 1000 })).toEqual({
      url: '/img/coleira-1a2b3c4d-og.jpg',
      largura: 1000,
      altura: 1000,
      alt: 'Coleira',
    });
    expect(imagemOg(foto, { largura: 3000, altura: 2000 })).toMatchObject({ largura: 1200, altura: 800 });
    expect(imagemOg(foto, { largura: 800, altura: 1200 })).toMatchObject({ largura: 800, altura: 1200 });
  });
});

describe('metadadosDaPagina', () => {
  const imagem = { url: '/img/coleira-1a2b3c4d-og.jpg', largura: 1000, altura: 1000, alt: 'Coleira' };

  it('monta título, descrição, endereço canônico e Open Graph com a foto e o nome da loja', () => {
    expect(metadadosDaPagina({ titulo: 'Coleira Teste', descricao: 'Coleira de teste.', caminho: '/p/coleira-teste', imagem }, textos)).toEqual({
      title: 'Coleira Teste',
      description: 'Coleira de teste.',
      alternates: { canonical: '/p/coleira-teste' },
      openGraph: {
        type: 'website',
        locale: 'pt_BR',
        siteName: 'Loja Teste',
        url: '/p/coleira-teste',
        title: 'Coleira Teste',
        description: 'Coleira de teste.',
        images: [{ url: '/img/coleira-1a2b3c4d-og.jpg', width: 1000, height: 1000, alt: 'Coleira' }],
      },
    });
  });

  it('sem título próprio, não define title e usa o título padrão no Open Graph', () => {
    const meta = metadadosDaPagina({ descricao: textos.descricaoPadrao, caminho: '/', imagem: null }, textos);
    expect(meta).not.toHaveProperty('title');
    expect(meta.openGraph).toMatchObject({ title: 'Loja Teste | Catálogo de atacado', images: [] });
  });
});
````

Reescreva `src/componentes/marca/Logo.test.tsx`:

````tsx
// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('usa o arquivo azul ou o claro conforme a variante', () => {
    const { container, rerender } = render(<Logo variante="azul" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/marca/logo.svg');
    rerender(<Logo variante="clara" className="h-12" />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/marca/logo-clara.svg');
    expect(img).toHaveClass('h-12');
    expect(img).toHaveAttribute('width', '130');
    expect(img).toHaveAttribute('height', '120');
  });

  it('é decorativo: sem nome de marca escrito no código (o link em volta dá o nome)', () => {
    const { container } = render(<Logo variante="clara" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});
````

E passe o nome ao cabeçalho nos testes dele:

````diff
diff --git a/src/componentes/layout/Cabecalho.test.tsx b/src/componentes/layout/Cabecalho.test.tsx
index 507e386..008a467 100644
--- a/src/componentes/layout/Cabecalho.test.tsx
+++ b/src/componentes/layout/Cabecalho.test.tsx
@@ -9,7 +9,7 @@ vi.mock('next/navigation', () => ({ usePathname: () => '/linha/pet', useRouter:
 
 describe('Cabecalho', () => {
   it('lista as linhas numeradas com links e a linha "em breve" sem link', () => {
-    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
     expect(within(nav).getByRole('link', { name: '01 Profissional' })).toHaveAttribute('href', '/linha/profissional');
     expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
@@ -18,26 +18,26 @@ describe('Cabecalho', () => {
   });
 
   it('tem o mesmo menu no celular e o logo levando ao início', () => {
-    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     const menu = screen.getByRole('navigation', { name: 'Linhas de produtos (menu)' });
     expect(within(menu).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
-    expect(screen.getByRole('link', { name: 'Real Acessórios, página inicial' })).toHaveAttribute('href', '/');
+    expect(screen.getByRole('link', { name: 'Loja Teste, página inicial' })).toHaveAttribute('href', '/');
   });
 
   it('marca a linha da página atual com aria-current', () => {
-    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
     expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('aria-current', 'page');
     expect(within(nav).getByRole('link', { name: '01 Profissional' })).not.toHaveAttribute('aria-current');
   });
 
   it('tem o botão do pedido, vazio enquanto não há itens', () => {
-    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('href', '/pedido');
   });
 
   it('tem o botão da busca com o atalho "/"', () => {
-    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     expect(screen.getByRole('button', { name: 'Buscar produto ou REF' })).toHaveAttribute('aria-keyshortcuts', '/');
   });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/layout/Cabecalho.test.tsx src/componentes/marca/Logo.test.tsx src/lib/site/metadados.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  2 failed | 5 passed (7)`:
- `metadados.test.ts` nem roda (`TypeError: textosDoSite is not a function`);
- o cabeçalho não tem o link "Loja Teste, página inicial";
- o `alt` do logo não é `""`.

- [ ] **Passo 3: implemente**

Reescreva `src/lib/site/metadados.ts`:

````ts
import type { Metadata } from 'next';
import type { Config } from '../conteudo/esquemas';
import { urlOg } from '../imagens/variantes';

/** Os textos do site que levam o nome da loja. Saem de Configurações: trocar o nome no painel troca todos. */
export type TextosDoSite = { nome: string; tituloPadrao: string; descricaoPadrao: string };

export function textosDoSite({ loja }: Config): TextosDoSite {
  return {
    nome: loja.nome,
    tituloPadrao: `${loja.nome} | Catálogo de atacado`,
    descricaoPadrao: `Catálogo de atacado da ${loja.nome}: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde ${loja.fundacao}.`,
  };
}

export type ImagemOg = { url: string; largura: number; altura: number; alt: string };

/** A variante -og.jpg tem até 1200 px de largura e nunca é ampliada (scripts/imagens/variantes-sharp.ts). */
export function imagemOg(foto: { arquivo: string; alt: string }, dims: { largura: number; altura: number }): ImagemOg {
  const largura = Math.min(1200, dims.largura);
  return { url: urlOg(foto.arquivo), largura, altura: Math.round((dims.altura * largura) / dims.largura), alt: foto.alt };
}

type Pagina = { titulo?: string; descricao: string; caminho: string; imagem: ImagemOg | null };

/**
 * Metadados de uma página (spec §8.8). O Open Graph de uma página substitui o do layout inteiro, por
 * isso cada página monta o seu completo. As URLs relativas viram absolutas pelo `metadataBase`.
 */
export function metadadosDaPagina({ titulo, descricao, caminho, imagem }: Pagina, textos: TextosDoSite): Metadata {
  return {
    ...(titulo ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: textos.nome,
      url: caminho,
      title: titulo ?? textos.tituloPadrao,
      description: descricao,
      images: imagem ? [{ url: imagem.url, width: imagem.largura, height: imagem.altura, alt: imagem.alt }] : [],
    },
  };
}
````

Reescreva `src/componentes/marca/Logo.tsx`:

````tsx
type Props = { variante: 'azul' | 'clara'; className?: string };

/**
 * O logo é decorativo (`alt=""`): quem dá o nome é o que está em volta, como o link "<loja>, página inicial" do cabeçalho,
 * que sai de Configurações. Assim nenhum nome de marca fica escrito no código.
 */
export function Logo({ variante, className = '' }: Props) {
  return (
    <img
      src={variante === 'azul' ? '/marca/logo.svg' : '/marca/logo-clara.svg'}
      alt=""
      width={130}
      height={120}
      className={className}
    />
  );
}
````

O layout raiz e as páginas:

````diff
diff --git a/src/app/layout.tsx b/src/app/layout.tsx
index d13aa01..8ab6be6 100644
--- a/src/app/layout.tsx
+++ b/src/app/layout.tsx
@@ -1,18 +1,23 @@
 import type { Metadata } from 'next';
 import { Archivo, JetBrains_Mono } from 'next/font/google';
 import type { ReactNode } from 'react';
-import { DESCRICAO_PADRAO, TITULO_PADRAO } from '@/lib/site/metadados';
+import { obterConteudo } from '@/lib/conteudo/carregar';
+import { textosDoSite } from '@/lib/site/metadados';
 import { urlDoSite } from '@/lib/site/url';
 import './globals.css';
 
 const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
 const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });
 
-export const metadata: Metadata = {
-  metadataBase: new URL(urlDoSite()),
-  title: { default: TITULO_PADRAO, template: '%s | Real Acessórios' },
-  description: DESCRICAO_PADRAO,
-};
+/** O nome da loja nos títulos ("Pedido | <loja>") vem de Configurações, lido no build. */
+export function generateMetadata(): Metadata {
+  const textos = textosDoSite(obterConteudo().config);
+  return {
+    metadataBase: new URL(urlDoSite()),
+    title: { default: textos.tituloPadrao, template: `%s | ${textos.nome}` },
+    description: textos.descricaoPadrao,
+  };
+}
 
 /** Só o `<html>`, as fontes e o fundo. O cabeçalho e o rodapé do site ficam em `(site)/layout.tsx`; o painel tem o dele. */
 export default function RootLayout({ children }: { children: ReactNode }) {
````

````diff
diff --git a/src/app/(site)/page.tsx b/src/app/(site)/page.tsx
index 45b2ea2..78d07e3 100644
--- a/src/app/(site)/page.tsx
+++ b/src/app/(site)/page.tsx
@@ -7,16 +7,20 @@ import { linhasVisiveis, obterProduto, produtosDaLinha } from '@/lib/conteudo/co
 import { faixaReferencias } from '@/lib/grade/resumo';
 import { dimensoesDe } from '@/lib/imagens/dimensoes';
 import { lerPdfsPublicados } from '@/lib/pdf/publicados';
-import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
+import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
 
 export async function generateMetadata(): Promise<Metadata> {
   const conteudo = obterConteudo();
+  const textos = textosDoSite(conteudo.config);
   const capa = obterProduto(conteudo, conteudo.config.catalogo.destaqueInicio)?.fotos[0];
-  return metadadosDaPagina({
-    descricao: DESCRICAO_PADRAO,
-    caminho: '/',
-    imagem: capa ? imagemOg(capa, dimensoesDe(capa.arquivo)) : null,
-  });
+  return metadadosDaPagina(
+    {
+      descricao: textos.descricaoPadrao,
+      caminho: '/',
+      imagem: capa ? imagemOg(capa, dimensoesDe(capa.arquivo)) : null,
+    },
+    textos,
+  );
 }
 
 export default function Inicio() {
````

````diff
diff --git a/src/app/(site)/linha/[linha]/page.tsx b/src/app/(site)/linha/[linha]/page.tsx
index e26bc7b..c5c8f1d 100644
--- a/src/app/(site)/linha/[linha]/page.tsx
+++ b/src/app/(site)/linha/[linha]/page.tsx
@@ -5,7 +5,7 @@ import { GradeFiltravel } from '@/componentes/vitrine/GradeFiltravel';
 import { obterConteudo } from '@/lib/conteudo/carregar';
 import { categoriasDaLinha, fotoDaLinha, linhasVisiveis, obterLinha, produtosDaLinha } from '@/lib/conteudo/consultas';
 import { dimensoesDe } from '@/lib/imagens/dimensoes';
-import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
+import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
 import { contagem } from '@/lib/texto/plural';
 
 type Props = { params: Promise<{ linha: string }> };
@@ -24,12 +24,16 @@ export async function generateMetadata({ params }: Props): Promise<Metadata> {
   const linha = obterLinha(conteudo, id);
   if (!linha) return {};
   const foto = fotoDaLinha(conteudo, id);
-  return metadadosDaPagina({
-    titulo: linha.nome,
-    descricao: linha.abertura || DESCRICAO_PADRAO,
-    caminho: `/linha/${id}`,
-    imagem: foto ? imagemOg(foto, dimensoesDe(foto.arquivo)) : null,
-  });
+  const textos = textosDoSite(conteudo.config);
+  return metadadosDaPagina(
+    {
+      titulo: linha.nome,
+      descricao: linha.abertura || textos.descricaoPadrao,
+      caminho: `/linha/${id}`,
+      imagem: foto ? imagemOg(foto, dimensoesDe(foto.arquivo)) : null,
+    },
+    textos,
+  );
 }
 
 export default async function PaginaLinha({ params }: Props) {
````

````diff
diff --git a/src/app/(site)/p/[id]/page.tsx b/src/app/(site)/p/[id]/page.tsx
index 6004cea..a8e84d5 100644
--- a/src/app/(site)/p/[id]/page.tsx
+++ b/src/app/(site)/p/[id]/page.tsx
@@ -22,7 +22,7 @@ import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
 import { medidasDaGrade } from '@/lib/grade/medidas';
 import { faixaReferencias } from '@/lib/grade/resumo';
 import { dimensoesDe, lerDimensoes } from '@/lib/imagens/dimensoes';
-import { imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
+import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
 import { paragrafos } from '@/lib/texto/paragrafos';
 
 type Props = { params: Promise<{ id: string }> };
@@ -40,15 +40,19 @@ function produtoAtivo(conteudo: Conteudo, id: string): Produto | undefined {
 
 export async function generateMetadata({ params }: Props): Promise<Metadata> {
   const { id } = await params;
-  const produto = produtoAtivo(obterConteudo(), id);
+  const conteudo = obterConteudo();
+  const produto = produtoAtivo(conteudo, id);
   if (!produto) return {};
   const capa = produto.fotos[0];
-  return metadadosDaPagina({
-    titulo: produto.nome,
-    descricao: resumoTexto(produto),
-    caminho: `/p/${produto.id}`,
-    imagem: imagemOg(capa, dimensoesDe(capa.arquivo)),
-  });
+  return metadadosDaPagina(
+    {
+      titulo: produto.nome,
+      descricao: resumoTexto(produto),
+      caminho: `/p/${produto.id}`,
+      imagem: imagemOg(capa, dimensoesDe(capa.arquivo)),
+    },
+    textosDoSite(conteudo.config),
+  );
 }
 
 export default async function PaginaProduto({ params }: Props) {
````

````diff
diff --git a/src/app/(site)/pedido/page.tsx b/src/app/(site)/pedido/page.tsx
index 7b7ab37..a6ebb13 100644
--- a/src/app/(site)/pedido/page.tsx
+++ b/src/app/(site)/pedido/page.tsx
@@ -2,18 +2,24 @@ import type { Metadata } from 'next';
 import { PaginaPedido } from '@/componentes/pedido/PaginaPedido';
 import { obterConteudo } from '@/lib/conteudo/carregar';
 import { linhasVisiveis } from '@/lib/conteudo/consultas';
-import { metadadosDaPagina } from '@/lib/site/metadados';
+import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
 
-export const metadata: Metadata = {
-  ...metadadosDaPagina({
-    titulo: 'Pedido',
-    descricao: 'Revise o pedido de atacado e envie pelo WhatsApp da Real Acessórios.',
-    caminho: '/pedido',
-    imagem: null,
-  }),
-  // Página pessoal de cada lojista: não vai para o sitemap nem para a busca do Google.
-  robots: { index: false, follow: true },
-};
+export function generateMetadata(): Metadata {
+  const textos = textosDoSite(obterConteudo().config);
+  return {
+    ...metadadosDaPagina(
+      {
+        titulo: 'Pedido',
+        descricao: `Revise o pedido de atacado e envie pelo WhatsApp da ${textos.nome}.`,
+        caminho: '/pedido',
+        imagem: null,
+      },
+      textos,
+    ),
+    // Página pessoal de cada lojista: não vai para o sitemap nem para a busca do Google.
+    robots: { index: false, follow: true },
+  };
+}
 
 export default function Pedido() {
   const conteudo = obterConteudo();
````

O cabeçalho e o molde do site:

````diff
diff --git a/src/componentes/layout/Cabecalho.tsx b/src/componentes/layout/Cabecalho.tsx
index bb6165d..56e0ed3 100644
--- a/src/componentes/layout/Cabecalho.tsx
+++ b/src/componentes/layout/Cabecalho.tsx
@@ -30,11 +30,11 @@ function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; ver
   );
 }
 
-export function Cabecalho({ linhas }: { linhas: LinhaVisivel[] }) {
+export function Cabecalho({ linhas, nomeDaLoja }: { linhas: LinhaVisivel[]; nomeDaLoja: string }) {
   return (
     <header className="sticky top-0 z-40 bg-marinho text-papel">
       <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 sm:px-6 md:gap-8">
-        <Link href="/" aria-label="Real Acessórios, página inicial" className="shrink-0">
+        <Link href="/" aria-label={`${nomeDaLoja}, página inicial`} className="shrink-0">
           <Logo variante="clara" className="h-11 w-auto sm:h-12" />
         </Link>
         <nav aria-label="Linhas de produtos" className="hidden md:block">
````

````diff
diff --git a/src/componentes/layout/MoldeDoSite.tsx b/src/componentes/layout/MoldeDoSite.tsx
index 89b1b7f..fe31321 100644
--- a/src/componentes/layout/MoldeDoSite.tsx
+++ b/src/componentes/layout/MoldeDoSite.tsx
@@ -17,7 +17,7 @@ export function MoldeDoSite({ children }: { children: ReactNode }) {
       >
         Pular para o conteúdo
       </a>
-      <Cabecalho linhas={linhasVisiveis(conteudo)} />
+      <Cabecalho linhas={linhasVisiveis(conteudo)} nomeDaLoja={conteudo.config.loja.nome} />
       <AvisoPedido />
       <main id="conteudo">{children}</main>
       <Rodape config={conteudo.config} pdfs={lerPdfsPublicados()} />
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/layout/Cabecalho.test.tsx src/componentes/marca/Logo.test.tsx src/lib/site/metadados.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  11 passed (11)`; `tsc` sem saída (se acusar algo em `.next/types`, rode `npm run build:teste` e repita); suíte com `Test Files  143 passed (143)` e `Tests  1285 passed (1285)`.

- [ ] **Passo 5: confira no build que o título vem de Configurações**

```bash
npm run build:teste
grep -o "<title>[^<]*</title>" out/index.html out/pedido.html out/admin/entrar.html
```

Esperado (a cópia fixa ainda tem o nome antigo até a tarefa 6):

```
out/index.html:<title>Real Acessórios | Catálogo de atacado</title>
out/pedido.html:<title>Pedido | Real Acessórios</title>
out/admin/entrar.html:<title>Painel | Real Acessórios</title>
```

- [ ] **Passo 6: commit**

```bash
git add src/lib/site src/app src/componentes/layout src/componentes/marca
git commit -m "feat: o nome da loja nos títulos, na descrição do Google e no link do logo vem de Configurações; o logo vira decorativo"
```

---

### Tarefa 6: dados de exemplo e cópia fixa na marca Pacce

**Arquivos:**
- Modificar: `scripts/fixtures/conteudo-inicial/config.json` (a cópia fixa dos e2e, não o `content/`), `src/lib/conteudo/exemplo.ts`, `scripts/importar/curadoria.ts`, `src/lib/site/url.ts` (o exemplo da mensagem de erro), `scripts/pdf/moldura.tsx` (um comentário)
- Testes que mudam: `scripts/painel/servidor.test.ts`, `scripts/pdf/gerar.test.ts`, `scripts/pdf/qr.test.ts`, `src/componentes/layout/Rodape.test.tsx`, `src/componentes/painel/TelaDeConfiguracoes.test.tsx`, `src/componentes/pedido/EnvioPedido.test.tsx`, `src/componentes/pedido/PaginaPedido.test.tsx`, `src/lib/api/teste-github.test.ts`, `src/lib/painel/api.test.ts`, `src/lib/pdf/documento.test.ts`, `src/lib/pedido/mensagem.test.ts`, `src/lib/site/url.test.ts`, `e2e/celular.spec.ts`, `e2e/pedido.spec.ts`, `e2e/produto.spec.ts`, `e2e/seo.spec.ts`

**Interfaces:**
- Consome: o esquema da tarefa 4 (redes vazias e slogan).
- Produz: `conteudoExemplo().config.loja` e a cópia fixa com nome `Pacce Coleiras`, e-mail `pacce@pacce.com.br`, Instagram e Facebook `''` e slogan `Procurando fazer melhor`. Os endereços de exemplo dos testes passam de `realacessorios.pages.dev` para `catalogo-3yn.pages.dev` (e o domínio de exemplo para `catalogo.pacce.com.br`).

- [ ] **Passo 1: troque o que os testes esperam**

````diff
diff --git a/scripts/painel/servidor.test.ts b/scripts/painel/servidor.test.ts
index 731650f..d0f3140 100644
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -138,7 +138,7 @@ describe('servidor local do painel', () => {
     const { url, github } = await subir({ rotasDeTeste: true });
     const antes = (await (await fetch(`${url}/__teste/arquivos`)).json()) as { sha: string; arquivos: Record<string, string> };
     expect(antes.sha).toBe(github.cabeca());
-    expect(antes.arquivos['content/config.json']).toContain('Real Acessórios');
+    expect(antes.arquivos['content/config.json']).toContain('Pacce Coleiras');
     const r = await fetch(`${url}/__teste/commit-externo`, { method: 'POST', body: JSON.stringify({ alteracoes: { 'content/config.json': '{"externo":1}' }, mensagem: 'De fora' }) });
     expect((await r.json()).sha).toBe(github.cabeca());
     expect(github.texto('content/config.json')).toBe('{"externo":1}');
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 89fccb5..15b11d4 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -13,8 +13,8 @@ import { lerPdf } from './ler-pdf';
 /** Os 16 produtos do protótipo, como foram importados: uma cópia fixa. O `content/` de hoje muda pelo painel e não serve de gabarito. */
 const CONTEUDO_INICIAL = path.resolve('scripts/fixtures/conteudo-inicial');
 const GERADO_EM = new Date('2026-10-01T15:00:00-03:00');
-const ENV = { SITE_URL: 'https://realacessorios.pages.dev' };
-const RODAPE = 'REAL ACESSÓRIOS · EDIÇÃO 2026 · ATUALIZADO EM 01/10/2026';
+const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
+const RODAPE = 'PACCE COLEIRAS · EDIÇÃO 2026 · ATUALIZADO EM 01/10/2026';
 
 /** Fotos de mentira (uma cor só) para cada foto do conteúdo, e um logo simples. Foto com "em-pe" no nome sai em pé. */
 async function recursosDeTeste(c: Conteudo, dir: string): Promise<RecursosPdf> {
@@ -80,7 +80,7 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
 
     const completo = await ler('catalogo-completo.pdf');
     expect(completo.paginas).toHaveLength(7); // nada transbordou para uma página a mais
-    expect(completo.titulo).toBe('Real Acessórios · Catálogo completo · Edição 2026');
+    expect(completo.titulo).toBe('Pacce Coleiras · Catálogo completo · Edição 2026');
     expect(completo.idioma).toBe('pt-BR');
     const [capa, abertura, cinto, bainha, , coleira, contracapa] = completo.paginas;
     expect(capa).toContain('EDIÇÃO 2026 OUT/2026');
@@ -95,7 +95,9 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(coleira).toContain('TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
     expect(coleira).toContain('Não disponível: Nº 02 Azul');
     expect(contracapa).toContain('COMO FAZER SEU PEDIDO');
-    expect(contracapa).toContain('CATÁLOGO ONLINE realacessorios.pages.dev WHATSAPP (49) 3555-2636 INSTAGRAM @realacessorios.sc');
+    expect(contracapa).toContain('CATÁLOGO ONLINE catalogo-3yn.pages.dev WHATSAPP (49) 3555-2636 ENDEREÇO Rua Fortunato Melotto');
+    expect(contracapa).not.toContain('INSTAGRAM');
+    expect(contracapa).toContain('PACCE COLEIRAS · DESDE 1988 · PROCURANDO FAZER MELHOR');
     expect(completo.paginas.join(' ')).not.toContain('R$');
   });
 
@@ -103,10 +105,10 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     const { ler } = await gerarDeTeste(conteudoExemplo());
     const pet = await ler('linha-pet.pdf');
     expect(pet.paginas).toHaveLength(4);
-    expect(pet.titulo).toBe('Real Acessórios · Linha Pet · Edição 2026');
+    expect(pet.titulo).toBe('Pacce Coleiras · Linha Pet · Edição 2026');
     expect(pet.paginas[0]).toContain('LINHA PET 1 PRODUTO');
     expect(pet.paginas.join(' ')).not.toContain('PROFISSIONAL');
-    expect(pet.paginas[3]).toContain('realacessorios.pages.dev/linha/pet');
+    expect(pet.paginas[3]).toContain('catalogo-3yn.pages.dev/linha/pet');
   });
 
   it('a data dos arquivos é a do build, a mesma impressa no rodapé', async () => {
````

````diff
diff --git a/scripts/pdf/qr.test.ts b/scripts/pdf/qr.test.ts
index 89e192e..e29591d 100644
--- a/scripts/pdf/qr.test.ts
+++ b/scripts/pdf/qr.test.ts
@@ -13,7 +13,7 @@ function matrizDoCaminho(caminho: string, tamanho: number): boolean[][] {
 
 describe('desenharQr', () => {
   it('desenha exatamente os módulos escuros do QR code da URL', () => {
-    const url = 'https://realacessorios.pages.dev/linha/pet';
+    const url = 'https://catalogo-3yn.pages.dev/linha/pet';
     const { tamanho, caminho } = desenharQr(url);
     const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
     expect(tamanho).toBe(modules.size);
@@ -22,7 +22,7 @@ describe('desenharQr', () => {
   });
 
   it('junta os módulos vizinhos da mesma linha num retângulo só', () => {
-    const { caminho } = desenharQr('https://realacessorios.pages.dev/');
+    const { caminho } = desenharQr('https://catalogo-3yn.pages.dev/');
     // O padrão de posição do canto tem 7 módulos escuros seguidos na primeira linha.
     expect(caminho.startsWith('M0 0h7v1h-7z')).toBe(true);
   });
````

````diff
diff --git a/src/componentes/layout/Rodape.test.tsx b/src/componentes/layout/Rodape.test.tsx
index 10b16e4..ebbe508 100644
--- a/src/componentes/layout/Rodape.test.tsx
+++ b/src/componentes/layout/Rodape.test.tsx
@@ -15,7 +15,9 @@ describe('Rodape', () => {
     expect(screen.getByRole('heading', { name: 'Como fazer seu pedido' })).toBeInTheDocument();
     expect(screen.getByText('Envie o pedido pelo WhatsApp. A loja responde com preços e condições.')).toBeInTheDocument();
     expect(screen.getByRole('link', { name: 'WhatsApp (49) 3555-2636' })).toHaveAttribute('href', 'https://wa.me/554935552636');
-    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/realacessorios.sc/');
+    expect(screen.getByRole('link', { name: 'pacce@pacce.com.br' })).toHaveAttribute('href', 'mailto:pacce@pacce.com.br');
+    expect(screen.getByText('Procurando fazer melhor')).toBeInTheDocument();
+    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
     expect(screen.getByText('Fabricação própria em couro desde 1988.')).toBeInTheDocument();
     expect(screen.queryByRole('heading', { name: 'Catálogo em PDF' })).toBeNull();
   });
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.test.tsx b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
index 7b6f25e..53808dc 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.test.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
@@ -18,13 +18,14 @@ describe('TelaDeConfiguracoes (spec §9.2)', () => {
   it('mostra os dados da loja e os textos da página inicial', async () => {
     await abrir();
     const loja = within(screen.getByRole('region', { name: 'A loja' }));
-    expect(loja.getByLabelText('Nome da loja')).toHaveValue('Real Acessórios');
+    expect(loja.getByLabelText('Nome da loja')).toHaveValue('Pacce Coleiras');
     expect(loja.getByLabelText('Telefone (como aparece no site)')).toHaveValue('(49) 3555-2636');
     expect(loja.getByLabelText('WhatsApp')).toHaveValue('554935552636');
-    expect(loja.getByLabelText('E-mail')).toHaveValue('atendimento@realacessoriosloja.com.br');
+    expect(loja.getByLabelText('E-mail')).toHaveValue('pacce@pacce.com.br');
     expect(loja.getByLabelText('Endereço')).toHaveValue('Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000');
-    expect(loja.getByLabelText('Link do Instagram')).toHaveValue('https://www.instagram.com/realacessorios.sc/');
-    expect(loja.getByLabelText('Link do Facebook')).toHaveValue('https://www.facebook.com/realacessorios.sc');
+    expect(loja.getByLabelText('Link do Instagram')).toHaveValue('');
+    expect(loja.getByLabelText('Link do Facebook')).toHaveValue('');
+    expect(loja.getByLabelText('Slogan (opcional)')).toHaveValue('Procurando fazer melhor');
     expect(loja.getByLabelText('Ano de fundação')).toHaveValue('1988');
     const catalogo = within(screen.getByRole('region', { name: 'O catálogo' }));
     expect(catalogo.getByLabelText('Edição do catálogo')).toHaveValue('2026');
@@ -39,7 +40,7 @@ describe('TelaDeConfiguracoes (spec §9.2)', () => {
     fireEvent.change(screen.getByLabelText('Título da página inicial'), { target: { value: 'Feito para durar.' } });
     expect(config().loja.telefone).toBe('(49) 3555-0000');
     expect(config().catalogo.titulo).toBe('Feito para durar.');
-    expect(config().loja.nome).toBe('Real Acessórios');
+    expect(config().loja.nome).toBe('Pacce Coleiras');
     expect(central.obter().alteracoes).toBe(1);
     expect(Object.keys(central.obter().rascunho!.globais)).toEqual(['config']);
   });
````

````diff
diff --git a/src/componentes/pedido/EnvioPedido.test.tsx b/src/componentes/pedido/EnvioPedido.test.tsx
index 918a0ad..aac8a73 100644
--- a/src/componentes/pedido/EnvioPedido.test.tsx
+++ b/src/componentes/pedido/EnvioPedido.test.tsx
@@ -20,7 +20,7 @@ function Envio({ limiteMensagem }: { limiteMensagem?: number }) {
       itens={resumirPedido(pedido, produtos)}
       lojista={pedido.lojista}
       whatsapp={WHATSAPP}
-      nomeLoja="Real Acessórios"
+      nomeLoja="Pacce Coleiras"
       limiteMensagem={limiteMensagem}
     />
   );
@@ -37,7 +37,7 @@ function preencher() {
 }
 
 const MENSAGEM = [
-  '*PEDIDO · Real Acessórios*',
+  '*PEDIDO · Pacce Coleiras*',
   'Gerado em 01/10/2026 14:32 pelo catálogo online',
   'Loja: Pet Shop Exemplo Ltda',
   'Cidade: Chapecó/SC · Contato: Maria',
````

````diff
diff --git a/src/componentes/pedido/PaginaPedido.test.tsx b/src/componentes/pedido/PaginaPedido.test.tsx
index bc8852e..1457f81 100644
--- a/src/componentes/pedido/PaginaPedido.test.tsx
+++ b/src/componentes/pedido/PaginaPedido.test.tsx
@@ -19,7 +19,7 @@ function comPedido() {
   armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
 }
 
-const pagina = <PaginaPedido whatsapp="554935552636" nomeLoja="Real Acessórios" hrefMontar="/linha/profissional" />;
+const pagina = <PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />;
 
 describe('PaginaPedido', () => {
   const buscarArquivo = vi.fn();
````

````diff
diff --git a/src/lib/api/teste-github.test.ts b/src/lib/api/teste-github.test.ts
index b85d14d..458ce89 100644
--- a/src/lib/api/teste-github.test.ts
+++ b/src/lib/api/teste-github.test.ts
@@ -27,7 +27,7 @@ describe('GitHub falso', () => {
     expect(caminhos).toContain('content/config.json');
     expect(caminhos).toContain('content/produtos/cinto-teste.json');
     expect(caminhos).toContain('src/app/page.tsx');
-    expect(github.texto('content/config.json')).toContain('"Real Acessórios"');
+    expect(github.texto('content/config.json')).toContain('"Pacce Coleiras"');
   });
 
   it('exige o token e o User-Agent, como o GitHub de verdade', async () => {
@@ -63,7 +63,7 @@ describe('GitHub falso', () => {
     expect(github.texto('content/linhas.json')).toBeUndefined();
     expect(new TextDecoder().decode(github.arquivos()['content/fotos/novo-1a2b3c4d.jpg'])).toBe('foto');
     expect(github.texto('src/app/page.tsx')).toBe('codigo');
-    expect(github.texto('content/config.json', antes)).toContain('Real Acessórios');
+    expect(github.texto('content/config.json', antes)).toContain('Pacce Coleiras');
   });
 
   it('troca a pasta content/ inteira por outra árvore (restaurar)', async () => {
@@ -81,7 +81,7 @@ describe('GitHub falso', () => {
     });
     const { corpo: commit } = await chamar(github, 'POST', '/git/commits', { message: 'volta', tree: arvore.sha, parents: [github.cabeca()] });
     await chamar(github, 'PATCH', '/git/refs/heads/main', { sha: commit.sha, force: false });
-    expect(github.texto('content/config.json')).toContain('Real Acessórios');
+    expect(github.texto('content/config.json')).toContain('Pacce Coleiras');
     expect(github.texto('content/cores.json')).toBeDefined();
     expect(github.texto('src/app/page.tsx')).toBe('codigo');
   });
````

````diff
diff --git a/src/lib/painel/api.test.ts b/src/lib/painel/api.test.ts
index 56c7bf5..ad64f2d 100644
--- a/src/lib/painel/api.test.ts
+++ b/src/lib/painel/api.test.ts
@@ -83,7 +83,7 @@ describe('cliente da API do painel, contra a API de verdade', () => {
     s.github.commitExterno({ 'content/config.json': '{"muda":1}' }, 'Painel: muda');
     const sha = await s.api.restaurar(inicial);
     expect(sha).toBe(s.github.cabeca());
-    expect(s.github.texto('content/config.json')).toContain('Real Acessórios');
+    expect(s.github.texto('content/config.json')).toContain('Pacce Coleiras');
   });
 
   it('lê o versao.json do site publicado', async () => {
````

````diff
diff --git a/src/lib/pdf/documento.test.ts b/src/lib/pdf/documento.test.ts
index 60dc1c8..5de3cb3 100644
--- a/src/lib/pdf/documento.test.ts
+++ b/src/lib/pdf/documento.test.ts
@@ -3,7 +3,7 @@ import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
 import { arquivosDePdf, montarDocumento, type DocumentoPdf, type PaginaPdf } from './documento';
 
 const GERADO_EM = new Date('2026-10-01T15:00:00-03:00');
-const ENV = { SITE_URL: 'https://realacessorios.pages.dev' };
+const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
 
 function documento(alvo: 'completo' | string, c = conteudoExemplo()): DocumentoPdf {
   const arquivo = arquivosDePdf(c).find((a) => (alvo === 'completo' ? a.alvo.tipo === 'completo' : a.arquivo === `linha-${alvo}.pdf`));
@@ -56,14 +56,14 @@ describe('montarDocumento', () => {
     const doc = documento('completo');
     expect(doc).toMatchObject({
       arquivo: 'catalogo-completo.pdf',
-      titulo: 'Real Acessórios · Catálogo completo · Edição 2026',
+      titulo: 'Pacce Coleiras · Catálogo completo · Edição 2026',
       edicao: 'Edição 2026',
       mesAno: 'out/2026',
       tituloCatalogo: 'Feito para o trabalho.',
       subtitulo: 'Completo · Profissional + Pet',
       rotuloProdutos: '3 produtos',
-      rodape: 'Real Acessórios · Edição 2026 · atualizado em 01/10/2026',
-      marca: 'Real Acessórios · desde 1988',
+      rodape: 'Pacce Coleiras · Edição 2026 · atualizado em 01/10/2026',
+      marca: 'Pacce Coleiras · desde 1988 · Procurando fazer melhor',
     });
   });
 
@@ -105,17 +105,17 @@ describe('montarDocumento', () => {
     expect(doc.subtitulo).toBe('Linha Pet');
     expect(doc.rotuloProdutos).toBe('4 produtos');
     expect(doc.fotosCapa).toHaveLength(3);
-    expect(doc.contato.url).toBe('https://realacessorios.pages.dev/linha/pet');
-    expect(doc.contato.urlVisivel).toBe('realacessorios.pages.dev/linha/pet');
+    expect(doc.contato.url).toBe('https://catalogo-3yn.pages.dev/linha/pet');
+    expect(doc.contato.urlVisivel).toBe('catalogo-3yn.pages.dev/linha/pet');
   });
 
-  it('contracapa do completo: QR code do site, WhatsApp, Instagram e endereço', () => {
+  it('contracapa do completo: QR code do site, WhatsApp e endereço; a loja sem Instagram fica sem a linha', () => {
     expect(documento('completo').contato).toEqual({
-      url: 'https://realacessorios.pages.dev/',
-      urlVisivel: 'realacessorios.pages.dev',
+      url: 'https://catalogo-3yn.pages.dev/',
+      urlVisivel: 'catalogo-3yn.pages.dev',
       whatsapp: '(49) 3555-2636',
       linkWhatsapp: 'https://wa.me/554935552636',
-      instagram: '@realacessorios.sc',
+      instagram: null,
       endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
     });
   });
````

````diff
diff --git a/src/lib/pedido/mensagem.test.ts b/src/lib/pedido/mensagem.test.ts
index 1a02e11..f2051b2 100644
--- a/src/lib/pedido/mensagem.test.ts
+++ b/src/lib/pedido/mensagem.test.ts
@@ -68,9 +68,9 @@ describe('resumirPedido', () => {
 describe('montarMensagem', () => {
   it('segue o formato do spec: cabeçalho, produtos numerados, subtotais, total e observações', () => {
     const itens = resumirPedido(comItens(coleira, cinto, bainha), produtos());
-    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista, itens, agora })).toBe(
+    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista, itens, agora })).toBe(
       [
-        '*PEDIDO · Real Acessórios*',
+        '*PEDIDO · Pacce Coleiras*',
         'Gerado em 01/10/2026 14:32 pelo catálogo online',
         'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
         'Cidade: Chapecó/SC · Contato: Maria',
@@ -97,9 +97,9 @@ describe('montarMensagem', () => {
   it('sem CNPJ e sem observações, essas partes não aparecem; 1 produto no singular', () => {
     const itens = resumirPedido(comItens(cinto), produtos());
     const semOpcionais = { ...lojista, cnpj: '  ', observacoes: '   ' };
-    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista: semOpcionais, itens, agora })).toBe(
+    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: semOpcionais, itens, agora })).toBe(
       [
-        '*PEDIDO · Real Acessórios*',
+        '*PEDIDO · Pacce Coleiras*',
         'Gerado em 01/10/2026 14:32 pelo catálogo online',
         'Loja: Pet Shop Exemplo Ltda',
         'Cidade: Chapecó/SC · Contato: Maria',
@@ -114,12 +114,12 @@ describe('montarMensagem', () => {
 
   it('formata o CNPJ alfanumérico', () => {
     const itens = resumirPedido(comItens(cinto), produtos());
-    const texto = montarMensagem({ nomeLoja: 'Real Acessórios', lojista: { ...lojista, cnpj: '12abc34501de35' }, itens, agora });
+    const texto = montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: { ...lojista, cnpj: '12abc34501de35' }, itens, agora });
     expect(texto).toContain('Loja: Pet Shop Exemplo Ltda · CNPJ 12.ABC.345/01DE-35');
   });
 
   it('não quebra com lojista vazio', () => {
-    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista: lojistaVazio(), itens: [], agora })).toContain(
+    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: lojistaVazio(), itens: [], agora })).toContain(
       '*Total: 0 un. em 0 produtos*',
     );
   });
````

````diff
diff --git a/src/lib/site/url.test.ts b/src/lib/site/url.test.ts
index 88e20e7..3bb666d 100644
--- a/src/lib/site/url.test.ts
+++ b/src/lib/site/url.test.ts
@@ -3,8 +3,8 @@ import { URL_LOCAL, urlAbsoluta, urlDoSite } from './url';
 
 describe('urlDoSite', () => {
   it('usa SITE_URL, sem espaços e sem barra no fim', () => {
-    expect(urlDoSite({ SITE_URL: 'https://realacessorios.pages.dev/' })).toBe('https://realacessorios.pages.dev');
-    expect(urlDoSite({ SITE_URL: ' https://catalogo.realacessoriosloja.com.br ' })).toBe('https://catalogo.realacessoriosloja.com.br');
+    expect(urlDoSite({ SITE_URL: 'https://catalogo-3yn.pages.dev/' })).toBe('https://catalogo-3yn.pages.dev');
+    expect(urlDoSite({ SITE_URL: ' https://catalogo.pacce.com.br ' })).toBe('https://catalogo.pacce.com.br');
   });
 
   it('é obrigatória no build da Cloudflare', () => {
@@ -17,15 +17,15 @@ describe('urlDoSite', () => {
   });
 
   it('recusa endereço sem protocolo', () => {
-    expect(() => urlDoSite({ SITE_URL: 'realacessorios.pages.dev' })).toThrow(/SITE_URL inválida/);
+    expect(() => urlDoSite({ SITE_URL: 'catalogo-3yn.pages.dev' })).toThrow(/SITE_URL inválida/);
     expect(() => urlDoSite({ SITE_URL: 'localhost:4173' })).toThrow(/SITE_URL inválida/);
   });
 });
 
 describe('urlAbsoluta', () => {
   it('junta o caminho ao endereço do site', () => {
-    const env = { SITE_URL: 'https://realacessorios.pages.dev' };
-    expect(urlAbsoluta('/', env)).toBe('https://realacessorios.pages.dev/');
-    expect(urlAbsoluta('/p/coleira', env)).toBe('https://realacessorios.pages.dev/p/coleira');
+    const env = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
+    expect(urlAbsoluta('/', env)).toBe('https://catalogo-3yn.pages.dev/');
+    expect(urlAbsoluta('/p/coleira', env)).toBe('https://catalogo-3yn.pages.dev/p/coleira');
   });
 });
````

Nos e2e (rodam na tarefa 9). No celular, o e-mail do rodapé passa a ser o da Pacce, e Instagram e Facebook saem da conferência de alvos de toque, porque a cópia fixa não tem mais as redes:

````diff
diff --git a/e2e/celular.spec.ts b/e2e/celular.spec.ts
index ef8f6b8..494ef34 100644
--- a/e2e/celular.spec.ts
+++ b/e2e/celular.spec.ts
@@ -36,9 +36,7 @@ test.describe('celular', () => {
     await page.goto('/');
     const links = [
       page.getByRole('link', { name: /^WhatsApp/ }),
-      page.getByRole('link', { name: /@realacessoriosloja/ }),
-      page.getByRole('link', { name: 'Instagram' }),
-      page.getByRole('link', { name: 'Facebook' }),
+      page.getByRole('link', { name: /@pacce\.com\.br/ }),
       page.getByRole('link', { name: /ver todos/ }).first(),
       page.getByRole('link', { name: /^Ver todos os/ }).first(),
     ];
````

````diff
diff --git a/e2e/pedido.spec.ts b/e2e/pedido.spec.ts
index d61df49..373e916 100644
--- a/e2e/pedido.spec.ts
+++ b/e2e/pedido.spec.ts
@@ -6,7 +6,7 @@ const COLEIRA = 'Coleira Dupla de Polipropileno';
 const COLEIRA_COURO = 'Coleira de Couro Natural Atanado sem Destorcedor';
 
 const MENSAGEM = [
-  '*PEDIDO · Real Acessórios*',
+  '*PEDIDO · Pacce Coleiras*',
   'Gerado em 01/10/2026 14:32 pelo catálogo online',
   'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
   'Cidade: Chapecó/SC · Contato: Maria',
````

````diff
diff --git a/e2e/produto.spec.ts b/e2e/produto.spec.ts
index 14f4cab..73c0a23 100644
--- a/e2e/produto.spec.ts
+++ b/e2e/produto.spec.ts
@@ -94,7 +94,7 @@ test.describe('produto', () => {
   test('produto que não existe cai no 404 "Produto não encontrado"', async ({ page }) => {
     const resposta = await page.goto('/p/nao-existe');
     expect(resposta?.status()).toBe(404);
-    await expect(page).toHaveTitle('Produto não encontrado | Real Acessórios');
+    await expect(page).toHaveTitle('Produto não encontrado | Pacce Coleiras');
     await expect(page.getByRole('heading', { level: 1, name: 'Produto não encontrado' })).toBeVisible();
   });
 });
````

````diff
diff --git a/e2e/seo.spec.ts b/e2e/seo.spec.ts
index 9919a87..9cc64b4 100644
--- a/e2e/seo.spec.ts
+++ b/e2e/seo.spec.ts
@@ -7,7 +7,7 @@ test.describe('SEO e índices', () => {
 
   test('página de produto tem título, descrição, canônico e Open Graph com a foto', async ({ page, request }) => {
     await page.goto(COLEIRA);
-    await expect(page).toHaveTitle('Coleira Dupla de Polipropileno | Real Acessórios');
+    await expect(page).toHaveTitle('Coleira Dupla de Polipropileno | Pacce Coleiras');
     await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Coleira em polipropileno de camada dupla/);
     await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'http://localhost:4173/p/coleira-dupla-de-polipropileno');
     await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Coleira Dupla de Polipropileno');
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/painel/servidor.test.ts scripts/pdf/gerar.test.ts scripts/pdf/qr.test.ts src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/PaginaPedido.test.tsx src/lib/api/teste-github.test.ts src/lib/painel/api.test.ts src/lib/pdf/documento.test.ts src/lib/pedido/mensagem.test.ts src/lib/site/url.test.ts
```

Esperado: `Test Files  7 failed | 5 passed (12)` e `Tests  14 failed | 88 passed (102)`. Os dados ainda dizem "Real Acessórios" (por exemplo, `expected 'Real Acessórios · Catálogo completo ·…' to be 'Pacce Coleiras · Catálogo completo · …'`).

- [ ] **Passo 3: troque os dados**

````diff
diff --git a/scripts/fixtures/conteudo-inicial/config.json b/scripts/fixtures/conteudo-inicial/config.json
index cb6a08a..f79101f 100644
--- a/scripts/fixtures/conteudo-inicial/config.json
+++ b/scripts/fixtures/conteudo-inicial/config.json
@@ -1,13 +1,14 @@
 {
   "loja": {
-    "nome": "Real Acessórios",
+    "nome": "Pacce Coleiras",
     "fundacao": 1988,
     "whatsapp": "554935552636",
     "telefone": "(49) 3555-2636",
-    "email": "atendimento@realacessoriosloja.com.br",
+    "email": "pacce@pacce.com.br",
     "endereco": "Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000",
-    "instagram": "https://www.instagram.com/realacessorios.sc/",
-    "facebook": "https://www.facebook.com/realacessorios.sc"
+    "instagram": "",
+    "facebook": "",
+    "slogan": "Procurando fazer melhor"
   },
   "catalogo": {
     "edicao": "2026",
````

````diff
diff --git a/src/lib/conteudo/exemplo.ts b/src/lib/conteudo/exemplo.ts
index 23b5f2c..b15aeee 100644
--- a/src/lib/conteudo/exemplo.ts
+++ b/src/lib/conteudo/exemplo.ts
@@ -45,15 +45,15 @@ export function conteudoExemplo(): Conteudo {
   return {
     config: {
       loja: {
-        nome: 'Real Acessórios',
+        nome: 'Pacce Coleiras',
         fundacao: 1988,
         whatsapp: '554935552636',
         telefone: '(49) 3555-2636',
-        email: 'atendimento@realacessoriosloja.com.br',
+        email: 'pacce@pacce.com.br',
         endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
-        instagram: 'https://www.instagram.com/realacessorios.sc/',
-        facebook: 'https://www.facebook.com/realacessorios.sc',
-        slogan: '',
+        instagram: '',
+        facebook: '',
+        slogan: 'Procurando fazer melhor',
       },
       catalogo: {
         edicao: '2026',
````

````diff
diff --git a/scripts/importar/curadoria.ts b/scripts/importar/curadoria.ts
index 33b1b38..5ed4a10 100644
--- a/scripts/importar/curadoria.ts
+++ b/scripts/importar/curadoria.ts
@@ -109,15 +109,15 @@ const PONTOS_1727: Ponto[] = [
 export const curadoria: Curadoria = {
   config: {
     loja: {
-      nome: 'Real Acessórios',
+      nome: 'Pacce Coleiras',
       fundacao: 1988,
       whatsapp: '554935552636',
       telefone: '(49) 3555-2636',
-      email: 'atendimento@realacessoriosloja.com.br',
+      email: 'pacce@pacce.com.br',
       endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
-      instagram: 'https://www.instagram.com/realacessorios.sc/',
-      facebook: 'https://www.facebook.com/realacessorios.sc',
-      slogan: '',
+      instagram: '',
+      facebook: '',
+      slogan: 'Procurando fazer melhor',
     },
     catalogo: {
       edicao: '2026',
````

````diff
diff --git a/src/lib/site/url.ts b/src/lib/site/url.ts
index a51f1b5..dcd85a9 100644
--- a/src/lib/site/url.ts
+++ b/src/lib/site/url.ts
@@ -10,7 +10,7 @@ export function urlDoSite(env: Ambiente = process.env): string {
   const valor = env.SITE_URL?.trim();
   if (!valor) {
     if (env.CF_PAGES === '1') {
-      throw new Error('Defina a variável de build SITE_URL (ex.: https://realacessorios.pages.dev). Ela é obrigatória no build da Cloudflare.');
+      throw new Error('Defina a variável de build SITE_URL (ex.: https://catalogo-3yn.pages.dev). Ela é obrigatória no build da Cloudflare.');
     }
     return URL_LOCAL;
   }
````

````diff
diff --git a/scripts/pdf/moldura.tsx b/scripts/pdf/moldura.tsx
index 0d4b06f..70e1696 100644
--- a/scripts/pdf/moldura.tsx
+++ b/scripts/pdf/moldura.tsx
@@ -48,7 +48,7 @@ export function CabecalhoPagina({ esquerda, direita }: { esquerda: string; direi
   );
 }
 
-/** Spec §11: "Real Acessórios · Edição <edicao> · atualizado em <data>" e o número da página. */
+/** Spec §11: "<nome da loja> · Edição <edicao> · atualizado em <data>" e o número da página. */
 export function RodapePagina({ texto, numero }: { texto: string; numero: number }) {
   return (
     <View style={e.rodape}>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run scripts/painel/servidor.test.ts scripts/pdf/gerar.test.ts scripts/pdf/qr.test.ts src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/PaginaPedido.test.tsx src/lib/api/teste-github.test.ts src/lib/painel/api.test.ts src/lib/pdf/documento.test.ts src/lib/pedido/mensagem.test.ts src/lib/site/url.test.ts
npx tsc --noEmit
npx vitest run
git grep -n "Real Acess\|realacessorios\|REAL ACESS" -- src scripts e2e
```

Esperado: `Tests  102 passed (102)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1285 passed (1285)`; o `git grep` não acha nada.

- [ ] **Passo 5: commit**

```bash
git add scripts src e2e
git commit -m "test: dados de exemplo e cópia fixa do conteúdo na marca Pacce Coleiras (e-mail da Pacce, sem Instagram e Facebook, com o slogan)"
```

---

### Tarefa 7: o logo da Pacce, extraído do PDF da loja

**Arquivos:**
- Criar: `assets/marca/logo-pacce.pdf` (cópia do `logo pdf.pdf` da raiz da pasta principal), `scripts/marca/logo-do-pdf.ts`, `scripts/marca/logo-do-pdf.test.ts`
- Reescrever: `scripts/gerar-logos.ts`, `src/componentes/marca/Logo.tsx`, `src/componentes/marca/Logo.test.tsx`
- Modificar: `src/componentes/layout/Cabecalho.tsx`, `src/componentes/painel/MoldeDoPainel.tsx`, `src/componentes/painel/FormularioDeEntrada.tsx`, `scripts/gerar-pdfs.tsx`, `scripts/pdf/fotos-pdf.ts`, `scripts/pdf/capas.tsx`, `scripts/pdf/gerar.test.ts`, `e2e/celular.spec.ts`
- Apagar: `assets/marca/logo-original.svg`, `public/marca/logo-clara.svg`, `scripts/marca/cores-svg.ts`, `scripts/marca/cores-svg.test.ts` (o `trocarCores` só servia ao logo antigo)
- Gerados pelo `npm run logos` (não escreva à mão): `public/marca/logo.svg`, `public/marca/logo-completo.svg`, `public/marca/logo-completo-clara.svg`, `src/app/icon.svg`, `src/app/apple-icon.png`, `public/favicon.ico`

**Interfaces:**
- Produz, em `scripts/marca/logo-do-pdf.ts`:
  - os tipos `Caixa = { x0; y0; x1; y1 }` e `CaminhoDoPdf = { d: string; cor: string; regra: 'nonzero' | 'evenodd'; caixa: Caixa }`;
  - `lerCaminhosDoPdf(dados: Uint8Array): Promise<CaminhoDoPdf[]>`, `separarLogo(caminhos): { oval; subtitulo }`, `caixaDe(caminhos): Caixa` e `montarSvg(caminhos, margem = 1): string`;
  - `logosDoPdf(dados): Promise<Record<'logo.svg' | 'logo-completo.svg' | 'logo-completo-clara.svg', string>>`;
  - as constantes `AMARELO_DO_OVAL = '#ffec17'` e `AZUL_DA_MARCA = '#3e4095'`.
- Produz, em `src/componentes/marca/Logo.tsx`: `LOGOS = { compacta: { src: '/marca/logo.svg', largura: 153, altura: 59 }, completa: { src: '/marca/logo-completo.svg', largura: 155, altura: 70 } }` e `Logo({ variante: 'compacta' | 'completa' })` (as variantes `azul` e `clara` deixam de existir).
- O PDF passa a usar `public/marca/logo-completo-clara.svg` na capa, que vira `.cache/pdf/logo-capa.png`.

- [ ] **Passo 1: escreva os testes e apague o teste do código que sai**

```bash
git rm -q scripts/marca/cores-svg.test.ts
```

Crie `scripts/marca/logo-do-pdf.test.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AMARELO_DO_OVAL, AZUL_DA_MARCA, caixaDe, lerCaminhosDoPdf, logosDoPdf, montarSvg, separarLogo, type CaminhoDoPdf } from './logo-do-pdf';

const PDF_DO_LOGO = new Uint8Array(fs.readFileSync(path.resolve('assets/marca/logo-pacce.pdf')));
const caminho = (cor: string, caixa: CaminhoDoPdf['caixa'], regra: CaminhoDoPdf['regra'] = 'nonzero'): CaminhoDoPdf => ({ d: 'M0 0Z', cor, regra, caixa });

describe('lerCaminhosDoPdf (assets/marca/logo-pacce.pdf)', () => {
  it('lê os 8 caminhos preenchidos, na ordem de pintura, com a cor e a regra de cada um', async () => {
    const caminhos = await lerCaminhosDoPdf(PDF_DO_LOGO);
    expect(caminhos.map((c) => `${c.cor} ${c.regra}`)).toEqual([
      '#ffec17 evenodd', // o oval amarelo
      '#3e4095 nonzero', // o contorno azul
      '#3e4095 evenodd', // PACCE
      '#3e4095 evenodd', // o slogan, lá embaixo
      '#3e4095 nonzero', // COLEIRAS
      '#3e4095 nonzero', // &
      '#3e4095 nonzero', // ACESSÓRIOS
      '#000000 nonzero', // o telefone
    ]);
    // Em pontos, com o y para baixo (o oval fica no meio da folha A4 de 595 × 842 pt).
    expect(caminhos[0].caixa).toEqual({ x0: 223.68, y0: 374.4, x1: 371.76, y1: 429 });
    expect(caminhos[0].d).toMatch(/^M297\.72 429C/);
  });
});

describe('separarLogo', () => {
  it('o oval é o amarelo, o contorno e as letras; o subtítulo são os 3 caminhos azuis logo abaixo dele', async () => {
    const { oval, subtitulo } = separarLogo(await lerCaminhosDoPdf(PDF_DO_LOGO));
    expect(oval.map((c) => c.cor)).toEqual([AMARELO_DO_OVAL, AZUL_DA_MARCA, AZUL_DA_MARCA]);
    expect(caixaDe(oval)).toEqual({ x0: 222.36, y0: 372.96, x1: 373.2, y1: 430.44 });
    expect(subtitulo).toHaveLength(3);
    expect(caixaDe(subtitulo)).toEqual({ x0: 221.16, y0: 433.08, x1: 373.92, y1: 440.64 });
  });

  it('deixa de fora o que está longe do oval (o slogan) e o que não é azul (o telefone)', () => {
    const amarelo = caminho(AMARELO_DO_OVAL, { x0: 0, y0: 0, x1: 100, y1: 40 });
    const sub = caminho(AZUL_DA_MARCA, { x0: 0, y0: 42, x1: 100, y1: 48 });
    const telefone = caminho('#000000', { x0: 0, y0: 44, x1: 50, y1: 50 });
    const slogan = caminho(AZUL_DA_MARCA, { x0: 0, y0: 60, x1: 100, y1: 64 });
    expect(separarLogo([amarelo, sub, telefone, slogan])).toEqual({ oval: [amarelo], subtitulo: [sub] });
  });

  it('recusa um PDF sem o oval amarelo ou sem o subtítulo', () => {
    expect(() => separarLogo([caminho(AZUL_DA_MARCA, { x0: 0, y0: 0, x1: 1, y1: 1 })])).toThrow('O PDF não tem o oval amarelo');
    expect(() => separarLogo([caminho(AMARELO_DO_OVAL, { x0: 0, y0: 0, x1: 100, y1: 40 })])).toThrow('O PDF não tem o subtítulo azul');
  });
});

describe('montarSvg', () => {
  it('recorta na caixa dos caminhos com 1 pt de margem e guarda cor e regra de cada caminho, na ordem', () => {
    const svg = montarSvg([caminho('#ffec17', { x0: 10, y0: 20, x1: 30, y1: 25 }, 'evenodd'), caminho('#3e4095', { x0: 12, y0: 21, x1: 28, y1: 24 })]);
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="7" viewBox="9 19 22 7"><path fill="#ffec17" fill-rule="evenodd" d="M0 0Z"/><path fill="#3e4095" d="M0 0Z"/></svg>',
    );
  });
});

describe('os logos do repositório estão em dia com o PDF (npm run logos)', () => {
  it('public/marca tem os três logos montados de assets/marca/logo-pacce.pdf', async () => {
    const logos = await logosDoPdf(PDF_DO_LOGO);
    for (const [nome, svg] of Object.entries(logos)) expect(fs.readFileSync(path.resolve('public/marca', nome), 'utf8'), nome).toBe(svg);
  });

  it('o completo claro só muda a cor do subtítulo: o oval continua amarelo com as letras azuis', async () => {
    const logos = await logosDoPdf(PDF_DO_LOGO);
    const clara = logos['logo-completo-clara.svg'];
    expect(clara).toContain('fill="#f4f1ea"');
    expect(clara).toContain('fill="#ffec17"');
    expect(clara).toContain('fill="#3e4095"');
    expect(logos['logo-completo.svg']).not.toContain('#f4f1ea');
    expect(logos['logo.svg']).not.toContain('#f4f1ea');
  });
});
````

Reescreva `src/componentes/marca/Logo.test.tsx`:

````tsx
// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo, LOGOS } from './Logo';

describe('Logo', () => {
  it('usa o oval na compacta e o logo com o subtítulo na completa, com o tamanho de cada um', () => {
    const { container, rerender } = render(<Logo variante="compacta" className="h-12" />);
    const img = () => container.querySelector('img');
    expect(img()).toHaveAttribute('src', '/marca/logo.svg');
    expect(img()).toHaveClass('h-12');
    expect(img()).toHaveAttribute('width', '153');
    expect(img()).toHaveAttribute('height', '59');
    rerender(<Logo variante="completa" />);
    expect(img()).toHaveAttribute('src', '/marca/logo-completo.svg');
    expect(img()).toHaveAttribute('width', '155');
    expect(img()).toHaveAttribute('height', '70');
  });

  it('é decorativo: sem nome de marca escrito no código (o link em volta dá o nome)', () => {
    const { container } = render(<Logo variante="compacta" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it.each(Object.entries(LOGOS))('o tamanho da variante %s é o do arquivo gerado (npm run logos)', (_, { src, largura, altura }) => {
    const svg = fs.readFileSync(path.resolve('public', src.slice(1)), 'utf8');
    const [, , w, h] = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)!.slice(1).map(Number);
    expect(largura).toBe(Math.round(w));
    expect(altura).toBe(Math.round(h));
  });
});
````

O teste do PDF passa a usar o logo novo da capa:

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 15b11d4..cc188a6 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -189,7 +189,7 @@ describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoj
   it('os 16 produtos iniciais: 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
     const c = obterConteudo(CONTEUDO_INICIAL);
     const dir = criarDiretorioTemporario('pdfs-reais-');
-    const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-clara.svg'), path.join(dir, 'cache'));
+    const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-completo-clara.svg'), path.join(dir, 'cache'));
     const destinoDir = path.join(dir, 'pdf');
     const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
     expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
````

E o e2e do celular confere o logo com 320 e 360 px (roda na tarefa 9):

````diff
diff --git a/e2e/celular.spec.ts b/e2e/celular.spec.ts
index 494ef34..ecf4a81 100644
--- a/e2e/celular.spec.ts
+++ b/e2e/celular.spec.ts
@@ -46,6 +46,17 @@ test.describe('celular', () => {
     }
   });
 
+  for (const largura of [320, 360]) {
+    test(`com ${largura} px, o logo cabe antes dos botões do cabeçalho e o link dele tem 44 px de altura`, async ({ page }) => {
+      await page.setViewportSize({ width: largura, height: 740 });
+      await page.goto('/');
+      const logo = await page.getByRole('link', { name: /, página inicial$/ }).boundingBox();
+      const busca = await page.getByRole('button', { name: 'Buscar produto ou REF' }).boundingBox();
+      expect(logo!.height).toBeGreaterThanOrEqual(44);
+      expect(logo!.x + logo!.width).toBeLessThan(busca!.x);
+    });
+  }
+
   test('na página de produto, trilha, pontos, busca, pedido e grade têm alvo de pelo menos 44 px', async ({ page }) => {
     await page.goto('/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno');
     const trilha = page.getByRole('navigation', { name: 'Trilha' });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/marca/logo-do-pdf.test.ts scripts/pdf/gerar.test.ts src/componentes/marca/Logo.test.tsx
```

Esperado: `Test Files  3 failed (3)` e `Tests  1 failed | 9 passed (10)`:
- `logo-do-pdf.test.ts` não acha o módulo (`Cannot find module './logo-do-pdf'`);
- `Logo.test.tsx` não carrega (`TypeError: Cannot convert undefined or null to object`, porque `LOGOS` ainda não existe);
- `gerar.test.ts` não acha a capa nova (`Input file is missing: …public\marca\logo-completo-clara.svg`).

- [ ] **Passo 3: o PDF do logo e o extrator**

```bash
cp "C:/APPs/PACCE COLEIRAS/catalogo/logo pdf.pdf" assets/marca/logo-pacce.pdf
sha256sum assets/marca/logo-pacce.pdf
```

Esperado: `ee7643f671454486306d667648164c4e0011c6a93cc0aa6da88437ba01e555f7 *assets/marca/logo-pacce.pdf` (o mesmo arquivo da preparação).

Crie `scripts/marca/logo-do-pdf.ts`:

````ts
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { optimize } from 'svgo';

/** Caixa em pontos, já com o y para baixo, como no SVG. */
export type Caixa = { x0: number; y0: number; x1: number; y1: number };
/** Um caminho preenchido da página do PDF, em coordenadas de SVG, com a cor e a regra de preenchimento. */
export type CaminhoDoPdf = { d: string; cor: string; regra: 'nonzero' | 'evenodd'; caixa: Caixa };

/** Como o pdfjs-dist 6.3 guarda o desenho de um constructPath (o `DrawOPS` dele, que não é exportado). */
const MOVER = 0;
const LINHA = 1;
const CURVA = 2;
const CURVA_QUADRATICA = 3;
const FECHAR = 4;

type Matriz = [number, number, number, number, number, number];

const multiplicar = (m: Matriz, n: Matriz): Matriz => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

const arredondar = (n: number) => Math.round(n * 100) / 100;

/** Traduz o desenho de um constructPath para o `d` de um SVG, aplicando a matriz e virando o y (o PDF sobe, o SVG desce). */
function desenhoParaSvg(dados: ArrayLike<number>, ctm: Matriz, alturaDaPagina: number): { d: string; caixa: Caixa } {
  const caixa: Caixa = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const ponto = (x: number, y: number) => {
    const px = arredondar(ctm[0] * x + ctm[2] * y + ctm[4]);
    const py = arredondar(alturaDaPagina - (ctm[1] * x + ctm[3] * y + ctm[5]));
    caixa.x0 = Math.min(caixa.x0, px);
    caixa.y0 = Math.min(caixa.y0, py);
    caixa.x1 = Math.max(caixa.x1, px);
    caixa.y1 = Math.max(caixa.y1, py);
    return `${px} ${py}`;
  };
  const partes: string[] = [];
  for (let i = 0; i < dados.length; ) {
    const op = dados[i++];
    if (op === MOVER) partes.push(`M${ponto(dados[i++], dados[i++])}`);
    else if (op === LINHA) partes.push(`L${ponto(dados[i++], dados[i++])}`);
    else if (op === CURVA) partes.push(`C${ponto(dados[i++], dados[i++])} ${ponto(dados[i++], dados[i++])} ${ponto(dados[i++], dados[i++])}`);
    else if (op === CURVA_QUADRATICA) partes.push(`Q${ponto(dados[i++], dados[i++])} ${ponto(dados[i++], dados[i++])}`);
    else if (op === FECHAR) partes.push('Z');
    else throw new Error(`Operação de desenho desconhecida no PDF: ${op}`);
  }
  return { d: partes.join(''), caixa };
}

/**
 * Os caminhos preenchidos (fill e eoFill) da página 1, na ordem em que o PDF os pinta. Contornos, recortes e imagens ficam de
 * fora: o logo da Pacce é só preenchimento, e o ícone do WhatsApp (uma imagem) não entra no logo do site.
 */
export async function lerCaminhosDoPdf(dados: Uint8Array): Promise<CaminhoDoPdf[]> {
  // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
  const tarefa = getDocument({ data: new Uint8Array(dados) });
  try {
    const pdf = await tarefa.promise;
    const pagina = await pdf.getPage(1);
    const alturaDaPagina = pagina.view[3];
    const { fnArray, argsArray } = await pagina.getOperatorList();
    const caminhos: CaminhoDoPdf[] = [];
    const pilha: { ctm: Matriz; cor: string }[] = [];
    let ctm: Matriz = [1, 0, 0, 1, 0, 0];
    let cor = '#000000';
    fnArray.forEach((op, i) => {
      const args = argsArray[i];
      if (op === OPS.save) pilha.push({ ctm, cor });
      else if (op === OPS.restore) ({ ctm, cor } = pilha.pop() ?? { ctm, cor });
      else if (op === OPS.transform) ctm = multiplicar(ctm, args as Matriz);
      else if (op === OPS.setFillRGBColor) cor = String(args[0]).toLowerCase();
      else if (op === OPS.constructPath) {
        const [pintura, [desenho]] = args as [number, [ArrayLike<number>]];
        if (pintura !== OPS.fill && pintura !== OPS.eoFill) return;
        const { d, caixa } = desenhoParaSvg(desenho, ctm, alturaDaPagina);
        caminhos.push({ d, cor, regra: pintura === OPS.eoFill ? 'evenodd' : 'nonzero', caixa });
      }
    });
    return caminhos;
  } finally {
    await tarefa.destroy();
  }
}

/** O amarelo do oval: é por ele que o logo se acha na página. */
export const AMARELO_DO_OVAL = '#ffec17';
/** O azul das letras e do contorno. */
export const AZUL_DA_MARCA = '#3e4095';

const dentro = (c: Caixa, de: Caixa, folga: number) =>
  c.x0 >= de.x0 - folga && c.y0 >= de.y0 - folga && c.x1 <= de.x1 + folga && c.y1 <= de.y1 + folga;

/**
 * Separa as partes do logo do PDF: o oval (o amarelo, o contorno e as letras PACCE, tudo o que cabe na caixa do amarelo com
 * 3 pt de folga) e o subtítulo "COLEIRAS & ACESSÓRIOS" (os caminhos azuis da faixa logo abaixo do oval, até 30% da altura dele).
 * Telefone (preto) e slogan (mais abaixo) ficam de fora.
 */
export function separarLogo(caminhos: CaminhoDoPdf[]): { oval: CaminhoDoPdf[]; subtitulo: CaminhoDoPdf[] } {
  const amarelo = caminhos.find((c) => c.cor === AMARELO_DO_OVAL);
  if (!amarelo) throw new Error(`O PDF não tem o oval amarelo (${AMARELO_DO_OVAL}) do logo.`);
  const caixa = amarelo.caixa;
  const oval = caminhos.filter((c) => dentro(c.caixa, caixa, 3));
  const faixa = 0.3 * (caixa.y1 - caixa.y0);
  const subtitulo = caminhos.filter(
    (c) => !oval.includes(c) && c.cor === AZUL_DA_MARCA && c.caixa.y0 >= caixa.y1 && c.caixa.y0 - caixa.y1 <= faixa,
  );
  if (subtitulo.length === 0) throw new Error('O PDF não tem o subtítulo azul logo abaixo do oval.');
  return { oval, subtitulo };
}

/** A caixa que junta todas. */
export function caixaDe(caminhos: CaminhoDoPdf[]): Caixa {
  return caminhos.reduce(
    (t, { caixa: c }) => ({ x0: Math.min(t.x0, c.x0), y0: Math.min(t.y0, c.y0), x1: Math.max(t.x1, c.x1), y1: Math.max(t.y1, c.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
  );
}

/** Um SVG com os caminhos, recortado na caixa deles com uma margem (em pontos). O tamanho em px é o da caixa. */
export function montarSvg(caminhos: CaminhoDoPdf[], margem = 1): string {
  const c = caixaDe(caminhos);
  const x = arredondar(c.x0 - margem);
  const y = arredondar(c.y0 - margem);
  const largura = arredondar(c.x1 - c.x0 + 2 * margem);
  const altura = arredondar(c.y1 - c.y0 + 2 * margem);
  const corpo = caminhos
    .map(({ d, cor, regra }) => `<path fill="${cor}"${regra === 'evenodd' ? ' fill-rule="evenodd"' : ''} d="${d}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="${x} ${y} ${largura} ${altura}">${corpo}</svg>`;
}

/** O creme do site (`--color-papel`): o subtítulo do logo sobre o marinho das capas do PDF. */
const CREME = '#F4F1EA';
const otimizar = (svg: string) => optimize(svg, { multipass: true, floatPrecision: 2 }).data;

/** Os três logos de public/marca, montados do PDF do logo. O `npm run logos` grava estes textos. */
export async function logosDoPdf(dados: Uint8Array): Promise<Record<'logo.svg' | 'logo-completo.svg' | 'logo-completo-clara.svg', string>> {
  const { oval, subtitulo } = separarLogo(await lerCaminhosDoPdf(dados));
  return {
    // Só o oval com PACCE: os cabeçalhos do site e do painel (sobre o marinho o amarelo já se destaca) e o ícone.
    'logo.svg': otimizar(montarSvg(oval)),
    // Com "COLEIRAS & ACESSÓRIOS" em azul embaixo: fundo claro (a entrada do painel).
    'logo-completo.svg': otimizar(montarSvg([...oval, ...subtitulo])),
    // O mesmo com o subtítulo creme: a capa do PDF, que é marinho.
    'logo-completo-clara.svg': otimizar(montarSvg([...oval, ...subtitulo.map((c) => ({ ...c, cor: CREME }))])),
  };
}
````

Reescreva `scripts/gerar-logos.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { icoDePng, svgDoIcone } from './marca/icones';
import { logosDoPdf } from './marca/logo-do-pdf';

/** O logo da Pacce em vetor, como veio da loja: um PDF A4 com o logo no meio. */
const ORIGEM = 'assets/marca/logo-pacce.pdf';

const logos = await logosDoPdf(new Uint8Array(fs.readFileSync(path.resolve(ORIGEM))));
const destino = path.resolve('public/marca');
fs.mkdirSync(destino, { recursive: true });
for (const [nome, svg] of Object.entries(logos)) fs.writeFileSync(path.join(destino, nome), svg);
const tamanhos = Object.entries(logos).map(([nome, svg]) => `${nome} (${Math.round(svg.length / 1024)} KB)`);
console.log(`Logos gerados de ${ORIGEM}: ${tamanhos.join(', ')}.`);

// O ícone do site: o oval num quadrado creme. O Next publica src/app/icon.svg e src/app/apple-icon.png com os <link> certos;
// o favicon.ico fica em public/ para quem pede /favicon.ico direto.
const icone = svgDoIcone(logos['logo.svg']);
fs.writeFileSync(path.resolve('src/app/icon.svg'), icone);
await sharp(Buffer.from(icone), { density: 300 }).resize(180, 180).png().toFile(path.resolve('src/app/apple-icon.png'));
const png32 = await sharp(Buffer.from(icone), { density: 300 }).resize(32, 32).png().toBuffer();
fs.writeFileSync(path.resolve('public/favicon.ico'), icoDePng(png32, 32));
console.log('Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).');
````

Apague o logo antigo e o `trocarCores`:

```bash
git rm -q assets/marca/logo-original.svg public/marca/logo-clara.svg scripts/marca/cores-svg.ts
```

- [ ] **Passo 4: gere os logos e os ícones**

```bash
npm run logos
```

Esperado:

```
Logos gerados de assets/marca/logo-pacce.pdf: logo.svg (5 KB), logo-completo.svg (9 KB), logo-completo-clara.svg (9 KB).
Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).
```

- [ ] **Passo 5: o componente, os cabeçalhos e a capa do PDF**

Reescreva `src/componentes/marca/Logo.tsx`:

````tsx
/**
 * Os logos que o `npm run logos` gera de assets/marca/logo-pacce.pdf, com o tamanho de cada um em px (o do viewBox,
 * arredondado). A compacta é só o oval com PACCE; a completa tem "COLEIRAS & ACESSÓRIOS" embaixo, para fundo claro.
 */
export const LOGOS = {
  compacta: { src: '/marca/logo.svg', largura: 153, altura: 59 },
  completa: { src: '/marca/logo-completo.svg', largura: 155, altura: 70 },
} as const;

type Props = { variante: keyof typeof LOGOS; className?: string };

/**
 * O logo é decorativo (`alt=""`): quem dá o nome é o que está em volta, como o link "<loja>, página inicial" do cabeçalho,
 * que sai de Configurações. Assim nenhum nome de marca fica escrito no código.
 */
export function Logo({ variante, className = '' }: Props) {
  const { src, largura, altura } = LOGOS[variante];
  return <img src={src} alt="" width={largura} height={altura} className={className} />;
}
````

No cabeçalho do site, o oval encolhe sem deformar quando falta espaço (o botão do pedido cresce com a contagem), e o link continua com 44 px:

````diff
diff --git a/src/componentes/layout/Cabecalho.tsx b/src/componentes/layout/Cabecalho.tsx
index 56e0ed3..69e1724 100644
--- a/src/componentes/layout/Cabecalho.tsx
+++ b/src/componentes/layout/Cabecalho.tsx
@@ -33,9 +33,13 @@ function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; ver
 export function Cabecalho({ linhas, nomeDaLoja }: { linhas: LinhaVisivel[]; nomeDaLoja: string }) {
   return (
     <header className="sticky top-0 z-40 bg-marinho text-papel">
-      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 sm:px-6 md:gap-8">
-        <Link href="/" aria-label={`${nomeDaLoja}, página inicial`} className="shrink-0">
-          <Logo variante="clara" className="h-11 w-auto sm:h-12" />
+      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 min-[360px]:gap-4 sm:px-6 md:gap-8">
+        {/*
+          O oval é largo: no celular estreito ele encolhe para caber ao lado dos botões (que crescem quando o pedido tem
+          itens), sem deformar. O link continua com 44 px de altura para o toque.
+        */}
+        <Link href="/" aria-label={`${nomeDaLoja}, página inicial`} className="flex min-h-11 min-w-0 items-center">
+          <Logo variante="compacta" className="h-11 w-auto min-w-0 max-w-full object-contain object-left sm:h-12" />
         </Link>
         <nav aria-label="Linhas de produtos" className="hidden md:block">
           <ItensLinhas linhas={linhas} />
````

No painel, 24 px de altura no celular (para "Nada para publicar", Publicar e Sair caberem numa linha em 390 px); na entrada, o logo completo:

````diff
diff --git a/src/componentes/painel/MoldeDoPainel.tsx b/src/componentes/painel/MoldeDoPainel.tsx
index db3d042..82fcc5f 100644
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -118,7 +118,8 @@ function Estrutura({ children }: { children: ReactNode }) {
       <header className="sticky top-0 z-40 bg-marinho text-papel">
         <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6">
           <Link href="/admin" aria-label="Painel do catálogo, página inicial" className="flex min-h-11 shrink-0 items-center">
-            <Logo variante="clara" className="h-10 w-auto" />
+            {/* No celular o oval (largo) fica com 24 px de altura para "Nada para publicar", Publicar e Sair caberem na linha em 390 px. */}
+            <Logo variante="compacta" className="h-6 w-auto sm:h-10" />
           </Link>
           <span className="hidden font-mono text-xs uppercase sm:inline">Painel</span>
           <p role="status" className="ml-auto text-right font-mono text-[11px] uppercase leading-tight sm:text-xs">
````

````diff
diff --git a/src/componentes/painel/FormularioDeEntrada.tsx b/src/componentes/painel/FormularioDeEntrada.tsx
index 3fb409a..e88978c 100644
--- a/src/componentes/painel/FormularioDeEntrada.tsx
+++ b/src/componentes/painel/FormularioDeEntrada.tsx
@@ -34,7 +34,7 @@ export function FormularioDeEntrada({ api }: { api?: ClienteApi }) {
 
   return (
     <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
-      <Logo variante="azul" className="mb-6 h-16 w-auto self-start" />
+      <Logo variante="completa" className="mb-6 h-16 w-auto self-start" />
       <h1 className="texto-secao text-3xl text-marinho">Painel do catálogo</h1>
       <form onSubmit={entrar} className="mt-6 border-t-2 border-marinho bg-cartao p-5" noValidate>
         <label htmlFor="senha" className={ROTULO}>
````

A capa do PDF:

````diff
diff --git a/scripts/gerar-pdfs.tsx b/scripts/gerar-pdfs.tsx
index df7077b..d8b8dc9 100644
--- a/scripts/gerar-pdfs.tsx
+++ b/scripts/gerar-pdfs.tsx
@@ -11,7 +11,7 @@ if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: o QR code dos P
 
 const pasta = diretorioConteudo();
 const conteudo = obterConteudo(pasta);
-const recursos = await prepararRecursosPdf(path.join(pasta, 'fotos'), path.resolve('public/marca/logo-clara.svg'), path.resolve('.cache/pdf'));
+const recursos = await prepararRecursosPdf(path.join(pasta, 'fotos'), path.resolve('public/marca/logo-completo-clara.svg'), path.resolve('.cache/pdf'));
 const gerados = await gerarPdfs(conteudo, { ...recursos, destinoDir: path.resolve('public/pdf'), geradoEm: new Date() });
 for (const pdf of gerados) {
   console.log(`  ${pdf.arquivo}: ${pdf.paginas} páginas, ${tamanhoArquivo(pdf.bytes)}`);
````

````diff
diff --git a/scripts/pdf/fotos-pdf.ts b/scripts/pdf/fotos-pdf.ts
index a303337..039ebc6 100644
--- a/scripts/pdf/fotos-pdf.ts
+++ b/scripts/pdf/fotos-pdf.ts
@@ -7,7 +7,7 @@ import { CORES_PDF } from '../../src/lib/pdf/tokens';
 /** Spec §11: JPG de até 1200 px, qualidade 80, com o fundo pré-composto em multiply sobre o fundo das fotos. */
 export const LARGURA_FOTO_PDF = 1200;
 export const QUALIDADE_FOTO_PDF = 80;
-/** O logo claro da capa vira PNG (o PDF não desenha o SVG do logo). */
+/** O logo da capa (o completo, com o subtítulo creme) vira PNG: o PDF não desenha o SVG do logo. */
 export const LARGURA_LOGO_PDF = 600;
 
 /**
@@ -44,7 +44,7 @@ export async function gerarLogoPdf(svg: string, destino: string): Promise<void>
   await sharp(svg, { density: 300 }).resize({ width: LARGURA_LOGO_PDF }).png().toFile(destino);
 }
 
-/** Arquivos que o PDF usa: as fotos pré-compostas e o logo claro em PNG. */
+/** Arquivos que o PDF usa: as fotos pré-compostas e o logo da capa em PNG. */
 export type RecursosPdf = { fotosDir: string; logo: string };
 
 /**
@@ -57,7 +57,7 @@ export const srcDaFoto = (recursos: RecursosPdf, foto: { arquivo: string }) => s
 
 /** Prepara fotos e logo numa pasta de cache (`.cache/pdf` no build). */
 export async function prepararRecursosPdf(fotosDir: string, logoSvg: string, cacheDir: string): Promise<RecursosPdf> {
-  const recursos: RecursosPdf = { fotosDir: path.join(cacheDir, 'fotos'), logo: path.join(cacheDir, 'logo-clara.png') };
+  const recursos: RecursosPdf = { fotosDir: path.join(cacheDir, 'fotos'), logo: path.join(cacheDir, 'logo-capa.png') };
   await prepararFotosPdf(fotosDir, recursos.fotosDir);
   await gerarLogoPdf(logoSvg, recursos.logo);
   return recursos;
````

````diff
diff --git a/scripts/pdf/capas.tsx b/scripts/pdf/capas.tsx
index 3402dac..7b3380f 100644
--- a/scripts/pdf/capas.tsx
+++ b/scripts/pdf/capas.tsx
@@ -22,7 +22,7 @@ export function Capa({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosP
   return (
     <Folha escura>
       <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
-        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(30) }} />
+        <Image src={srcDoArquivo(recursos.logo)} style={{ width: mm(46) }} />
         <View style={{ alignItems: 'flex-end' }}>
           <Text style={e.metaClaro}>{doc.edicao}</Text>
           <Text style={e.metaClaro}>{doc.mesAno}</Text>
````

- [ ] **Passo 6: rode e veja passar**

```bash
npx vitest run scripts/marca/logo-do-pdf.test.ts scripts/pdf/gerar.test.ts src/componentes/marca/Logo.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Tests  21 passed (21)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1291 passed (1291)`. O teste "os logos do repositório estão em dia com o PDF" confere que `public/marca` tem exatamente o que o extrator monta, e `scripts/marca/icones.test.ts` confere os ícones.

- [ ] **Passo 7: commit**

```bash
git add -A assets/marca public/marca public/favicon.ico src/app/icon.svg src/app/apple-icon.png scripts/marca scripts/gerar-logos.ts scripts/gerar-pdfs.tsx scripts/pdf src/componentes e2e/celular.spec.ts
git status --short
git commit -m "feat: logo da Pacce extraído do PDF da loja (npm run logos): oval no cabeçalho e no ícone, completo na entrada do painel e na capa do PDF"
```

Antes do commit, o `git status --short` só pode mostrar como não versionados os arquivos da raiz que já estavam lá (`image.png`, `lista_de_melhorias_V1.md` e `logo pdf.pdf`).

---

### Tarefa 8: documentação e capturas do guia do painel

**Arquivos:**
- Modificar: `README.md`, `docs/operacao.md`, `docs/guia-do-painel.md`
- Gerados pelo `npm run guia:capturas`: `docs/guia-do-painel/01-entrar.png`, `02-produtos.png`, `06-pontos.png`, `10-publicar.png`, `12-historico.png`, `14-celular.png` (as capturas com o cabeçalho do painel; as outras 8 saem iguais)

**Interfaces:** nenhuma de código. O `scripts/documentos.test.ts` confere os links relativos, os `npm run` citados e as contagens do `conferir`.

- [ ] **Passo 1: os textos**

````diff
diff --git a/README.md b/README.md
index 8fa2182..2a52977 100644
--- a/README.md
+++ b/README.md
@@ -1,6 +1,6 @@
-# Catálogo Real Acessórios
+# Catálogo Pacce Coleiras
 
-Catálogo virtual de atacado da Real Acessórios: o lojista navega pelos produtos, monta o pedido com grade de tamanho × cor e o envia pelo WhatsApp da loja. A loja mantém o catálogo por um painel em `/admin`, e o build gera também os catálogos em PDF.
+Catálogo virtual de atacado da Pacce Coleiras: o lojista navega pelos produtos, monta o pedido com grade de tamanho × cor e o envia pelo WhatsApp da loja. A loja mantém o catálogo por um painel em `/admin`, e o build gera também os catálogos em PDF.
 
 - **Site:** 100% estático (Next.js com `output: 'export'`), publicado no Cloudflare Pages.
 - **Conteúdo:** arquivos JSON e fotos em `content/`, no próprio repositório. Cada publicação do painel é um commit.
@@ -66,7 +66,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
 | `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, PDF, API): 12 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
-| `npm run logos` | refaz os logos, o ícone do site e o `favicon.ico` a partir do logo original |
+| `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
 | `npm test` | testes unitários e de componente (Vitest) |
 | `npm run test:watch` | os mesmos, refazendo a cada mudança |
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index ea9ef22..1b95c4a 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -27,6 +27,7 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 - **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
 - **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).
 - **Dois tipos de endereço.** O endereço principal, `https://<projeto>.pages.dev`, é o site de verdade e sempre mostra a publicação mais recente. Cada build também ganha um link com um número na frente (`https://<número>.<projeto>.pages.dev`): é um retrato daquela versão e nunca se atualiza. Use e divulgue só o endereço principal. O `/versao.json` de cada endereço diz de qual commit ele é.
+- **A marca.** O nome da loja (nos títulos das páginas, no rodapé, na mensagem do WhatsApp e nos PDFs), o e-mail, o telefone, o endereço, as redes sociais e o slogan vêm de **Configurações** no painel. Instagram, Facebook e slogan podem ficar vazios, e o que estiver vazio não aparece. O logo e os ícones do site saem do PDF do logo da loja, `assets/marca/logo-pacce.pdf`: para trocar o logo, substitua esse arquivo, rode `npm run logos` e faça commit do que mudar.
 
 ## 2. Primeira publicação: montar tudo do zero
 
@@ -94,7 +95,7 @@ O melhor é que as contas fiquem **em nome da loja**, para o catálogo não depe
 
 1. **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**. Autorize o app do Cloudflare Pages na conta (ou organização) dona do repositório, só no repositório `catalogo`.
 2. Configure:
-   - **Project name:** por exemplo `realacessorios` (o site fica em `https://realacessorios.pages.dev`). Se o nome estiver ocupado, a Cloudflare sugere outro, com um sufixo (como `catalogo-3yn`): **anote o endereço final**, porque o `SITE_URL` tem de ser exatamente ele;
+   - **Project name:** por exemplo `pacce-catalogo` (o site fica em `https://pacce-catalogo.pages.dev`). Se o nome estiver ocupado, a Cloudflare sugere outro, com um sufixo (como `catalogo-3yn`): **anote o endereço final**, porque o `SITE_URL` tem de ser exatamente ele;
    - **Production branch:** `main`;
    - **Framework preset:** *None*;
    - **Build command:** `npm run build`;
@@ -233,11 +234,11 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
 
 ## 6. Ligar um domínio próprio
 
-1. No projeto: **Custom domains** → **Set up a custom domain** → por exemplo `catalogo.realacessoriosloja.com.br`.
+1. No projeto: **Custom domains** → **Set up a custom domain** → por exemplo `catalogo.pacce.com.br`.
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.realacessoriosloja.com.br` tem de dar 12 de 12.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 12 de 12.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index 052446e..5782386 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -126,7 +126,7 @@ As duas pedem confirmação e só funcionam sem rascunho pendente: publique ou d
 
 - **Linhas e categorias:** o texto de abertura e a foto de cada linha, a ordem e as categorias. Uma categoria só sai quando está vazia.
 - **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está.
-- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais, os textos da página inicial e o produto em destaque.
+- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais (Instagram e Facebook podem ficar vazios: o que estiver vazio não aparece), o slogan (no rodapé do site e na contracapa do PDF), os textos da página inicial e o produto em destaque.
 
 ## 12. Se aparecer um conflito
 
````

- [ ] **Passo 2: refaça as capturas do painel**

```bash
npm run build:teste
npm run guia:capturas
git status --short docs/guia-do-painel
```

Esperado: as 14 capturas listadas e, no `git status`, só estas 6 modificadas: `01-entrar.png`, `02-produtos.png`, `06-pontos.png`, `10-publicar.png`, `12-historico.png` e `14-celular.png`. Abra a `14-celular.png`: o cabeçalho do painel tem o oval PACCE, "Nada para publicar", Publicar e Sair numa linha só.

- [ ] **Passo 3: rode a guarda dos documentos e a suíte**

```bash
npx vitest run scripts/documentos.test.ts
npx vitest run
```

Esperado: `scripts/documentos.test.ts` passa inteiro; suíte com `Test Files  143 passed (143)` e `Tests  1291 passed (1291)`.

- [ ] **Passo 4: commit**

```bash
git add README.md docs/operacao.md docs/guia-do-painel.md docs/guia-do-painel
git commit -m "docs: README, operação e guia do painel com a marca Pacce (nome e logo de onde vêm, redes opcionais, slogan) e as capturas do painel refeitas"
```

---

### Tarefa 9: conferência final

Nada de código novo: aqui se confirma o conjunto. Se algo falhar, corrija na tarefa de origem, com um commit novo.

- [ ] **Passo 1: tipos, suíte e build com o conteúdo de verdade**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -o "<title>[^<]*</title>" out/index.html
```

Esperado: `tsc` sem saída; `Test Files  143 passed (143)` e `Tests  1291 passed (1291)`; o build termina (com os mesmos avisos "A revisar" de antes); o título ainda é `<title>Real Acessórios | Catálogo de atacado</title>`, porque o `content/config.json` só muda quando o João trocar o nome em Configurações, depois da publicação.

- [ ] **Passo 2: e2e sobre o build da cópia fixa**

```bash
npm run build:teste
npx playwright test --workers=4
```

Esperado: `117 passed` e `36 skipped`. Com a máquina carregada, um teste de tela do painel pode estourar tempo uma vez; rode de novo só esse arquivo antes de concluir que há defeito.

- [ ] **Passo 3: o que não pode ter mudado**

```bash
git diff --stat main -- content package.json package-lock.json functions
git grep -n "Real Acess\|realacessorios\|REAL ACESS" -- src scripts e2e
```

Esperado: as duas saídas vazias.

- [ ] **Passo 4: olhe as telas** (com `npm run servir` e o navegador em `http://127.0.0.1:4173`, porque `localhost:4173` nesta máquina abre outro sistema)

- Página inicial com 390 px: o oval PACCE no cabeçalho; o hero sem a foto do destaque; a seta redonda no 4º cartão de cada linha; nada rola de lado.
- Página inicial com 320 px e o pedido com itens: o oval menor, sem deformar, e nada rola de lado.
- Página inicial no computador: o destaque com a foto e os pontos; a seta metade para fora do último cartão.
- Rodapé: "PACCE COLEIRAS", "Procurando fazer melhor", o e-mail `pacce@pacce.com.br`, sem Instagram e sem Facebook.
- `/pedido`: o campo "Contato" e os exemplos em cinza dentro das caixas.
- `out/pdf/catalogo-completo.pdf`: a capa com o logo da Pacce e o subtítulo claro; a contracapa sem a linha do Instagram e com "PACCE COLEIRAS · DESDE 1988 · PROCURANDO FAZER MELHOR".

- [ ] **Passo 5: revisão independente e merge**

Peça a revisão da branch inteira (superpowers:requesting-code-review), corrija o que ela achar e só então pergunte ao João se pode fazer o merge na `main` e o push. **Não faça push sem o OK dele.**

---

## Depois do merge (com o João, passo a passo)

1. Com o OK do João: `git push` da `main`. Espere o build da Cloudflare e confira:

   ```bash
   curl -s https://catalogo-3yn.pages.dev/versao.json
   npm run conferir -- https://catalogo-3yn.pages.dev
   ```

   Esperado: o `versao.json` com o commit do merge; `12 de 12`. Se o `conferir` falhar em todas com `fetch failed`, use `NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev`.
2. O João, no painel, em **Configurações**:
   - **Nome da loja:** `Pacce Coleiras`;
   - **E-mail:** `pacce@pacce.com.br`;
   - **Link do Instagram** e **Link do Facebook:** vazios;
   - **Slogan (opcional):** `Procurando fazer melhor`;
   - confere **Ano de fundação** (1988) e **Endereço**;
   - depois, **Publicar**.
   Uma etapa por vez, com o João dizendo o que viu.
3. Depois do "No ar ✓", confira por fora: o título da página inicial é "Pacce Coleiras | Catálogo de atacado"; o rodapé mostra o slogan e o e-mail da Pacce, sem as redes; o PDF completo tem o logo e o nome da Pacce; e `npm run conferir` dá 12 de 12.
