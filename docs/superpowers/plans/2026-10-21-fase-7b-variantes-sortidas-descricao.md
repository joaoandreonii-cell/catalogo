# Fase 7b: variantes, cores sortidas e descrição formatada (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** os três itens médios da lista de melhorias V1. Os 8 cintos viram 4 produtos: o tipo de couro separa os produtos e o tipo de cinta vira variante, com a REF e a foto de cada uma. Todo produto com duas cores ou mais ganha a opção "Sortidas". E a descrição ganha estilos fixos (negrito, itálico, subtítulo e lista), com botões no painel e a prévia "Como vai ficar no site".

**Arquitetura:** a forma do site não muda (export estático do Next, Functions do painel, Git como banco). A variante é um valor do eixo principal da grade com REF própria, como os tamanhos da coleira de polipropileno; a novidade de dados é um campo opcional na foto (`variante`, o id do valor que ela mostra). "Sortidas" não é gravada no conteúdo: `gradeComSortidas` a acrescenta no fim do eixo de cor quando o site monta a grade de pedido e o `catalogo.json`. A descrição continua no mesmo campo de texto, com marcas (`**`, `*`, `## `, `- `) que o site lê em blocos e desenha sem nunca virar HTML. A mesclagem dos cintos é feita uma vez só por um script na branch, que também converte as descrições de hoje; os 7 endereços antigos redirecionam pelo `public/_redirects`.

**Tecnologias:** Next.js 16 (export estático), React 19, Tailwind 4, zod 4, Vitest 5 (jsdom), Playwright 1.63, `@react-pdf/renderer` (todos já no projeto).

**Spec:** [docs/superpowers/specs/2026-10-20-melhorias-v1-design.md](../specs/2026-10-20-melhorias-v1-design.md), seção 3 (a fase 7b). A fase 7a está no ar e o desenho original continua valendo: [2026-10-01-catalogo-real-acessorios-design.md](../specs/2026-10-01-catalogo-real-acessorios-design.md).

## Restrições globais

- Textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- Nenhuma dependência nova: `package.json` e `package-lock.json` não mudam.
- `content/` é do painel. Ele só muda na Task 13, pelo `scripts/mesclar-cintos.ts`, com o João avisado de que não deve publicar pelo painel até o push. A cópia fixa (`scripts/fixtures/conteudo-inicial`) só muda na Task 11, pelo mesmo script e pelas duas REFs que ela tinha diferentes do catálogo.
- "Sortidas" nunca vai para o conteúdo: é criada pelo código no fim de todo eixo de cor com duas cores ou mais, e o id `sortidas` fica reservado.
- O texto da descrição nunca vira HTML: os estilos são só os fixos (negrito, itálico, subtítulo, lista), sem fonte nem tamanho livres.
- Nada rola de lado com 320 px e todo alvo de toque tem pelo menos 44 px (os e2e de celular conferem).
- O `npm run conferir` continua com 12 conferências.
- Arquivo com barra invertida (regex, `\n`): edite com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash (as barras se perdem). Depois de editar um e2e, rode `npx tsc --noEmit`: o `next build` confere os tipos de `e2e/`.
- Não rode duas suítes ao mesmo tempo; e2e sempre com `--workers=4`. Se os testes de tela do painel falharem com `net::ERR_NETWORK_IO_SUSPENDED`, é a máquina: rode `npx playwright test --project=telas --workers=2` de novo.
- Merge na `main` e `git push` só com o OK do João: o push publica o site.

## Foco da revisão

1. **Celular de 320 px com o nome longo da variante e a miniatura:** "Polipropileno com fecho, cor pinhão" não pode ficar espremido nem por baixo dos botões; com a miniatura, os botões descem para a linha de baixo. E2e "na grade com a miniatura das variantes, em 320 px…" (Task 11), sobre a grade da Task 5.
2. **Busca nova na mesma página de produto:** quem já está no cinto e busca outra REF dele chega com outra `?ref=`; a galeria tem de ir para a foto da nova variante, e não ficar na de antes. Teste "uma busca nova na mesma página…" (Task 4).
3. **Rascunho do painel guardado antes de a foto poder ser ligada a uma variante:** o IndexedDB devolve o produto como foi gravado, sem passar pelo zod. A foto sem o campo vale como "O produto todo", sem erro na publicação. Teste no `rascunho.test.ts` (Task 2).
4. **O conteúdo mudou pelo painel antes da mescla:** um cinto excluído, uma REF corrigida ou o script rodado duas vezes. O script para com uma mensagem e não grava nada pela metade. Testes de `mesclarProdutos` (Task 10); a cópia fixa, que tinha REFs diferentes (15491 e 16911), mostrou que a trava funciona (Task 11).
5. **Produto com uma cor só, ou tamanho sem nenhuma cor disponível:** com uma cor não há "Sortidas"; num tamanho em que todas as cores são indisponíveis, a célula das Sortidas fica hachurada. Testes de `gradeComSortidas` (Task 6).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline 2d16644..HEAD
git diff --stat 2d16644 HEAD -- content/produtos/cinto-*.json content/config.json
git switch -c fase-7b-variantes-sortidas-descricao
```

Esperado: só commits "Painel: …" depois de `2d16644` (o plano foi conferido sobre ele). Se o segundo comando mostrar mudança nos cintos ou no `config.json`, tudo bem: a Task 13 roda o script sobre o conteúdo de então, e ele confere nome do arquivo e REF de cada cinto antes de gravar. Se ele parar, leia a mensagem e fale com o João.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  143 passed (143)` e `Tests  1297 passed (1297)`.

---

### Task 1: até 3 valores ou REFs aparecem em lista, e a tabela sem medida se chama "Referências"

A regra da spec (§3.1): com até 3 valores ou REFs, a lista inteira com " · " ("Cinta: Polipropileno · Couro", "REFS. 1727 · 1690"); com mais, a faixa de hoje ("Nº 02 a Nº 13", "REFS. 1593–1782"). Nenhum produto de hoje tem 3 valores ou menos: no ar, só os cintos mesclados vão mostrar a lista. A tabela de medidas de um eixo sem medida nenhuma (a cinta, com uma REF por variante) passa a se chamar "Referências".

**Arquivos:**
- Modificar: `src/lib/grade/resumo.ts`, `src/componentes/produto/TabelaMedidas.tsx`
- Testes que mudam: `src/lib/grade/resumo.test.ts`, `src/componentes/produto/TabelaMedidas.test.tsx`, `src/componentes/vitrine/CartaoProduto.test.tsx`, `src/componentes/painel/PreVisualizacao.test.tsx`, `src/componentes/painel/ListaDeProdutos.test.tsx`, `src/lib/conteudo/indice.test.ts`, `src/lib/pdf/produto.test.ts`, `scripts/pdf/gerar.test.ts`, `e2e/painel/telas/fluxo.spec.ts`

**Interfaces:**
- Consome: `faixaReferencias(p: Produto): string | null` e `resumoGrade(grade, cores): ResumoGrade`, de `src/lib/grade/resumo.ts`.
- Produz: `export const LIMITE_DA_LISTA = 3`; `faixaReferencias` com REFs distintas (1 → "REF. x"; 2 ou 3 → "REFS. a · b · c"; mais → "REFS. a–z"); `resumoGrade(...).principal` com até 3 rótulos unidos por " · " e, acima disso, "primeiro a último". `TabelaMedidas` com o título "Referências" quando `medidas.temMedida` é falso.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/grade/resumo.test.ts b/src/lib/grade/resumo.test.ts
index dd6faa0..1bde2b9 100644
--- a/src/lib/grade/resumo.test.ts
+++ b/src/lib/grade/resumo.test.ts
@@ -6,13 +6,34 @@ import { faixaReferencias, resumoGrade, rotuloValor } from './resumo';
 const cores = conteudoExemplo().cores;
 const semGrade: Grade = { principal: null, secundario: null, indisponiveis: [] };
 
+/** Um eixo "Tamanho" com N valores, cada um com a sua ref (Nº 02 = 1593, Nº 03 = 1594…). */
+function gradeComTamanhos(quantidade: number): Grade {
+  const valores = Array.from({ length: quantidade }, (_, i) => ({
+    id: `n-0${i + 2}`,
+    rotulo: `Nº 0${i + 2}`,
+    ref: String(1593 + i),
+  }));
+  return { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] };
+}
+
 describe('faixaReferencias', () => {
-  it('mostra a faixa das refs das variações, na ordem dos valores', () => {
-    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
+  it('até 3 refs nas variações, lista todas separadas por ponto médio, na ordem dos valores', () => {
+    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }))).toBe('REFS. 1593 · 1594 · 1595');
+    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeComTamanhos(2) }))).toBe('REFS. 1593 · 1594');
+  });
+
+  it('com mais de 3 refs, mostra a faixa da primeira à última', () => {
+    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeComTamanhos(4) }))).toBe('REFS. 1593–1596');
+  });
+
+  it('uma ref repetida em duas variações conta uma vez só', () => {
+    const grade = gradeComTamanhos(3);
+    grade.principal!.valores[2].ref = '1593';
+    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REFS. 1593 · 1594');
   });
 
   it('dá prioridade às refs das variações sobre a ref geral', () => {
-    expect(faixaReferencias(produtoExemplo({ ref: '9999', grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
+    expect(faixaReferencias(produtoExemplo({ ref: '9999', grade: gradeTamanhoCor() }))).toBe('REFS. 1593 · 1594 · 1595');
   });
 
   it('mostra REF. única quando só uma variação tem ref', () => {
@@ -40,22 +61,43 @@ describe('rotuloValor', () => {
 });
 
 describe('resumoGrade', () => {
-  it('resume tamanho × cor como faixa de tamanhos + amostras', () => {
+  it('resume tamanho × cor: até 3 tamanhos em lista com ponto médio, e as amostras', () => {
     expect(resumoGrade(gradeTamanhoCor(), cores)).toEqual({
       nomePrincipal: 'Tamanho',
-      principal: 'Nº 02 a Nº 04',
+      principal: 'Nº 02 · Nº 03 · Nº 04',
       cores,
       secundarioTexto: null,
     });
   });
 
+  it('com mais de 3 valores, mostra a faixa do primeiro ao último', () => {
+    expect(resumoGrade(gradeComTamanhos(4), cores)).toMatchObject({ principal: 'Nº 02 a Nº 05' });
+  });
+
+  it('as variantes de cinta aparecem pelo nome (Cinta: Polipropileno · Couro)', () => {
+    const grade: Grade = {
+      principal: {
+        nome: 'Cinta',
+        tipo: 'texto',
+        valores: [
+          { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
+          { id: 'couro', rotulo: 'Couro', ref: '1690' },
+        ],
+      },
+      secundario: null,
+      indisponiveis: [],
+    };
+    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Cinta', principal: 'Polipropileno · Couro' });
+    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REFS. 1727 · 1690');
+  });
+
   it('mantém caracteres especiais dos rótulos (polegadas)', () => {
     const grade: Grade = {
       principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
       secundario: null,
       indisponiveis: [],
     };
-    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Tamanho do facão', principal: '10" a 20"' });
+    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Tamanho do facão', principal: '10" · 20"' });
   });
 
   it('lista o eixo secundário de texto separado por ponto médio', () => {
````

````diff
diff --git a/src/componentes/produto/TabelaMedidas.test.tsx b/src/componentes/produto/TabelaMedidas.test.tsx
index 58d9265..00ce31c 100644
--- a/src/componentes/produto/TabelaMedidas.test.tsx
+++ b/src/componentes/produto/TabelaMedidas.test.tsx
@@ -35,6 +35,22 @@ describe('TabelaMedidas', () => {
     expect(within(linhasDoCorpo()[1]).getByRole('cell')).toHaveTextContent('—');
   });
 
+  it('sem medida nenhuma (variantes de cinta com REF própria), o título é "Referências"', () => {
+    const cintas: Medidas = {
+      nomeEixo: 'Cinta',
+      temRef: true,
+      temMedida: false,
+      linhas: [
+        { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727', medida: null },
+        { id: 'couro', rotulo: 'Couro', ref: '1690', medida: null },
+      ],
+    };
+    render(<TabelaMedidas medidas={cintas} refDestacada={null} />);
+    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Referências');
+    const tabela = screen.getByRole('table', { name: 'Referências' });
+    expect(within(tabela).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Cinta', 'Ref.']);
+  });
+
   it('destaca só a linha da referência pedida', () => {
     render(<TabelaMedidas medidas={medidas} refDestacada="1594" />);
     const linhas = linhasDoCorpo();
````

As expectativas antigas de faixa com 3 valores mudam:

````diff
diff --git a/src/componentes/vitrine/CartaoProduto.test.tsx b/src/componentes/vitrine/CartaoProduto.test.tsx
index 7df33a2..c4ff5c5 100644
--- a/src/componentes/vitrine/CartaoProduto.test.tsx
+++ b/src/componentes/vitrine/CartaoProduto.test.tsx
@@ -32,11 +32,11 @@ describe('CartaoProduto', () => {
 
   it('produto com grade mostra a faixa de refs, o resumo da grade e "+ Montar grade"', () => {
     render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
-    expect(screen.getByText('REFS. 1593–1595')).toBeInTheDocument();
+    expect(screen.getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
     expect(screen.getByText('Coleiras')).toBeInTheDocument();
     expect(screen.getByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
     expect(screen.getByText('Tamanho')).toBeInTheDocument();
-    expect(screen.getByText('Nº 02 a Nº 04')).toBeInTheDocument();
+    expect(screen.getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
     expect(screen.getByRole('list', { name: 'Cores: Preto, Azul' })).toBeInTheDocument();
     expect(screen.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute('href', '/p/coleira-teste#grade');
   });
@@ -58,7 +58,7 @@ describe('CartaoProduto', () => {
     };
     render(<CartaoProduto produto={produtoExemplo({ grade, ref: '23' })} categoriaNome="Bainhas" cores={cores} />);
     expect(screen.getByText('Tamanho do facão')).toBeInTheDocument();
-    expect(screen.getByText('10" a 20"')).toBeInTheDocument();
+    expect(screen.getByText('10" · 20"')).toBeInTheDocument();
   });
 
   it('produto sem ficha e sem grade não renderiza lista vazia e ainda tem o botão', () => {
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.test.tsx b/src/componentes/painel/PreVisualizacao.test.tsx
index c20c076..3c8a8cf 100644
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -31,11 +31,11 @@ describe('PreVisualizacao — o cartão (spec §8.3)', () => {
   it('mostra o que o cartão do site mostra: referências, categoria, foto, nome, resumo da grade e o botão', async () => {
     const { servidor } = await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
     const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
-    expect(within(cartao).getByText('REFS. 1593–1595')).toBeInTheDocument();
+    expect(within(cartao).getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
     expect(within(cartao).getByText('Coleiras')).toBeInTheDocument();
     expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
     expect(within(cartao).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
-    expect(within(cartao).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
+    expect(within(cartao).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
     expect(within(cartao).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
     expect(within(cartao).getByText('+ Montar grade')).toBeInTheDocument();
     expect(within(cartao).queryByRole('link')).toBeNull();
@@ -92,7 +92,7 @@ describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
     const medidas = within(pagina).getByRole('table', { name: 'Medidas' });
     expect(within(medidas).getByText('1,5 × 33 cm')).toBeInTheDocument();
     const grade = within(pagina).getByRole('region', { name: 'Resumo da grade' });
-    expect(within(grade).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
+    expect(within(grade).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
     expect(within(grade).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
   });
 
````

````diff
diff --git a/src/componentes/painel/ListaDeProdutos.test.tsx b/src/componentes/painel/ListaDeProdutos.test.tsx
index 132f93f..32c85ee 100644
--- a/src/componentes/painel/ListaDeProdutos.test.tsx
+++ b/src/componentes/painel/ListaDeProdutos.test.tsx
@@ -33,7 +33,7 @@ describe('ListaDeProdutos', () => {
     expect(screen.getByRole('heading', { name: /Linha Profissional.*Cintos para Carpinteiro/ })).toBeInTheDocument();
     expect(screen.getByRole('heading', { name: /Linha Pet.*Coleiras/ })).toBeInTheDocument();
     expect(screen.getByRole('link', { name: 'Coleira Teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste');
-    expect(screen.getByText('REFS. 1593–1595')).toBeInTheDocument();
+    expect(screen.getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
     expect(screen.getByText('REF. 1727')).toBeInTheDocument();
   });
 
````

````diff
diff --git a/src/lib/conteudo/indice.test.ts b/src/lib/conteudo/indice.test.ts
index 3dd95ed..837ffc2 100644
--- a/src/lib/conteudo/indice.test.ts
+++ b/src/lib/conteudo/indice.test.ts
@@ -40,7 +40,7 @@ describe('gerarCatalogo', () => {
   it('produto com grade: rótulos, refs das variações, nomes das cores e só as células válidas', () => {
     const coleira = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[2];
     expect(coleira.ref).toBeNull();
-    expect(coleira.faixaRef).toBe('REFS. 1593–1595');
+    expect(coleira.faixaRef).toBe('REFS. 1593 · 1594 · 1595');
     expect(coleira.principal).toEqual({
       nome: 'Tamanho',
       tipo: 'texto',
````

````diff
diff --git a/src/lib/pdf/produto.test.ts b/src/lib/pdf/produto.test.ts
index a204548..12a7afa 100644
--- a/src/lib/pdf/produto.test.ts
+++ b/src/lib/pdf/produto.test.ts
@@ -46,7 +46,7 @@ describe('produtoPdf', () => {
 
   it('dois eixos: tabela de medidas, amostras de cor e a nota dos indisponíveis', () => {
     const coleira = produtoPdf(c.produtos[2], c);
-    expect(coleira.rotuloRef).toBe('REFS. 1593–1595');
+    expect(coleira.rotuloRef).toBe('REFS. 1593 · 1594 · 1595');
     expect(coleira.grade.medidas).toEqual({
       nomeEixo: 'Tamanho',
       temRef: true,
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index cc188a6..65c6a15 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -90,7 +90,7 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(cinto).toMatch(/^LINHA PROFISSIONAL CINTOS PARA CARPINTEIRO REF\. 1727 CINTO TESTE/);
     expect(cinto).toContain(`${RODAPE} 03`);
     expect(bainha).toMatch(/^LINHA PROFISSIONAL BAINHAS PARA FACÃO REF\. 23 BAINHA TESTE/);
-    expect(coleira).toContain('REFS. 1593–1595 COLEIRA TESTE');
+    expect(coleira).toContain('REFS. 1593 · 1594 · 1595 COLEIRA TESTE');
     expect(coleira).toContain('COR Preto · Azul');
     expect(coleira).toContain('TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
     expect(coleira).toContain('Não disponível: Nº 02 Azul');
````

````diff
diff --git a/e2e/painel/telas/fluxo.spec.ts b/e2e/painel/telas/fluxo.spec.ts
index ca4864f..040444a 100644
--- a/e2e/painel/telas/fluxo.spec.ts
+++ b/e2e/painel/telas/fluxo.spec.ts
@@ -99,7 +99,7 @@ test('cria um produto com fotos de verdade, ponto de anatomia arrastado e grade,
   // A pré-visualização acompanha: o cartão mostra o nome e o resumo da grade
   const previa = page.getByRole('complementary', { name: 'Pré-visualização' });
   await expect(previa.getByRole('heading', { name: 'Guia Reforçada' })).toBeVisible();
-  await expect(previa.getByText('Nº 02 a Nº 03')).toBeVisible();
+  await expect(previa.getByText('Nº 02 · Nº 03')).toBeVisible();
 
   // Publicar
   await expect(page.getByRole('banner').getByText(/alterações não publicadas|alteração não publicada/)).toBeVisible();
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/grade/resumo.test.ts src/componentes/produto/TabelaMedidas.test.tsx src/componentes/vitrine/CartaoProduto.test.tsx src/componentes/painel/PreVisualizacao.test.tsx src/componentes/painel/ListaDeProdutos.test.tsx src/lib/conteudo/indice.test.ts src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  8 failed (8)` e `Tests  15 failed | 64 passed (79)`. As faixas ainda saem como "REFS. 1593–1595" e "Nº 02 a Nº 04", e a tabela das cintas ainda se chama "Medidas".

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/grade/resumo.ts b/src/lib/grade/resumo.ts
index 2211b1c..53ca853 100644
--- a/src/lib/grade/resumo.ts
+++ b/src/lib/grade/resumo.ts
@@ -5,11 +5,19 @@ export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[])
   return valor.rotulo ?? valor.id;
 }
 
+/** Até quantos itens a lista aparece inteira ("Polipropileno · Couro"); acima disso, só a faixa do primeiro ao último. */
+export const LIMITE_DA_LISTA = 3;
+
+/** "A · B · C" com até 3 itens; com mais, "A<entre>Z" (a faixa de hoje: "Nº 02 a Nº 13", "1593–1782"). */
+function listaOuFaixa(itens: readonly string[], entre: string): string {
+  if (itens.length <= LIMITE_DA_LISTA) return itens.join(' · ');
+  return `${itens[0]}${entre}${itens[itens.length - 1]}`;
+}
+
 export function faixaReferencias(p: Produto): string | null {
-  const refs = (p.grade.principal?.valores ?? []).map((v) => v.ref).filter((r): r is string => Boolean(r));
-  const distintas = new Set(refs);
-  if (distintas.size === 1) return `REF. ${refs[0]}`;
-  if (distintas.size > 1) return `REFS. ${refs[0]}–${refs[refs.length - 1]}`;
+  const refs = [...new Set((p.grade.principal?.valores ?? []).map((v) => v.ref).filter((r): r is string => Boolean(r)))];
+  if (refs.length === 1) return `REF. ${refs[0]}`;
+  if (refs.length > 1) return `REFS. ${listaOuFaixa(refs, '–')}`;
   return p.ref ? `REF. ${p.ref}` : null;
 }
 
@@ -32,8 +40,7 @@ export function resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade {
     if (principal.tipo === 'cor') {
       resumo.cores = coresDoEixo(principal, cores);
     } else {
-      const rotulos = principal.valores.map((v) => rotuloValor(principal, v, cores));
-      resumo.principal = rotulos.length > 1 ? `${rotulos[0]} a ${rotulos[rotulos.length - 1]}` : rotulos[0];
+      resumo.principal = listaOuFaixa(principal.valores.map((v) => rotuloValor(principal, v, cores)), ' a ');
     }
   }
   if (secundario) {
````

````diff
diff --git a/src/componentes/produto/TabelaMedidas.tsx b/src/componentes/produto/TabelaMedidas.tsx
index 753ff72..0259bec 100644
--- a/src/componentes/produto/TabelaMedidas.tsx
+++ b/src/componentes/produto/TabelaMedidas.tsx
@@ -4,12 +4,15 @@ type Props = { medidas: Medidas; refDestacada: string | null };
 
 const CELULA = 'py-2 pr-3 text-left';
 
-/** Tabela de medidas (spec §8.4): colunas Valor · Ref. · Medida, a mesma ordem do PDF. */
+/**
+ * Tabela de medidas (spec §8.4): colunas Valor · Ref. · Medida, a mesma ordem do PDF. Sem medida nenhuma (as variantes de
+ * cinta, cada uma com a sua REF), ela se chama "Referências".
+ */
 export function TabelaMedidas({ medidas, refDestacada }: Props) {
   return (
     <section aria-labelledby="medidas-titulo" className="border-t-2 border-marinho pt-3">
       <h2 id="medidas-titulo" className="texto-secao text-xl text-marinho">
-        Medidas
+        {medidas.temMedida ? 'Medidas' : 'Referências'}
       </h2>
       <table aria-labelledby="medidas-titulo" className="mt-3 w-full border-collapse font-mono text-xs">
         <thead>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/grade/resumo.test.ts src/componentes/produto/TabelaMedidas.test.tsx src/componentes/vitrine/CartaoProduto.test.tsx src/componentes/painel/PreVisualizacao.test.tsx src/componentes/painel/ListaDeProdutos.test.tsx src/lib/conteudo/indice.test.ts src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  8 passed (8)` e `Tests  79 passed (79)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1302 passed (1302)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/grade src/componentes/produto src/componentes/vitrine/CartaoProduto.test.tsx src/componentes/painel src/lib/conteudo/indice.test.ts src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts e2e/painel/telas/fluxo.spec.ts
git commit -m "feat: até 3 valores ou REFs aparecem em lista com ponto médio (Cinta: Polipropileno · Couro; REFS. 1727 · 1690), e a tabela sem medida se chama Referências"
```

---

### Task 2: a foto pode ser ligada a uma variante (dados e validação)

A foto ganha o campo opcional `variante`: o id do valor do eixo principal que ela mostra ("Esta foto mostra: Couro"). Sem o campo, a foto é do produto todo. Uma ligação com valor que não existe é erro (no build e no painel, com o link para as fotos). E uma função pura solta as fotos dos valores que saem da grade (a Task 3 a usa no painel).

**Arquivos:**
- Modificar: `src/lib/conteudo/esquemas.ts`, `src/lib/conteudo/validar.ts`, `src/lib/painel/grade-editor.ts`
- Testes que mudam: `src/lib/conteudo/esquemas.test.ts`, `src/lib/conteudo/validar.test.ts`, `src/lib/painel/validar.test.ts`, `src/lib/painel/rascunho.test.ts`, `src/lib/painel/grade-editor.test.ts`

**Interfaces:**
- Consome: `esquemaId`, `esquemaFoto`, `validarConteudo` (a mensagem que começa com "Foto" já leva ao `#campo-fotos` pelo `campoDaMensagem` do painel).
- Produz: `Foto = { arquivo; alt; pontos; variante?: string }`; o erro `Foto <n> ligada a uma variante que não existe: <id>` (caminho `produtos/<id>.json`); `soltarFotosSemVariante(produto: Produto): Produto` em `src/lib/painel/grade-editor.ts` (tira o campo das fotos cujo valor não existe mais; sem nada a soltar, devolve o mesmo objeto).

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/conteudo/esquemas.test.ts b/src/lib/conteudo/esquemas.test.ts
index a3ef184..590079c 100644
--- a/src/lib/conteudo/esquemas.test.ts
+++ b/src/lib/conteudo/esquemas.test.ts
@@ -38,6 +38,13 @@ describe('esquemaFoto', () => {
   it('recusa nome de arquivo que não é .jpg em slug', () => {
     expect(esquemaFoto.safeParse({ arquivo: 'Cinto Novo.png', alt: 'Cinto', pontos: [] }).success).toBe(false);
   });
+
+  it('a ligação com uma variante é opcional e guarda o id do valor do eixo principal', () => {
+    const foto = { arquivo: 'cinto-0a1b2c3d.jpg', alt: 'Cinto', pontos: [] };
+    expect(esquemaFoto.parse(foto)).not.toHaveProperty('variante');
+    expect(esquemaFoto.parse({ ...foto, variante: 'couro' }).variante).toBe('couro');
+    expect(esquemaFoto.safeParse({ ...foto, variante: 'Couro' }).success).toBe(false);
+  });
 });
 
 describe('esquemaConfig', () => {
````

````diff
diff --git a/src/lib/conteudo/validar.test.ts b/src/lib/conteudo/validar.test.ts
index 94e59da..6ae60c2 100644
--- a/src/lib/conteudo/validar.test.ts
+++ b/src/lib/conteudo/validar.test.ts
@@ -33,6 +33,18 @@ describe('validarConteudo', () => {
     expect(erros(conteudoExemplo(), new Set())).toHaveLength(3);
   });
 
+  it('aceita foto ligada a um valor do eixo principal e acusa a ligação com um valor que não existe', () => {
+    const ligada = (variante: string) =>
+      trocarProduto(conteudoExemplo(), 'coleira-teste', { fotos: [{ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Coleira de teste', pontos: [], variante }] });
+    expect(erros(ligada('n-03'))).toEqual([]);
+    expect(erros(ligada('n-09')).map((p) => [p.caminho, p.mensagem])).toEqual([['produtos/coleira-teste.json', 'Foto 1 ligada a uma variante que não existe: n-09']]);
+  });
+
+  it('acusa foto ligada a uma variante num produto sem grade', () => {
+    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', pontos: [], variante: 'couro' }] });
+    expect(erros(c).map((p) => p.mensagem)).toEqual(['Foto 1 ligada a uma variante que não existe: couro']);
+  });
+
   it('acusa ids de produto repetidos', () => {
     const c = conteudoExemplo();
     c.produtos.push({ ...c.produtos[0] });
````

````diff
diff --git a/src/lib/painel/validar.test.ts b/src/lib/painel/validar.test.ts
index 1bf3e72..ed3a71e 100644
--- a/src/lib/painel/validar.test.ts
+++ b/src/lib/painel/validar.test.ts
@@ -66,6 +66,18 @@ describe('validarTrabalho', () => {
     expect(erros(comPontos(sete.slice(0, 6)))).toEqual([]);
   });
 
+  it('foto ligada a uma variante que não existe, ou com um id que não é slug, leva à seção de fotos', () => {
+    const href = '/admin/produto?id=coleira-teste#campo-fotos';
+    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'n-09' }] }))).toEqual([
+      { nivel: 'erro', onde: 'Coleira Teste', mensagem: 'Foto 1 ligada a uma variante que não existe: n-09', href },
+    ]);
+    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'Nº 09' }] }))[0]).toMatchObject({
+      mensagem: 'Fotos, foto 1, variante: Use só letras minúsculas sem acento, números e hífens',
+      href,
+    });
+    expect(erros(editar({ fotos: [{ ...coleira.fotos[0], variante: 'n-03' }] }))).toEqual([]);
+  });
+
   it('foto citada que não existe é erro, a menos que os bytes estejam no rascunho', () => {
     const nova = { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] };
     const semBytes = editar({ fotos: [...coleira.fotos, nova] });
````

O cuidado que a 7a ensinou: um rascunho guardado antes do campo existir volta do IndexedDB sem ele.

````diff
diff --git a/src/lib/painel/rascunho.test.ts b/src/lib/painel/rascunho.test.ts
index 85a5251..8c3b2c9 100644
--- a/src/lib/painel/rascunho.test.ts
+++ b/src/lib/painel/rascunho.test.ts
@@ -23,6 +23,7 @@ import {
   type Rascunho,
 } from './rascunho';
 import { baseDeConteudo } from './teste-painel';
+import { validarTrabalho } from './validar';
 
 const AGORA = new Date('2026-10-03T12:00:00Z');
 const foto = (arquivo: string) => ({ arquivo, alt: `Foto ${arquivo}`, pontos: [] });
@@ -52,6 +53,21 @@ describe('rascunho', () => {
     expect(conteudoDeTrabalho(base, novo).config.loja.slogan).toBe('Outro slogan');
   });
 
+  it('um rascunho guardado antes de a foto poder ser ligada a uma variante abre com a foto do produto todo, sem erro', () => {
+    const conteudo = conteudoExemplo();
+    const publicada = conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
+    publicada.fotos = [{ ...publicada.fotos[0], variante: 'n-03' }];
+    const base = baseDeConteudo(conteudo);
+    // O IndexedDB devolve o produto como foi gravado na fase 7a: as fotos sem o campo `variante`.
+    const antigo: Rascunho = {
+      ...rascunhoVazio(base, AGORA),
+      produtos: { 'coleira-teste': { ...publicada, nome: 'Coleira Velha', fotos: [{ arquivo: publicada.fotos[0].arquivo, alt: publicada.fotos[0].alt, pontos: [] }] } },
+    };
+    const foto = conteudoDeTrabalho(base, antigo).produtos.find((p) => p.id === 'coleira-teste')!.fotos[0];
+    expect(foto).not.toHaveProperty('variante');
+    expect(validarTrabalho(base, antigo).filter((p) => p.nivel === 'erro')).toEqual([]);
+  });
+
   it('alterar um produto guarda só ele, com o SHA que o painel viu, e não mexe na base', () => {
     const { base, vazio, coleira } = cenario();
     const r = definirProduto(vazio, base, { ...coleira, nome: 'Coleira Nova' });
````

````diff
diff --git a/src/lib/painel/grade-editor.test.ts b/src/lib/painel/grade-editor.test.ts
index dd2328e..1211cd7 100644
--- a/src/lib/painel/grade-editor.test.ts
+++ b/src/lib/painel/grade-editor.test.ts
@@ -1,7 +1,7 @@
 import { describe, expect, it } from 'vitest';
 import { esquemaGrade, type Grade } from '../conteudo/esquemas';
 import { chavesValidas } from '../grade/celulas';
-import { gradeTamanhoCor } from '../conteudo/exemplo';
+import { gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
 import {
   adicionarValorDeTexto,
   alternarCor,
@@ -20,6 +20,7 @@ import {
   perdaAoMudarForma,
   removerValor,
   rotulosDeUmaLista,
+  soltarFotosSemVariante,
 } from './grade-editor';
 
 const completa = (): Grade => gradeTamanhoCor();
@@ -250,3 +251,23 @@ describe('lembretes', () => {
     expect(eixoVazio('Tamanho', 'texto')).toEqual({ nome: 'Tamanho', tipo: 'texto', valores: [] });
   });
 });
+
+describe('fotos ligadas a variantes', () => {
+  const fotos = [
+    { arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
+    { arquivo: 'coleira-teste-22222222.jpg', alt: 'Nº 09', pontos: [], variante: 'n-09' },
+    { arquivo: 'coleira-teste-33333333.jpg', alt: 'Todas', pontos: [] },
+  ];
+
+  it('a foto ligada a um valor que saiu do eixo principal volta a ser do produto todo', () => {
+    const solto = soltarFotosSemVariante(produtoExemplo({ grade: completa(), fotos }));
+    expect(solto.fotos.map((f) => f.variante ?? null)).toEqual(['n-03', null, null]);
+    expect(solto.fotos[1]).not.toHaveProperty('variante');
+  });
+
+  it('sem eixo principal, nenhuma foto continua ligada; sem nada a soltar, devolve o mesmo produto', () => {
+    expect(soltarFotosSemVariante(produtoExemplo({ grade: GRADE_VAZIA, fotos })).fotos.every((f) => !('variante' in f))).toBe(true);
+    const certo = produtoExemplo({ grade: completa(), fotos: [fotos[0], fotos[2]] });
+    expect(soltarFotosSemVariante(certo)).toBe(certo);
+  });
+});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/conteudo/esquemas.test.ts src/lib/conteudo/validar.test.ts src/lib/painel/validar.test.ts src/lib/painel/rascunho.test.ts src/lib/painel/grade-editor.test.ts
```

Esperado: `Test Files  4 failed | 1 passed (5)` e `Tests  6 failed | 93 passed (99)`. O zod ainda descarta o campo (`expected undefined to be 'couro'`), a validação não acusa a ligação e `soltarFotosSemVariante is not a function`. O teste do rascunho antigo já passa: ele documenta que o campo opcional não quebra nada.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/conteudo/esquemas.ts b/src/lib/conteudo/esquemas.ts
index c60002f..8c348c0 100644
--- a/src/lib/conteudo/esquemas.ts
+++ b/src/lib/conteudo/esquemas.ts
@@ -59,6 +59,8 @@ export const esquemaFoto = z.object({
   arquivo: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/, 'Nome de foto inválido'),
   alt: textoObrigatorio,
   pontos: z.array(esquemaPonto).max(6, 'No máximo 6 pontos por foto'),
+  /** O id do valor do eixo principal que a foto mostra ("Esta foto mostra: Couro"). Sem o campo, a foto é do produto todo. */
+  variante: esquemaId.optional(),
 });
 
 export const esquemaItemFicha = z.object({
````

````diff
diff --git a/src/lib/conteudo/validar.ts b/src/lib/conteudo/validar.ts
index 6f818ca..5258dc9 100644
--- a/src/lib/conteudo/validar.ts
+++ b/src/lib/conteudo/validar.ts
@@ -65,9 +65,13 @@ function validarProduto(produto: Produto, ctx: Contexto): Problema[] {
   } else if (categoria.linha !== produto.linha) {
     problemas.push(erro(caminho, `A categoria ${categoria.nome} não pertence à linha ${produto.linha}`));
   }
-  for (const foto of produto.fotos) {
+  const variantes = new Set(produto.grade.principal?.valores.map((v) => v.id) ?? []);
+  produto.fotos.forEach((foto, i) => {
     if (!ctx.fotosExistentes.has(foto.arquivo)) problemas.push(erro(caminho, `Foto não encontrada: ${foto.arquivo}`));
-  }
+    if (foto.variante !== undefined && !variantes.has(foto.variante)) {
+      problemas.push(erro(caminho, `Foto ${i + 1} ligada a uma variante que não existe: ${foto.variante}`));
+    }
+  });
   problemas.push(...validarGrade(produto, ctx.cores, caminho));
   return problemas;
 }
````

````diff
diff --git a/src/lib/painel/grade-editor.ts b/src/lib/painel/grade-editor.ts
index 272a6ff..20511ff 100644
--- a/src/lib/painel/grade-editor.ts
+++ b/src/lib/painel/grade-editor.ts
@@ -1,4 +1,4 @@
-import type { Eixo, Grade, ValorEixo } from '../conteudo/esquemas';
+import type { Eixo, Foto, Grade, Produto, ValorEixo } from '../conteudo/esquemas';
 import { slugify, slugUnico } from '../texto/slug';
 import { chaveCelula } from '../grade/celulas';
 import { comItem, semItem, trocar } from './listas';
@@ -161,6 +161,22 @@ export function estaDisponivel(grade: Grade, idPrincipal: string, idSecundario:
   return !grade.indisponiveis.includes(chaveCelula(idPrincipal, idSecundario));
 }
 
+/** A foto sem a ligação com a variante: volta a ser foto do produto todo. */
+function semVariante({ variante: _variante, ...foto }: Foto): Foto {
+  return foto;
+}
+
+/**
+ * Depois de uma mudança na grade: a foto ligada a um valor que saiu do eixo principal (removido, ou o eixo mudou de tipo
+ * ou deixou de existir) volta a ser do produto todo. Sem nada a soltar, devolve o mesmo produto.
+ */
+export function soltarFotosSemVariante(produto: Produto): Produto {
+  const valores = new Set(produto.grade.principal?.valores.map((v) => v.id) ?? []);
+  const soltas = (foto: Foto) => foto.variante !== undefined && !valores.has(foto.variante);
+  if (!produto.fotos.some(soltas)) return produto;
+  return { ...produto, fotos: produto.fotos.map((foto) => (soltas(foto) ? semVariante(foto) : foto)) };
+}
+
 /** Lembretes do passo a passo (não bloqueiam; quem bloqueia é a validação da publicação). */
 export function lembretesDaGrade(grade: Grade): string[] {
   const lembretes: string[] = [];
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/conteudo/esquemas.test.ts src/lib/conteudo/validar.test.ts src/lib/painel/validar.test.ts src/lib/painel/rascunho.test.ts src/lib/painel/grade-editor.test.ts
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  5 passed (5)` e `Tests  99 passed (99)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1309 passed (1309)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/conteudo src/lib/painel
git commit -m "feat: a foto pode ser ligada a uma variante (o id do valor do eixo principal); ligação com valor que não existe é erro, e a grade solta as fotos dos valores que saem"
```

---

### Task 3: no painel, "A foto N mostra", e a grade que solta as fotos

Num produto com grade, cada foto ganha a caixa **A foto N mostra**, com "O produto todo" e os valores do eixo principal (com a REF). Escolher "O produto todo" tira o campo (para o produto voltar a ficar igual ao publicado, e não com `variante: ""`). Toda mudança na grade passa por `soltarFotosSemVariante`.

**Arquivos:**
- Modificar: `src/componentes/painel/SecaoFotos.tsx`, `src/componentes/painel/SecaoGrade.tsx`, `src/lib/painel/grade-editor.ts`
- Testes que mudam: `src/componentes/painel/SecaoFotos.test.tsx`, `src/componentes/painel/SecaoGrade.test.tsx`

**Interfaces:**
- Consome: `soltarFotosSemVariante` (Task 2); `rotuloValor(eixo, valor, cores)`; `comItem` de `src/lib/painel/listas.ts`.
- Produz: `ligarFotoAVariante(foto: Foto, variante: string): Foto` em `src/lib/painel/grade-editor.ts` (vazio tira o campo). O rótulo da caixa é `A foto <n> mostra`; as opções são "O produto todo" e `<rótulo> · Ref. <ref>` (sem REF, só o rótulo).

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/componentes/painel/SecaoFotos.test.tsx b/src/componentes/painel/SecaoFotos.test.tsx
index 18b10a4..30678fd 100644
--- a/src/componentes/painel/SecaoFotos.test.tsx
+++ b/src/componentes/painel/SecaoFotos.test.tsx
@@ -160,4 +160,25 @@ describe('SecaoFotos (spec §9.4)', () => {
       expect(central.obter().rascunho && Object.keys(central.obter().rascunho!.fotos)).toHaveLength(1);
     });
   });
+
+  describe('a variante que a foto mostra', () => {
+    it('com eixo principal, a foto escolhe o valor que mostra; "O produto todo" desfaz a ligação', async () => {
+      const { fotos, produto, central } = await abrir();
+      const campo = () => fotos().getByLabelText('A foto 1 mostra');
+      expect(campo()).toHaveValue('');
+      expect(within(campo()).getAllByRole('option').map((o) => o.textContent)).toEqual(['O produto todo', 'Nº 02 · Ref. 1593', 'Nº 03 · Ref. 1594', 'Nº 04 · Ref. 1595']);
+      fireEvent.change(campo(), { target: { value: 'n-03' } });
+      expect(produto().fotos[0].variante).toBe('n-03');
+      expect(campo()).toHaveValue('n-03');
+      expect(central.obter().alteracoes).toBe(1);
+      fireEvent.change(campo(), { target: { value: '' } });
+      expect(produto().fotos[0]).not.toHaveProperty('variante');
+      expect(central.obter().alteracoes).toBe(0);
+    });
+
+    it('produto sem grade não tem o que escolher', async () => {
+      const { fotos } = await abrir(undefined, 'cinto-teste');
+      expect(fotos().queryByLabelText('A foto 1 mostra')).toBeNull();
+    });
+  });
 });
````

````diff
diff --git a/src/componentes/painel/SecaoGrade.test.tsx b/src/componentes/painel/SecaoGrade.test.tsx
index 7a80c61..503296e 100644
--- a/src/componentes/painel/SecaoGrade.test.tsx
+++ b/src/componentes/painel/SecaoGrade.test.tsx
@@ -130,6 +130,18 @@ describe('SecaoGrade (montador, spec §9.3)', () => {
       expect(ids(gradeDe().principal?.valores)).toEqual(['n-03', 'n-04']);
     });
 
+    it('remover o valor que uma foto mostra solta a foto, que volta a ser do produto todo', async () => {
+      const { grade, central } = await abrir();
+      const foto = () => central.obter().conteudo!.produtos.find((p) => p.id === 'coleira-teste')!.fotos[0];
+      fireEvent.change(screen.getByLabelText('A foto 1 mostra'), { target: { value: 'n-02' } });
+      expect(foto().variante).toBe('n-02');
+      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 2 do eixo principal' }));
+      expect(foto().variante).toBe('n-02');
+      fireEvent.click(grade().getByRole('button', { name: 'Remover o valor 1 do eixo principal' }));
+      expect(foto()).not.toHaveProperty('variante');
+      expect(screen.getByLabelText('A foto 1 mostra')).toHaveValue('');
+    });
+
     it('trocar o tipo com valores pede confirmação e recomeça os valores', async () => {
       const { grade, gradeDe } = await abrir();
       fireEvent.change(grade().getByLabelText('Tipo do eixo principal'), { target: { value: 'cor' } });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/painel/SecaoFotos.test.tsx src/componentes/painel/SecaoGrade.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  2 failed | 35 passed (37)`, com `Unable to find a label with the text of: A foto 1 mostra`.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/painel/grade-editor.ts b/src/lib/painel/grade-editor.ts
index 20511ff..a04941a 100644
--- a/src/lib/painel/grade-editor.ts
+++ b/src/lib/painel/grade-editor.ts
@@ -166,6 +166,11 @@ function semVariante({ variante: _variante, ...foto }: Foto): Foto {
   return foto;
 }
 
+/** "A foto mostra": liga a foto ao valor do eixo principal; vazio ("O produto todo") tira o campo, em vez de gravar texto vazio. */
+export function ligarFotoAVariante(foto: Foto, variante: string): Foto {
+  return variante === '' ? semVariante(foto) : { ...foto, variante };
+}
+
 /**
  * Depois de uma mudança na grade: a foto ligada a um valor que saiu do eixo principal (removido, ou o eixo mudou de tipo
  * ou deixou de existir) volta a ser do produto todo. Sem nada a soltar, devolve o mesmo produto.
````

````diff
diff --git a/src/componentes/painel/SecaoFotos.tsx b/src/componentes/painel/SecaoFotos.tsx
index 020ef9b..6f58f53 100644
--- a/src/componentes/painel/SecaoFotos.tsx
+++ b/src/componentes/painel/SecaoFotos.tsx
@@ -2,8 +2,10 @@
 
 import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
 import type { Foto } from '@/lib/conteudo/esquemas';
+import { rotuloValor } from '@/lib/grade/resumo';
 import { ErroDeFoto, nomeDaFoto, textoAlternativoInicial, type FotoReduzida } from '@/lib/painel/fotos';
 import { reduzirNoNavegador } from '@/lib/painel/fotos-navegador';
+import { ligarFotoAVariante } from '@/lib/painel/grade-editor';
 import { comItem, semItem, trocar } from '@/lib/painel/listas';
 import { definirProduto, guardarFoto, produtoAtual } from '@/lib/painel/rascunho';
 import { BotaoDeOrdem } from './BotaoDeOrdem';
@@ -19,9 +21,13 @@ type Props = PropsDaSecao & { reduzir?: (arquivo: Blob) => Promise<FotoReduzida>
 
 const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';
 
-/** Seção "Fotos" (spec §9.4): escolher, arrastar ou tirar fotos, reduzidas no navegador; ordem, capa e texto alternativo. */
-export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: Props) {
+/**
+ * Seção "Fotos" (spec §9.4): escolher, arrastar ou tirar fotos, reduzidas no navegador; ordem, capa e texto alternativo. Com
+ * grade, cada foto diz que variante mostra (spec da 7b, §3.1): o site escreve o nome e a REF dela na foto.
+ */
+export function SecaoFotos({ produto, conteudo, alterar, reduzir = reduzirNoNavegador }: Props) {
   const central = useCentral();
+  const eixo = produto.grade.principal;
   const novas = usePainel().rascunho?.fotos ?? {};
   const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(produto.fotos.length);
   const [tarefas, setTarefas] = useState<Tarefa[]>([]);
@@ -90,6 +96,26 @@ export function SecaoFotos({ produto, alterar, reduzir = reduzirNoNavegador }: P
                 {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Capa</span>}
                 {foto.arquivo in novas && <span className={`${SELO} text-marinho`}>Nova, ainda não publicada</span>}
               </p>
+              {eixo && (
+                <div className="mt-3">
+                  <label htmlFor={`foto-${chaves[i]}-variante`} className={ROTULO}>
+                    A foto {i + 1} mostra
+                  </label>
+                  <select
+                    id={`foto-${chaves[i]}-variante`}
+                    value={foto.variante ?? ''}
+                    onChange={(e) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, ligarFotoAVariante(p.fotos[i], e.target.value)) }))}
+                    className={CAMPO}
+                  >
+                    <option value="">O produto todo</option>
+                    {eixo.valores.map((valor) => (
+                      <option key={valor.id} value={valor.id}>
+                        {`${rotuloValor(eixo, valor, conteudo.cores)}${valor.ref ? ` · Ref. ${valor.ref}` : ''}`}
+                      </option>
+                    ))}
+                  </select>
+                </div>
+              )}
               <EditorDePontos
                 foto={foto}
                 mudar={(transformar) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, { ...p.fotos[i], pontos: transformar(p.fotos[i].pontos) }) }))}
````

````diff
diff --git a/src/componentes/painel/SecaoGrade.tsx b/src/componentes/painel/SecaoGrade.tsx
index faad0dd..c2567e2 100644
--- a/src/componentes/painel/SecaoGrade.tsx
+++ b/src/componentes/painel/SecaoGrade.tsx
@@ -3,7 +3,7 @@
 import { useState } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import type { Grade } from '@/lib/conteudo/esquemas';
-import { definirForma, formaDaGrade, lembretesDaGrade, perdaAoMudarForma, type FormaDaGrade } from '@/lib/painel/grade-editor';
+import { definirForma, formaDaGrade, lembretesDaGrade, perdaAoMudarForma, soltarFotosSemVariante, type FormaDaGrade } from '@/lib/painel/grade-editor';
 import { plural } from '@/lib/texto/plural';
 import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
 import { EditorDeEixo } from './EditorDeEixo';
@@ -21,7 +21,8 @@ export function SecaoGrade({ produto, conteudo, alterar }: PropsDaSecao) {
   const grade = produto.grade;
   const forma = formaDaGrade(grade);
   const [pendente, setPendente] = useState<FormaDaGrade | null>(null);
-  const mudar = (transformar: (g: Grade) => Grade) => alterar((p) => ({ ...p, grade: transformar(p.grade) }));
+  // A foto ligada a um valor que sai da grade volta a ser do produto todo (spec da 7b, §3.1).
+  const mudar = (transformar: (g: Grade) => Grade) => alterar((p) => soltarFotosSemVariante({ ...p, grade: transformar(p.grade) }));
   const lembretes = lembretesDaGrade(grade);
 
   function escolher(nova: FormaDaGrade) {
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/painel/SecaoFotos.test.tsx src/componentes/painel/SecaoGrade.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  2 passed (2)` e `Tests  37 passed (37)`; `tsc` sem saída; suíte com `Test Files  143 passed (143)` e `Tests  1312 passed (1312)`.

- [ ] **Passo 5: commit**

```bash
git add src/componentes/painel src/lib/painel/grade-editor.ts
git commit -m "feat: no painel, cada foto de um produto com grade diz que variante mostra (\"A foto 1 mostra\"), e tirar o valor da grade solta a foto"
```

---

### Task 4: a galeria com a legenda da variante, a `?ref=` e o canal da grade

A galeria escreve na foto o nome e a REF da variante ("Couro · Ref. 1690", no formato da busca, em maiúsculas pelo CSS). Quem chega pela busca com `?ref=` abre na foto da variante dessa REF (`GaleriaComRef`, dentro de um `<Suspense>` cujo fallback é a galeria na primeira foto, como a tabela de medidas e a grade). E a galeria ouve um canal simples: quando a grade de pedido avisar a variante em que o lojista mexeu (Task 5), ela vai para a foto dela. A pré-visualização do painel mostra a mesma legenda.

**Arquivos:**
- Criar: `src/lib/grade/variantes.ts`, `src/lib/grade/variantes.test.ts`, `src/componentes/produto/canalDaVariante.ts`, `src/componentes/produto/GaleriaComRef.tsx`, `src/componentes/produto/LegendaDaVariante.tsx`
- Modificar: `src/componentes/produto/Galeria.tsx`, `src/app/(site)/p/[id]/page.tsx`, `src/componentes/painel/PreVisualizacao.tsx`
- Testes que mudam: `src/componentes/produto/Galeria.test.tsx`, `src/componentes/painel/PreVisualizacao.test.tsx`

**Interfaces:**
- Consome: `Foto.variante` (Task 2); `rotuloValor`.
- Produz: `type VarianteDaFoto = { id: string; rotulo: string; ref: string | null }`; `variantesDasFotos(produto: Produto, cores: readonly Cor[]): (VarianteDaFoto | null)[]`; `legendaDaVariante(v: VarianteDaFoto): string`; `mostrarFotoDaVariante(valorId: string): void` e `ouvirVariante(ouvinte: (valorId: string) => void): () => void`, em `src/componentes/produto/canalDaVariante.ts`; `type PropsDaGaleria = { fotos; dimensoes; variantes?; inicial? }`; `<GaleriaComRef {...PropsDaGaleria} />`; `<LegendaDaVariante variante={...} />`.

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/grade/variantes.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { legendaDaVariante, variantesDasFotos } from './variantes';

const cores = conteudoExemplo().cores;
const cintas: Grade = {
  principal: {
    nome: 'Cinta',
    tipo: 'texto',
    valores: [
      { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
      { id: 'couro', rotulo: 'Couro' },
    ],
  },
  secundario: null,
  indisponiveis: [],
};

describe('variantesDasFotos', () => {
  it('para cada foto, a variante que ela mostra (rótulo e REF do valor), ou null quando é do produto todo', () => {
    const produto = produtoExemplo({
      ref: null,
      grade: cintas,
      fotos: [
        { arquivo: 'cinto-11111111.jpg', alt: 'De frente', pontos: [], variante: 'polipropileno' },
        { arquivo: 'cinto-22222222.jpg', alt: 'Os dois', pontos: [] },
        { arquivo: 'cinto-33333333.jpg', alt: 'Couro', pontos: [], variante: 'couro' },
      ],
    });
    expect(variantesDasFotos(produto, cores)).toEqual([
      { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
      null,
      { id: 'couro', rotulo: 'Couro', ref: null },
    ]);
  });

  it('a variante de um eixo de cor tem o nome da paleta; um valor que não existe não vira legenda', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'azul' }] }, secundario: null, indisponiveis: [] };
    const fotos = [
      { arquivo: 'guia-11111111.jpg', alt: 'Azul', pontos: [], variante: 'azul' },
      { arquivo: 'guia-22222222.jpg', alt: 'Sumiu', pontos: [], variante: 'verde' },
    ];
    expect(variantesDasFotos(produtoExemplo({ grade, fotos }), cores)).toEqual([{ id: 'azul', rotulo: 'Azul', ref: null }, null]);
    expect(variantesDasFotos(produtoExemplo({ fotos }), cores)).toEqual([null, null]);
  });
});

describe('legendaDaVariante', () => {
  it('o nome e a REF, no formato da busca; sem REF, só o nome', () => {
    expect(legendaDaVariante({ id: 'couro', rotulo: 'Couro', ref: '1690' })).toBe('Couro · Ref. 1690');
    expect(legendaDaVariante({ id: 'couro', rotulo: 'Couro', ref: null })).toBe('Couro');
  });
});
````

````diff
diff --git a/src/componentes/produto/Galeria.test.tsx b/src/componentes/produto/Galeria.test.tsx
index cafc1ed..f5862d5 100644
--- a/src/componentes/produto/Galeria.test.tsx
+++ b/src/componentes/produto/Galeria.test.tsx
@@ -1,8 +1,12 @@
 // @vitest-environment jsdom
-import { fireEvent, render, screen } from '@testing-library/react';
-import { describe, expect, it } from 'vitest';
+import { act, fireEvent, render, screen } from '@testing-library/react';
+import { afterEach, describe, expect, it, vi } from 'vitest';
 import type { Foto } from '@/lib/conteudo/esquemas';
+import { mostrarFotoDaVariante } from './canalDaVariante';
 import { Galeria } from './Galeria';
+import { GaleriaComRef } from './GaleriaComRef';
+
+vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));
 
 const comPontos: Foto = {
   arquivo: 'cinto-11111111.jpg',
@@ -59,3 +63,60 @@ describe('Galeria', () => {
     expect(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' })).toHaveAttribute('aria-pressed', 'false');
   });
 });
+
+const polipropileno: Foto = { arquivo: 'cinto-33333333.jpg', alt: 'Cinta de polipropileno', pontos: [], variante: 'polipropileno' };
+const couro: Foto = { arquivo: 'cinto-44444444.jpg', alt: 'Cinta de couro', pontos: [], variante: 'couro' };
+const VARIANTES = [
+  { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
+  { id: 'couro', rotulo: 'Couro', ref: '1690' },
+];
+
+describe('Galeria com variantes (spec da 7b, §3.1)', () => {
+  it('escreve na foto o nome e a REF da variante; a foto do produto todo fica sem legenda', () => {
+    render(<Galeria fotos={[polipropileno, couro, semPontos]} dimensoes={[QUADRADA, QUADRADA, QUADRADA]} variantes={[...VARIANTES, null]} />);
+    expect(screen.getByText('Polipropileno · Ref. 1727')).toBeInTheDocument();
+    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 3: Couro' }));
+    expect(screen.getByText('Couro · Ref. 1690')).toBeInTheDocument();
+    fireEvent.click(screen.getByRole('button', { name: 'Foto 3 de 3' }));
+    expect(screen.queryByText(/· Ref\./)).toBeNull();
+  });
+
+  it('a grade pede a foto de uma variante e a galeria vai para ela; variante sem foto não muda nada', () => {
+    render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
+    act(() => mostrarFotoDaVariante('couro'));
+    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
+    act(() => mostrarFotoDaVariante('fivela'));
+    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
+  });
+
+  it('pode abrir numa foto que não é a primeira', () => {
+    render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} inicial={1} />);
+    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
+  });
+});
+
+describe('GaleriaComRef', () => {
+  afterEach(() => window.history.replaceState(null, '', '/'));
+
+  it('quem chega pela busca com ?ref= abre na foto da variante dessa REF', () => {
+    window.history.replaceState(null, '', '/p/cinto?ref=1690');
+    render(<GaleriaComRef fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
+    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
+  });
+
+  it('uma busca nova na mesma página (outra ?ref=) leva a galeria para a foto da nova REF', () => {
+    window.history.replaceState(null, '', '/p/cinto?ref=1727');
+    const props = { fotos: [polipropileno, couro], dimensoes: [QUADRADA, QUADRADA], variantes: VARIANTES };
+    const { rerender } = render(<GaleriaComRef {...props} />);
+    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
+    window.history.replaceState(null, '', '/p/cinto?ref=1690');
+    rerender(<GaleriaComRef {...props} />);
+    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
+  });
+
+  it('REF sem foto ligada, ou sem ?ref=, abre na primeira', () => {
+    window.history.replaceState(null, '', '/p/cinto?ref=9999');
+    render(<GaleriaComRef fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
+    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
+  });
+});
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.test.tsx b/src/componentes/painel/PreVisualizacao.test.tsx
index 3c8a8cf..9c442ce 100644
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -124,6 +124,23 @@ describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
     expect(screen.getByRole('button', { name: 'Ver a foto 2 de 2' })).toHaveAttribute('aria-pressed', 'true');
   });
 
+  it('a foto ligada a uma variante mostra o nome e a REF dela, como no site', async () => {
+    const produto = produtoExemplo({
+      ref: null,
+      grade: gradeTamanhoCor(),
+      fotos: [
+        { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Frente', pontos: [] },
+        { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
+      ],
+    });
+    await previa(produto);
+    abrirPagina();
+    const pagina = screen.getByRole('article', { name: 'Página do produto' });
+    expect(within(pagina).queryByText(/· Ref\./)).toBeNull();
+    fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
+    expect(within(pagina).getByText('Nº 03 · Ref. 1594')).toBeInTheDocument();
+  });
+
   it('se a foto mostrada sai da lista, volta para a última que existe', async () => {
     const duas = produtoExemplo({
       fotos: [
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/grade/variantes.test.ts src/componentes/produto/Galeria.test.tsx src/componentes/painel/PreVisualizacao.test.tsx
```

Esperado: `Test Files  3 failed (3)` e `Tests  1 failed | 11 passed (12)`: `Cannot find module './variantes'`, `Failed to resolve import "./canalDaVariante"` e, na pré-visualização, `Unable to find an element with the text: Nº 03 · Ref. 1594`.

- [ ] **Passo 3: implemente**

Crie `src/lib/grade/variantes.ts`:

````ts
import type { Cor, Produto } from '../conteudo/esquemas';
import { rotuloValor } from './resumo';

/** A variante que uma foto mostra (spec da 7b, §3.1): o valor do eixo principal ligado a ela, com o rótulo e a REF. */
export type VarianteDaFoto = { id: string; rotulo: string; ref: string | null };

/** Para cada foto do produto, a variante que ela mostra, ou null quando a foto é do produto todo. */
export function variantesDasFotos(produto: Produto, cores: readonly Cor[]): (VarianteDaFoto | null)[] {
  const eixo = produto.grade.principal;
  return produto.fotos.map((foto) => {
    const valor = eixo?.valores.find((v) => v.id === foto.variante);
    return eixo && valor ? { id: valor.id, rotulo: rotuloValor(eixo, valor, cores), ref: valor.ref ?? null } : null;
  });
}

/** A legenda escrita na foto: "Couro · Ref. 1690", no formato da busca; sem REF, só o nome. */
export function legendaDaVariante(variante: VarianteDaFoto): string {
  return variante.ref ? `${variante.rotulo} · Ref. ${variante.ref}` : variante.rotulo;
}
````

Crie `src/componentes/produto/canalDaVariante.ts`:

````ts
/**
 * A grade de pedido e a galeria ficam em partes diferentes da página de produto (spec da 7b, §3.1): quando o lojista mexe
 * na quantidade de uma variante, a grade pede a foto dela, e a galeria vai para a foto ligada a essa variante, se houver.
 */
type Ouvinte = (valorId: string) => void;

const ouvintes = new Set<Ouvinte>();

/** O lojista mexeu na quantidade do valor `valorId` do eixo principal. */
export function mostrarFotoDaVariante(valorId: string): void {
  for (const ouvinte of ouvintes) ouvinte(valorId);
}

/** Ouve os pedidos da grade; devolve a função que para de ouvir (para o useEffect). */
export function ouvirVariante(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}
````

Crie `src/componentes/produto/LegendaDaVariante.tsx`:

````tsx
import { legendaDaVariante, type VarianteDaFoto } from '@/lib/grade/variantes';

/** O nome e a REF da variante escritos no canto da foto (spec da 7b, §3.1), na galeria e na pré-visualização do painel. */
export function LegendaDaVariante({ variante }: { variante: VarianteDaFoto }) {
  return (
    <p className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] bg-marinho px-2 py-1 font-mono text-[11px] font-semibold uppercase leading-tight tracking-wide text-white">
      {legendaDaVariante(variante)}
    </p>
  );
}
````

Crie `src/componentes/produto/GaleriaComRef.tsx`:

````tsx
'use client';

import { useSearchParams } from 'next/navigation';
import { Galeria, type PropsDaGaleria } from './Galeria';

/**
 * Lê `?ref=` (vindo da busca) e abre a galeria na foto da variante dessa REF (spec da 7b, §3.1). Fica dentro de um <Suspense>
 * cujo fallback é a própria galeria na primeira foto: assim ela continua no HTML estático. Outra REF na mesma página
 * (uma busca nova) remonta a galeria na foto dela.
 */
export function GaleriaComRef(props: PropsDaGaleria) {
  const ref = useSearchParams().get('ref');
  const indice = ref === null ? -1 : (props.variantes ?? []).findIndex((v) => v?.ref === ref);
  return <Galeria key={ref ?? ''} {...props} inicial={Math.max(indice, 0)} />;
}
````

````diff
diff --git a/src/componentes/produto/Galeria.tsx b/src/componentes/produto/Galeria.tsx
index 3151cc0..781429d 100644
--- a/src/componentes/produto/Galeria.tsx
+++ b/src/componentes/produto/Galeria.tsx
@@ -1,29 +1,53 @@
 'use client';
 
-import { useState } from 'react';
+import { useEffect, useState } from 'react';
 import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
 import type { Foto } from '@/lib/conteudo/esquemas';
+import type { VarianteDaFoto } from '@/lib/grade/variantes';
 import { caixaNoQuadrado } from '@/lib/imagens/enquadramento';
 import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';
+import { ouvirVariante } from './canalDaVariante';
+import { LegendaDaVariante } from './LegendaDaVariante';
 
 type Dimensoes = { largura: number; altura: number };
-type Props = { fotos: Foto[]; dimensoes: Dimensoes[] };
+export type PropsDaGaleria = {
+  fotos: Foto[];
+  dimensoes: Dimensoes[];
+  /** A variante que cada foto mostra (`variantesDasFotos`), ou null na foto do produto todo. */
+  variantes?: (VarianteDaFoto | null)[];
+  /** A foto que abre primeiro (a da `?ref=`, em `GaleriaComRef`). */
+  inicial?: number;
+};
 
 const PADRAO: Dimensoes = { largura: 1000, altura: 1000 };
+const SEM_VARIANTES: (VarianteDaFoto | null)[] = [];
 
-/** Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. */
-export function Galeria({ fotos, dimensoes }: Props) {
-  const [atual, setAtual] = useState(0);
+/**
+ * Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. A foto de uma
+ * variante leva o nome e a REF dela escritos, e a grade de pedido pode pedir a foto da variante em que o lojista mexeu.
+ */
+export function Galeria({ fotos, dimensoes, variantes = SEM_VARIANTES, inicial = 0 }: PropsDaGaleria) {
+  const [atual, setAtual] = useState(inicial);
   const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
   const foto = fotos[atual];
   const dims = dimensoes[atual] ?? PADRAO;
   const caixa = caixaNoQuadrado(dims);
+  const variante = variantes[atual] ?? null;
 
   function trocarFoto(i: number) {
     setAtual(i);
     setPontoAtivo(null);
   }
 
+  useEffect(
+    () =>
+      ouvirVariante((valorId) => {
+        const i = variantes.findIndex((v) => v?.id === valorId);
+        if (i >= 0 && i !== atual) trocarFoto(i);
+      }),
+    [variantes, atual],
+  );
+
   return (
     <div className="min-w-0">
       <div className="relative aspect-square overflow-hidden bg-fundo-foto">
@@ -57,6 +81,7 @@ export function Galeria({ fotos, dimensoes }: Props) {
             </button>
           ))}
         </div>
+        {variante && <LegendaDaVariante variante={variante} />}
       </div>
       {foto.pontos.length > 0 && (
         <div className="mt-3 border-t-2 border-marinho bg-cartao p-3">
@@ -69,7 +94,7 @@ export function Galeria({ fotos, dimensoes }: Props) {
             <li key={i}>
               <button
                 type="button"
-                aria-label={`Foto ${i + 1} de ${fotos.length}`}
+                aria-label={`Foto ${i + 1} de ${fotos.length}${variantes[i] ? `: ${variantes[i].rotulo}` : ''}`}
                 aria-pressed={i === atual}
                 onClick={() => trocarFoto(i)}
                 className={`block size-16 border-2 bg-fundo-foto ${i === atual ? 'border-marinho' : 'border-transparent hover:border-borda'}`}
````

````diff
diff --git a/src/app/(site)/p/[id]/page.tsx b/src/app/(site)/p/[id]/page.tsx
index a8e84d5..342ddae 100644
--- a/src/app/(site)/p/[id]/page.tsx
+++ b/src/app/(site)/p/[id]/page.tsx
@@ -3,6 +3,7 @@ import { notFound } from 'next/navigation';
 import { Suspense } from 'react';
 import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
 import { Galeria } from '@/componentes/produto/Galeria';
+import { GaleriaComRef } from '@/componentes/produto/GaleriaComRef';
 import { MesmaCategoria } from '@/componentes/produto/MesmaCategoria';
 import { SecaoGrade } from '@/componentes/produto/SecaoGrade';
 import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
@@ -21,6 +22,7 @@ import {
 import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
 import { medidasDaGrade } from '@/lib/grade/medidas';
 import { faixaReferencias } from '@/lib/grade/resumo';
+import { variantesDasFotos } from '@/lib/grade/variantes';
 import { dimensoesDe, lerDimensoes } from '@/lib/imagens/dimensoes';
 import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
 import { paragrafos } from '@/lib/texto/paragrafos';
@@ -67,12 +69,19 @@ export default async function PaginaProduto({ params }: Props) {
   const dims = lerDimensoes();
   const medidas = medidasDaGrade(produto.grade, conteudo.cores);
   const faixa = faixaReferencias(produto);
+  const galeria = {
+    fotos: produto.fotos,
+    dimensoes: produto.fotos.map((f) => dimensoesDe(f.arquivo, dims)),
+    variantes: variantesDasFotos(produto, conteudo.cores),
+  };
 
   return (
     <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
       <Trilha linha={linha} categoria={categoria} nome={produto.nome} />
       <div className="mt-4 grid gap-8 lg:grid-cols-2 lg:gap-12">
-        <Galeria fotos={produto.fotos} dimensoes={produto.fotos.map((f) => dimensoesDe(f.arquivo, dims))} />
+        <Suspense fallback={<Galeria {...galeria} />}>
+          <GaleriaComRef {...galeria} />
+        </Suspense>
         <div className="min-w-0">
           {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
           <h1 className="texto-secao mt-3 text-[clamp(1.875rem,4.5vw,3rem)] text-marinho [overflow-wrap:anywhere]">
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.tsx b/src/componentes/painel/PreVisualizacao.tsx
index 3208303..9b8dea3 100644
--- a/src/componentes/painel/PreVisualizacao.tsx
+++ b/src/componentes/painel/PreVisualizacao.tsx
@@ -2,6 +2,7 @@
 
 import { useState } from 'react';
 import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
+import { LegendaDaVariante } from '@/componentes/produto/LegendaDaVariante';
 import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
 import { AmostrasCor } from '@/componentes/vitrine/AmostrasCor';
 import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
@@ -10,6 +11,7 @@ import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
 import type { Conteudo, Foto, Produto } from '@/lib/conteudo/esquemas';
 import { medidasDaGrade } from '@/lib/grade/medidas';
 import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
+import { variantesDasFotos, type VarianteDaFoto } from '@/lib/grade/variantes';
 import { paragrafos } from '@/lib/texto/paragrafos';
 import { BOTAO_SECUNDARIO, ROTULO } from './classes';
 import { useImagemQuebrada } from './useImagemQuebrada';
@@ -71,12 +73,13 @@ function Cartao({ produto, conteudo }: Props) {
   );
 }
 
-function FotoDaPagina({ foto }: { foto: Foto }) {
+function FotoDaPagina({ foto, variante }: { foto: Foto; variante: VarianteDaFoto | null }) {
   const src = useUrlDaFoto(foto.arquivo, 800);
   const { quebrada, aoFalhar } = useImagemQuebrada(src);
   return (
     <div className={`relative bg-fundo-foto ${quebrada ? 'aspect-square' : ''}`}>
       {quebrada ? <Processando alt={foto.alt} /> : src && <img src={src} alt={foto.alt} onError={aoFalhar} className="block h-auto w-full mix-blend-multiply" />}
+      {variante && <LegendaDaVariante variante={variante} />}
       {foto.pontos.map((ponto, i) => (
         <span
           key={i}
@@ -97,13 +100,14 @@ function Pagina({ produto, conteudo }: Props) {
   const [escolhida, setEscolhida] = useState(0);
   const indice = Math.min(escolhida, Math.max(produto.fotos.length - 1, 0));
   const foto = produto.fotos[indice];
+  const variante = variantesDasFotos(produto, conteudo.cores)[indice] ?? null;
   const faixa = faixaReferencias(produto);
   const medidas = medidasDaGrade(produto.grade, conteudo.cores);
   const resumo = resumoGrade(produto.grade, conteudo.cores);
   return (
     <article aria-label="Página do produto" className="grid gap-5 bg-cartao p-3 sm:p-4">
       <div>
-        {foto ? <FotoDaPagina key={foto.arquivo} foto={foto} /> : SEM_FOTO}
+        {foto ? <FotoDaPagina key={foto.arquivo} foto={foto} variante={variante} /> : SEM_FOTO}
         {foto && foto.pontos.length > 0 && (
           <div className="mt-3 border-t-2 border-marinho p-3">
             <LegendaPontos pontos={foto.pontos} />
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/grade/variantes.test.ts src/componentes/produto/Galeria.test.tsx src/componentes/painel/PreVisualizacao.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  3 passed (3)` e `Tests  25 passed (25)`; `tsc` sem saída; suíte com `Test Files  144 passed (144)` e `Tests  1322 passed (1322)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/grade src/componentes/produto src/componentes/painel "src/app/(site)/p/[id]/page.tsx"
git commit -m "feat: a galeria escreve na foto o nome e a REF da variante, abre na foto da ?ref= da busca e ouve a grade; a pré-visualização do painel mostra a mesma legenda"
```

---

### Task 5: na grade, a miniatura da foto de cada variante, e o aviso para a galeria

Cada valor do eixo principal leva a foto ligada a ele (`ValorVisao.foto`, a primeira, se houver mais de uma). A lista de um eixo, a planilha e a sanfona mostram a miniatura (decorativa: o nome já está escrito ao lado). Com a miniatura, o nome fica com pelo menos 8rem e, no celular, os botões descem para a linha de baixo (a 320 px o nome ficava espremido por baixo dos botões). A `GradePedido` compara as quantidades antes e depois de cada mudança e, se uma linha só mudou, avisa a galeria pelo canal da Task 4 ("Limpar" muda várias e não avisa nada).

**Arquivos:**
- Criar: `src/componentes/grade/Miniatura.tsx`
- Modificar: `src/lib/grade/visao.ts`, `src/lib/grade/quantidades.ts`, `src/componentes/grade/ListaUmEixo.tsx`, `src/componentes/grade/PlanilhaGrade.tsx`, `src/componentes/grade/SanfonaGrade.tsx`, `src/componentes/grade/GradePedido.tsx`
- Testes que mudam: `src/lib/grade/visao.test.ts`, `src/lib/grade/quantidades.test.ts`, `src/componentes/grade/ListaUmEixo.test.tsx`, `src/componentes/grade/PlanilhaGrade.test.tsx`, `src/componentes/grade/SanfonaGrade.test.tsx`, `src/componentes/grade/GradePedido.test.tsx`

**Interfaces:**
- Consome: `mostrarFotoDaVariante` e `ouvirVariante` (Task 4); `Foto.variante` (Task 2); `urlWebp(arquivo, 400)`.
- Produz: `ValorVisao = { id; rotulo; medida; ref; hex; foto: string | null }` (todo valor tem `foto`; os do eixo secundário, `null`); `linhaQueMudou(antes: Quantidades, depois: Quantidades): string | null` em `src/lib/grade/quantidades.ts`; `<Miniatura arquivo={string | null} tamanho?="size-8" | "size-11" />`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/grade/visao.test.ts b/src/lib/grade/visao.test.ts
index 6fc00ac..51ce180 100644
--- a/src/lib/grade/visao.test.ts
+++ b/src/lib/grade/visao.test.ts
@@ -14,17 +14,17 @@ describe('visaoDaGrade', () => {
       nome: 'Tamanho',
       tipo: 'texto',
       valores: [
-        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593', hex: null },
-        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594', hex: null },
-        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595', hex: null },
+        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593', hex: null, foto: null },
+        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594', hex: null, foto: null },
+        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595', hex: null, foto: null },
       ],
     });
     expect(visao.secundario).toEqual({
       nome: 'Cor',
       tipo: 'cor',
       valores: [
-        { id: 'preto', rotulo: 'Preto', medida: null, ref: null, hex: '#1B1B1B' },
-        { id: 'azul', rotulo: 'Azul', medida: null, ref: null, hex: '#1447C4' },
+        { id: 'preto', rotulo: 'Preto', medida: null, ref: null, hex: '#1B1B1B', foto: null },
+        { id: 'azul', rotulo: 'Azul', medida: null, ref: null, hex: '#1447C4', foto: null },
       ],
     });
     expect(visao.celulas).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
@@ -45,12 +45,23 @@ describe('visaoDaGrade', () => {
     expect(semEixos.celulas).toEqual(['_']);
   });
 
+  it('cada valor do eixo principal leva a foto ligada a ele (a primeira, se houver mais de uma)', () => {
+    const fotos = [
+      { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Capa', pontos: [] },
+      { arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
+      { arquivo: 'coleira-teste-22222222.jpg', alt: 'Nº 03 de lado', pontos: [], variante: 'n-03' },
+    ];
+    const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos }), cores);
+    expect(visao.principal?.valores.map((v) => v.foto)).toEqual([null, 'coleira-teste-11111111.jpg', null]);
+    expect(visao.secundario?.valores.map((v) => v.foto)).toEqual([null, null]);
+  });
+
   it('cor que não está na paleta fica sem hex e com o id como rótulo', () => {
     const grade = gradeTamanhoCor();
     grade.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'laranja' }] };
     grade.indisponiveis = [];
     expect(visaoDaGrade(produtoExemplo({ grade }), cores).secundario?.valores).toEqual([
-      { id: 'laranja', rotulo: 'laranja', medida: null, ref: null, hex: null },
+      { id: 'laranja', rotulo: 'laranja', medida: null, ref: null, hex: null, foto: null },
     ]);
   });
 });
````

````diff
diff --git a/src/lib/grade/quantidades.test.ts b/src/lib/grade/quantidades.test.ts
index 0fde8e1..0d97ee0 100644
--- a/src/lib/grade/quantidades.test.ts
+++ b/src/lib/grade/quantidades.test.ts
@@ -4,6 +4,7 @@ import {
   apenasValidas,
   definirQuantidade,
   lerQuantidade,
+  linhaQueMudou,
   mesmasQuantidades,
   preencherLinha,
   totalDaColuna,
@@ -79,3 +80,18 @@ describe('mesmasQuantidades', () => {
     expect(mesmasQuantidades({}, {})).toBe(true);
   });
 });
+
+describe('linhaQueMudou', () => {
+  it('o valor principal da linha em que o lojista mexeu (uma célula, ou a linha toda do Preencher linha)', () => {
+    expect(linhaQueMudou({}, { 'n-03|azul': 2 })).toBe('n-03');
+    expect(linhaQueMudou({ 'n-03|azul': 2, 'n-04|preto': 1 }, { 'n-03|azul': 5, 'n-04|preto': 1 })).toBe('n-03');
+    expect(linhaQueMudou({}, { 'n-03|preto': 2, 'n-03|azul': 2 })).toBe('n-03');
+    expect(linhaQueMudou({ couro: 3 }, {})).toBe('couro');
+  });
+
+  it('nenhuma mudança, mais de uma linha, ou o produto sem eixos: nenhuma linha', () => {
+    expect(linhaQueMudou({ 'n-03|azul': 2 }, { 'n-03|azul': 2 })).toBeNull();
+    expect(linhaQueMudou({ 'n-03|azul': 2, 'n-04|preto': 1 }, {})).toBeNull();
+    expect(linhaQueMudou({}, { _: 4 })).toBeNull();
+  });
+});
````

````diff
diff --git a/src/componentes/grade/ListaUmEixo.test.tsx b/src/componentes/grade/ListaUmEixo.test.tsx
index e7a5f7e..9a8c600 100644
--- a/src/componentes/grade/ListaUmEixo.test.tsx
+++ b/src/componentes/grade/ListaUmEixo.test.tsx
@@ -43,4 +43,18 @@ describe('ListaUmEixo', () => {
     expect(itens[0]).toHaveAttribute('aria-current', 'true');
     expect(itens.filter((li) => li.hasAttribute('aria-current'))).toHaveLength(1);
   });
+
+  it('a variante com foto ligada mostra a miniatura dela, e as outras ficam sem imagem', () => {
+    const comFoto = visaoDaGrade(produtoExemplo({ grade, fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
+    render(<ListaUmEixo visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} />);
+    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
+    expect(itens[1].querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
+    expect(itens[0].querySelector('img')).toBeNull();
+    expect(itens[2].querySelector('img')).toBeNull();
+  });
+
+  it('sem foto ligada a nenhuma variante, a lista não tem miniaturas', () => {
+    render(<Lista />);
+    expect(screen.getByRole('list', { name: 'Tamanho' }).querySelector('img')).toBeNull();
+  });
 });
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.test.tsx b/src/componentes/grade/PlanilhaGrade.test.tsx
index 41fae91..8b990a9 100644
--- a/src/componentes/grade/PlanilhaGrade.test.tsx
+++ b/src/componentes/grade/PlanilhaGrade.test.tsx
@@ -99,4 +99,11 @@ describe('PlanilhaGrade', () => {
     expect(linhaDe('Nº 03')).toHaveAttribute('aria-current', 'true');
     expect(document.querySelectorAll('tr[aria-current]')).toHaveLength(1);
   });
+
+  it('a linha da variante com foto ligada mostra a miniatura ao lado do rótulo', () => {
+    const comFoto = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
+    render(<PlanilhaGrade visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} aoSelecionar={() => {}} />);
+    expect(linhaDe('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
+    expect(linhaDe('Nº 02').querySelector('img')).toBeNull();
+  });
 });
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.test.tsx b/src/componentes/grade/SanfonaGrade.test.tsx
index 03baf23..e51b205 100644
--- a/src/componentes/grade/SanfonaGrade.test.tsx
+++ b/src/componentes/grade/SanfonaGrade.test.tsx
@@ -78,4 +78,12 @@ describe('SanfonaGrade', () => {
     expect(destacadas).toHaveLength(1);
     expect(destacadas[0]).toHaveTextContent('Nº 04');
   });
+
+  it('dentro da faixa, a variante com foto ligada mostra a miniatura', () => {
+    const comFoto = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos: [{ arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' }] }), conteudoExemplo().cores);
+    render(<SanfonaGrade visao={comFoto} quantidades={{}} refDestacada={null} aoMudar={() => {}} />);
+    const linha = (rotulo: string) => within(painel('Preto')).getByText(rotulo).closest('li')!;
+    expect(linha('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
+    expect(linha('Nº 02').querySelector('img')).toBeNull();
+  });
 });
````

````diff
diff --git a/src/componentes/grade/GradePedido.test.tsx b/src/componentes/grade/GradePedido.test.tsx
index 02b1cb7..d532aab 100644
--- a/src/componentes/grade/GradePedido.test.tsx
+++ b/src/componentes/grade/GradePedido.test.tsx
@@ -6,6 +6,7 @@ import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { visaoDaGrade } from '@/lib/grade/visao';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { salvarItem } from '@/lib/pedido/pedido';
+import { ouvirVariante } from '@/componentes/produto/canalDaVariante';
 import { GradePedido } from './GradePedido';
 
 const { cores, produtos } = conteudoExemplo();
@@ -124,4 +125,14 @@ describe('GradePedido', () => {
     expect(screen.getByText('O pedido não será salvo se você fechar a página.')).toBeInTheDocument();
     expect(noPedido()).toHaveLength(1);
   });
+
+  it('mexer na quantidade de uma variante pede à galeria a foto dela (spec da 7b, §3.1)', () => {
+    const pedidos: string[] = [];
+    const parar = ouvirVariante((valorId) => pedidos.push(valorId));
+    render(<GradePedido visao={coleira} refDestacada={null} />);
+    digitar('Nº 03, Azul', '4');
+    digitar('Nº 04, Preto', '2');
+    parar();
+    expect(pedidos).toEqual(['n-03', 'n-04']);
+  });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/grade/visao.test.ts src/lib/grade/quantidades.test.ts src/componentes/grade/ListaUmEixo.test.tsx src/componentes/grade/PlanilhaGrade.test.tsx src/componentes/grade/SanfonaGrade.test.tsx src/componentes/grade/GradePedido.test.tsx
```

Esperado: `Test Files  6 failed (6)` e `Tests  9 failed | 34 passed (43)`: os valores ainda não têm `foto`, `linhaQueMudou` não existe, nenhuma linha tem `<img>` e o canal não recebe nada.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/grade/visao.ts b/src/lib/grade/visao.ts
index 7d6e8ba..1124db5 100644
--- a/src/lib/grade/visao.ts
+++ b/src/lib/grade/visao.ts
@@ -1,9 +1,10 @@
-import type { Cor, Eixo, Grade, Produto } from '../conteudo/esquemas';
+import type { Cor, Eixo, Foto, Grade, Produto } from '../conteudo/esquemas';
 import { chavesValidas } from './celulas';
 import { rotuloValor } from './resumo';
 
 export type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos';
-export type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null };
+/** `foto`: a foto ligada a esse valor do eixo principal (a primeira, se houver mais de uma), para a miniatura da grade. */
+export type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null; foto: string | null };
 export type EixoVisao = { nome: string; tipo: Eixo['tipo']; valores: ValorVisao[] };
 
 /** O que a grade de pedido precisa saber do produto, em dados simples (vai do servidor para o cliente). */
@@ -21,7 +22,8 @@ export function formaDaGrade(grade: Grade): FormaGrade {
   return grade.secundario ? 'dois-eixos' : 'um-eixo';
 }
 
-function eixoVisao(eixo: Eixo | null, cores: readonly Cor[]): EixoVisao | null {
+/** `fotos`: as do produto, só para o eixo principal (o secundário não tem fotos ligadas). */
+function eixoVisao(eixo: Eixo | null, cores: readonly Cor[], fotos: readonly Foto[] = []): EixoVisao | null {
   if (!eixo) return null;
   return {
     nome: eixo.nome,
@@ -32,6 +34,7 @@ function eixoVisao(eixo: Eixo | null, cores: readonly Cor[]): EixoVisao | null {
       medida: v.medida ?? null,
       ref: v.ref ?? null,
       hex: eixo.tipo === 'cor' ? (cores.find((c) => c.id === v.id)?.hex ?? null) : null,
+      foto: fotos.find((f) => f.variante === v.id)?.arquivo ?? null,
     })),
   };
 }
@@ -42,7 +45,7 @@ export function visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrad
     produtoId: produto.id,
     nome: produto.nome,
     forma: formaDaGrade(produto.grade),
-    principal: eixoVisao(produto.grade.principal, cores),
+    principal: eixoVisao(produto.grade.principal, cores, produto.fotos),
     secundario: eixoVisao(produto.grade.secundario, cores),
     celulas: chavesValidas(produto.grade),
   };
````

````diff
diff --git a/src/lib/grade/quantidades.ts b/src/lib/grade/quantidades.ts
index a3302ae..3b93ef6 100644
--- a/src/lib/grade/quantidades.ts
+++ b/src/lib/grade/quantidades.ts
@@ -1,4 +1,4 @@
-import { chaveCelula } from './celulas';
+import { CHAVE_SEM_EIXOS, chaveCelula } from './celulas';
 import type { VisaoGrade } from './visao';
 
 /** Quantidade por chave de célula; só entram células com quantidade maior que 0. */
@@ -56,6 +56,19 @@ export function apenasValidas(q: Quantidades, celulas: readonly string[]): Quant
   return Object.fromEntries(Object.entries(q).filter(([chave]) => validas.has(chave)));
 }
 
+/**
+ * O valor principal da linha que mudou entre `antes` e `depois` (spec da 7b, §3.1: a galeria vai para a foto dessa variante).
+ * Null se nada mudou, se mudou mais de uma linha (o "Limpar") ou se o produto não tem eixos.
+ */
+export function linhaQueMudou(antes: Quantidades, depois: Quantidades): string | null {
+  const chaves = new Set([...Object.keys(antes), ...Object.keys(depois)]);
+  const mudaram = [...chaves].filter((chave) => (antes[chave] ?? 0) !== (depois[chave] ?? 0));
+  const linhas = new Set(mudaram.map((chave) => chave.split('|')[0]));
+  if (linhas.size !== 1) return null;
+  const [linha] = linhas;
+  return linha === CHAVE_SEM_EIXOS ? null : linha;
+}
+
 export function mesmasQuantidades(a: Quantidades, b: Quantidades): boolean {
   const chaves = Object.keys(a);
   return chaves.length === Object.keys(b).length && chaves.every((chave) => a[chave] === b[chave]);
````

Crie `src/componentes/grade/Miniatura.tsx`:

````tsx
import { urlWebp } from '@/lib/imagens/variantes';

type Props = { arquivo: string | null; tamanho?: 'size-8' | 'size-11' };

/**
 * A miniatura da foto ligada a uma variante, na linha da grade (spec da 7b, §3.1). Sem foto, a caixa fica vazia, só para
 * os rótulos das linhas continuarem alinhados. É decorativa: o nome da variante já está escrito ao lado.
 */
export function Miniatura({ arquivo, tamanho = 'size-11' }: Props) {
  return (
    <span aria-hidden="true" className={`${tamanho} block shrink-0 overflow-hidden ${arquivo ? 'bg-fundo-foto' : ''}`}>
      {arquivo && <img src={urlWebp(arquivo, 400)} alt="" loading="lazy" decoding="async" className="size-full object-cover mix-blend-multiply" />}
    </span>
  );
}
````

````diff
diff --git a/src/componentes/grade/ListaUmEixo.tsx b/src/componentes/grade/ListaUmEixo.tsx
index e58ae58..9f5462a 100644
--- a/src/componentes/grade/ListaUmEixo.tsx
+++ b/src/componentes/grade/ListaUmEixo.tsx
@@ -2,6 +2,7 @@ import { chaveCelula } from '@/lib/grade/celulas';
 import { definirQuantidade, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { ControleQuantidade } from './ControleQuantidade';
+import { Miniatura } from './Miniatura';
 
 type Props = {
   visao: VisaoGrade;
@@ -10,10 +11,11 @@ type Props = {
   aoMudar: (quantidades: Quantidades) => void;
 };
 
-/** Grade com um eixo (spec §8.5): lista de valores com rótulo, medida, ref e "− campo +". */
+/** Grade com um eixo (spec §8.5): lista de valores com rótulo, medida, ref e "− campo +", e a miniatura da foto da variante. */
 export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props) {
   const { principal } = visao;
   if (!principal) return null;
+  const comFotos = principal.valores.some((v) => v.foto);
   return (
     <ul aria-label={principal.nome} className="border-t-2 border-marinho">
       {principal.valores.map((p) => {
@@ -24,17 +26,21 @@ export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props
           <li
             key={p.id}
             aria-current={destacada ? 'true' : undefined}
-            className={`flex items-center gap-3 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-caramelo-claro' : ''}`}
+            className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-caramelo-claro' : ''}`}
           >
-            <span className="min-w-0 flex-1">
+            {comFotos && <Miniatura arquivo={p.foto} />}
+            {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
+            <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
               <span className="block text-sm font-bold text-marinho">{p.rotulo}</span>
               {detalhes && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{detalhes}</span>}
             </span>
-            <ControleQuantidade
-              rotulo={p.rotulo}
-              valor={quantidades[chave] ?? 0}
-              aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
-            />
+            <div className="ml-auto">
+              <ControleQuantidade
+                rotulo={p.rotulo}
+                valor={quantidades[chave] ?? 0}
+                aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
+              />
+            </div>
           </li>
         );
       })}
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.tsx b/src/componentes/grade/PlanilhaGrade.tsx
index b15407e..980f552 100644
--- a/src/componentes/grade/PlanilhaGrade.tsx
+++ b/src/componentes/grade/PlanilhaGrade.tsx
@@ -5,6 +5,7 @@ import { chaveCelula } from '@/lib/grade/celulas';
 import { moverNaPlanilha, type Direcao } from '@/lib/grade/navegacao';
 import { definirQuantidade, lerQuantidade, totalDaColuna, totalDaLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
+import { Miniatura } from './Miniatura';
 import { selecionarAoFocar } from './selecionar';
 
 type Props = {
@@ -34,6 +35,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
   if (!principal || !secundario) return null;
   const validas = new Set(visao.celulas);
   const temMedida = principal.valores.some((v) => v.medida);
+  const comFotos = principal.valores.some((v) => v.foto);
 
   function focar(chave: string) {
     tabela.current?.querySelector<HTMLInputElement>(`input[data-chave="${chave}"]`)?.focus();
@@ -93,7 +95,14 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                 className={`border-b border-borda ${destacada ? 'bg-caramelo-claro' : ''}`}
               >
                 <th scope="row" className={`${FIXA} px-2 text-left font-semibold text-marinho ${destacada ? 'bg-caramelo-claro' : 'bg-papel'}`}>
-                  {p.rotulo}
+                  {comFotos ? (
+                    <span className="flex items-center gap-2">
+                      <Miniatura arquivo={p.foto} tamanho="size-8" />
+                      {p.rotulo}
+                    </span>
+                  ) : (
+                    p.rotulo
+                  )}
                 </th>
                 {temMedida && <td className="whitespace-nowrap px-2 text-cinza">{p.medida ?? '—'}</td>}
                 {secundario.valores.map((s) => {
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.tsx b/src/componentes/grade/SanfonaGrade.tsx
index 63846b7..c50e4ed 100644
--- a/src/componentes/grade/SanfonaGrade.tsx
+++ b/src/componentes/grade/SanfonaGrade.tsx
@@ -5,6 +5,7 @@ import { chaveCelula } from '@/lib/grade/celulas';
 import { definirQuantidade, totalDaColuna, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { ControleQuantidade } from './ControleQuantidade';
+import { Miniatura } from './Miniatura';
 
 type Props = {
   visao: VisaoGrade;
@@ -21,6 +22,7 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
   const { principal, secundario } = visao;
   if (!principal || !secundario) return null;
   const validas = new Set(visao.celulas);
+  const comFotos = principal.valores.some((v) => v.foto);
   const automatica = secundario.valores.find((s) => totalDaColuna(visao, quantidades, s.id) > 0)?.id ?? secundario.valores[0].id;
   const aberta = escolhida === undefined ? automatica : escolhida;
 
@@ -62,23 +64,27 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
                     <li
                       key={p.id}
                       aria-current={destacada ? 'true' : undefined}
-                      className={`flex items-center gap-3 border-b border-borda px-3 py-1.5 last:border-b-0 ${
+                      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 last:border-b-0 ${
                         destacada ? 'bg-caramelo-claro' : disponivel ? '' : 'hachura'
                       }`}
                     >
-                      <span className="min-w-0 flex-1">
+                      {comFotos && <Miniatura arquivo={p.foto} />}
+                      {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
+                      <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
                         <span className={`block text-sm font-bold ${disponivel ? 'text-marinho' : 'text-cinza'}`}>{p.rotulo}</span>
                         {p.medida && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{p.medida}</span>}
                       </span>
-                      {disponivel ? (
-                        <ControleQuantidade
-                          rotulo={`${p.rotulo}, ${s.rotulo}`}
-                          valor={quantidades[chave] ?? 0}
-                          aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
-                        />
-                      ) : (
-                        <span className="font-mono text-xs uppercase text-cinza">indisponível</span>
-                      )}
+                      <div className="ml-auto">
+                        {disponivel ? (
+                          <ControleQuantidade
+                            rotulo={`${p.rotulo}, ${s.rotulo}`}
+                            valor={quantidades[chave] ?? 0}
+                            aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
+                          />
+                        ) : (
+                          <span className="font-mono text-xs uppercase text-cinza">indisponível</span>
+                        )}
+                      </div>
                     </li>
                   );
                 })}
````

````diff
diff --git a/src/componentes/grade/GradePedido.tsx b/src/componentes/grade/GradePedido.tsx
index 534176c..000c222 100644
--- a/src/componentes/grade/GradePedido.tsx
+++ b/src/componentes/grade/GradePedido.tsx
@@ -3,8 +3,9 @@
 import { useMemo, useState } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import { usePedido, usePedidoPersistente } from '@/componentes/pedido/usePedido';
+import { mostrarFotoDaVariante } from '@/componentes/produto/canalDaVariante';
 import { CHAVE_SEM_EIXOS } from '@/lib/grade/celulas';
-import { apenasValidas, definirQuantidade, mesmasQuantidades, preencherLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
+import { apenasValidas, definirQuantidade, linhaQueMudou, mesmasQuantidades, preencherLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { itemDoPedido, salvarItem } from '@/lib/pedido/pedido';
@@ -40,6 +41,9 @@ export function GradePedido({ visao, refDestacada }: Props) {
   const total = totalDe(quantidades);
 
   function mudar(proximas: Quantidades) {
+    // A galeria vai para a foto da variante em que o lojista mexeu (spec da 7b, §3.1).
+    const linha = linhaQueMudou(quantidades, proximas);
+    if (linha) mostrarFotoDaVariante(linha);
     setRascunho(proximas);
     setAviso(null);
   }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/grade/visao.test.ts src/lib/grade/quantidades.test.ts src/componentes/grade/ListaUmEixo.test.tsx src/componentes/grade/PlanilhaGrade.test.tsx src/componentes/grade/SanfonaGrade.test.tsx src/componentes/grade/GradePedido.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  6 passed (6)` e `Tests  43 passed (43)`; `tsc` sem saída; suíte com `Test Files  144 passed (144)` e `Tests  1330 passed (1330)`. A largura no celular só se confere no navegador: o e2e de 320 px entra na Task 11, quando a cópia fixa ganha os cintos com fotos ligadas.

- [ ] **Passo 5: commit**

```bash
git add src/lib/grade src/componentes/grade
git commit -m "feat: na grade, cada variante mostra a miniatura da sua foto, e mexer na quantidade dela leva a galeria para essa foto"
```

---

### Task 6: "Sortidas" na grade de pedido e no pedido

`gradeComSortidas` acrescenta o valor `sortidas` no fim do eixo de cor com duas cores ou mais (o secundário; ou o principal, numa lista de cores). Com dois eixos, a célula das Sortidas de um tamanho fica indisponível quando nenhuma cor desse tamanho está disponível. A grade gravada no conteúdo não muda: quem usa a grade com Sortidas é a visão da grade de pedido (planilha, sanfona, lista) e o `catalogo.json` (a reconciliação do pedido e a mensagem do WhatsApp: "Nº 05 (Ref. 1596): Preto 10 · Sortidas 20"). "Preencher linha" não mexe nas Sortidas: elas são a alternativa às cores, não mais uma cor. O PDF ainda não mostra nada de novo (a Task 7 põe o "ou sortidas"), e a amostra das Sortidas na planilha e na sanfona é listrada com as cores do produto.

**Arquivos:**
- Criar: `src/lib/grade/sortidas.ts`, `src/lib/grade/sortidas.test.ts`, `src/componentes/grade/Amostra.tsx`
- Modificar: `src/lib/grade/resumo.ts`, `src/lib/grade/visao.ts`, `src/lib/conteudo/indice.ts`, `src/lib/grade/quantidades.ts`, `src/lib/pdf/produto.ts`, `src/componentes/grade/PlanilhaGrade.tsx`, `src/componentes/grade/SanfonaGrade.tsx`
- Testes que mudam: `src/lib/grade/visao.test.ts`, `src/lib/conteudo/indice.test.ts`, `src/lib/grade/resumo.test.ts`, `src/lib/grade/quantidades.test.ts`, `src/lib/grade/navegacao.test.ts`, `src/lib/pedido/mensagem.test.ts`, `src/componentes/grade/PlanilhaGrade.test.tsx`, `src/componentes/grade/SanfonaGrade.test.tsx`, `src/componentes/grade/GradePedido.test.tsx`, `e2e/seo.spec.ts`

**Interfaces:**
- Consome: `chaveCelula`, `chavesValidas`, `rotuloValor`, `visaoDaGrade` (Task 5), `ValorVisao.hex`.
- Produz, em `src/lib/grade/sortidas.ts`: `ID_SORTIDAS = 'sortidas'`, `ROTULO_SORTIDAS = 'Sortidas'`, `temSortidas(eixo: Eixo | null): boolean`, `gradeComSortidas(grade: Grade): Grade` (sem eixo de cor de duas cores ou mais, devolve a mesma grade), `listrasDeCores(hexes: readonly string[]): string` (um `linear-gradient(135deg, …)`). `rotuloValor` devolve "Sortidas" para o id reservado num eixo de cor. `<Amostra valor eixo className />` na grade de pedido.

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/grade/sortidas.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { gradeTamanhoCor } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { chavesValidas } from './celulas';
import { gradeComSortidas, ID_SORTIDAS, listrasDeCores, temSortidas } from './sortidas';

describe('gradeComSortidas', () => {
  it('põe "Sortidas" no fim do eixo de cor secundário, sem mudar a grade gravada', () => {
    const grade = gradeTamanhoCor();
    const comSortidas = gradeComSortidas(grade);
    expect(comSortidas.secundario?.valores.map((v) => v.id)).toEqual(['preto', 'azul', ID_SORTIDAS]);
    expect(chavesValidas(comSortidas)).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
    expect(grade.secundario?.valores).toHaveLength(2);
  });

  it('a célula de Sortidas de um tamanho só fica indisponível quando nenhuma cor desse tamanho está disponível', () => {
    const grade = gradeTamanhoCor();
    grade.indisponiveis = ['n-02|azul', 'n-04|preto', 'n-04|azul'];
    const comSortidas = gradeComSortidas(grade);
    expect(comSortidas.indisponiveis).toEqual(['n-02|azul', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
    expect(chavesValidas(comSortidas)).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas']);
  });

  it('com o eixo principal de cor, "Sortidas" vira a última linha', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] }, secundario: null, indisponiveis: [] };
    expect(chavesValidas(gradeComSortidas(grade))).toEqual(['preto', 'azul', 'sortidas']);
  });

  it('com uma cor só, ou sem eixo de cor, a grade fica como está', () => {
    const umaCor = gradeTamanhoCor();
    umaCor.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] };
    umaCor.indisponiveis = [];
    expect(temSortidas(umaCor.secundario)).toBe(false);
    expect(gradeComSortidas(umaCor)).toBe(umaCor);
    const semCor: Grade = { principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'p', rotulo: 'P' }] }, secundario: null, indisponiveis: [] };
    expect(gradeComSortidas(semCor)).toBe(semCor);
  });
});

describe('listrasDeCores', () => {
  it('faixas diagonais do mesmo tamanho, uma por cor, na ordem do eixo', () => {
    expect(listrasDeCores(['#1B1B1B', '#1447C4'])).toBe('linear-gradient(135deg, #1B1B1B 0% 50%, #1447C4 50% 100%)');
    expect(listrasDeCores(['#000000', '#FFFFFF', '#FF0000'])).toBe(
      'linear-gradient(135deg, #000000 0% 33.33%, #FFFFFF 33.33% 66.67%, #FF0000 66.67% 100%)',
    );
  });
});
````

A coleira de exemplo tem duas cores: agora ela tem as Sortidas no fim.

````diff
diff --git a/src/lib/grade/visao.test.ts b/src/lib/grade/visao.test.ts
index 51ce180..c9cd619 100644
--- a/src/lib/grade/visao.test.ts
+++ b/src/lib/grade/visao.test.ts
@@ -5,7 +5,7 @@ import { formaDaGrade, visaoDaGrade } from './visao';
 const { cores } = conteudoExemplo();
 
 describe('visaoDaGrade', () => {
-  it('dois eixos: rótulos, medidas, refs, hex das cores e só as células disponíveis', () => {
+  it('dois eixos: rótulos, medidas, refs, hex das cores, Sortidas no fim das cores e só as células disponíveis', () => {
     const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), cores);
     expect(visao.produtoId).toBe('coleira-teste');
     expect(visao.nome).toBe('Coleira Teste');
@@ -25,9 +25,10 @@ describe('visaoDaGrade', () => {
       valores: [
         { id: 'preto', rotulo: 'Preto', medida: null, ref: null, hex: '#1B1B1B', foto: null },
         { id: 'azul', rotulo: 'Azul', medida: null, ref: null, hex: '#1447C4', foto: null },
+        { id: 'sortidas', rotulo: 'Sortidas', medida: null, ref: null, hex: null, foto: null },
       ],
     });
-    expect(visao.celulas).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
+    expect(visao.celulas).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
   });
 
   it('um eixo e sem eixos', () => {
@@ -53,7 +54,7 @@ describe('visaoDaGrade', () => {
     ];
     const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos }), cores);
     expect(visao.principal?.valores.map((v) => v.foto)).toEqual([null, 'coleira-teste-11111111.jpg', null]);
-    expect(visao.secundario?.valores.map((v) => v.foto)).toEqual([null, null]);
+    expect(visao.secundario?.valores.map((v) => v.foto)).toEqual([null, null, null]);
   });
 
   it('cor que não está na paleta fica sem hex e com o id como rótulo', () => {
````

````diff
diff --git a/src/lib/conteudo/indice.test.ts b/src/lib/conteudo/indice.test.ts
index 837ffc2..e3956ba 100644
--- a/src/lib/conteudo/indice.test.ts
+++ b/src/lib/conteudo/indice.test.ts
@@ -37,7 +37,7 @@ describe('gerarCatalogo', () => {
     });
   });
 
-  it('produto com grade: rótulos, refs das variações, nomes das cores e só as células válidas', () => {
+  it('produto com grade: rótulos, refs das variações, nomes das cores com as Sortidas e só as células válidas', () => {
     const coleira = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[2];
     expect(coleira.ref).toBeNull();
     expect(coleira.faixaRef).toBe('REFS. 1593 · 1594 · 1595');
@@ -56,9 +56,10 @@ describe('gerarCatalogo', () => {
       valores: [
         { id: 'preto', rotulo: 'Preto', ref: null },
         { id: 'azul', rotulo: 'Azul', ref: null },
+        { id: 'sortidas', rotulo: 'Sortidas', ref: null },
       ],
     });
-    expect(coleira.celulas).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
+    expect(coleira.celulas).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
   });
 
   it('não leva preço nem os marcadores internos de revisão', () => {
````

````diff
diff --git a/src/lib/grade/resumo.test.ts b/src/lib/grade/resumo.test.ts
index 1bde2b9..cfc3a79 100644
--- a/src/lib/grade/resumo.test.ts
+++ b/src/lib/grade/resumo.test.ts
@@ -56,6 +56,7 @@ describe('rotuloValor', () => {
   it('usa o nome da paleta para cores e o rótulo para textos', () => {
     const grade = gradeTamanhoCor();
     expect(rotuloValor(grade.secundario!, { id: 'azul' }, cores)).toBe('Azul');
+    expect(rotuloValor(grade.secundario!, { id: 'sortidas' }, cores)).toBe('Sortidas');
     expect(rotuloValor(grade.principal!, grade.principal!.valores[0], cores)).toBe('Nº 02');
   });
 });
````

````diff
diff --git a/src/lib/grade/quantidades.test.ts b/src/lib/grade/quantidades.test.ts
index 0d97ee0..bf3994e 100644
--- a/src/lib/grade/quantidades.test.ts
+++ b/src/lib/grade/quantidades.test.ts
@@ -52,11 +52,13 @@ describe('totais', () => {
     expect(totalDaLinha(visao, q, 'n-02')).toBe(3);
     expect(totalDaColuna(visao, q, 'preto')).toBe(13);
     expect(totalDaColuna(visao, q, 'azul')).toBe(7);
+    expect(totalDaLinha(visao, { 'n-03|preto': 1, 'n-03|sortidas': 4 }, 'n-03')).toBe(5);
+    expect(totalDaColuna(visao, { 'n-02|sortidas': 2, 'n-04|sortidas': 3 }, 'sortidas')).toBe(5);
   });
 });
 
 describe('preencherLinha', () => {
-  it('copia a quantidade para as células disponíveis da linha e pula as indisponíveis', () => {
+  it('copia a quantidade para as cores disponíveis da linha, sem as Sortidas, e pula as indisponíveis', () => {
     expect(preencherLinha(visao, {}, 'n-02', 5)).toEqual({ 'n-02|preto': 5 });
     expect(preencherLinha(visao, { 'n-04|azul': 1 }, 'n-03', 7)).toEqual({ 'n-03|preto': 7, 'n-03|azul': 7, 'n-04|azul': 1 });
   });
````

````diff
diff --git a/src/lib/grade/navegacao.test.ts b/src/lib/grade/navegacao.test.ts
index 36ce5a1..1660726 100644
--- a/src/lib/grade/navegacao.test.ts
+++ b/src/lib/grade/navegacao.test.ts
@@ -33,10 +33,12 @@ describe('moverNaPlanilha', () => {
     expect(moverNaPlanilha(tresPorTres, 'c|y', 'cima')).toBe('a|y');
     expect(moverNaPlanilha(tresPorTres, 'b|x', 'direita')).toBe('b|z');
     expect(moverNaPlanilha(tresPorTres, 'b|z', 'esquerda')).toBe('b|x');
+    // Na coleira, à direita de "Nº 02, Preto" vem a indisponível e depois as Sortidas.
+    expect(moverNaPlanilha(pequena, 'n-02|preto', 'direita')).toBe('n-02|sortidas');
   });
 
   it('para na borda, mesmo quando só há células indisponíveis até ela', () => {
-    expect(moverNaPlanilha(pequena, 'n-02|preto', 'direita')).toBeNull();
+    expect(moverNaPlanilha(pequena, 'n-04|sortidas', 'direita')).toBeNull();
     expect(moverNaPlanilha(pequena, 'n-03|azul', 'cima')).toBeNull();
     expect(moverNaPlanilha(pequena, 'n-04|preto', 'baixo')).toBeNull();
     expect(moverNaPlanilha(pequena, 'n-02|preto', 'esquerda')).toBeNull();
````

````diff
diff --git a/src/lib/pedido/mensagem.test.ts b/src/lib/pedido/mensagem.test.ts
index f2051b2..729bea1 100644
--- a/src/lib/pedido/mensagem.test.ts
+++ b/src/lib/pedido/mensagem.test.ts
@@ -49,6 +49,12 @@ describe('resumirPedido', () => {
     expect(resumo.linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 10 · Azul 5', 'Nº 04 (Ref. 1595): Azul 6']);
   });
 
+  it('as cores sortidas entram como mais uma cor da linha: "Preto 10 · Sortidas 20"', () => {
+    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
+    const [resumo] = resumirPedido(comItens(sortidas), produtos());
+    expect(resumo.linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 10 · Sortidas 20']);
+  });
+
   it('um eixo mostra "N un." por valor; sem eixos, "Quantidade"', () => {
     const [bainhaResumo, cintoResumo] = resumirPedido(comItens(bainha, cinto), produtos());
     expect(bainhaResumo.linhas.map(textoLinha)).toEqual(['10": 4 un.', '12" (Ref. 2312): 2 un.']);
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.test.tsx b/src/componentes/grade/PlanilhaGrade.test.tsx
index 8b990a9..e26a8b0 100644
--- a/src/componentes/grade/PlanilhaGrade.test.tsx
+++ b/src/componentes/grade/PlanilhaGrade.test.tsx
@@ -7,7 +7,7 @@ import type { Quantidades } from '@/lib/grade/quantidades';
 import { visaoDaGrade } from '@/lib/grade/visao';
 import { PlanilhaGrade } from './PlanilhaGrade';
 
-// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
+// Nº 02, 03 e 04 × Preto, Azul e as Sortidas; "Nº 02, Azul" é indisponível.
 const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);
 
 function Planilha({ inicial = {}, refDestacada = null, aoSelecionar = () => {} }: {
@@ -28,7 +28,7 @@ const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo
 describe('PlanilhaGrade', () => {
   it('tem cabeçalho com medida e total, e só os campos das células disponíveis', () => {
     render(<Planilha />);
-    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Total']);
+    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Sortidas', 'Total']);
     expect(screen.queryByRole('textbox', { name: 'Nº 02, Azul' })).toBeNull();
     expect(within(linhaDe('Nº 02')).getByText('indisponível')).toBeInTheDocument();
     expect(within(linhaDe('Nº 02')).getByText('1,5 × 33 cm')).toBeInTheDocument();
@@ -39,10 +39,13 @@ describe('PlanilhaGrade', () => {
     const campos = screen.getAllByRole('textbox');
     expect(campos.map((c) => c.getAttribute('aria-label'))).toEqual([
       'Nº 02, Preto',
+      'Nº 02, Sortidas',
       'Nº 03, Preto',
       'Nº 03, Azul',
+      'Nº 03, Sortidas',
       'Nº 04, Preto',
       'Nº 04, Azul',
+      'Nº 04, Sortidas',
     ]);
     expect(campos.every((c) => c.tabIndex === 0)).toBe(true);
   });
@@ -50,7 +53,9 @@ describe('PlanilhaGrade', () => {
   it('as setas e o Enter movem o foco e pulam as células indisponíveis', () => {
     render(<Planilha />);
     campo('Nº 02, Preto').focus();
-    teclar('ArrowRight'); // à direita só há a indisponível: fica
+    teclar('ArrowRight'); // pula a indisponível "Nº 02, Azul" e chega às Sortidas
+    expect(campo('Nº 02, Sortidas')).toHaveFocus();
+    teclar('ArrowLeft');
     expect(campo('Nº 02, Preto')).toHaveFocus();
     teclar('ArrowDown');
     expect(campo('Nº 03, Preto')).toHaveFocus();
@@ -82,7 +87,7 @@ describe('PlanilhaGrade', () => {
     render(<Planilha inicial={{ 'n-03|preto': 10, 'n-03|azul': 6, 'n-04|azul': 1 }} />);
     expect(within(linhaDe('Nº 03')).getAllByRole('cell').at(-1)).toHaveTextContent('16');
     const rodape = within(linhaDe('Total')).getAllByRole('cell').map((td) => td.textContent);
-    expect(rodape).toEqual(['', '10', '7', '17']);
+    expect(rodape).toEqual(['', '10', '7', '', '17']);
     fireEvent.change(campo('Nº 02, Preto'), { target: { value: '3' } });
     expect(within(linhaDe('Total')).getAllByRole('cell').at(-1)).toHaveTextContent('20');
   });
@@ -106,4 +111,13 @@ describe('PlanilhaGrade', () => {
     expect(linhaDe('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
     expect(linhaDe('Nº 02').querySelector('img')).toBeNull();
   });
+
+  it('a última coluna é a das Sortidas, com a amostra listrada das cores do produto, e soma no total da linha', () => {
+    render(<Planilha />);
+    const amostra = screen.getByRole('columnheader', { name: 'Sortidas' }).querySelector('[style]');
+    // O jsdom escreve as cores em rgb(): Preto (#1B1B1B) e Azul (#1447C4), meio a meio.
+    expect(amostra?.getAttribute('style')).toContain('linear-gradient(135deg, rgb(27, 27, 27) 0% 50%, rgb(20, 71, 196) 50% 100%)');
+    fireEvent.change(campo('Nº 03, Sortidas'), { target: { value: '20' } });
+    expect(within(linhaDe('Nº 03')).getAllByRole('cell').at(-1)).toHaveTextContent('20');
+  });
 });
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.test.tsx b/src/componentes/grade/SanfonaGrade.test.tsx
index e51b205..1a72bf1 100644
--- a/src/componentes/grade/SanfonaGrade.test.tsx
+++ b/src/componentes/grade/SanfonaGrade.test.tsx
@@ -7,7 +7,7 @@ import type { Quantidades } from '@/lib/grade/quantidades';
 import { visaoDaGrade } from '@/lib/grade/visao';
 import { SanfonaGrade } from './SanfonaGrade';
 
-// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
+// Nº 02, 03 e 04 × Preto, Azul e as Sortidas; "Nº 02, Azul" é indisponível.
 const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);
 
 function Sanfona({ inicial = {}, refDestacada = null }: { inicial?: Quantidades; refDestacada?: string | null }) {
@@ -86,4 +86,13 @@ describe('SanfonaGrade', () => {
     expect(linha('Nº 03').querySelector('img')).toHaveAttribute('src', '/img/coleira-teste-11111111-400.webp');
     expect(linha('Nº 02').querySelector('img')).toBeNull();
   });
+
+  it('a última faixa é a das Sortidas, com a amostra listrada das cores', () => {
+    render(<Sanfona />);
+    const faixas = screen.getAllByRole('button', { expanded: false }).concat(screen.getAllByRole('button', { expanded: true }));
+    expect(faixas.map((b) => b.getAttribute('aria-label')).sort()).toEqual(['Azul, sem itens', 'Preto, sem itens', 'Sortidas, sem itens']);
+    const sortidas = screen.getByRole('button', { name: 'Sortidas, sem itens' });
+    expect(sortidas.closest('li')).toBe(screen.getByRole('list', { name: 'Cor' }).lastElementChild);
+    expect(sortidas.querySelector('[style]')?.getAttribute('style')).toContain('linear-gradient');
+  });
 });
````

````diff
diff --git a/src/componentes/grade/GradePedido.test.tsx b/src/componentes/grade/GradePedido.test.tsx
index d532aab..13c5142 100644
--- a/src/componentes/grade/GradePedido.test.tsx
+++ b/src/componentes/grade/GradePedido.test.tsx
@@ -89,13 +89,14 @@ describe('GradePedido', () => {
     expect(noPedido()).toEqual([]);
   });
 
-  it('"Preencher linha" copia a célula selecionada para a linha; só existe na planilha', () => {
+  it('"Preencher linha" copia a célula selecionada para as cores da linha (as Sortidas ficam); só existe na planilha', () => {
     render(<GradePedido visao={coleira} refDestacada={null} />);
     expect(botao('Preencher linha')).toBeDisabled();
     fireEvent.focus(campo('Nº 03, Preto'));
     digitar('Nº 03, Preto', '5');
     fireEvent.click(botao('Preencher linha'));
     expect(campo('Nº 03, Azul')).toHaveValue('5');
+    expect(campo('Nº 03, Sortidas')).toHaveValue('');
     expect(botao('Adicionar ao pedido (10 un.)')).toBeEnabled();
     act(() => definirLarguraDaJanela(600));
     expect(screen.queryByRole('button', { name: 'Preencher linha' })).toBeNull();
````

E o `catalogo.json` da cópia fixa: a coleira de polipropileno passa de 104 para 117 células.

````diff
diff --git a/e2e/seo.spec.ts b/e2e/seo.spec.ts
index 9cc64b4..4bdad3e 100644
--- a/e2e/seo.spec.ts
+++ b/e2e/seo.spec.ts
@@ -62,7 +62,8 @@ test.describe('SEO e índices', () => {
     const catalogo = await (await request.get('/catalogo.json')).json();
     expect(catalogo.produtos).toHaveLength(16);
     const coleira = catalogo.produtos.find((p: { id: string }) => p.id === 'coleira-dupla-de-polipropileno');
-    expect(coleira.celulas).toHaveLength(104);
+    // 13 tamanhos × (8 cores + as Sortidas).
+    expect(coleira.celulas).toHaveLength(117);
     expect(catalogo.pdfs.map((p: { arquivo: string }) => p.arquivo)).toEqual([
       'catalogo-completo.pdf',
       'linha-profissional.pdf',
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/grade/sortidas.test.ts src/lib/grade/visao.test.ts src/lib/conteudo/indice.test.ts src/lib/grade/resumo.test.ts src/lib/grade/quantidades.test.ts src/lib/grade/navegacao.test.ts src/lib/pedido/mensagem.test.ts src/componentes/grade/PlanilhaGrade.test.tsx src/componentes/grade/SanfonaGrade.test.tsx src/componentes/grade/GradePedido.test.tsx
```

Esperado: `Test Files  10 failed (10)` e `Tests  14 failed | 63 passed (77)`: `Cannot find module './sortidas'` e as grades ainda sem a coluna, a faixa e as células das Sortidas (o teste do "Preencher linha" procura a célula "Nº 03, Sortidas").

- [ ] **Passo 3: implemente**

Crie `src/lib/grade/sortidas.ts`:

````ts
import type { Eixo, Grade } from '../conteudo/esquemas';
import { chaveCelula } from './celulas';

/**
 * "Sortidas" (spec da 7b, §3.2): o valor que o catálogo põe sozinho no fim de todo eixo de cor com duas cores ou mais. Não é
 * gravado no conteúdo, e o id fica reservado: nenhuma cor da paleta pode se chamar assim.
 */
export const ID_SORTIDAS = 'sortidas';
export const ROTULO_SORTIDAS = 'Sortidas';

/** Com uma cor só, não há o que sortir. */
export function temSortidas(eixo: Eixo | null): boolean {
  return eixo?.tipo === 'cor' && eixo.valores.length >= 2;
}

/**
 * A grade como o lojista a preenche: "Sortidas" no fim do eixo de cor. Com dois eixos, a célula das Sortidas de um tamanho
 * (ou de uma coluna, quando a cor é o eixo principal) fica indisponível se nenhuma cor dele estiver disponível.
 */
export function gradeComSortidas(grade: Grade): Grade {
  const { principal, secundario, indisponiveis } = grade;
  const fora = new Set(indisponiveis);
  if (principal && secundario && temSortidas(secundario)) {
    const semCor = principal.valores.filter((p) => secundario.valores.every((s) => fora.has(chaveCelula(p.id, s.id))));
    return {
      principal,
      secundario: { ...secundario, valores: [...secundario.valores, { id: ID_SORTIDAS }] },
      indisponiveis: [...indisponiveis, ...semCor.map((p) => chaveCelula(p.id, ID_SORTIDAS))],
    };
  }
  if (principal && temSortidas(principal)) {
    const semCor = (secundario?.valores ?? []).filter((s) => principal.valores.every((p) => fora.has(chaveCelula(p.id, s.id))));
    return {
      principal: { ...principal, valores: [...principal.valores, { id: ID_SORTIDAS }] },
      secundario,
      indisponiveis: [...indisponiveis, ...semCor.map((s) => chaveCelula(ID_SORTIDAS, s.id))],
    };
  }
  return grade;
}

const porcento = (n: number) => `${Math.round(n * 100) / 100}%`;

/** A amostra listrada das Sortidas: faixas diagonais do mesmo tamanho com as cores do produto (um `background-image`). */
export function listrasDeCores(hexes: readonly string[]): string {
  const passo = 100 / hexes.length;
  const faixas = hexes.map((hex, i) => `${hex} ${porcento(i * passo)} ${porcento((i + 1) * passo)}`);
  return `linear-gradient(135deg, ${faixas.join(', ')})`;
}
````

````diff
diff --git a/src/lib/grade/resumo.ts b/src/lib/grade/resumo.ts
index 53ca853..bab6d43 100644
--- a/src/lib/grade/resumo.ts
+++ b/src/lib/grade/resumo.ts
@@ -1,7 +1,8 @@
 import type { Cor, Eixo, Grade, Produto, ValorEixo } from '../conteudo/esquemas';
+import { ID_SORTIDAS, ROTULO_SORTIDAS } from './sortidas';
 
 export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string {
-  if (eixo.tipo === 'cor') return cores.find((c) => c.id === valor.id)?.nome ?? valor.id;
+  if (eixo.tipo === 'cor') return valor.id === ID_SORTIDAS ? ROTULO_SORTIDAS : (cores.find((c) => c.id === valor.id)?.nome ?? valor.id);
   return valor.rotulo ?? valor.id;
 }
 
````

````diff
diff --git a/src/lib/grade/visao.ts b/src/lib/grade/visao.ts
index 1124db5..0f18ad5 100644
--- a/src/lib/grade/visao.ts
+++ b/src/lib/grade/visao.ts
@@ -1,6 +1,7 @@
 import type { Cor, Eixo, Foto, Grade, Produto } from '../conteudo/esquemas';
 import { chavesValidas } from './celulas';
 import { rotuloValor } from './resumo';
+import { gradeComSortidas } from './sortidas';
 
 export type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos';
 /** `foto`: a foto ligada a esse valor do eixo principal (a primeira, se houver mais de uma), para a miniatura da grade. */
@@ -39,14 +40,15 @@ function eixoVisao(eixo: Eixo | null, cores: readonly Cor[], fotos: readonly Fot
   };
 }
 
-/** Grade de pedido (spec §8.5): forma, eixos com rótulos e as células que o lojista pode preencher. */
+/** Grade de pedido (spec §8.5): forma, eixos com rótulos (e as Sortidas no eixo de cor) e as células que o lojista pode preencher. */
 export function visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrade {
+  const grade = gradeComSortidas(produto.grade);
   return {
     produtoId: produto.id,
     nome: produto.nome,
-    forma: formaDaGrade(produto.grade),
-    principal: eixoVisao(produto.grade.principal, cores, produto.fotos),
-    secundario: eixoVisao(produto.grade.secundario, cores),
-    celulas: chavesValidas(produto.grade),
+    forma: formaDaGrade(grade),
+    principal: eixoVisao(grade.principal, cores, produto.fotos),
+    secundario: eixoVisao(grade.secundario, cores),
+    celulas: chavesValidas(grade),
   };
 }
````

````diff
diff --git a/src/lib/conteudo/indice.ts b/src/lib/conteudo/indice.ts
index 0fb4af8..5c35a67 100644
--- a/src/lib/conteudo/indice.ts
+++ b/src/lib/conteudo/indice.ts
@@ -1,5 +1,6 @@
 import { chavesValidas } from '../grade/celulas';
 import { faixaReferencias, rotuloValor } from '../grade/resumo';
+import { gradeComSortidas } from '../grade/sortidas';
 import { obterCategoria, obterLinha, produtosAtivos } from './consultas';
 import type { Conteudo, Cor, Eixo, Produto } from './esquemas';
 
@@ -38,6 +39,8 @@ function eixoIndice(eixo: Eixo | null, cores: readonly Cor[]): EixoIndice | null
 
 function produtoIndice(c: Conteudo, p: Produto): ProdutoIndice {
   const capa = p.fotos[0];
+  // As Sortidas valem no pedido: a reconciliação e a mensagem do WhatsApp leem os eixos e as células daqui.
+  const grade = gradeComSortidas(p.grade);
   return {
     id: p.id,
     nome: p.nome,
@@ -47,9 +50,9 @@ function produtoIndice(c: Conteudo, p: Produto): ProdutoIndice {
     faixaRef: faixaReferencias(p),
     foto: { arquivo: capa.arquivo, alt: capa.alt },
     ficha: p.ficha.map((item) => item.valor),
-    principal: eixoIndice(p.grade.principal, c.cores),
-    secundario: eixoIndice(p.grade.secundario, c.cores),
-    celulas: chavesValidas(p.grade),
+    principal: eixoIndice(grade.principal, c.cores),
+    secundario: eixoIndice(grade.secundario, c.cores),
+    celulas: chavesValidas(grade),
   };
 }
 
````

````diff
diff --git a/src/lib/grade/quantidades.ts b/src/lib/grade/quantidades.ts
index 3b93ef6..30f8ac3 100644
--- a/src/lib/grade/quantidades.ts
+++ b/src/lib/grade/quantidades.ts
@@ -1,4 +1,5 @@
 import { CHAVE_SEM_EIXOS, chaveCelula } from './celulas';
+import { ID_SORTIDAS } from './sortidas';
 import type { VisaoGrade } from './visao';
 
 /** Quantidade por chave de célula; só entram células com quantidade maior que 0. */
@@ -40,11 +41,15 @@ export function totalDaColuna(visao: VisaoGrade, q: Quantidades, secundarioId: s
   return (visao.principal?.valores ?? []).reduce((soma, p) => soma + (q[chaveCelula(p.id, secundarioId)] ?? 0), 0);
 }
 
-/** "Preencher linha" (spec §8.5): a mesma quantidade em todas as células disponíveis da linha. */
+/**
+ * "Preencher linha" (spec §8.5): a mesma quantidade em todas as células disponíveis da linha. As Sortidas ficam de fora: elas
+ * são a alternativa às cores, não mais uma cor (spec da 7b, §3.2).
+ */
 export function preencherLinha(visao: VisaoGrade, q: Quantidades, principalId: string, n: number): Quantidades {
   const validas = new Set(visao.celulas);
   let proximas = q;
   for (const s of visao.secundario?.valores ?? []) {
+    if (s.id === ID_SORTIDAS) continue;
     const chave = chaveCelula(principalId, s.id);
     if (validas.has(chave)) proximas = definirQuantidade(proximas, chave, n);
   }
````

````diff
diff --git a/src/lib/pdf/produto.ts b/src/lib/pdf/produto.ts
index e907f65..ebb21e2 100644
--- a/src/lib/pdf/produto.ts
+++ b/src/lib/pdf/produto.ts
@@ -3,6 +3,7 @@ import type { Conteudo, Eixo, ItemFicha, Produto } from '../conteudo/esquemas';
 import { chaveCelula } from '../grade/celulas';
 import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
 import { faixaReferencias } from '../grade/resumo';
+import { ID_SORTIDAS } from '../grade/sortidas';
 import { visaoDaGrade, type EixoVisao } from '../grade/visao';
 import { LIMITE_FICHA_MEIA_PAGINA, usaPaginaInteira } from './paginacao';
 
@@ -45,8 +46,11 @@ function emBlocos<T>(itens: T[], porBloco: number): T[][] {
   return blocos;
 }
 
+/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor. */
 function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
-  return eixo ? { nome: eixo.nome, tipo: eixo.tipo, valores: eixo.valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })) } : null;
+  if (!eixo) return null;
+  const valores = eixo.valores.filter((v) => v.id !== ID_SORTIDAS);
+  return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })) };
 }
 
 function tabelaDeMedidas(produto: Produto, c: Conteudo, paginaInteira: boolean): TabelaMedidasPdf | null {
````

Crie `src/componentes/grade/Amostra.tsx`:

````tsx
import { ID_SORTIDAS, listrasDeCores } from '@/lib/grade/sortidas';
import type { EixoVisao, ValorVisao } from '@/lib/grade/visao';

type Props = { valor: ValorVisao; eixo: EixoVisao; className: string };

/** A amostra de um valor de cor na grade de pedido; a das Sortidas é listrada com as cores do produto (spec da 7b, §3.2). */
export function Amostra({ valor, eixo, className }: Props) {
  if (valor.id === ID_SORTIDAS) {
    const hexes = eixo.valores.flatMap((v) => (v.hex ? [v.hex] : []));
    return <span aria-hidden="true" className={`${className} ring-1 ring-black/15`} style={{ backgroundImage: listrasDeCores(hexes) }} />;
  }
  if (!valor.hex) return null;
  return <span aria-hidden="true" className={`${className} ring-1 ring-black/15`} style={{ backgroundColor: valor.hex }} />;
}
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.tsx b/src/componentes/grade/PlanilhaGrade.tsx
index 980f552..3c5d030 100644
--- a/src/componentes/grade/PlanilhaGrade.tsx
+++ b/src/componentes/grade/PlanilhaGrade.tsx
@@ -5,6 +5,7 @@ import { chaveCelula } from '@/lib/grade/celulas';
 import { moverNaPlanilha, type Direcao } from '@/lib/grade/navegacao';
 import { definirQuantidade, lerQuantidade, totalDaColuna, totalDaLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
+import { Amostra } from './Amostra';
 import { Miniatura } from './Miniatura';
 import { selecionarAoFocar } from './selecionar';
 
@@ -74,7 +75,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
             {secundario.valores.map((s) => (
               <th key={s.id} scope="col" className="px-1 py-2 font-normal">
                 <span className="flex flex-col items-center gap-1">
-                  {s.hex && <span aria-hidden="true" className="size-3.5 ring-1 ring-black/15" style={{ backgroundColor: s.hex }} />}
+                  <Amostra valor={s} eixo={secundario} className="size-3.5" />
                   {s.rotulo}
                 </span>
               </th>
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.tsx b/src/componentes/grade/SanfonaGrade.tsx
index c50e4ed..daf78f0 100644
--- a/src/componentes/grade/SanfonaGrade.tsx
+++ b/src/componentes/grade/SanfonaGrade.tsx
@@ -4,6 +4,7 @@ import { useId, useState } from 'react';
 import { chaveCelula } from '@/lib/grade/celulas';
 import { definirQuantidade, totalDaColuna, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
+import { Amostra } from './Amostra';
 import { ControleQuantidade } from './ControleQuantidade';
 import { Miniatura } from './Miniatura';
 
@@ -43,7 +44,7 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
                 onClick={() => setEscolhida(estaAberta ? null : s.id)}
                 className="flex min-h-12 w-full items-center gap-3 px-3 text-left"
               >
-                {s.hex && <span aria-hidden="true" className="size-4 shrink-0 ring-1 ring-black/15" style={{ backgroundColor: s.hex }} />}
+                <Amostra valor={s} eixo={secundario} className="size-4 shrink-0" />
                 <span className="min-w-0 flex-1 text-sm font-bold uppercase text-marinho [font-stretch:80%]">{s.rotulo}</span>
                 <span className={`font-mono text-xs uppercase ${total > 0 ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
                   {total > 0 ? `${total} un.` : '—'}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/grade/sortidas.test.ts src/lib/grade/visao.test.ts src/lib/conteudo/indice.test.ts src/lib/grade/resumo.test.ts src/lib/grade/quantidades.test.ts src/lib/grade/navegacao.test.ts src/lib/pedido/mensagem.test.ts src/componentes/grade/PlanilhaGrade.test.tsx src/componentes/grade/SanfonaGrade.test.tsx src/componentes/grade/GradePedido.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  10 passed (10)` e `Tests  82 passed (82)`; `tsc` sem saída; suíte com `Test Files  145 passed (145)` e `Tests  1338 passed (1338)`. O jsdom escreve as cores da amostra em `rgb()`, por isso o teste da planilha compara `rgb(27, 27, 27)` e `rgb(20, 71, 196)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib src/componentes/grade e2e/seo.spec.ts
git commit -m "feat: todo eixo de cor com duas cores ou mais ganha \"Sortidas\" no fim (planilha, sanfona, pedido e WhatsApp), com amostra listrada; Preencher linha não mexe nas sortidas"
```

---

### Task 7: "ou sortidas" nas listas de cores, e o nome reservado

O cartão, a pré-visualização do painel e o PDF terminam a lista de cores com "ou sortidas" (no PDF: "Preto · Amarelo · … · Verde · ou sortidas"). O id `sortidas` fica reservado: uma cor com esse id em `cores.json` é erro, e a tela de Cores recusa o nome "Sortidas" (em qualquer caixa, com acento ou espaços).

**Arquivos:**
- Modificar: `src/lib/grade/resumo.ts`, `src/componentes/vitrine/AmostrasCor.tsx`, `src/componentes/vitrine/CartaoProduto.tsx`, `src/componentes/painel/PreVisualizacao.tsx`, `src/lib/pdf/produto.ts`, `scripts/pdf/produtos.tsx`, `src/lib/conteudo/validar.ts`, `src/lib/painel/globais.ts`, `src/componentes/painel/TelaDeCores.tsx`
- Testes que mudam: `src/lib/grade/resumo.test.ts`, `src/componentes/vitrine/AmostrasCor.test.tsx`, `src/componentes/vitrine/CartaoProduto.test.tsx`, `src/componentes/painel/PreVisualizacao.test.tsx`, `src/lib/pdf/produto.test.ts`, `scripts/pdf/gerar.test.ts`, `src/lib/conteudo/validar.test.ts`, `src/lib/painel/globais.test.ts`, `src/componentes/painel/TelaDeCores.test.tsx`

**Interfaces:**
- Consome: `temSortidas`, `ID_SORTIDAS` (Task 6); `slugify`.
- Produz: `ResumoGrade.sortidas: boolean`; `<AmostrasCor cores tamanho? sortidas? />` (com `sortidas`, o nome acessível termina com " ou sortidas" e o texto aparece ao lado); `EixoPdf.sortidas: boolean`; `nomeDeCorReservado(nome: string): boolean` em `src/lib/painel/globais.ts`; o erro `O id "sortidas" é reservado: o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais` (caminho `cores.json`).

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/grade/resumo.test.ts b/src/lib/grade/resumo.test.ts
index cfc3a79..bcc074d 100644
--- a/src/lib/grade/resumo.test.ts
+++ b/src/lib/grade/resumo.test.ts
@@ -68,6 +68,7 @@ describe('resumoGrade', () => {
       principal: 'Nº 02 · Nº 03 · Nº 04',
       cores,
       secundarioTexto: null,
+      sortidas: true,
     });
   });
 
@@ -112,15 +113,18 @@ describe('resumoGrade', () => {
       principal: 'Direita',
       cores: [],
       secundarioTexto: 'Tradicional · Matão',
+      sortidas: false,
     });
   });
 
-  it('mostra só amostras quando o eixo principal é de cor', () => {
+  it('mostra só amostras quando o eixo principal é de cor; com uma cor só, não há sortidas', () => {
     const grade: Grade = {
       principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] },
       secundario: null,
       indisponiveis: [],
     };
-    expect(resumoGrade(grade, cores)).toEqual({ nomePrincipal: 'Cor', principal: null, cores: [cores[0]], secundarioTexto: null });
+    expect(resumoGrade(grade, cores)).toEqual({ nomePrincipal: 'Cor', principal: null, cores: [cores[0]], secundarioTexto: null, sortidas: false });
+    const duas: Grade = { ...grade, principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] } };
+    expect(resumoGrade(duas, cores)).toMatchObject({ cores, sortidas: true });
   });
 });
````

````diff
diff --git a/src/componentes/vitrine/AmostrasCor.test.tsx b/src/componentes/vitrine/AmostrasCor.test.tsx
index e169f7a..03745b5 100644
--- a/src/componentes/vitrine/AmostrasCor.test.tsx
+++ b/src/componentes/vitrine/AmostrasCor.test.tsx
@@ -20,4 +20,11 @@ describe('AmostrasCor', () => {
     expect(itens[1]).toHaveAttribute('title', 'Azul');
     expect(itens[1]).toHaveStyle({ backgroundColor: '#1447C4' });
   });
+
+  it('com sortidas, a lista de cores termina com "ou sortidas"', () => {
+    render(<AmostrasCor cores={[{ id: 'preto', nome: 'Preto', hex: '#1B1B1B' }, { id: 'azul', nome: 'Azul', hex: '#1447C4' }]} sortidas />);
+    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul ou sortidas' })).toBeInTheDocument();
+    expect(screen.getAllByRole('listitem')).toHaveLength(2);
+    expect(screen.getByText('ou sortidas')).toBeInTheDocument();
+  });
 });
````

````diff
diff --git a/src/componentes/vitrine/CartaoProduto.test.tsx b/src/componentes/vitrine/CartaoProduto.test.tsx
index c4ff5c5..1c1166c 100644
--- a/src/componentes/vitrine/CartaoProduto.test.tsx
+++ b/src/componentes/vitrine/CartaoProduto.test.tsx
@@ -37,7 +37,7 @@ describe('CartaoProduto', () => {
     expect(screen.getByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
     expect(screen.getByText('Tamanho')).toBeInTheDocument();
     expect(screen.getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
-    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul' })).toBeInTheDocument();
+    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul ou sortidas' })).toBeInTheDocument();
     expect(screen.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute('href', '/p/coleira-teste#grade');
   });
 
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.test.tsx b/src/componentes/painel/PreVisualizacao.test.tsx
index 9c442ce..1260711 100644
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -36,7 +36,7 @@ describe('PreVisualizacao — o cartão (spec §8.3)', () => {
     expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
     expect(within(cartao).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
     expect(within(cartao).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
-    expect(within(cartao).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
+    expect(within(cartao).getByLabelText('Cores: Preto, Azul ou sortidas')).toBeInTheDocument();
     expect(within(cartao).getByText('+ Montar grade')).toBeInTheDocument();
     expect(within(cartao).queryByRole('link')).toBeNull();
   });
@@ -93,7 +93,7 @@ describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
     expect(within(medidas).getByText('1,5 × 33 cm')).toBeInTheDocument();
     const grade = within(pagina).getByRole('region', { name: 'Resumo da grade' });
     expect(within(grade).getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
-    expect(within(grade).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
+    expect(within(grade).getByLabelText('Cores: Preto, Azul ou sortidas')).toBeInTheDocument();
   });
 
   it('os pontos de anatomia aparecem sobre a foto, com a legenda', async () => {
````

````diff
diff --git a/src/lib/pdf/produto.test.ts b/src/lib/pdf/produto.test.ts
index 12a7afa..4fa99f2 100644
--- a/src/lib/pdf/produto.test.ts
+++ b/src/lib/pdf/produto.test.ts
@@ -68,6 +68,7 @@ describe('produtoPdf', () => {
         { rotulo: 'Preto', hex: '#1B1B1B' },
         { rotulo: 'Azul', hex: '#1447C4' },
       ],
+      sortidas: true,
     });
     expect(coleira.grade.indisponiveis).toBe('Não disponível: Nº 02 Azul');
   });
@@ -93,6 +94,7 @@ describe('produtoPdf', () => {
         { rotulo: '10"', hex: null },
         { rotulo: '12"', hex: null },
       ],
+      sortidas: false,
     });
   });
 
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index 65c6a15..f58e013 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -91,7 +91,7 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
     expect(cinto).toContain(`${RODAPE} 03`);
     expect(bainha).toMatch(/^LINHA PROFISSIONAL BAINHAS PARA FACÃO REF\. 23 BAINHA TESTE/);
     expect(coleira).toContain('REFS. 1593 · 1594 · 1595 COLEIRA TESTE');
-    expect(coleira).toContain('COR Preto · Azul');
+    expect(coleira).toContain('COR Preto · Azul · ou sortidas TAMANHO REF. MEDIDA');
     expect(coleira).toContain('TAMANHO REF. MEDIDA Nº 02 1593 1,5 × 33 cm Nº 03 1594 1,5 × 36 cm Nº 04 1595 2 × 40 cm');
     expect(coleira).toContain('Não disponível: Nº 02 Azul');
     expect(contracapa).toContain('COMO FAZER SEU PEDIDO');
````

````diff
diff --git a/src/lib/conteudo/validar.test.ts b/src/lib/conteudo/validar.test.ts
index 6ae60c2..a587c05 100644
--- a/src/lib/conteudo/validar.test.ts
+++ b/src/lib/conteudo/validar.test.ts
@@ -45,6 +45,14 @@ describe('validarConteudo', () => {
     expect(erros(c).map((p) => p.mensagem)).toEqual(['Foto 1 ligada a uma variante que não existe: couro']);
   });
 
+  it('acusa uma cor da paleta com o id reservado das Sortidas', () => {
+    const c = conteudoExemplo();
+    c.cores.push({ id: 'sortidas', nome: 'Sortidas', hex: '#000000' });
+    expect(erros(c).map((p) => [p.caminho, p.mensagem])).toEqual([
+      ['cores.json', 'O id "sortidas" é reservado: o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais'],
+    ]);
+  });
+
   it('acusa ids de produto repetidos', () => {
     const c = conteudoExemplo();
     c.produtos.push({ ...c.produtos[0] });
````

````diff
diff --git a/src/lib/painel/globais.test.ts b/src/lib/painel/globais.test.ts
index 4d0cd33..3a5097f 100644
--- a/src/lib/painel/globais.test.ts
+++ b/src/lib/painel/globais.test.ts
@@ -1,7 +1,7 @@
 import { describe, expect, it } from 'vitest';
 import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
 import type { Conteudo, Cor } from '../conteudo/esquemas';
-import { candidatosAoDestaque, editarGlobal, errosDaConfig, normalizarHex, novaCor, usosDaCor } from './globais';
+import { candidatosAoDestaque, editarGlobal, errosDaConfig, nomeDeCorReservado, normalizarHex, novaCor, usosDaCor } from './globais';
 import { rascunhoVazio } from './rascunho';
 import { baseDeConteudo } from './teste-painel';
 
@@ -28,6 +28,15 @@ describe('novaCor', () => {
   });
 });
 
+describe('nomeDeCorReservado', () => {
+  it('"Sortidas", em qualquer caixa, com acento ou espaços, é reservado; "Sortida" não', () => {
+    expect(nomeDeCorReservado('Sortidas')).toBe(true);
+    expect(nomeDeCorReservado(' SÓRTIDAS ')).toBe(true);
+    expect(nomeDeCorReservado('Sortida')).toBe(false);
+    expect(nomeDeCorReservado('Azul')).toBe(false);
+  });
+});
+
 describe('usosDaCor', () => {
   it('lista os produtos que têm a cor num eixo de cor, inativos também', () => {
     const c: Conteudo = conteudoExemplo();
````

````diff
diff --git a/src/componentes/painel/TelaDeCores.test.tsx b/src/componentes/painel/TelaDeCores.test.tsx
index 9e04336..8497d1a 100644
--- a/src/componentes/painel/TelaDeCores.test.tsx
+++ b/src/componentes/painel/TelaDeCores.test.tsx
@@ -95,6 +95,16 @@ describe('TelaDeCores (spec §9.2)', () => {
       expect(screen.getByLabelText('Código da nova cor')).toHaveValue('');
     });
 
+    it('"Sortidas" não pode ser o nome de uma cor nova: o catálogo já oferece as sortidas sozinho', async () => {
+      const { cores } = await abrir();
+      fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: ' sortidas ' } });
+      fireEvent.change(screen.getByLabelText('Código da nova cor'), { target: { value: '#123456' } });
+      expect(screen.getByRole('button', { name: 'Adicionar cor' })).toBeDisabled();
+      expect(screen.getByLabelText('Nome da nova cor')).toHaveAttribute('aria-invalid', 'true');
+      expect(screen.getByText('As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.')).toBeInTheDocument();
+      expect(cores().some((c) => c.id === 'sortidas')).toBe(false);
+    });
+
     it('um nome que já existe ganha id com sufixo', async () => {
       const { cores } = await abrir();
       fireEvent.change(screen.getByLabelText('Nome da nova cor'), { target: { value: 'Preto' } });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/grade/resumo.test.ts src/componentes/vitrine/AmostrasCor.test.tsx src/componentes/vitrine/CartaoProduto.test.tsx src/componentes/painel/PreVisualizacao.test.tsx src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts src/lib/conteudo/validar.test.ts src/lib/painel/globais.test.ts src/componentes/painel/TelaDeCores.test.tsx
```

Esperado: `Test Files  9 failed (9)` e `Tests  13 failed | 80 passed (93)`: o resumo e o eixo do PDF ainda sem `sortidas`, nenhum "ou sortidas" (`Unable to find … "Cores: Preto, Azul ou sortidas"`), a cor reservada sem erro, `nomeDeCorReservado is not a function` e o "Adicionar cor" ainda habilitado com o nome "sortidas".

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/grade/resumo.ts b/src/lib/grade/resumo.ts
index bab6d43..9ac6ebb 100644
--- a/src/lib/grade/resumo.ts
+++ b/src/lib/grade/resumo.ts
@@ -1,5 +1,5 @@
 import type { Cor, Eixo, Grade, Produto, ValorEixo } from '../conteudo/esquemas';
-import { ID_SORTIDAS, ROTULO_SORTIDAS } from './sortidas';
+import { ID_SORTIDAS, ROTULO_SORTIDAS, temSortidas } from './sortidas';
 
 export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string {
   if (eixo.tipo === 'cor') return valor.id === ID_SORTIDAS ? ROTULO_SORTIDAS : (cores.find((c) => c.id === valor.id)?.nome ?? valor.id);
@@ -27,6 +27,8 @@ export type ResumoGrade = {
   principal: string | null;
   cores: Cor[];
   secundarioTexto: string | null;
+  /** O eixo de cor tem as Sortidas (duas cores ou mais): a lista de cores termina com "ou sortidas". */
+  sortidas: boolean;
 };
 
 function coresDoEixo(eixo: Eixo, cores: readonly Cor[]): Cor[] {
@@ -34,8 +36,8 @@ function coresDoEixo(eixo: Eixo, cores: readonly Cor[]): Cor[] {
 }
 
 export function resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade {
-  const resumo: ResumoGrade = { nomePrincipal: null, principal: null, cores: [], secundarioTexto: null };
   const { principal, secundario } = grade;
+  const resumo: ResumoGrade = { nomePrincipal: null, principal: null, cores: [], secundarioTexto: null, sortidas: temSortidas(principal) || temSortidas(secundario) };
   if (principal) {
     resumo.nomePrincipal = principal.nome;
     if (principal.tipo === 'cor') {
````

````diff
diff --git a/src/componentes/vitrine/AmostrasCor.tsx b/src/componentes/vitrine/AmostrasCor.tsx
index a37b6a6..8c5f193 100644
--- a/src/componentes/vitrine/AmostrasCor.tsx
+++ b/src/componentes/vitrine/AmostrasCor.tsx
@@ -1,14 +1,19 @@
 import type { Cor } from '@/lib/conteudo/esquemas';
 
-type Props = { cores: Cor[]; tamanho?: 'pequeno' | 'medio' };
+type Props = { cores: Cor[]; tamanho?: 'pequeno' | 'medio'; sortidas?: boolean };
 
-export function AmostrasCor({ cores, tamanho = 'pequeno' }: Props) {
+/** As amostras das cores do produto. Com as Sortidas (spec da 7b, §3.2), a lista termina com "ou sortidas". */
+export function AmostrasCor({ cores, tamanho = 'pequeno', sortidas = false }: Props) {
   const medida = tamanho === 'medio' ? 'size-5' : 'size-3.5';
+  const nomes = cores.map((c) => c.nome).join(', ');
   return (
-    <ul className="flex flex-wrap gap-1" aria-label={`Cores: ${cores.map((c) => c.nome).join(', ')}`}>
-      {cores.map((cor) => (
-        <li key={cor.id} title={cor.nome} className={`${medida} ring-1 ring-black/15`} style={{ backgroundColor: cor.hex }} />
-      ))}
-    </ul>
+    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
+      <ul className="flex flex-wrap gap-1" aria-label={`Cores: ${nomes}${sortidas ? ' ou sortidas' : ''}`}>
+        {cores.map((cor) => (
+          <li key={cor.id} title={cor.nome} className={`${medida} ring-1 ring-black/15`} style={{ backgroundColor: cor.hex }} />
+        ))}
+      </ul>
+      {sortidas && <span aria-hidden="true">ou sortidas</span>}
+    </span>
   );
 }
````

````diff
diff --git a/src/componentes/vitrine/CartaoProduto.tsx b/src/componentes/vitrine/CartaoProduto.tsx
index 1a9d1b6..81b97da 100644
--- a/src/componentes/vitrine/CartaoProduto.tsx
+++ b/src/componentes/vitrine/CartaoProduto.tsx
@@ -37,7 +37,7 @@ export function informacoesDoCartao(produto: Produto, cores: Cor[]): Informacao[
   const lista: Informacao[] = [];
   if (resumo.principal) lista.push({ rotulo: resumo.nomePrincipal ?? '', valor: resumo.principal });
   if (resumo.secundarioTexto) lista.push({ rotulo: produto.grade.secundario?.nome ?? '', valor: resumo.secundarioTexto });
-  if (resumo.cores.length > 0) lista.push({ rotulo: 'Cores', valor: <AmostrasCor cores={resumo.cores} /> });
+  if (resumo.cores.length > 0) lista.push({ rotulo: 'Cores', valor: <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} /> });
   return lista;
 }
 
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.tsx b/src/componentes/painel/PreVisualizacao.tsx
index 9b8dea3..eacb6e9 100644
--- a/src/componentes/painel/PreVisualizacao.tsx
+++ b/src/componentes/painel/PreVisualizacao.tsx
@@ -150,12 +150,12 @@ function Pagina({ produto, conteudo }: Props) {
               <dl className="mt-3 grid gap-1">
                 <div className="flex gap-3">
                   <dt className="uppercase text-cinza">{resumo.nomePrincipal}</dt>
-                  <dd>{resumo.principal ?? <AmostrasCor cores={resumo.cores} />}</dd>
+                  <dd>{resumo.principal ?? <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} />}</dd>
                 </div>
                 {produto.grade.secundario && (
                   <div className="flex gap-3">
                     <dt className="uppercase text-cinza">{produto.grade.secundario.nome}</dt>
-                    <dd>{resumo.secundarioTexto ?? <AmostrasCor cores={resumo.cores} />}</dd>
+                    <dd>{resumo.secundarioTexto ?? <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} />}</dd>
                   </div>
                 )}
               </dl>
````

````diff
diff --git a/src/lib/pdf/produto.ts b/src/lib/pdf/produto.ts
index ebb21e2..dcc3bc4 100644
--- a/src/lib/pdf/produto.ts
+++ b/src/lib/pdf/produto.ts
@@ -16,7 +16,8 @@ export const LIMITE_NOTA_INDISPONIVEIS = { meia: 76, inteira: 180 } as const;
 export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';
 
 export type AmostraPdf = { rotulo: string; hex: string | null };
-export type EixoPdf = { nome: string; tipo: Eixo['tipo']; valores: AmostraPdf[] };
+/** `sortidas`: o eixo de cor tem as Sortidas, e a lista de cores termina com "ou sortidas" (spec da 7b, §3.2). */
+export type EixoPdf = { nome: string; tipo: Eixo['tipo']; valores: AmostraPdf[]; sortidas: boolean };
 export type TabelaMedidasPdf = { nomeEixo: string; temRef: boolean; temMedida: boolean; blocos: LinhaMedida[][]; restantes: number };
 
 export type GradePdf = {
@@ -46,11 +47,11 @@ function emBlocos<T>(itens: T[], porBloco: number): T[][] {
   return blocos;
 }
 
-/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor. */
+/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor: viram o "ou sortidas" no fim. */
 function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
   if (!eixo) return null;
   const valores = eixo.valores.filter((v) => v.id !== ID_SORTIDAS);
-  return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })) };
+  return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })), sortidas: valores.length < eixo.valores.length };
 }
 
 function tabelaDeMedidas(produto: Produto, c: Conteudo, paginaInteira: boolean): TabelaMedidasPdf | null {
````

````diff
diff --git a/scripts/pdf/produtos.tsx b/scripts/pdf/produtos.tsx
index 097d9ee..88c4324 100644
--- a/scripts/pdf/produtos.tsx
+++ b/scripts/pdf/produtos.tsx
@@ -29,9 +29,9 @@ function Ficha({ itens }: { itens: ProdutoPdf['ficha'] }) {
   );
 }
 
-/** Eixo sem tabela: amostras de cor com os nomes (tipo cor) ou a lista de valores (tipo texto). */
+/** Eixo sem tabela: amostras de cor com os nomes (tipo cor) ou a lista de valores (tipo texto). As cores terminam com "ou sortidas". */
 function Eixo({ eixo }: { eixo: EixoPdf }) {
-  const nomes = eixo.valores.map((v) => v.rotulo).join(' · ');
+  const nomes = [...eixo.valores.map((v) => v.rotulo), ...(eixo.sortidas ? ['ou sortidas'] : [])].join(' · ');
   return (
     <View style={{ marginBottom: mm(1.5) }}>
       <Text style={e.eixoNome}>{eixo.nome}</Text>
````

````diff
diff --git a/src/lib/conteudo/validar.ts b/src/lib/conteudo/validar.ts
index 5258dc9..ae45638 100644
--- a/src/lib/conteudo/validar.ts
+++ b/src/lib/conteudo/validar.ts
@@ -1,3 +1,4 @@
+import { ID_SORTIDAS } from '../grade/sortidas';
 import type { Categoria, Conteudo, Eixo, Linha, Produto } from './esquemas';
 
 export type Problema = { nivel: 'erro' | 'aviso'; caminho: string; mensagem: string };
@@ -96,6 +97,9 @@ export function validarConteudo(conteudo: Conteudo, fotosExistentes: ReadonlySet
   for (const id of duplicados(conteudo.linhas.map((l) => l.id))) problemas.push(erro('linhas.json', `Linha repetida: ${id}`));
   for (const id of duplicados(conteudo.categorias.map((c) => c.id))) problemas.push(erro('categorias.json', `Categoria repetida: ${id}`));
   for (const id of duplicados(conteudo.cores.map((c) => c.id))) problemas.push(erro('cores.json', `Cor repetida: ${id}`));
+  if (conteudo.cores.some((c) => c.id === ID_SORTIDAS)) {
+    problemas.push(erro('cores.json', `O id "${ID_SORTIDAS}" é reservado: o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais`));
+  }
   for (const id of duplicados(conteudo.produtos.map((p) => p.id))) {
     problemas.push(erro(`produtos/${id}.json`, `Id de produto repetido: ${id}`));
   }
````

````diff
diff --git a/src/lib/painel/globais.ts b/src/lib/painel/globais.ts
index 1b8937e..46ac703 100644
--- a/src/lib/painel/globais.ts
+++ b/src/lib/painel/globais.ts
@@ -1,4 +1,5 @@
 import { esquemaConfig, type Config, type Conteudo, type Cor, type Produto } from '../conteudo/esquemas';
+import { ID_SORTIDAS } from '../grade/sortidas';
 import { slugify, slugUnico } from '../texto/slug';
 import type { Base } from './base';
 import { conteudoDeTrabalho, definirGlobal, type ChaveGlobal, type Rascunho } from './rascunho';
@@ -22,6 +23,11 @@ export function normalizarHex(texto: string): string | null {
   return `#${inteiro.toUpperCase()}`;
 }
 
+/** "Sortidas" não pode ser cor da paleta: o catálogo põe as Sortidas sozinho em todo produto com duas cores ou mais (spec da 7b, §3.2). */
+export function nomeDeCorReservado(nome: string): boolean {
+  return slugify(nome) === ID_SORTIDAS;
+}
+
 /** Uma cor nova. O id nasce do nome, ganha sufixo se já existe e não muda mais (os produtos citam a cor pelo id). */
 export function novaCor(cores: readonly Cor[], { nome, hex }: { nome: string; hex: string }): Cor {
   return { id: slugUnico(slugify(nome) || 'cor', cores.map((c) => c.id)), nome: nome.trim(), hex };
````

````diff
diff --git a/src/componentes/painel/TelaDeCores.tsx b/src/componentes/painel/TelaDeCores.tsx
index 23aa2f6..76de08c 100644
--- a/src/componentes/painel/TelaDeCores.tsx
+++ b/src/componentes/painel/TelaDeCores.tsx
@@ -4,7 +4,7 @@ import Link from 'next/link';
 import { useEffect, useState, type FormEvent } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import type { Cor } from '@/lib/conteudo/esquemas';
-import { editarGlobal, normalizarHex, novaCor, usosDaCor } from '@/lib/painel/globais';
+import { editarGlobal, nomeDeCorReservado, normalizarHex, novaCor, usosDaCor } from '@/lib/painel/globais';
 import { plural } from '@/lib/texto/plural';
 import { BOTAO_PERIGO, BOTAO_PRIMARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
 import { useCentral, usePainel } from './ProvedorDoPainel';
@@ -77,10 +77,11 @@ export function TelaDeCores() {
 
   const mudar = (id: string, parte: Partial<Cor>) => central.editar(editarGlobal('cores', (cores) => cores.map((c) => (c.id === id ? { ...c, ...parte } : c))));
   const hexNovo = normalizarHex(hex);
+  const reservado = nomeDeCorReservado(nome);
 
   function criar(evento: FormEvent) {
     evento.preventDefault();
-    if (nome.trim() === '' || !hexNovo) return;
+    if (nome.trim() === '' || !hexNovo || reservado) return;
     central!.editar(editarGlobal('cores', (cores) => [...cores, novaCor(cores, { nome, hex: hexNovo })]));
     setNome('');
     setHex('');
@@ -150,7 +151,19 @@ export function TelaDeCores() {
           <label htmlFor="nova-cor-nome" className={ROTULO}>
             Nome da nova cor
           </label>
-          <input id="nova-cor-nome" value={nome} onChange={(e) => setNome(e.target.value)} className={CAMPO} />
+          <input
+            id="nova-cor-nome"
+            value={nome}
+            onChange={(e) => setNome(e.target.value)}
+            aria-invalid={reservado ? true : undefined}
+            aria-describedby={reservado ? 'nova-cor-nome-erro' : undefined}
+            className={CAMPO}
+          />
+          {reservado && (
+            <p id="nova-cor-nome-erro" className="mt-1 text-sm text-caramelo-acao">
+              As Sortidas já aparecem sozinhas em todo produto com duas cores ou mais. Escolha outro nome.
+            </p>
+          )}
         </div>
         <div>
           <label htmlFor="nova-cor-hex" className={ROTULO}>
@@ -171,7 +184,7 @@ export function TelaDeCores() {
             </p>
           )}
         </div>
-        <button type="submit" disabled={nome.trim() === '' || !hexNovo} className={`${BOTAO_PRIMARIO} sm:mt-5`}>
+        <button type="submit" disabled={nome.trim() === '' || !hexNovo || reservado} className={`${BOTAO_PRIMARIO} sm:mt-5`}>
           Adicionar cor
         </button>
       </form>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/grade/resumo.test.ts src/componentes/vitrine/AmostrasCor.test.tsx src/componentes/vitrine/CartaoProduto.test.tsx src/componentes/painel/PreVisualizacao.test.tsx src/lib/pdf/produto.test.ts scripts/pdf/gerar.test.ts src/lib/conteudo/validar.test.ts src/lib/painel/globais.test.ts src/componentes/painel/TelaDeCores.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  9 passed (9)` e `Tests  93 passed (93)`; `tsc` sem saída; suíte com `Test Files  145 passed (145)` e `Tests  1342 passed (1342)`.

- [ ] **Passo 5: commit**

```bash
git add src scripts/pdf
git commit -m "feat: cartão, pré-visualização e PDF terminam a lista de cores com \"ou sortidas\"; a cor \"sortidas\" é recusada na validação e na tela de Cores"
```

---

### Task 8: a descrição formatada no site

`blocosDaDescricao` lê a descrição em blocos: parágrafos (a linha em branco separa; a quebra simples continua dentro do parágrafo), subtítulos (linha que começa com `## `) e listas (linhas que começam com `- `), com trechos em `**negrito**`, `*itálico*` e `***os dois***`. Marca sem par fica como texto, e nada vira HTML. O componente `Descricao` desenha os blocos com os estilos da spec (§3.3): subtítulo no estilo dos títulos do site, lista com marcador, negrito em tinta escura, mais respiro e linhas de uns 70 caracteres. A página do produto e a pré-visualização do painel passam a usá-lo, e o resumo automático (a descrição para o Google, sem resumo) pula o subtítulo e sai sem as marcas. O `paragrafos.ts` fica sem uso e sai.

**Arquivos:**
- Criar: `src/lib/texto/descricao.ts`, `src/lib/texto/descricao.test.ts`, `src/componentes/produto/Descricao.tsx`, `src/componentes/produto/Descricao.test.tsx`
- Modificar: `src/app/(site)/p/[id]/page.tsx`, `src/componentes/painel/PreVisualizacao.tsx`, `src/lib/conteudo/consultas.ts`
- Apagar: `src/lib/texto/paragrafos.ts`, `src/lib/texto/paragrafos.test.ts`
- Testes que mudam: `src/lib/conteudo/consultas.test.ts`, `src/componentes/painel/PreVisualizacao.test.tsx`

**Interfaces:**
- Produz, em `src/lib/texto/descricao.ts`: `type Trecho = { texto: string; negrito?: true; italico?: true }`; `type BlocoDaDescricao = { tipo: 'paragrafo'; linhas: Trecho[][] } | { tipo: 'subtitulo'; trechos: Trecho[] } | { tipo: 'lista'; itens: Trecho[][] }`; `MARCA_SUBTITULO = '## '`; `MARCA_ITEM = '- '`; `lerTrechos(texto, estilo?)`; `blocosDaDescricao(descricao)`; `primeiroParagrafo(descricao): string` (o primeiro bloco que não é subtítulo, sem marcas, numa linha só; itens de lista unidos por "; "). `<Descricao texto={string} nivelDoSubtitulo?={2 | 3 | 4} />` (2 na página; 4 na pré-visualização, onde o nome do produto é h3).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/texto/descricao.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { blocosDaDescricao, lerTrechos, primeiroParagrafo } from './descricao';

describe('lerTrechos', () => {
  it('texto sem marca é um trecho só', () => {
    expect(lerTrechos('Couro atanado.')).toEqual([{ texto: 'Couro atanado.' }]);
  });

  it('**negrito**, *itálico*, itálico dentro do negrito e ***os dois***', () => {
    expect(lerTrechos('Couro **atanado** de *ótima* qualidade')).toEqual([
      { texto: 'Couro ' },
      { texto: 'atanado', negrito: true },
      { texto: ' de ' },
      { texto: 'ótima', italico: true },
      { texto: ' qualidade' },
    ]);
    expect(lerTrechos('**muito *forte* mesmo**')).toEqual([
      { texto: 'muito ', negrito: true },
      { texto: 'forte', negrito: true, italico: true },
      { texto: ' mesmo', negrito: true },
    ]);
    expect(lerTrechos('***Atenção***')).toEqual([{ texto: 'Atenção', negrito: true, italico: true }]);
  });

  it('marca sem par, ou asterisco solto entre espaços, fica como está', () => {
    expect(lerTrechos('**sem fechar')).toEqual([{ texto: '**sem fechar' }]);
    expect(lerTrechos('5 * 3 * 2')).toEqual([{ texto: '5 * 3 * 2' }]);
  });
});

describe('blocosDaDescricao', () => {
  it('parágrafos separados por linha em branco; a quebra simples continua dentro do parágrafo', () => {
    expect(blocosDaDescricao('Primeiro.\nSegunda linha.\n\n\n  Último.  ')).toEqual([
      { tipo: 'paragrafo', linhas: [[{ texto: 'Primeiro.' }], [{ texto: 'Segunda linha.' }]] },
      { tipo: 'paragrafo', linhas: [[{ texto: 'Último.' }]] },
    ]);
  });

  it('"## " faz o subtítulo e "- " faz a lista, mesmo sem linha em branco entre eles', () => {
    expect(blocosDaDescricao('Texto.\n## Cuidados\n- Limpe com pano úmido\n- Guarde em local **seco**\nFim.')).toEqual([
      { tipo: 'paragrafo', linhas: [[{ texto: 'Texto.' }]] },
      { tipo: 'subtitulo', trechos: [{ texto: 'Cuidados' }] },
      { tipo: 'lista', itens: [[{ texto: 'Limpe com pano úmido' }], [{ texto: 'Guarde em local ' }, { texto: 'seco', negrito: true }]] },
      { tipo: 'paragrafo', linhas: [[{ texto: 'Fim.' }]] },
    ]);
  });

  it('subtítulo vazio, texto só de espaços ou nada: nenhum bloco vazio; "##" sem espaço e "-" sozinho ficam como texto', () => {
    expect(blocosDaDescricao('##   \n\n   \n')).toEqual([]);
    expect(blocosDaDescricao('')).toEqual([]);
    expect(blocosDaDescricao('##Sem espaço\n-')).toEqual([{ tipo: 'paragrafo', linhas: [[{ texto: '##Sem espaço' }], [{ texto: '-' }]] }]);
  });

  it('o texto nunca vira HTML: os sinais ficam como texto', () => {
    expect(blocosDaDescricao('<b>oi</b> & tchau')).toEqual([{ tipo: 'paragrafo', linhas: [[{ texto: '<b>oi</b> & tchau' }]] }]);
  });
});

describe('primeiroParagrafo', () => {
  it('o primeiro bloco que não é subtítulo, sem as marcas, numa linha só', () => {
    expect(primeiroParagrafo('Linha um\nlinha **dois**.\n\nSegundo.')).toBe('Linha um linha dois.');
    expect(primeiroParagrafo('## Características\n- Couro **atanado**\n- Costura *dupla*\n\nOutro.')).toBe('Couro atanado; Costura dupla');
    expect(primeiroParagrafo('## Só o título')).toBe('');
  });
});
````

Crie `src/componentes/produto/Descricao.test.tsx`:

````tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Descricao } from './Descricao';

describe('Descricao (spec da 7b, §3.3)', () => {
  it('parágrafo com quebra de linha, subtítulo, lista, negrito e itálico', () => {
    render(<Descricao texto={'Couro **atanado**.\nSegunda linha.\n\n## Cuidados\n- Limpe com pano *úmido*\n- Guarde em local seco'} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Cuidados' })).toBeInTheDocument();
    const itens = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(itens.map((li) => li.textContent)).toEqual(['Limpe com pano úmido', 'Guarde em local seco']);
    expect(screen.getByText('atanado').tagName).toBe('STRONG');
    expect(screen.getByText('úmido').tagName).toBe('EM');
    expect(screen.getByText(/Segunda linha/).closest('p')!.querySelector('br')).not.toBeNull();
  });

  it('o subtítulo pode descer de nível (pré-visualização do painel), e o HTML digitado aparece como texto', () => {
    const { container } = render(<Descricao texto={'## Título\n<b>oi</b>'} nivelDoSubtitulo={4} />);
    expect(screen.getByRole('heading', { level: 4, name: 'Título' })).toBeInTheDocument();
    expect(screen.getByText('<b>oi</b>')).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
  });
});
````

````diff
diff --git a/src/lib/conteudo/consultas.test.ts b/src/lib/conteudo/consultas.test.ts
index 6084ba8..32a993f 100644
--- a/src/lib/conteudo/consultas.test.ts
+++ b/src/lib/conteudo/consultas.test.ts
@@ -82,6 +82,11 @@ describe('resumoTexto', () => {
     expect(resumoTexto(p)).toBe('Primeiro parágrafo.');
   });
 
+  it('sem resumo, a descrição formatada não leva as marcas: pula o subtítulo e tira negrito e itálico', () => {
+    const p = produtoExemplo({ resumo: '', descricao: '## Destaques\n**Couro** atanado de *ótima* qualidade.\n\n- Item' });
+    expect(resumoTexto(p)).toBe('Couro atanado de ótima qualidade.');
+  });
+
   it('corta parágrafo longo no limite de uma palavra e acrescenta reticências', () => {
     const p = produtoExemplo({ resumo: '', descricao: 'palavra '.repeat(40).trim() });
     const resumo = resumoTexto(p, 30);
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.test.tsx b/src/componentes/painel/PreVisualizacao.test.tsx
index 1260711..673fbad 100644
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -96,6 +96,15 @@ describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
     expect(within(grade).getByLabelText('Cores: Preto, Azul ou sortidas')).toBeInTheDocument();
   });
 
+  it('a descrição sai formatada, como no site: subtítulo e lista', async () => {
+    await previa(produtoExemplo({ descricao: 'Couro **atanado**.\n\n## Cuidados\n- Limpe com pano úmido' }));
+    abrirPagina();
+    const pagina = screen.getByRole('article', { name: 'Página do produto' });
+    expect(within(pagina).getByRole('heading', { level: 4, name: 'Cuidados' })).toBeInTheDocument();
+    expect(within(pagina).getByText('Limpe com pano úmido').closest('li')).not.toBeNull();
+    expect(within(pagina).getByText('atanado').tagName).toBe('STRONG');
+  });
+
   it('os pontos de anatomia aparecem sobre a foto, com a legenda', async () => {
     const painel = await renderizarNoPainel(<div />);
     const conteudo = painel.central.obter().conteudo!;
````

E apague o teste do `paragrafos`:

```bash
git rm src/lib/texto/paragrafos.test.ts
```

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/texto/descricao.test.ts src/componentes/produto/Descricao.test.tsx src/lib/conteudo/consultas.test.ts src/componentes/painel/PreVisualizacao.test.tsx
```

Esperado: `Test Files  4 failed (4)` e `Tests  2 failed | 28 passed (30)`: `Cannot find module './descricao'`, `Failed to resolve import "./Descricao"`, o resumo ainda com "## Destaques" e a pré-visualização sem o subtítulo.

- [ ] **Passo 3: implemente**

Crie `src/lib/texto/descricao.ts`:

````ts
/**
 * A descrição do produto com os estilos fixos (spec da 7b, §3.3), no mesmo campo de sempre: **negrito**, *itálico*, subtítulo
 * (linha que começa com "## ") e lista (linhas que começam com "- "); a linha em branco separa os parágrafos. O texto nunca
 * vira HTML: quem desenha monta os elementos a partir destes blocos.
 */
export type Trecho = { texto: string; negrito?: true; italico?: true };
export type BlocoDaDescricao =
  | { tipo: 'paragrafo'; linhas: Trecho[][] }
  | { tipo: 'subtitulo'; trechos: Trecho[] }
  | { tipo: 'lista'; itens: Trecho[][] };

export const MARCA_SUBTITULO = '## ';
export const MARCA_ITEM = '- ';

type Estilo = Omit<Trecho, 'texto'>;

/** ***os dois***, **negrito** e *itálico* (o itálico não começa nem termina em espaço: "5 * 3" fica como está). */
const MARCAS = /\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(?=\S)(.+?)(?<=\S)\*/g;

/** Os trechos de uma linha, com o estilo de cada um. Marca sem par fica como texto. */
export function lerTrechos(texto: string, estilo: Estilo = {}): Trecho[] {
  const trechos: Trecho[] = [];
  let depois = 0;
  for (const marca of texto.matchAll(MARCAS)) {
    if (marca.index > depois) trechos.push({ texto: texto.slice(depois, marca.index), ...estilo });
    if (marca[1] !== undefined) trechos.push(...lerTrechos(marca[1], { ...estilo, negrito: true, italico: true }));
    else if (marca[2] !== undefined) trechos.push(...lerTrechos(marca[2], { ...estilo, negrito: true }));
    else trechos.push({ texto: marca[3], ...estilo, italico: true });
    depois = marca.index + marca[0].length;
  }
  if (depois < texto.length) trechos.push({ texto: texto.slice(depois), ...estilo });
  return trechos;
}

/** Os blocos da descrição, na ordem: parágrafos (com as quebras de linha), subtítulos e listas. */
export function blocosDaDescricao(descricao: string): BlocoDaDescricao[] {
  const blocos: BlocoDaDescricao[] = [];
  let aberto: BlocoDaDescricao | null = null;
  for (const bruta of descricao.split(/\r?\n/)) {
    const linha = bruta.trim();
    if (linha === '') {
      aberto = null;
      continue;
    }
    const subtitulo = /^##(?:\s+(.*))?$/.exec(linha);
    if (subtitulo) {
      aberto = null;
      const texto = (subtitulo[1] ?? '').trim();
      if (texto) blocos.push({ tipo: 'subtitulo', trechos: lerTrechos(texto) });
      continue;
    }
    if (linha.startsWith(MARCA_ITEM)) {
      const item = lerTrechos(linha.slice(MARCA_ITEM.length).trim());
      if (aberto?.tipo === 'lista') aberto.itens.push(item);
      else blocos.push((aberto = { tipo: 'lista', itens: [item] }));
      continue;
    }
    if (aberto?.tipo === 'paragrafo') aberto.linhas.push(lerTrechos(linha));
    else blocos.push((aberto = { tipo: 'paragrafo', linhas: [lerTrechos(linha)] }));
  }
  return blocos;
}

const semMarcas = (trechos: Trecho[]) => trechos.map((t) => t.texto).join('');

/**
 * O começo da descrição em texto simples, para onde o site usa a descrição no lugar do resumo (a descrição para o Google):
 * o primeiro bloco que não é subtítulo, sem as marcas e numa linha só.
 */
export function primeiroParagrafo(descricao: string): string {
  const bloco = blocosDaDescricao(descricao).find((b) => b.tipo !== 'subtitulo');
  if (bloco?.tipo === 'paragrafo') return bloco.linhas.map(semMarcas).join(' ');
  if (bloco?.tipo === 'lista') return bloco.itens.map(semMarcas).join('; ');
  return '';
}
````

Crie `src/componentes/produto/Descricao.tsx`:

````tsx
import { Fragment, type ReactNode } from 'react';
import { blocosDaDescricao, type Trecho } from '@/lib/texto/descricao';

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((trecho, i) => {
    let conteudo: ReactNode = trecho.texto;
    if (trecho.italico) conteudo = <em>{conteudo}</em>;
    if (trecho.negrito) conteudo = <strong className="font-semibold text-tinta">{conteudo}</strong>;
    return <Fragment key={i}>{conteudo}</Fragment>;
  });
}

type Props = { texto: string; nivelDoSubtitulo?: 2 | 3 | 4 };

/**
 * A descrição do produto com os estilos fixos (spec da 7b, §3.3): subtítulos no estilo dos títulos do site (maiúsculas,
 * azul-marinho), listas com marcador, negrito em tinta escura, mais respiro entre as seções e linhas de uns 70 caracteres.
 */
export function Descricao({ texto, nivelDoSubtitulo = 2 }: Props) {
  const Subtitulo = `h${nivelDoSubtitulo}` as const;
  return (
    <div className="max-w-[70ch] leading-relaxed text-tinta/85">
      {blocosDaDescricao(texto).map((bloco, i) => {
        if (bloco.tipo === 'subtitulo') {
          return (
            <Subtitulo key={i} className="texto-secao mt-7 text-lg text-marinho first:mt-0">
              <Trechos trechos={bloco.trechos} />
            </Subtitulo>
          );
        }
        if (bloco.tipo === 'lista') {
          return (
            <ul key={i} className="mt-3 list-disc space-y-1.5 pl-5 marker:text-caramelo first:mt-0">
              {bloco.itens.map((item, j) => (
                <li key={j}>
                  <Trechos trechos={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="mt-3 first:mt-0">
            {bloco.linhas.map((linha, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Trechos trechos={linha} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
````

````diff
diff --git a/src/app/(site)/p/[id]/page.tsx b/src/app/(site)/p/[id]/page.tsx
index 342ddae..ae89e95 100644
--- a/src/app/(site)/p/[id]/page.tsx
+++ b/src/app/(site)/p/[id]/page.tsx
@@ -1,6 +1,7 @@
 import type { Metadata } from 'next';
 import { notFound } from 'next/navigation';
 import { Suspense } from 'react';
+import { Descricao } from '@/componentes/produto/Descricao';
 import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
 import { Galeria } from '@/componentes/produto/Galeria';
 import { GaleriaComRef } from '@/componentes/produto/GaleriaComRef';
@@ -25,7 +26,6 @@ import { faixaReferencias } from '@/lib/grade/resumo';
 import { variantesDasFotos } from '@/lib/grade/variantes';
 import { dimensoesDe, lerDimensoes } from '@/lib/imagens/dimensoes';
 import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
-import { paragrafos } from '@/lib/texto/paragrafos';
 
 type Props = { params: Promise<{ id: string }> };
 
@@ -87,12 +87,8 @@ export default async function PaginaProduto({ params }: Props) {
           <h1 className="texto-secao mt-3 text-[clamp(1.875rem,4.5vw,3rem)] text-marinho [overflow-wrap:anywhere]">
             {produto.nome}
           </h1>
-          <div className="mt-5 space-y-3 leading-relaxed text-tinta/85">
-            {paragrafos(produto.descricao).map((paragrafo, i) => (
-              <p key={i} className="whitespace-pre-line">
-                {paragrafo}
-              </p>
-            ))}
+          <div className="mt-5">
+            <Descricao texto={produto.descricao} />
           </div>
           <div className="mt-8 grid gap-8">
             <FichaTecnica itens={produto.ficha} />
````

````diff
diff --git a/src/componentes/painel/PreVisualizacao.tsx b/src/componentes/painel/PreVisualizacao.tsx
index eacb6e9..1585493 100644
--- a/src/componentes/painel/PreVisualizacao.tsx
+++ b/src/componentes/painel/PreVisualizacao.tsx
@@ -1,6 +1,7 @@
 'use client';
 
 import { useState } from 'react';
+import { Descricao } from '@/componentes/produto/Descricao';
 import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
 import { LegendaDaVariante } from '@/componentes/produto/LegendaDaVariante';
 import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
@@ -12,7 +13,6 @@ import type { Conteudo, Foto, Produto } from '@/lib/conteudo/esquemas';
 import { medidasDaGrade } from '@/lib/grade/medidas';
 import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
 import { variantesDasFotos, type VarianteDaFoto } from '@/lib/grade/variantes';
-import { paragrafos } from '@/lib/texto/paragrafos';
 import { BOTAO_SECUNDARIO, ROTULO } from './classes';
 import { useImagemQuebrada } from './useImagemQuebrada';
 import { useUrlDaFoto } from './useUrlDaFoto';
@@ -134,12 +134,8 @@ function Pagina({ produto, conteudo }: Props) {
       <div className="min-w-0">
         {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
         <h3 className="texto-secao mt-3 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h3>
-        <div className="mt-4 space-y-3 leading-relaxed text-tinta/85">
-          {paragrafos(produto.descricao).map((paragrafo, i) => (
-            <p key={i} className="whitespace-pre-line">
-              {paragrafo}
-            </p>
-          ))}
+        <div className="mt-4">
+          <Descricao texto={produto.descricao} nivelDoSubtitulo={4} />
         </div>
         <div className="mt-6 grid gap-6">
           <FichaTecnica itens={produto.ficha} />
````

````diff
diff --git a/src/lib/conteudo/consultas.ts b/src/lib/conteudo/consultas.ts
index c42ee89..f844703 100644
--- a/src/lib/conteudo/consultas.ts
+++ b/src/lib/conteudo/consultas.ts
@@ -1,3 +1,4 @@
+import { primeiroParagrafo } from '../texto/descricao';
 import type { Categoria, Conteudo, Linha, Produto } from './esquemas';
 
 export type LinhaVisivel = { linha: Linha; numero: string; emBreve: boolean; quantidade: number };
@@ -51,10 +52,10 @@ export function categoriasDaLinha(c: Conteudo, linhaId: string): Categoria[] {
   return c.categorias.filter((cat) => cat.linha === linhaId && usadas.has(cat.id)).sort(porOrdem);
 }
 
-/** Resumo do produto (spec §6.2): o campo `resumo` ou o primeiro parágrafo truncado. */
+/** Resumo do produto (spec §6.2): o campo `resumo` ou o primeiro parágrafo truncado, sem as marcas da descrição formatada. */
 export function resumoTexto(p: Produto, limite = 180): string {
   if (p.resumo.trim()) return p.resumo.trim();
-  const primeiro = p.descricao.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
+  const primeiro = primeiroParagrafo(p.descricao).replace(/\s+/g, ' ').trim();
   if (primeiro.length <= limite) return primeiro;
   const corte = primeiro.slice(0, limite - 1);
   const ultimoEspaco = corte.lastIndexOf(' ');
````

```bash
git rm src/lib/texto/paragrafos.ts
```

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/texto/descricao.test.ts src/componentes/produto/Descricao.test.tsx src/lib/conteudo/consultas.test.ts src/componentes/painel/PreVisualizacao.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  4 passed (4)` e `Tests  40 passed (40)`; `tsc` sem saída; suíte com `Test Files  146 passed (146)` e `Tests  1352 passed (1352)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/texto src/componentes/produto src/componentes/painel/PreVisualizacao.tsx src/componentes/painel/PreVisualizacao.test.tsx src/lib/conteudo "src/app/(site)/p/[id]/page.tsx"
git commit -m "feat: a descrição do produto ganha estilos fixos (**negrito**, *itálico*, ## subtítulo e - lista) no site e na pré-visualização, e o resumo automático sai sem as marcas"
```

---

### Task 9: no painel, os botões B, I, Subtítulo e Lista e "Como vai ficar no site"

A caixa da descrição ganha uma barra com **B**, **I**, **Subtítulo** e **Lista**: selecionar e clicar põe a marca; clicar de novo tira. B e I trabalham em cada linha da seleção, sem os espaços das pontas (o duplo clique pega um) e contando como de fora as marcas já selecionadas; negrito e itálico se somam (`***`). Sem seleção, B e I põem o par de marcas com o cursor no meio. Subtítulo e Lista põem ou tiram o prefixo de cada linha tocada pela seleção (um troca o outro); numa linha vazia, o prefixo entra para começar a escrever. Logo abaixo da caixa, "Como vai ficar no site" desenha o texto com o componente da Task 8. Sem editor visual e sem dependência nova.

**Arquivos:**
- Criar: `src/lib/painel/formatacao.ts`, `src/lib/painel/formatacao.test.ts`, `src/componentes/painel/CampoDaDescricao.tsx`, `src/componentes/painel/CampoDaDescricao.test.tsx`
- Modificar: `src/componentes/painel/SecaoBasico.tsx`

**Interfaces:**
- Consome: `MARCA_SUBTITULO`, `MARCA_ITEM` e `<Descricao>` (Task 8).
- Produz, em `src/lib/painel/formatacao.ts`: `type Selecao = { inicio: number; fim: number }`; `type Edicao = { texto: string; selecao: Selecao }`; `type Marca = '**' | '*'`; `type Prefixo = '## ' | '- '`; `alternarMarca(texto, selecao, marca): Edicao`; `alternarPrefixo(texto, selecao, prefixo): Edicao`. `<CampoDaDescricao valor={string} aoMudar={(texto) => void} />`, com o `id="campo-descricao"` de sempre (a validação leva até ele) e o rótulo "Descrição".

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/painel/formatacao.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { alternarMarca, alternarPrefixo, type Edicao } from './formatacao';

/** A edição escrita com colchetes no lugar da seleção: "Couro [**atanado**]" = texto com "**atanado**" selecionado. */
function marcar({ texto, selecao }: Edicao): string {
  return `${texto.slice(0, selecao.inicio)}[${texto.slice(selecao.inicio, selecao.fim)}]${texto.slice(selecao.fim)}`;
}

/** O contrário de `marcar`: "Couro [atanado]." vira o texto e a seleção. */
function desmarcar(comColchetes: string): [string, { inicio: number; fim: number }] {
  const inicio = comColchetes.indexOf('[');
  const fim = comColchetes.indexOf(']') - 1;
  return [comColchetes.replace('[', '').replace(']', ''), { inicio, fim }];
}

const negrito = (s: string) => marcar(alternarMarca(...desmarcar(s), '**'));
const italico = (s: string) => marcar(alternarMarca(...desmarcar(s), '*'));
const subtitulo = (s: string) => marcar(alternarPrefixo(...desmarcar(s), '## '));
const lista = (s: string) => marcar(alternarPrefixo(...desmarcar(s), '- '));

describe('alternarMarca (B e I)', () => {
  it('envolve a seleção com a marca, e a seleção fica no texto; clicar de novo tira', () => {
    expect(negrito('Couro [atanado].')).toBe('Couro **[atanado]**.');
    expect(negrito('Couro **[atanado]**.')).toBe('Couro [atanado].');
    expect(italico('Couro [atanado].')).toBe('Couro *[atanado]*.');
    expect(italico('Couro *[atanado]*.')).toBe('Couro [atanado].');
  });

  it('a seleção que já inclui as marcas também tira', () => {
    expect(negrito('Couro [**atanado**].')).toBe('Couro [atanado].');
  });

  it('os espaços nas pontas da seleção (o duplo clique pega um) ficam de fora das marcas', () => {
    expect(negrito('Couro [atanado ]de primeira')).toBe('Couro **[atanado]** de primeira');
  });

  it('negrito e itálico se somam e se tiram um de cada vez', () => {
    expect(italico('Couro **[atanado]**.')).toBe('Couro ***[atanado]***.');
    expect(negrito('Couro ***[atanado]***.')).toBe('Couro *[atanado]*.');
    expect(italico('Couro ***[atanado]***.')).toBe('Couro **[atanado]**.');
  });

  it('sem seleção, põe o par de marcas com o cursor no meio; de novo, tira', () => {
    expect(negrito('Couro []')).toBe('Couro **[]**');
    expect(negrito('Couro **[]**')).toBe('Couro []');
  });

  it('seleção de várias linhas marca cada linha, sem marcar as linhas em branco', () => {
    expect(negrito('[Primeira\n\nSegunda]')).toBe('**[Primeira**\n\n**Segunda]**');
    expect(negrito('**[Primeira**\n\n**Segunda]**')).toBe('[Primeira\n\nSegunda]');
  });
});

describe('alternarPrefixo (Subtítulo e Lista)', () => {
  it('põe o prefixo em cada linha tocada pela seleção, e tira se todas já têm', () => {
    expect(lista('Couro\n[Costura\nArgola]\nFim')).toBe('Couro\n[- Costura\n- Argola]\nFim');
    expect(lista('Couro\n[- Costura\n- Argola]\nFim')).toBe('Couro\n[Costura\nArgola]\nFim');
    expect(subtitulo('Texto\n[Cuidados]')).toBe('Texto\n[## Cuidados]');
  });

  it('seleção no meio da linha vale para a linha inteira; o cursor sem seleção vai para o fim dela', () => {
    expect(lista('Couro\nCost[ur]a\nFim')).toBe('Couro\n[- Costura]\nFim');
    expect(subtitulo('Couro\nCuid[]ados\nFim')).toBe('Couro\n## Cuidados[]\nFim');
  });

  it('numa linha vazia, põe o prefixo para começar a escrever', () => {
    expect(lista('Couro\n[]')).toBe('Couro\n- []');
  });

  it('subtítulo numa linha de lista troca o prefixo, e vice-versa; as linhas em branco ficam como estão', () => {
    expect(subtitulo('[- Cuidados]')).toBe('[## Cuidados]');
    expect(lista('[## Um\n\n## Dois]')).toBe('[- Um\n\n- Dois]');
  });

  it('a seleção que termina no começo da linha seguinte não pega essa linha', () => {
    expect(lista('[Um\n]Dois')).toBe('[- Um]\nDois');
  });
});
````

Crie `src/componentes/painel/CampoDaDescricao.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CampoDaDescricao } from './CampoDaDescricao';

function Campo({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  return <CampoDaDescricao valor={texto} aoMudar={setTexto} />;
}

const caixa = () => screen.getByLabelText<HTMLTextAreaElement>('Descrição');
const selecionar = (inicio: number, fim: number) => caixa().setSelectionRange(inicio, fim);
const clicar = (nome: string) => fireEvent.click(screen.getByRole('button', { name: nome }));

describe('CampoDaDescricao (spec da 7b, §3.3)', () => {
  it('selecionar e clicar em Negrito põe as marcas e mantém a palavra selecionada; clicar de novo tira', () => {
    render(<Campo inicial="Couro atanado." />);
    selecionar(6, 13);
    clicar('Negrito');
    expect(caixa()).toHaveValue('Couro **atanado**.');
    expect([caixa().selectionStart, caixa().selectionEnd]).toEqual([8, 15]);
    clicar('Negrito');
    expect(caixa()).toHaveValue('Couro atanado.');
  });

  it('Subtítulo, Lista e Itálico, e a prévia "Como vai ficar no site" acompanha', () => {
    render(<Campo inicial={'Cuidados\nLimpe com pano\nGuarde seco'} />);
    selecionar(0, 0);
    clicar('Subtítulo');
    expect(caixa()).toHaveValue('## Cuidados\nLimpe com pano\nGuarde seco');
    selecionar(12, 38);
    clicar('Lista');
    expect(caixa()).toHaveValue('## Cuidados\n- Limpe com pano\n- Guarde seco');
    selecionar(24, 28);
    clicar('Itálico');
    expect(caixa()).toHaveValue('## Cuidados\n- Limpe com *pano*\n- Guarde seco');

    const previa = within(screen.getByRole('region', { name: 'Como vai ficar no site' }));
    expect(previa.getByRole('heading', { level: 4, name: 'Cuidados' })).toBeInTheDocument();
    expect(previa.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Limpe com pano', 'Guarde seco']);
    expect(previa.getByText('pano').tagName).toBe('EM');
  });

  it('digitar continua funcionando como numa caixa de texto comum', () => {
    render(<Campo inicial="" />);
    fireEvent.change(caixa(), { target: { value: 'Couro **bom**' } });
    expect(caixa()).toHaveValue('Couro **bom**');
    expect(within(screen.getByRole('region', { name: 'Como vai ficar no site' })).getByText('bom').tagName).toBe('STRONG');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/painel/formatacao.test.ts src/componentes/painel/CampoDaDescricao.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  no tests`: `Cannot find module './formatacao'` e `Failed to resolve import "./CampoDaDescricao"`.

- [ ] **Passo 3: implemente**

Crie `src/lib/painel/formatacao.ts`:

````ts
import { MARCA_ITEM, MARCA_SUBTITULO } from '../texto/descricao';

/**
 * Os botões da descrição no painel (spec da 7b, §3.3): B e I envolvem a seleção com as marcas, Subtítulo e Lista põem o
 * prefixo nas linhas da seleção. Clicar de novo tira. Tudo devolve o texto novo e a seleção que a caixa deve mostrar.
 */
export type Selecao = { inicio: number; fim: number };
export type Edicao = { texto: string; selecao: Selecao };
export type Marca = '**' | '*';
export type Prefixo = typeof MARCA_SUBTITULO | typeof MARCA_ITEM;

const ordenada = ({ inicio, fim }: Selecao): Selecao => (inicio <= fim ? { inicio, fim } : { inicio: fim, fim: inicio });

function asteriscosAntes(texto: string, posicao: number): number {
  let n = 0;
  while (posicao - n - 1 >= 0 && texto[posicao - n - 1] === '*') n += 1;
  return n;
}

function asteriscosDepois(texto: string, posicao: number): number {
  let n = 0;
  while (texto[posicao + n] === '*') n += 1;
  return n;
}

/** Com tantos asteriscos de cada lado, a marca está lá? Negrito: 2 ou mais (** ou ***); itálico: um número ímpar (* ou ***). */
function temMarca(antes: number, depois: number, marca: Marca): boolean {
  return marca === '**' ? antes >= 2 && depois >= 2 : antes % 2 === 1 && depois % 2 === 1;
}

type Trecho = { a: number; b: number };

/**
 * Os pedaços da seleção, um por linha, sem os espaços e os asteriscos das pontas (as marcas já selecionadas contam como de
 * fora); linhas em branco ficam de fora. Sem seleção, o pedaço vazio no cursor.
 */
function trechosDaSelecao(texto: string, { inicio, fim }: Selecao): Trecho[] {
  if (inicio === fim) return [{ a: inicio, b: fim }];
  const trechos: Trecho[] = [];
  for (let a = inicio; a < fim; ) {
    const quebra = texto.indexOf('\n', a);
    const b = quebra === -1 || quebra >= fim ? fim : quebra;
    let x = a;
    let y = b;
    while (x < y && /[\s*]/.test(texto[x])) x += 1;
    while (y > x && /[\s*]/.test(texto[y - 1])) y -= 1;
    if (x < y) trechos.push({ a: x, b: y });
    a = b + 1;
  }
  return trechos;
}

/** B (`**`) e I (`*`): envolve cada pedaço da seleção com a marca; se todos já a têm, tira. A seleção fica no texto. */
export function alternarMarca(texto: string, selecao: Selecao, marca: Marca): Edicao {
  const trechos = trechosDaSelecao(texto, ordenada(selecao));
  if (trechos.length === 0) return { texto, selecao };
  const presente = (t: Trecho) => temMarca(asteriscosAntes(texto, t.a), asteriscosDepois(texto, t.b), marca);
  const tirar = trechos.every(presente);
  const n = marca.length;
  let saida = '';
  let lido = 0;
  let inicio = -1;
  let fim = -1;
  for (const t of trechos) {
    if (tirar) {
      saida += texto.slice(lido, t.a - n);
      lido = t.b + n;
    } else if (presente(t)) {
      saida += texto.slice(lido, t.a);
      lido = t.b;
    } else {
      saida += texto.slice(lido, t.a) + marca;
      lido = t.b;
    }
    if (inicio < 0) inicio = saida.length;
    saida += texto.slice(t.a, t.b);
    fim = saida.length;
    if (!tirar && !presente(t)) saida += marca;
  }
  saida += texto.slice(lido);
  return { texto: saida, selecao: { inicio, fim } };
}

/**
 * Subtítulo (`## `) e Lista (`- `): o prefixo vai para o começo de cada linha que a seleção toca (um troca o outro); se todas
 * já o têm, sai. Linhas em branco ficam como estão, a não ser que só haja linha em branco: aí o prefixo entra para começar
 * a escrever. Com seleção, ela cobre as linhas mexidas; sem seleção, o cursor vai para o fim da linha.
 */
export function alternarPrefixo(texto: string, selecao: Selecao, prefixo: Prefixo): Edicao {
  const { inicio, fim } = ordenada(selecao);
  const comeco = inicio === 0 ? 0 : texto.lastIndexOf('\n', inicio - 1) + 1;
  const ultimo = fim > inicio && texto[fim - 1] === '\n' ? fim - 1 : fim;
  const quebra = texto.indexOf('\n', ultimo);
  const final = quebra === -1 ? texto.length : quebra;
  const linhas = texto.slice(comeco, final).split('\n');
  const outro = prefixo === MARCA_SUBTITULO ? MARCA_ITEM : MARCA_SUBTITULO;
  const escritas = linhas.filter((l) => l.trim() !== '');
  const tirar = escritas.length > 0 && escritas.every((l) => l.startsWith(prefixo));
  const novas = linhas.map((l) => {
    if (escritas.length > 0 && l.trim() === '') return l;
    if (tirar) return l.slice(prefixo.length);
    if (l.startsWith(prefixo)) return l;
    return prefixo + (l.startsWith(outro) ? l.slice(outro.length) : l);
  });
  const bloco = novas.join('\n');
  const novo = texto.slice(0, comeco) + bloco + texto.slice(final);
  const fimDoBloco = comeco + bloco.length;
  return { texto: novo, selecao: inicio === fim ? { inicio: fimDoBloco, fim: fimDoBloco } : { inicio: comeco, fim: fimDoBloco } };
}
````

Crie `src/componentes/painel/CampoDaDescricao.tsx`:

````tsx
'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Descricao } from '@/componentes/produto/Descricao';
import { alternarMarca, alternarPrefixo, type Edicao, type Selecao } from '@/lib/painel/formatacao';
import { MARCA_ITEM, MARCA_SUBTITULO } from '@/lib/texto/descricao';
import { BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';

type Props = { valor: string; aoMudar: (texto: string) => void };

const BOTAO = `${BOTAO_SECUNDARIO} px-3`;

/**
 * A descrição no painel (spec da 7b, §3.3): a caixa de texto com os botões B, I, Subtítulo e Lista (selecionar e clicar;
 * clicar de novo tira) e, logo abaixo, "Como vai ficar no site". Sem editor visual: as marcas ficam no próprio texto.
 */
export function CampoDaDescricao({ valor, aoMudar }: Props) {
  const caixa = useRef<HTMLTextAreaElement>(null);
  const [selecao, setSelecao] = useState<Selecao | null>(null);

  // Depois que o texto novo chega à caixa, a seleção volta para o lugar certo.
  useLayoutEffect(() => {
    if (!selecao || !caixa.current) return;
    caixa.current.focus();
    caixa.current.setSelectionRange(selecao.inicio, selecao.fim);
    setSelecao(null);
  }, [selecao]);

  function aplicar(editar: (texto: string, selecao: Selecao) => Edicao) {
    const elemento = caixa.current;
    if (!elemento) return;
    const edicao = editar(elemento.value, { inicio: elemento.selectionStart, fim: elemento.selectionEnd });
    if (edicao.texto !== elemento.value) aoMudar(edicao.texto);
    setSelecao(edicao.selecao);
  }

  return (
    <div>
      <label htmlFor="campo-descricao" className={ROTULO}>
        Descrição
      </label>
      <div role="group" aria-label="Formatação da descrição" className="mt-1 flex flex-wrap gap-1">
        <button type="button" aria-label="Negrito" onClick={() => aplicar((t, s) => alternarMarca(t, s, '**'))} className={BOTAO}>
          <strong>B</strong>
        </button>
        <button type="button" aria-label="Itálico" onClick={() => aplicar((t, s) => alternarMarca(t, s, '*'))} className={BOTAO}>
          <em>I</em>
        </button>
        <button type="button" onClick={() => aplicar((t, s) => alternarPrefixo(t, s, MARCA_SUBTITULO))} className={BOTAO}>
          Subtítulo
        </button>
        <button type="button" onClick={() => aplicar((t, s) => alternarPrefixo(t, s, MARCA_ITEM))} className={BOTAO}>
          Lista
        </button>
      </div>
      <textarea
        ref={caixa}
        id="campo-descricao"
        rows={10}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-describedby="ajuda-descricao"
        className={`${CAMPO} py-2`}
      />
      <p id="ajuda-descricao" className="mt-1 text-xs text-cinza">
        Selecione o texto e clique num botão; clique de novo para tirar. Uma linha em branco separa os parágrafos.
      </p>
      <section aria-labelledby="titulo-descricao-no-site" className="mt-3 border-t border-borda pt-3">
        <h3 id="titulo-descricao-no-site" className={ROTULO}>
          Como vai ficar no site
        </h3>
        <div className="mt-2 bg-white/70 p-3">
          <Descricao texto={valor} nivelDoSubtitulo={4} />
        </div>
      </section>
    </div>
  );
}
````

````diff
diff --git a/src/componentes/painel/SecaoBasico.tsx b/src/componentes/painel/SecaoBasico.tsx
index 7d850e6..24d655a 100644
--- a/src/componentes/painel/SecaoBasico.tsx
+++ b/src/componentes/painel/SecaoBasico.tsx
@@ -3,6 +3,7 @@
 import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
 import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
 import { mudarDeCategoria } from '@/lib/painel/produtos';
+import { CampoDaDescricao } from './CampoDaDescricao';
 import { CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
 import { Contador } from './Contador';
 
@@ -103,12 +104,7 @@ export function SecaoBasico({ produto, conteudo, alterar }: PropsDaSecao) {
           <Contador id="contador-resumo" atual={produto.resumo.length} limite={LIMITE_DO_RESUMO} tipo="duro" />
         </div>
 
-        <div>
-          <label htmlFor="campo-descricao" className={ROTULO}>
-            Descrição (separe os parágrafos com uma linha em branco)
-          </label>
-          <textarea id="campo-descricao" rows={8} value={produto.descricao} onChange={(e) => alterar((p) => ({ ...p, descricao: e.target.value }))} className={`${CAMPO} py-2`} />
-        </div>
+        <CampoDaDescricao valor={produto.descricao} aoMudar={(descricao) => alterar((p) => ({ ...p, descricao }))} />
 
         <label htmlFor="campo-ativo" className="flex min-h-11 items-center gap-3 text-sm">
           <input id="campo-ativo" type="checkbox" checked={produto.ativo} onChange={(e) => alterar((p) => ({ ...p, ativo: e.target.checked }))} className="size-5 accent-marinho" />
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/painel/formatacao.test.ts src/componentes/painel/CampoDaDescricao.test.tsx src/componentes/painel/EditorDeProduto.test.tsx
npx tsc --noEmit
npx vitest run
```

Esperado: `Test Files  2 passed (2)` e `Tests  14 passed (14)` (o `EditorDeProduto.test.tsx` acha a caixa por `/^Descrição/`, como os e2e do painel e as capturas do guia); `tsc` sem saída; suíte com `Test Files  148 passed (148)` e `Tests  1366 passed (1366)`.

- [ ] **Passo 5: commit**

```bash
git add src/lib/painel src/componentes/painel
git commit -m "feat: no painel, a descrição ganha os botões B, I, Subtítulo e Lista (selecionar e clicar; de novo tira) e a prévia \"Como vai ficar no site\""
```

---

### Task 10: o script da mescla dos cintos e da conversão das descrições

`scripts/conteudo/mesclar-cintos.ts` tem a parte pura, testada com conteúdo de mentira; `scripts/mesclar-cintos.ts` é o comando que lê uma pasta, confere, grava e apaga os produtos absorvidos. Os 3 produtos novos (a tabela da spec §3.1):

| Produto novo (id) | Variantes do eixo "Cinta" (produto de hoje → REF) |
|---|---|
| `cinto-para-carpinteiro-couro-cromo` | Polipropileno (`cinto-para-carpinteiro-couro-cromo-e-polipropileno`, 1727) · Couro (`cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro`, 1690) |
| `cinto-para-carpinteiro-couro-atanado` | Polipropileno (`cinto-para-carpinteiro-couro-e-polipropileno`, 105) · Couro (`cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno`, 1547) |
| `cinto-para-eletricista-couro-atanado` | Polipropileno com fivela (`cinto-para-eletricista-rebitado`, 894) · Couro (`cinto-para-eletricista-rebitado-couro-natural`, 1548) · Polipropileno com fecho, cor pinhão (`cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno`, 1549) |

O eletricista em couro cromo (`cinto-para-eletricista-em-couro-cromo`, 1691) fica como está. O produto novo leva o nome da tabela; linha, categoria, resumo e descrição da primeira variante; a ficha dela sem o item "Cinta" (agora a cinta é a variante); a menor `ordem`; `ref: null`; as fotos na ordem das variantes, com os pontos e a `variante` de cada uma; e os marcadores "a revisar" dos absorvidos, mais "ficha" (o João revisa os textos no painel). O destaque da página inicial que era um absorvido passa para o novo. Antes de gravar, o script confere: produto que falta, REF diferente, produto que já tem grade ou id novo ocupado param tudo com uma mensagem.

A conversão das descrições (§3.3) é uma heurística, e o João revisa no painel. Linha curta (até 40 caracteres) terminada em ":" vira subtítulo, sem os dois-pontos; a mais longa fica no parágrafo (é a frase que apresenta a lista). As linhas logo abaixo (pulando as em branco logo depois) viram lista, sem o ";" do fim, se forem duas ou mais; uma só continua parágrafo. A lista acaba na linha em branco ou no próximo subtítulo. O caso imperfeito da spec ("cão.Características:", na REF 12) fica para o João.

**Arquivos:**
- Criar: `scripts/conteudo/mesclar-cintos.ts`, `scripts/conteudo/mesclar-cintos.test.ts`, `scripts/mesclar-cintos.ts`

**Interfaces:**
- Consome: `Foto.variante` (Task 2); `MARCADORES_REVISAR`; `lerConteudo`, `formatarProblemas`, `escreverConteudo` e `validarConteudo`, que já existem.
- Produz: `type VarianteDaMescla = { produto: string; ref: string; valor: { id: string; rotulo: string } }`; `type Mescla = { id: string; nome: string; eixo: string; variantes: VarianteDaMescla[] }`; `MESCLAS_DOS_CINTOS: Mescla[]`; `class ErroDaMescla extends Error`; `mesclarProdutos(conteudo, mesclas): { conteudo: Conteudo; apagados: string[] }` (não mexe no conteúdo recebido); `textoDosRedirecionamentos(mesclas): string` (o `public/_redirects`); `converterDescricao(texto): string`; `converterDescricoes(conteudo): Conteudo`. O comando: `npx tsx scripts/mesclar-cintos.ts <pasta>`.

- [ ] **Passo 1: escreva os testes**

Crie `scripts/conteudo/mesclar-cintos.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { conteudoExemplo, FOTOS_EXEMPLO, produtoExemplo } from '../../src/lib/conteudo/exemplo';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import { converterDescricao, converterDescricoes, ErroDaMescla, MESCLAS_DOS_CINTOS, mesclarProdutos, textoDosRedirecionamentos, type Mescla } from './mesclar-cintos';

/** Dois cintos de carpinteiro (sem grade, cada um com a sua REF e a sua foto) para juntar num produto com a cinta como variante. */
function comDoisCintos(): Conteudo {
  const c = conteudoExemplo();
  c.produtos = c.produtos.filter((p) => p.id !== 'cinto-teste');
  c.produtos.push(
    produtoExemplo({
      id: 'cinto-pp',
      nome: 'Cinto com Cinta de Polipropileno',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 30,
      ref: '1727',
      resumo: 'Cinto com cinta de polipropileno.',
      descricao: 'Cinto profissional.\n\nCuidados:\nLimpe com pano úmido;\nGuarde seco.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo' },
        { rotulo: 'Cinta', valor: 'Polipropileno' },
      ],
      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de polipropileno', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }] }],
      revisar: ['referencia'],
    }),
    produtoExemplo({
      id: 'cinto-couro',
      nome: 'Cinto com Cinta de Couro',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      ref: '1690',
      fotos: [{ arquivo: 'bainha-teste-22222222.jpg', alt: 'Cinto de couro', pontos: [] }],
    }),
  );
  c.config.catalogo.destaqueInicio = 'cinto-pp';
  return c;
}

const MESCLA: Mescla = {
  id: 'cinto-carpinteiro-cromo',
  nome: 'Cinto para Carpinteiro em Couro Cromo',
  eixo: 'Cinta',
  variantes: [
    { produto: 'cinto-pp', ref: '1727', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
    { produto: 'cinto-couro', ref: '1690', valor: { id: 'couro', rotulo: 'Couro' } },
  ],
};

describe('mesclarProdutos', () => {
  it('junta os produtos num só, com a cinta como eixo principal e cada variante com a sua REF', () => {
    const { conteudo, apagados } = mesclarProdutos(comDoisCintos(), [MESCLA]);
    expect(apagados).toEqual(['cinto-pp', 'cinto-couro']);
    expect(conteudo.produtos.map((p) => p.id)).toEqual(['bainha-teste', 'coleira-teste', 'cinto-carpinteiro-cromo']);
    const mesclado = conteudo.produtos.at(-1)!;
    expect(mesclado).toMatchObject({
      id: 'cinto-carpinteiro-cromo',
      nome: 'Cinto para Carpinteiro em Couro Cromo',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      ativo: true,
      ref: null,
      resumo: 'Cinto com cinta de polipropileno.',
      descricao: 'Cinto profissional.\n\nCuidados:\nLimpe com pano úmido;\nGuarde seco.',
      pdfPaginaInteira: false,
    });
    expect(mesclado.grade).toEqual({
      principal: {
        nome: 'Cinta',
        tipo: 'texto',
        valores: [
          { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
          { id: 'couro', rotulo: 'Couro', ref: '1690' },
        ],
      },
      secundario: null,
      indisponiveis: [],
    });
    // A ficha é a da primeira variante, sem o item da cinta (agora a cinta é a variante).
    expect(mesclado.ficha).toEqual([{ rotulo: 'Couro', valor: 'Cromo' }]);
    // As fotos, na ordem das variantes, com os pontos e a ligação com a variante.
    expect(mesclado.fotos).toEqual([
      { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de polipropileno', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }], variante: 'polipropileno' },
      { arquivo: 'bainha-teste-22222222.jpg', alt: 'Cinto de couro', pontos: [], variante: 'couro' },
    ]);
    // O que estava marcado para revisar continua, e a ficha entra: o João confere os textos no painel.
    expect(mesclado.revisar).toEqual(['referencia', 'ficha']);
    expect(conteudo.config.catalogo.destaqueInicio).toBe('cinto-carpinteiro-cromo');
    expect(validarConteudo(conteudo, FOTOS_EXEMPLO).filter((p) => p.nivel === 'erro')).toEqual([]);
  });

  it('não mexe no conteúdo recebido', () => {
    const original = comDoisCintos();
    const copia = structuredClone(original);
    mesclarProdutos(original, [MESCLA]);
    expect(original).toEqual(copia);
  });

  it('para com uma mensagem clara quando o conteúdo não é o esperado (e não devolve nada pela metade)', () => {
    const semUm = comDoisCintos();
    semUm.produtos = semUm.produtos.filter((p) => p.id !== 'cinto-couro');
    expect(() => mesclarProdutos(semUm, [MESCLA])).toThrow(new ErroDaMescla('Produto não encontrado: cinto-couro (REF 1690). Os cintos já foram mesclados?'));

    const outraRef = comDoisCintos();
    outraRef.produtos.find((p) => p.id === 'cinto-couro')!.ref = '1691';
    expect(() => mesclarProdutos(outraRef, [MESCLA])).toThrow('cinto-couro tem a REF 1691, e a mescla espera 1690');

    const comGrade = comDoisCintos();
    comGrade.produtos.find((p) => p.id === 'cinto-pp')!.grade = conteudoExemplo().produtos[2].grade;
    expect(() => mesclarProdutos(comGrade, [MESCLA])).toThrow('cinto-pp já tem grade; a mescla só junta produtos sem grade');

    const idOcupado = comDoisCintos();
    idOcupado.produtos.push(produtoExemplo({ id: 'cinto-carpinteiro-cromo' }));
    expect(() => mesclarProdutos(idOcupado, [MESCLA])).toThrow('O id cinto-carpinteiro-cromo já existe');
  });

  it('as mesclas dos cintos: 8 produtos viram 3 novos (o 1691 fica como está) e 7 endereços antigos', () => {
    expect(MESCLAS_DOS_CINTOS.map((m) => [m.id, m.variantes.map((v) => v.ref)])).toEqual([
      ['cinto-para-carpinteiro-couro-cromo', ['1727', '1690']],
      ['cinto-para-carpinteiro-couro-atanado', ['105', '1547']],
      ['cinto-para-eletricista-couro-atanado', ['894', '1548', '1549']],
    ]);
    expect(textoDosRedirecionamentos(MESCLAS_DOS_CINTOS).split('\n').filter((l) => l.startsWith('/p/'))).toEqual([
      '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-cromo 301',
      '/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro /p/cinto-para-carpinteiro-couro-cromo 301',
      '/p/cinto-para-carpinteiro-couro-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301',
      '/p/cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301',
      '/p/cinto-para-eletricista-rebitado /p/cinto-para-eletricista-couro-atanado 301',
      '/p/cinto-para-eletricista-rebitado-couro-natural /p/cinto-para-eletricista-couro-atanado 301',
      '/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno /p/cinto-para-eletricista-couro-atanado 301',
    ]);
  });
});

describe('converterDescricao', () => {
  it('linha curta terminada em ":" vira subtítulo, e as linhas logo abaixo viram lista (sem o ";" do fim)', () => {
    expect(converterDescricao('Bainha de couro.\nCaracterísticas:\n\nCouro de ótima qualidade;\nCostura dupla;\nAnatômica.\n\nCuidados:\nLimpe;\nGuarde.')).toBe(
      'Bainha de couro.\n\n## Características\n\n- Couro de ótima qualidade\n- Costura dupla\n- Anatômica.\n\n## Cuidados\n\n- Limpe\n- Guarde.',
    );
  });

  it('uma linha só abaixo do subtítulo continua parágrafo', () => {
    expect(converterDescricao('Acompanha cinta em couro.\nCuidados com o produto:\n\nA limpeza deve ser feita com pano úmido.')).toBe(
      'Acompanha cinta em couro.\n\n## Cuidados com o produto\n\nA limpeza deve ser feita com pano úmido.',
    );
  });

  it('linha longa terminada em ":" fica no parágrafo (é a frase que apresenta a lista), e a lista vem abaixo', () => {
    expect(converterDescricao('Coleira ideal!\nFeita com material de alta qualidade, esta coleira:\n\nÉ resistente;\nÉ leve;\n\nAdquira já.')).toBe(
      'Coleira ideal!\nFeita com material de alta qualidade, esta coleira:\n\n- É resistente\n- É leve\n\nAdquira já.',
    );
  });

  it('dentro da lista, um item longo terminado em ":" continua item; o próximo subtítulo curto fecha a lista', () => {
    expect(converterDescricao('Benefícios:\nProtege;\nFacilidade e segurança no transporte e no armazenamento:\nDura mais.\nCuidados:\nLimpe;\nGuarde.')).toBe(
      '## Benefícios\n\n- Protege\n- Facilidade e segurança no transporte e no armazenamento:\n- Dura mais.\n\n## Cuidados\n\n- Limpe\n- Guarde.',
    );
  });

  it('texto sem ":" fica como está; texto já convertido também', () => {
    const simples = 'Cinto em couro cromo.\n\nAcompanha cinta em polipropileno.';
    expect(converterDescricao(simples)).toBe(simples);
    const convertido = 'Cinto.\n\n## Cuidados\n\n- Limpe\n- Guarde.';
    expect(converterDescricao(convertido)).toBe(convertido);
  });

  it('converterDescricoes passa por todos os produtos', () => {
    const c = conteudoExemplo();
    c.produtos[0].descricao = 'Cuidados:\nLimpe;\nGuarde.';
    expect(converterDescricoes(c).produtos[0].descricao).toBe('## Cuidados\n\n- Limpe\n- Guarde.');
    expect(c.produtos[0].descricao).toBe('Cuidados:\nLimpe;\nGuarde.');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conteudo/mesclar-cintos.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  no tests`, com `Cannot find module './mesclar-cintos'`.

- [ ] **Passo 3: implemente**

Crie `scripts/conteudo/mesclar-cintos.ts`:

````ts
import { MARCADORES_REVISAR, type Conteudo, type Produto } from '../../src/lib/conteudo/esquemas';

/**
 * A mesclagem dos cintos da fase 7b (spec da 7b, §3.1), feita uma vez só por script na branch: o tipo de couro separa os
 * produtos, e o tipo de cinta vira variante (um valor do eixo principal "Cinta", com a REF de cada um). Junto, as descrições
 * de hoje são convertidas para os estilos fixos (§3.3). Depois o João revisa os textos no painel.
 */
export type VarianteDaMescla = { produto: string; ref: string; valor: { id: string; rotulo: string } };
export type Mescla = { id: string; nome: string; eixo: string; variantes: VarianteDaMescla[] };

/** Os 8 cintos viram 4 produtos: 3 mesclados (abaixo) e o eletricista em couro cromo (REF 1691), que fica como está. */
export const MESCLAS_DOS_CINTOS: Mescla[] = [
  {
    id: 'cinto-para-carpinteiro-couro-cromo',
    nome: 'Cinto para Carpinteiro em Couro Cromo',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno', ref: '1727', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
      { produto: 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro', ref: '1690', valor: { id: 'couro', rotulo: 'Couro' } },
    ],
  },
  {
    id: 'cinto-para-carpinteiro-couro-atanado',
    nome: 'Cinto para Carpinteiro em Couro Atanado',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-carpinteiro-couro-e-polipropileno', ref: '105', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
      { produto: 'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno', ref: '1547', valor: { id: 'couro', rotulo: 'Couro' } },
    ],
  },
  {
    id: 'cinto-para-eletricista-couro-atanado',
    nome: 'Cinto para Eletricista em Couro Atanado',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-eletricista-rebitado', ref: '894', valor: { id: 'polipropileno-com-fivela', rotulo: 'Polipropileno com fivela' } },
      { produto: 'cinto-para-eletricista-rebitado-couro-natural', ref: '1548', valor: { id: 'couro', rotulo: 'Couro' } },
      {
        produto: 'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
        ref: '1549',
        valor: { id: 'polipropileno-com-fecho-cor-pinhao', rotulo: 'Polipropileno com fecho, cor pinhão' },
      },
    ],
  },
];

export class ErroDaMescla extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDaMescla';
  }
}

export type ResultadoDaMescla = { conteudo: Conteudo; apagados: string[] };

function mesclar(mescla: Mescla, absorvidos: Produto[]): Produto {
  const [base] = absorvidos;
  return {
    id: mescla.id,
    nome: mescla.nome,
    linha: base.linha,
    categoria: base.categoria,
    ordem: Math.min(...absorvidos.map((p) => p.ordem)),
    ativo: absorvidos.some((p) => p.ativo),
    ref: null,
    resumo: base.resumo,
    descricao: base.descricao,
    // A cinta agora é a variante: o item "Cinta" da ficha da primeira valeria só para ela.
    ficha: base.ficha.filter((item) => item.rotulo.trim().toLowerCase() !== mescla.eixo.toLowerCase()),
    fotos: mescla.variantes.flatMap((v, i) => absorvidos[i].fotos.map((foto) => ({ ...foto, variante: v.valor.id }))),
    grade: {
      principal: { nome: mescla.eixo, tipo: 'texto', valores: mescla.variantes.map((v) => ({ id: v.valor.id, rotulo: v.valor.rotulo, ref: v.ref })) },
      secundario: null,
      indisponiveis: [],
    },
    pdfPaginaInteira: absorvidos.some((p) => p.pdfPaginaInteira),
    revisar: MARCADORES_REVISAR.filter((m) => m === 'ficha' || absorvidos.some((p) => p.revisar.includes(m))),
  };
}

/**
 * Junta os produtos de cada mescla num produto novo e tira os absorvidos; o destaque da página inicial que era um deles
 * passa para o novo. Confere tudo antes: produto que falta, REF diferente, produto que já tem grade ou id novo ocupado param
 * a mescla com uma mensagem, sem devolver nada pela metade. Não mexe no conteúdo recebido.
 */
export function mesclarProdutos(conteudo: Conteudo, mesclas: readonly Mescla[]): ResultadoDaMescla {
  const copia = structuredClone(conteudo);
  const porId = new Map(copia.produtos.map((p) => [p.id, p]));
  const novos: Produto[] = [];
  const destinos = new Map<string, string>();
  for (const mescla of mesclas) {
    if (porId.has(mescla.id)) throw new ErroDaMescla(`O id ${mescla.id} já existe`);
    const absorvidos = mescla.variantes.map((v) => {
      const produto = porId.get(v.produto);
      if (!produto) throw new ErroDaMescla(`Produto não encontrado: ${v.produto} (REF ${v.ref}). Os cintos já foram mesclados?`);
      if (produto.ref !== v.ref) throw new ErroDaMescla(`${v.produto} tem a REF ${produto.ref ?? 'nenhuma'}, e a mescla espera ${v.ref}`);
      if (produto.grade.principal) throw new ErroDaMescla(`${v.produto} já tem grade; a mescla só junta produtos sem grade`);
      return produto;
    });
    novos.push(mesclar(mescla, absorvidos));
    for (const v of mescla.variantes) destinos.set(v.produto, mescla.id);
  }
  const { catalogo } = copia.config;
  catalogo.destaqueInicio = destinos.get(catalogo.destaqueInicio) ?? catalogo.destaqueInicio;
  copia.produtos = [...copia.produtos.filter((p) => !destinos.has(p.id)), ...novos];
  return { conteudo: copia, apagados: [...destinos.keys()] };
}

/** O `public/_redirects` da Cloudflare: cada endereço antigo leva ao produto novo (301, permanente). */
export function textoDosRedirecionamentos(mesclas: readonly Mescla[]): string {
  const linhas = mesclas.flatMap((m) => m.variantes.map((v) => `/p/${v.produto} /p/${m.id} 301`));
  return `# Endereços antigos dos cintos mesclados na fase 7b (scripts/conteudo/mesclar-cintos.ts).\n${linhas.join('\n')}\n`;
}

/** Até quantos caracteres uma linha terminada em ":" é subtítulo; mais longa, é a frase que apresenta a lista. */
const LIMITE_DO_SUBTITULO = 40;

const ehSubtitulo = (linha: string) => linha.endsWith(':') && linha.length <= LIMITE_DO_SUBTITULO;

/**
 * Converte uma descrição de hoje para os estilos fixos (spec da 7b, §3.3). A heurística não é perfeita, e o João revisa
 * no painel:
 * - linha curta (até 40 caracteres) terminada em ":" vira subtítulo, sem os dois-pontos; a mais longa fica no parágrafo;
 * - as linhas logo abaixo (pulando as em branco logo depois) viram lista, sem o ";" do fim, se forem duas ou mais;
 *   uma linha só continua parágrafo. A lista acaba na linha em branco ou no próximo subtítulo;
 * - linhas que já começam com "## " ou "- " ficam como estão.
 */
export function converterDescricao(texto: string): string {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim());
  const blocos: string[][] = [];
  let paragrafo: string[] = [];
  const fecharParagrafo = () => {
    if (paragrafo.length > 0) blocos.push(paragrafo);
    paragrafo = [];
  };
  for (let i = 0; i < linhas.length; ) {
    const linha = linhas[i];
    if (linha === '') {
      fecharParagrafo();
      i += 1;
      continue;
    }
    if (linha.startsWith('## ') || linha.startsWith('- ') || !linha.endsWith(':')) {
      paragrafo.push(linha);
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < linhas.length && linhas[j] === '') j += 1;
    const itens: string[] = [];
    while (j < linhas.length && linhas[j] !== '' && !ehSubtitulo(linhas[j])) itens.push(linhas[j++]);
    if (ehSubtitulo(linha)) {
      fecharParagrafo();
      blocos.push([`## ${linha.slice(0, -1).trim()}`]);
    } else {
      paragrafo.push(linha);
      fecharParagrafo();
    }
    if (itens.length >= 2) blocos.push(itens.map((item) => `- ${item.replace(/;$/, '')}`));
    else if (itens.length === 1) blocos.push(itens);
    i = j;
  }
  fecharParagrafo();
  return blocos.map((bloco) => bloco.join('\n')).join('\n\n');
}

/** Todas as descrições convertidas, sem mexer no conteúdo recebido. */
export function converterDescricoes(conteudo: Conteudo): Conteudo {
  return { ...conteudo, produtos: conteudo.produtos.map((p) => ({ ...p, descricao: converterDescricao(p.descricao) })) };
}
````

Crie `scripts/mesclar-cintos.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';
import { escreverConteudo } from '../src/lib/conteudo/escrever';
import { validarConteudo } from '../src/lib/conteudo/validar';
import { converterDescricoes, ErroDaMescla, MESCLAS_DOS_CINTOS, mesclarProdutos } from './conteudo/mesclar-cintos';

/**
 * Fase 7b, uma vez só: junta os 8 cintos em 4 produtos (a cinta vira variante) e converte as descrições para os estilos
 * fixos. Lê a pasta, confere tudo e só então grava; com qualquer problema, não grava nada.
 *
 *   npx tsx scripts/mesclar-cintos.ts content
 *   npx tsx scripts/mesclar-cintos.ts scripts/fixtures/conteudo-inicial
 */
const dir = path.resolve(process.argv[2] ?? 'content');
const { conteudo, problemas } = lerConteudo(dir);
if (!conteudo || problemas.some((p) => p.nivel === 'erro')) {
  console.error(`O conteúdo de ${dir} tem erros; corrija antes:\n${formatarProblemas(problemas.filter((p) => p.nivel === 'erro'))}`);
  process.exit(1);
}

let resultado: ReturnType<typeof mesclarProdutos>;
try {
  resultado = mesclarProdutos(conteudo, MESCLAS_DOS_CINTOS);
} catch (e) {
  if (!(e instanceof ErroDaMescla)) throw e;
  console.error(`Nada foi gravado: ${e.message}`);
  process.exit(1);
}

const final = converterDescricoes(resultado.conteudo);
const fotos = new Set(fs.readdirSync(path.join(dir, 'fotos')));
const erros = validarConteudo(final, fotos).filter((p) => p.nivel === 'erro');
if (erros.length > 0) {
  console.error(`Nada foi gravado: o resultado teria erros.\n${formatarProblemas(erros)}`);
  process.exit(1);
}

escreverConteudo(dir, final);
for (const id of resultado.apagados) fs.rmSync(path.join(dir, 'produtos', `${id}.json`));
console.log(`${resultado.apagados.length} cintos viraram ${MESCLAS_DOS_CINTOS.length} produtos: ${MESCLAS_DOS_CINTOS.map((m) => m.id).join(', ')}.`);
console.log(`Descrições convertidas: ${final.produtos.filter((p, i) => p.descricao !== resultado.conteudo.produtos[i].descricao).length} de ${final.produtos.length}.`);
console.log(`Agora ${final.produtos.length} produtos. Confira com: npx tsx scripts/validar-conteudo.ts ${path.relative(process.cwd(), dir) || '.'}`);
````

- [ ] **Passo 4: rode e veja passar, e experimente numa cópia do conteúdo**

```bash
npx vitest run scripts/conteudo/mesclar-cintos.test.ts
npx tsc --noEmit
npx vitest run
rm -rf /tmp/copia-content && cp -r content /tmp/copia-content
npx tsx scripts/mesclar-cintos.ts /tmp/copia-content
npx tsx scripts/mesclar-cintos.ts /tmp/copia-content
git status --short content
```

Esperado: `Test Files  1 passed (1)` e `Tests  10 passed (10)`; `tsc` sem saída; suíte com `Test Files  149 passed (149)` e `Tests  1376 passed (1376)`. A primeira rodada na cópia diz `7 cintos viraram 3 produtos: cinto-para-carpinteiro-couro-cromo, cinto-para-carpinteiro-couro-atanado, cinto-para-eletricista-couro-atanado.`, `Descrições convertidas: 10 de 12.` e `Agora 12 produtos.`; a segunda para com `Nada foi gravado: Produto não encontrado: cinto-para-carpinteiro-couro-cromo-e-polipropileno (REF 1727). Os cintos já foram mesclados?`. O `content/` de verdade não muda (`git status` sem nada). Abra `/tmp/copia-content/produtos/cinto-para-eletricista-couro-atanado.json` e confira as 3 variantes, com as REFs 894, 1548 e 1549 e uma foto ligada a cada uma.

- [ ] **Passo 5: commit**

```bash
git add scripts/conteudo scripts/mesclar-cintos.ts
git commit -m "feat: script da fase 7b que junta os 8 cintos em 4 produtos (a cinta vira variante, com as fotos ligadas) e converte as descrições para os estilos fixos; confere tudo antes de gravar"
```

---

### Task 11: a cópia fixa mesclada, os endereços antigos e os testes ponta a ponta

A cópia fixa do conteúdo inicial é o gabarito dos testes ponta a ponta: ela passa pela mesma mescla que o conteúdo de verdade vai ter, para os e2e cobrirem variantes, Sortidas e a descrição formatada. Ela tinha duas REFs diferentes do catálogo (15491 e 16911, que o João corrigiu no painel para 1549 e 1691): a trava do script parou na primeira, e as duas são acertadas antes. Os 7 endereços antigos passam a redirecionar pelo `public/_redirects` (301), que o build copia para o `out/`; o servidor local dos testes passa a seguir o mesmo arquivo, como a Cloudflare.

**Arquivos:**
- Criar: `public/_redirects`, `scripts/servidor/estatico.test.ts`
- Modificar: `scripts/servidor/estatico.ts`, a cópia fixa (`scripts/fixtures/conteudo-inicial`, pelo script)
- Testes que mudam: `scripts/conteudo/mesclar-cintos.test.ts`, `scripts/importar/curadoria.test.ts`, `scripts/pdf/gerar.test.ts`, `e2e/produto.spec.ts`, `e2e/pedido.spec.ts`, `e2e/celular.spec.ts`, `e2e/vitrine.spec.ts`, `e2e/seo.spec.ts`, `e2e/painel/telas/layout.spec.ts`

**Interfaces:**
- Consome: `MESCLAS_DOS_CINTOS` e `textoDosRedirecionamentos` (Task 10); `PASTA_DA_COPIA_FIXA`.
- Produz: `type Redirecionamento = { origem: string; destino: string; status: number }` e `lerRedirecionamentos(texto: string): Redirecionamento[]` em `scripts/servidor/estatico.ts` (`#` é comentário; sem status, 302, como na Cloudflare); `servirEstatico` responde o redirecionamento antes de procurar o arquivo.

- [ ] **Passo 1: escreva os testes**

Crie `scripts/servidor/estatico.test.ts`:

````ts
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lerRedirecionamentos, servirEstatico } from './estatico';

describe('lerRedirecionamentos', () => {
  it('uma regra por linha, com o status (302 quando falta); comentários e linhas em branco ficam de fora', () => {
    expect(lerRedirecionamentos('# Endereços antigos\n/p/velho /p/novo 301\n\n  /a   /b  \n')).toEqual([
      { origem: '/p/velho', destino: '/p/novo', status: 301 },
      { origem: '/a', destino: '/b', status: 302 },
    ]);
  });
});

describe('servirEstatico', () => {
  let raiz: string;
  let servidor: http.Server;
  let base: string;

  beforeAll(async () => {
    raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'estatico-'));
    fs.mkdirSync(path.join(raiz, 'p'));
    fs.writeFileSync(path.join(raiz, 'p', 'novo.html'), '<h1>Novo</h1>');
    fs.writeFileSync(path.join(raiz, '_redirects'), '/p/velho /p/novo 301\n');
    servidor = http.createServer((req, res) => servirEstatico(raiz, req, res));
    await new Promise<void>((pronto) => servidor.listen(0, pronto));
    base = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((fechado) => servidor.close(fechado));
    fs.rmSync(raiz, { recursive: true, force: true });
  });

  it('segue o _redirects do out/, como a Cloudflare, e o endereço novo responde', async () => {
    const velho = await fetch(`${base}/p/velho`, { redirect: 'manual' });
    expect(velho.status).toBe(301);
    expect(velho.headers.get('location')).toBe('/p/novo');
    const novo = await fetch(`${base}/p/novo`);
    expect(novo.status).toBe(200);
    expect(await novo.text()).toBe('<h1>Novo</h1>');
  });
});
````

````diff
diff --git a/scripts/conteudo/mesclar-cintos.test.ts b/scripts/conteudo/mesclar-cintos.test.ts
index dd1d5f9..259dc21 100644
--- a/scripts/conteudo/mesclar-cintos.test.ts
+++ b/scripts/conteudo/mesclar-cintos.test.ts
@@ -1,5 +1,9 @@
+import fs from 'node:fs';
+import path from 'node:path';
 import { describe, expect, it } from 'vitest';
+import { lerConteudo } from '../../src/lib/conteudo/carregar';
 import type { Conteudo } from '../../src/lib/conteudo/esquemas';
+import { PASTA_DA_COPIA_FIXA } from '../teste/build-de-teste';
 import { conteudoExemplo, FOTOS_EXEMPLO, produtoExemplo } from '../../src/lib/conteudo/exemplo';
 import { validarConteudo } from '../../src/lib/conteudo/validar';
 import { converterDescricao, converterDescricoes, ErroDaMescla, MESCLAS_DOS_CINTOS, mesclarProdutos, textoDosRedirecionamentos, type Mescla } from './mesclar-cintos';
@@ -135,6 +139,23 @@ describe('mesclarProdutos', () => {
   });
 });
 
+describe('a mescla feita', () => {
+  it('o public/_redirects leva os 7 endereços antigos aos produtos novos', () => {
+    expect(fs.readFileSync(path.resolve('public/_redirects'), 'utf8')).toBe(textoDosRedirecionamentos(MESCLAS_DOS_CINTOS));
+  });
+
+  it('a cópia fixa do conteúdo inicial (o gabarito dos testes ponta a ponta) já passou pela mescla', () => {
+    const { conteudo } = lerConteudo(path.resolve(PASTA_DA_COPIA_FIXA));
+    const ids = conteudo!.produtos.map((p) => p.id);
+    expect(ids).toHaveLength(12);
+    for (const mescla of MESCLAS_DOS_CINTOS) {
+      expect(ids).toContain(mescla.id);
+      for (const v of mescla.variantes) expect(ids).not.toContain(v.produto);
+    }
+    expect(conteudo!.config.catalogo.destaqueInicio).toBe('cinto-para-carpinteiro-couro-cromo');
+  });
+});
+
 describe('converterDescricao', () => {
   it('linha curta terminada em ":" vira subtítulo, e as linhas logo abaixo viram lista (sem o ";" do fim)', () => {
     expect(converterDescricao('Bainha de couro.\nCaracterísticas:\n\nCouro de ótima qualidade;\nCostura dupla;\nAnatômica.\n\nCuidados:\nLimpe;\nGuarde.')).toBe(
````

O teste da curadoria passa a dizer que a cópia fixa é a importação mais a mescla:

````diff
diff --git a/scripts/importar/curadoria.test.ts b/scripts/importar/curadoria.test.ts
index a0ca42a..aac798a 100644
--- a/scripts/importar/curadoria.test.ts
+++ b/scripts/importar/curadoria.test.ts
@@ -3,6 +3,7 @@ import { describe, expect, it } from 'vitest';
 import { lerConteudo } from '../../src/lib/conteudo/carregar';
 import { esquemaProduto, type Conteudo, type Produto } from '../../src/lib/conteudo/esquemas';
 import { validarConteudo } from '../../src/lib/conteudo/validar';
+import { MESCLAS_DOS_CINTOS } from '../conteudo/mesclar-cintos';
 import { curadoria, IDS_ESPERADOS } from './curadoria';
 
 function produtosDaCuradoria(): Produto[] {
@@ -78,19 +79,24 @@ describe('curadoria', () => {
 });
 
 describe('conteúdo inicial importado (cópia fixa em scripts/fixtures)', () => {
-  // O `content/` de hoje muda pelo painel; a cópia fixa é o que a importação gerou e é ela que tem de bater com a curadoria.
+  // O `content/` de hoje muda pelo painel; a cópia fixa é o que a importação gerou, mais a mescla dos cintos da fase 7b
+  // (scripts/mesclar-cintos.ts), e é ela que tem de bater com a curadoria.
+  const absorvidos = new Map(MESCLAS_DOS_CINTOS.flatMap((m) => m.variantes.map((v) => [v.produto, m] as const)));
+
   it('bate com a curadoria: textos, fichas, grades, pontos e marcadores', () => {
     const { conteudo, problemas } = lerConteudo(path.resolve('scripts/fixtures/conteudo-inicial'));
     expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
     const { config, linhas, categorias, cores, produtos } = conteudo!;
+    const destaque = absorvidos.get(curadoria.config.catalogo.destaqueInicio)?.id ?? curadoria.config.catalogo.destaqueInicio;
     expect({ config, linhas, categorias, cores }).toEqual({
-      config: curadoria.config,
+      config: { ...curadoria.config, catalogo: { ...curadoria.config.catalogo, destaqueInicio: destaque } },
       linhas: curadoria.linhas,
       categorias: curadoria.categorias,
       cores: curadoria.cores,
     });
-    expect(produtos.map((p) => p.id).sort()).toEqual([...IDS_ESPERADOS].sort());
+    expect(produtos.map((p) => p.id).sort()).toEqual([...IDS_ESPERADOS.filter((id) => !absorvidos.has(id)), ...MESCLAS_DOS_CINTOS.map((m) => m.id)].sort());
     for (const [id, cur] of Object.entries(curadoria.produtos)) {
+      if (absorvidos.has(id)) continue;
       const p = produtos.find((x) => x.id === id)!;
       expect(
         {
@@ -116,4 +122,16 @@ describe('conteúdo inicial importado (cópia fixa em scripts/fixtures)', () =>
       });
     }
   });
+
+  it('os cintos mesclados: a cinta virou variante, com a REF, a foto e os pontos de cada um', () => {
+    const { conteudo } = lerConteudo(path.resolve('scripts/fixtures/conteudo-inicial'));
+    for (const mescla of MESCLAS_DOS_CINTOS) {
+      const p = conteudo!.produtos.find((x) => x.id === mescla.id)!;
+      const primeira = curadoria.produtos[mescla.variantes[0].produto];
+      expect(p.grade.principal?.valores, mescla.id).toEqual(mescla.variantes.map((v) => ({ id: v.valor.id, rotulo: v.valor.rotulo, ref: v.ref })));
+      expect(p.fotos.map((f) => f.variante), mescla.id).toEqual(mescla.variantes.map((v) => v.valor.id));
+      expect(p.resumo, mescla.id).toBe(primeira.resumo);
+      expect(p.fotos[0].pontos, mescla.id).toEqual(primeira.pontos ?? []);
+    }
+  });
 });
````

````diff
diff --git a/scripts/pdf/gerar.test.ts b/scripts/pdf/gerar.test.ts
index f58e013..5ec5b97 100644
--- a/scripts/pdf/gerar.test.ts
+++ b/scripts/pdf/gerar.test.ts
@@ -186,26 +186,30 @@ describe('gerarPdfs com o conteúdo de exemplo', () => {
 });
 
 describe('gerarPdfs com o conteúdo inicial (cópia fixa, não o content/ de hoje)', () => {
-  it('os 16 produtos iniciais: 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
+  it('os 12 produtos da cópia fixa (16 iniciais, com os cintos mesclados): 3 PDFs, todas as páginas e o completo com no máximo 8 MB (spec §4)', { timeout: 120_000 }, async () => {
     const c = obterConteudo(CONTEUDO_INICIAL);
     const dir = criarDiretorioTemporario('pdfs-reais-');
     const recursos = await prepararRecursosPdf(path.join(CONTEUDO_INICIAL, 'fotos'),path.resolve('public/marca/logo-completo-clara.svg'), path.join(dir, 'cache'));
     const destinoDir = path.join(dir, 'pdf');
     const gerados = await gerarPdfs(c, { ...recursos, destinoDir, geradoEm: GERADO_EM, env: ENV });
     expect(gerados.map((g) => [g.arquivo, g.paginas])).toEqual([
-      ['catalogo-completo.pdf', 12],
-      ['linha-profissional.pdf', 8],
+      ['catalogo-completo.pdf', 10],
+      ['linha-profissional.pdf', 6],
       ['linha-pet.pdf', 6],
     ]);
     expect(gerados[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
     for (const pdf of gerados) expect(avisoDePaginas(pdf), pdf.arquivo).toBeNull();
 
     const completo = await lerPdf(fs.readFileSync(path.join(destinoDir, 'catalogo-completo.pdf')));
-    expect(completo.paginas).toHaveLength(12);
+    expect(completo.paginas).toHaveLength(10);
     const texto = completo.paginas.join(' ');
     for (const produto of c.produtos) expect(texto, produto.id).toContain(produto.nome.toUpperCase());
     expect(texto).toContain('REFS. 1593–1782');
     expect(texto).toContain('Nº 14 1782 4 × 81 cm');
+    // O cinto mesclado sai com a tabela Cinta / Ref. (spec da 7b, §3.1); as fotos das variantes entram com o PDF novo (7c).
+    expect(texto).toContain('REFS. 1727 · 1690 CINTO PARA CARPINTEIRO EM COURO CROMO');
+    expect(texto).toContain('CINTA REF. Polipropileno 1727 Couro 1690');
+    expect(texto).toContain('COR Preto · Amarelo · Verde-musgo · Azul · Vermelho · Lilás · Rosa · Verde · ou sortidas');
   });
 });
 
````

Os e2e: os ids e os números novos (12 produtos; 6 na Linha Profissional), o fluxo do pedido com o cinto de variantes e as Sortidas da coleira na mensagem do WhatsApp, e os testes novos de variantes, endereço antigo, descrição formatada e da grade em 320 px.

````diff
diff --git a/e2e/produto.spec.ts b/e2e/produto.spec.ts
index 73c0a23..0f678d0 100644
--- a/e2e/produto.spec.ts
+++ b/e2e/produto.spec.ts
@@ -7,22 +7,27 @@ async function semViolacoesGraves(page: Page) {
   expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
 }
 
-const CINTO = '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno';
+const CINTO = '/p/cinto-para-carpinteiro-couro-cromo';
 const COLEIRA = '/p/coleira-dupla-de-polipropileno';
+/** Os textos alternativos das fotos das duas variantes do cinto mesclado (na cópia fixa). */
+const FOTO_POLIPROPILENO = 'Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno';
+const FOTO_COURO = 'Cinto para Carpinteiro Rebitado em Couro Vermelho';
 
 test.describe('produto', () => {
-  test('cinto da ref. 1727: trilha, REF, ficha e pontos de anatomia que destacam a legenda', async ({ page }) => {
+  test('cinto mesclado (REFs 1727 e 1690): trilha, REFs, ficha, tabela de referências e pontos que destacam a legenda', async ({ page }) => {
     await page.goto(CINTO);
-    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno');
+    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo');
     const trilha = page.getByRole('navigation', { name: 'Trilha' });
     await expect(trilha.getByRole('link', { name: 'Linha Profissional' })).toHaveAttribute('href', '/linha/profissional');
     await expect(trilha.getByRole('link', { name: 'Cintos para Carpinteiro' })).toHaveAttribute(
       'href',
       '/linha/profissional?categoria=cintos-carpinteiro',
     );
-    await expect(page.getByRole('main').getByText('REF. 1727')).toBeVisible();
+    await expect(page.getByRole('main').getByText('REFS. 1727 · 1690')).toBeVisible();
     await expect(page.getByRole('table', { name: 'Ficha técnica' }).getByRole('row', { name: /Porta-pregos/ })).toBeVisible();
-    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);
+    const referencias = page.getByRole('table', { name: 'Referências' });
+    await expect(referencias.getByRole('columnheader')).toHaveText(['Cinta', 'Ref.']);
+    await expect(referencias.getByRole('rowheader')).toHaveText(['Polipropileno', 'Couro']);
 
     const ponto = page.getByRole('button', { name: /^Ponto A:/ });
     await ponto.click();
@@ -31,6 +36,40 @@ test.describe('produto', () => {
     await semViolacoesGraves(page);
   });
 
+  test('variantes: a foto leva o nome e a REF, a grade mostra a miniatura e mexer numa variante leva a galeria à foto dela', async ({ page }) => {
+    await page.goto(CINTO);
+    const principal = page.getByRole('main');
+    await expect(principal.getByRole('img', { name: FOTO_POLIPROPILENO })).toBeVisible();
+    await expect(principal.getByText('Polipropileno · Ref. 1727')).toBeVisible();
+    const grade = page.getByRole('region', { name: 'Grade de pedido' });
+    const lista = grade.getByRole('list', { name: 'Cinta' });
+    await expect(lista.locator('img')).toHaveCount(2);
+    await grade.getByRole('button', { name: 'Aumentar Couro' }).click();
+    await expect(principal.getByRole('img', { name: FOTO_COURO })).toBeVisible();
+    await expect(principal.getByText('Couro · Ref. 1690')).toBeVisible();
+    await semViolacoesGraves(page);
+  });
+
+  test('quem chega pela busca com ?ref= da variante abre na foto dela, com a linha da grade destacada', async ({ page }) => {
+    await page.goto(`${CINTO}?ref=1690`);
+    await expect(page.getByRole('main').getByRole('img', { name: FOTO_COURO })).toBeVisible();
+    await expect(page.getByRole('main').getByText('Couro · Ref. 1690')).toBeVisible();
+    await expect(page.getByRole('region', { name: 'Grade de pedido' }).locator('[aria-current="true"]:visible')).toContainText('Couro');
+  });
+
+  test('os endereços antigos dos cintos levam ao produto mesclado', async ({ page }) => {
+    await page.goto('/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro');
+    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-couro-cromo$/);
+    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo');
+  });
+
+  test('a descrição formatada: subtítulos no estilo do site e listas', async ({ page }) => {
+    await page.goto('/p/bainha-couro-para-facao');
+    const principal = page.getByRole('main');
+    await expect(principal.getByRole('heading', { level: 2, name: 'Características' })).toBeVisible();
+    await expect(principal.getByRole('listitem').filter({ hasText: 'Costurada com linha sintética' })).toBeVisible();
+  });
+
   test('coleira de polipropileno: tabela Tamanho · Ref. · Medida e ?ref= destaca a linha', async ({ page }) => {
     await page.goto(`${COLEIRA}?ref=1596`);
     const tabela = page.getByRole('table', { name: 'Medidas' });
````

````diff
diff --git a/e2e/pedido.spec.ts b/e2e/pedido.spec.ts
index 373e916..734578a 100644
--- a/e2e/pedido.spec.ts
+++ b/e2e/pedido.spec.ts
@@ -1,7 +1,7 @@
 import { expect, test, type Locator, type Page } from '@playwright/test';
 import { interceptarSaidas, linksAbertos, preencherAteValer, semearPedido, semViolacoesGraves } from './apoio-pedido';
 
-const CINTO = 'Cinto para Carpinteiro Rebitado em Couro Vermelho';
+const CINTO = 'Cinto para Carpinteiro em Couro Cromo';
 const COLEIRA = 'Coleira Dupla de Polipropileno';
 const COLEIRA_COURO = 'Coleira de Couro Natural Atanado sem Destorcedor';
 
@@ -11,20 +11,21 @@ const MENSAGEM = [
   'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
   'Cidade: Chapecó/SC · Contato: Maria',
   '',
-  `*1) ${CINTO}* (Ref. 1690)`,
-  'Quantidade: 6 un.',
+  `*1) ${CINTO}*`,
+  'Couro (Ref. 1690): 6 un.',
+  'Subtotal: 6 un.',
   '',
   `*2) ${COLEIRA}*`,
   'Nº 05 (Ref. 1596): Preto 10 · Vermelho 5',
   'Nº 06 (Ref. 1597): Preto 10 · Azul 6',
-  'Nº 08 (Ref. 1599): Rosa 4',
-  'Subtotal: 35 un.',
+  'Nº 08 (Ref. 1599): Rosa 4 · Sortidas 10',
+  'Subtotal: 45 un.',
   '',
   `*3) ${COLEIRA_COURO}* (Ref. 12)`,
   'Nº 08: 4 un.',
   'Subtotal: 4 un.',
   '',
-  '*Total: 45 un. em 3 produtos*',
+  '*Total: 55 un. em 3 produtos*',
   'Obs.: entregar junto com o pedido anterior',
 ].join('\n');
 
@@ -53,6 +54,9 @@ async function montarColeiraNaPlanilha(page: Page, grade: Locator) {
   await page.keyboard.press('Backspace');
   await expect(celula('Nº 08, Rosa')).toHaveValue('');
   await page.keyboard.type('4');
+  // A última coluna é a das Sortidas (spec da 7b, §3.2).
+  await celula('Nº 08, Sortidas').click();
+  await page.keyboard.type('10');
   // Clicar numa célula preenchida e digitar substitui o valor (8 → 6).
   await celula('Nº 06, Azul').click();
   await page.keyboard.type('6');
@@ -75,6 +79,9 @@ async function montarColeiraNaSanfona(grade: Locator) {
   await expect(campo('Nº 06, Azul')).toHaveValue('6');
   await faixa('Rosa').click();
   await campo('Nº 08, Rosa').fill('4');
+  // A última faixa é a das Sortidas (spec da 7b, §3.2).
+  await faixa('Sortidas').click();
+  await campo('Nº 08, Sortidas').fill('10');
 }
 
 test.describe('pedido do lojista', () => {
@@ -84,15 +91,15 @@ test.describe('pedido do lojista', () => {
     await page.clock.setFixedTime(new Date('2026-10-01T14:32:00-03:00'));
     await interceptarSaidas(page);
 
-    // Início → Linha Profissional → cinto sem eixos.
+    // Início → Linha Profissional → cinto com a cinta como variante (Polipropileno ou Couro).
     await page.goto('/');
     await page.getByRole('link', { name: 'Montar pedido →' }).click();
     await expect(page).toHaveURL(/\/linha\/profissional$/);
-    await page.getByRole('article').filter({ hasText: CINTO }).getByRole('link', { name: '+ Adicionar' }).click();
-    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro#grade$/);
+    await page.getByRole('article').filter({ hasText: CINTO }).getByRole('link', { name: '+ Montar grade' }).click();
+    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-couro-cromo#grade$/);
     let grade = gradeDe(page);
     const adicionarCinto = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
-    await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '6', adicionarCinto);
+    await preencherAteValer(grade.getByRole('textbox', { name: 'Couro' }), '6', adicionarCinto);
     await adicionarCinto.click();
     await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
     await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();
@@ -103,7 +110,7 @@ test.describe('pedido do lojista', () => {
     grade = gradeDe(page);
     if (isMobile) await montarColeiraNaSanfona(grade);
     else await montarColeiraNaPlanilha(page, grade);
-    await grade.getByRole('button', { name: 'Adicionar ao pedido (35 un.)' }).click();
+    await grade.getByRole('button', { name: 'Adicionar ao pedido (45 un.)' }).click();
     await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();
 
     // Coleira de couro com um eixo: Nº 08 pelo botão "+".
@@ -117,7 +124,7 @@ test.describe('pedido do lojista', () => {
     await page.getByRole('link', { name: 'Pedido, 3 produtos', exact: true }).click();
     await expect(page).toHaveURL(/\/pedido$/);
     await expect(page.getByRole('heading', { level: 3 })).toHaveText([CINTO, COLEIRA, COLEIRA_COURO]);
-    await expect(page.getByText('3 produtos · 45 un.')).toBeVisible();
+    await expect(page.getByText('3 produtos · 55 un.')).toBeVisible();
     await page.getByRole('textbox', { name: 'Nome da loja ou razão social' }).fill('Pet Shop Exemplo Ltda');
     await page.getByRole('textbox', { name: /^CNPJ/ }).fill('11.222.333/0001-81');
     await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
@@ -134,7 +141,7 @@ test.describe('pedido do lojista', () => {
   });
 
   test('o pedido e os dados da loja sobrevivem a uma recarga, e a grade começa pelo pedido', async ({ page }) => {
-    await page.goto('/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro');
+    await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
     const grade = gradeDe(page);
     const adicionar = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
     await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionar);
@@ -186,7 +193,7 @@ test.describe('pedido do lojista', () => {
 
   test('a página do pedido passa no axe, com itens e com os erros do formulário à vista', async ({ page }) => {
     await semearPedido(page, [
-      { produtoId: 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro', nome: CINTO, quantidades: { _: 6 } },
+      { produtoId: 'cinto-para-carpinteiro-couro-cromo', nome: CINTO, quantidades: { couro: 6 } },
       { produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10, 'n-06|azul': 6 } },
     ]);
     await page.goto('/pedido');
````

````diff
diff --git a/e2e/celular.spec.ts b/e2e/celular.spec.ts
index 2fa2423..24f898e 100644
--- a/e2e/celular.spec.ts
+++ b/e2e/celular.spec.ts
@@ -9,9 +9,9 @@ const ITENS_DO_PEDIDO: ItemSalvo[] = [
     quantidades: { 'n-05|preto': 10, 'n-05|vermelho': 5, 'n-06|azul': 6 },
   },
   {
-    produtoId: 'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
-    nome: 'Cinto para Eletricista',
-    quantidades: { _: 2 },
+    produtoId: 'cinto-para-eletricista-couro-atanado',
+    nome: 'Cinto para Eletricista em Couro Atanado',
+    quantidades: { 'polipropileno-com-fecho-cor-pinhao': 2 },
   },
 ];
 
@@ -24,8 +24,8 @@ test.describe('celular', () => {
       '/linha/profissional',
       '/linha/pet',
       '/p/coleira-dupla-de-polipropileno?ref=1596',
-      '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno',
-      '/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
+      '/p/cinto-para-carpinteiro-couro-cromo',
+      '/p/cinto-para-eletricista-couro-atanado?ref=1549',
       '/pedido',
     ]) {
       test(`${rota} não rola na horizontal com ${largura} px`, async ({ page }) => {
@@ -79,8 +79,21 @@ test.describe('celular', () => {
     }
   }
 
+  test('na grade com a miniatura das variantes, em 320 px o nome cabe inteiro e os botões descem para a linha de baixo', async ({ page }) => {
+    await page.setViewportSize({ width: 320, height: 740 });
+    await page.goto('/p/cinto-para-eletricista-couro-atanado');
+    const lista = page.getByRole('list', { name: 'Cinta' });
+    for (const rotulo of ['Polipropileno com fivela', 'Couro', 'Polipropileno com fecho, cor pinhão']) {
+      const nome = lista.getByText(rotulo, { exact: true });
+      expect(await nome.evaluate((el) => el.scrollWidth <= el.clientWidth), rotulo).toBe(true);
+      const caixaDoNome = (await nome.boundingBox())!;
+      const menos = (await lista.getByRole('button', { name: `Diminuir ${rotulo}` }).boundingBox())!;
+      expect(menos.y, rotulo).toBeGreaterThanOrEqual(caixaDoNome.y + caixaDoNome.height);
+    }
+  });
+
   test('na página de produto, trilha, pontos, busca, pedido e grade têm alvo de pelo menos 44 px', async ({ page }) => {
-    await page.goto('/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno');
+    await page.goto('/p/cinto-para-carpinteiro-couro-cromo');
     const trilha = page.getByRole('navigation', { name: 'Trilha' });
     const alvos = [
       trilha.getByRole('link', { name: 'Linha Profissional' }),
@@ -88,9 +101,10 @@ test.describe('celular', () => {
       page.getByRole('button', { name: /^Ponto A:/ }),
       page.getByRole('button', { name: 'Buscar produto ou REF' }),
       page.getByRole('link', { name: /^Pedido,/ }),
-      page.getByRole('button', { name: 'Diminuir Quantidade' }),
-      page.getByRole('textbox', { name: 'Quantidade' }),
-      page.getByRole('button', { name: 'Aumentar Quantidade' }),
+      page.getByRole('button', { name: 'Foto 2 de 2: Couro' }),
+      page.getByRole('button', { name: 'Diminuir Polipropileno' }),
+      page.getByRole('textbox', { name: 'Polipropileno' }),
+      page.getByRole('button', { name: 'Aumentar Polipropileno' }),
       page.getByRole('button', { name: /^Adicionar ao pedido/ }),
     ];
     for (const alvo of alvos) {
````

````diff
diff --git a/e2e/vitrine.spec.ts b/e2e/vitrine.spec.ts
index a0fc04f..359af9a 100644
--- a/e2e/vitrine.spec.ts
+++ b/e2e/vitrine.spec.ts
@@ -19,7 +19,7 @@ test.describe('início', () => {
   test('a seta "ver todos" fica no último cartão de cada linha e leva para a linha', async ({ page }) => {
     await page.goto('/');
     const profissional = page.getByRole('region', { name: /linha profissional/i });
-    const seta = profissional.getByRole('article').last().getByRole('link', { name: 'Ver todos os 10 produtos da Linha Profissional' });
+    const seta = profissional.getByRole('article').last().getByRole('link', { name: 'Ver todos os 6 produtos da Linha Profissional' });
     await expect(seta).toBeVisible();
     await expect(page.getByRole('region', { name: /linha pet/i }).getByRole('link', { name: 'Ver todos os 6 produtos da Linha Pet' })).toBeVisible();
     // A seta fica por cima da borda direita do cartão, centrada na altura da foto.
@@ -35,7 +35,7 @@ test.describe('início', () => {
     await page.goto('/');
     const destaque = page.locator('figure').filter({ has: page.getByRole('link', { name: /^Ver (?!todos)/ }) });
     await expect(destaque).toBeVisible();
-    await expect(destaque.getByText('REF. 1727')).toBeVisible();
+    await expect(destaque.getByText('REFS. 1727 · 1690')).toBeVisible();
     await expect.poll(() => destaque.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/-\d+\.webp$/);
   });
 
@@ -75,7 +75,7 @@ test.describe('linha', () => {
   test('Linha Profissional filtra por categoria e mantém o filtro ao recarregar', async ({ page }) => {
     await page.goto('/linha/profissional');
     await expect(page.getByRole('heading', { level: 1 })).toHaveText(/linha profissional/i);
-    await expect(page.getByRole('article')).toHaveCount(10);
+    await expect(page.getByRole('article')).toHaveCount(6);
     await page.getByRole('button', { name: 'Bainhas para Facão' }).click();
     await expect(page.getByRole('article')).toHaveCount(2);
     await expect(page).toHaveURL(/\?categoria=bainhas$/);
````

````diff
diff --git a/e2e/seo.spec.ts b/e2e/seo.spec.ts
index 4bdad3e..5cf5c96 100644
--- a/e2e/seo.spec.ts
+++ b/e2e/seo.spec.ts
@@ -29,9 +29,9 @@ test.describe('SEO e índices', () => {
     );
   });
 
-  test('sitemap.xml lista o início, as linhas e os 16 produtos, sem a linha "em breve"', async ({ request }) => {
+  test('sitemap.xml lista o início, as linhas e os 12 produtos, sem a linha "em breve"', async ({ request }) => {
     const xml = await (await request.get('/sitemap.xml')).text();
-    expect(xml.match(/<loc>/g)).toHaveLength(19);
+    expect(xml.match(/<loc>/g)).toHaveLength(15);
     expect(xml).toContain('<loc>http://localhost:4173/p/coleira-dupla-de-polipropileno</loc>');
     expect(xml).toContain('<loc>http://localhost:4173/linha/pet</loc>');
     expect(xml).not.toContain('pecuaria');
@@ -60,7 +60,7 @@ test.describe('SEO e índices', () => {
 
   test('catalogo.json e versao.json saem no build, com os PDFs gerados antes', async ({ request }) => {
     const catalogo = await (await request.get('/catalogo.json')).json();
-    expect(catalogo.produtos).toHaveLength(16);
+    expect(catalogo.produtos).toHaveLength(12);
     const coleira = catalogo.produtos.find((p: { id: string }) => p.id === 'coleira-dupla-de-polipropileno');
     // 13 tamanhos × (8 cores + as Sortidas).
     expect(coleira.celulas).toHaveLength(117);
@@ -69,7 +69,7 @@ test.describe('SEO e índices', () => {
       'linha-profissional.pdf',
       'linha-pet.pdf',
     ]);
-    // Spec §4: o PDF completo com os 16 produtos iniciais tem no máximo 8 MB.
+    // Spec §4: o PDF completo tem no máximo 8 MB.
     expect(catalogo.pdfs[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
     expect(catalogo.pdfs[0].atualizadoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
     const versao = await (await request.get('/versao.json')).json();
````

````diff
diff --git a/e2e/painel/telas/layout.spec.ts b/e2e/painel/telas/layout.spec.ts
index 5e12ba2..55738e0 100644
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -94,7 +94,7 @@ test.describe('acessibilidade e celular', () => {
   }
 
   test('no computador, ao lado da pré-visualização, a legenda do ponto de anatomia tem largura para escrever', async ({ page }) => {
-    await entrarNoPainel(page, '/admin/produto?id=cinto-para-carpinteiro-couro-cromo-e-polipropileno');
+    await entrarNoPainel(page, '/admin/produto?id=cinto-para-carpinteiro-couro-cromo');
     const foto = page.getByRole('region', { name: 'Fotos' }).getByRole('listitem').first();
     await foto.getByText(/^Pontos de anatomia/).click();
     const legenda = foto.getByLabel('Legenda do ponto A');
````

```bash
npx tsc --noEmit
```

Esperado: sem saída (o `next build` confere os tipos dos e2e).

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/servidor/estatico.test.ts scripts/conteudo/mesclar-cintos.test.ts scripts/importar/curadoria.test.ts scripts/pdf/gerar.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  7 failed | 25 passed (32)`: `lerRedirecionamentos` ainda não existe, não há `public/_redirects` e a cópia fixa ainda tem os 16 produtos.

- [ ] **Passo 3: implemente**

````diff
diff --git a/scripts/servidor/estatico.ts b/scripts/servidor/estatico.ts
index 4e83a08..6f7134f 100644
--- a/scripts/servidor/estatico.ts
+++ b/scripts/servidor/estatico.ts
@@ -18,6 +18,22 @@ const TIPOS: Record<string, string> = {
   '.pdf': 'application/pdf',
 };
 
+export type Redirecionamento = { origem: string; destino: string; status: number };
+
+/** As regras do `_redirects` da Cloudflare que o catálogo usa: "origem destino [status]" por linha (302 sem status); "#" é comentário. */
+export function lerRedirecionamentos(texto: string): Redirecionamento[] {
+  return texto.split(/\r?\n/).flatMap((linha) => {
+    const [origem, destino, status] = linha.trim().split(/\s+/);
+    if (!origem || !destino || origem.startsWith('#')) return [];
+    return [{ origem, destino, status: Number(status ?? 302) }];
+  });
+}
+
+function redirecionamentosDe(raiz: string): Redirecionamento[] {
+  const arquivo = path.join(raiz, '_redirects');
+  return fs.existsSync(arquivo) ? lerRedirecionamentos(fs.readFileSync(arquivo, 'utf8')) : [];
+}
+
 /** Resolve `/linha/pet` → `out/linha/pet.html`, `/` → `out/index.html`, como o Cloudflare Pages faz. */
 export function resolverArquivo(raiz: string, url: string): string | null {
   const caminho = decodeURIComponent(new URL(url, 'http://localhost').pathname);
@@ -28,8 +44,15 @@ export function resolverArquivo(raiz: string, url: string): string | null {
   return null;
 }
 
-/** Entrega o arquivo do `out/` que casa com a URL, ou a página 404 do site. */
+/** Entrega o arquivo do `out/` que casa com a URL, ou a página 404 do site. Antes, como a Cloudflare, segue o `_redirects`. */
 export function servirEstatico(raiz: string, req: http.IncomingMessage, res: http.ServerResponse): void {
+  const caminho = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
+  const regra = redirecionamentosDe(raiz).find((r) => r.origem === caminho);
+  if (regra) {
+    res.writeHead(regra.status, { location: regra.destino });
+    res.end();
+    return;
+  }
   const arquivo = resolverArquivo(raiz, req.url ?? '/');
   if (!arquivo) {
     const pagina404 = path.join(raiz, '404.html');
````

Crie `public/_redirects` (o mesmo texto que `textoDosRedirecionamentos(MESCLAS_DOS_CINTOS)` gera; o teste compara):

````
# Endereços antigos dos cintos mesclados na fase 7b (scripts/conteudo/mesclar-cintos.ts).
/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-cromo 301
/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro /p/cinto-para-carpinteiro-couro-cromo 301
/p/cinto-para-carpinteiro-couro-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301
/p/cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301
/p/cinto-para-eletricista-rebitado /p/cinto-para-eletricista-couro-atanado 301
/p/cinto-para-eletricista-rebitado-couro-natural /p/cinto-para-eletricista-couro-atanado 301
/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno /p/cinto-para-eletricista-couro-atanado 301
````

Acerte as duas REFs da cópia fixa e rode a mescla nela:

```bash
F=scripts/fixtures/conteudo-inicial/produtos
sed -i 's/"ref": "15491",/"ref": "1549",/' $F/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno.json
sed -i 's/"ref": "16911",/"ref": "1691",/' $F/cinto-para-eletricista-em-couro-cromo.json
npx tsx scripts/mesclar-cintos.ts scripts/fixtures/conteudo-inicial
npx tsx scripts/validar-conteudo.ts scripts/fixtures/conteudo-inicial
git status --short scripts/fixtures
```

Esperado: `7 cintos viraram 3 produtos: …`, `Descrições convertidas: 10 de 12.`, `Conteúdo válido: 12 produtos, 12 aviso(s).` (os avisos são os "a revisar"); no `git status`, o `config.json`, as 2 bainhas, as 6 coleiras e o `cinto-para-eletricista-em-couro-cromo.json` modificados, os 7 cintos absorvidos apagados e os 3 novos criados. As fotos não mudam.

- [ ] **Passo 4: rode e veja passar, com os e2e**

```bash
npx vitest run scripts/servidor/estatico.test.ts scripts/conteudo/mesclar-cintos.test.ts scripts/importar/curadoria.test.ts scripts/pdf/gerar.test.ts
npx tsc --noEmit
npx vitest run
npm run build:teste
npx playwright test --workers=4
```

Esperado: `Test Files  4 passed (4)` e `Tests  32 passed (32)`; `tsc` sem saída; suíte com `Test Files  150 passed (150)` e `Tests  1381 passed (1381)`; o build de teste passa; e2e com `128 passed` e `39 skipped`. Se os testes de tela do painel falharem com `net::ERR_NETWORK_IO_SUSPENDED`, rode de novo só eles (Restrições globais).

- [ ] **Passo 5: commit**

```bash
git add public/_redirects scripts/servidor scripts/conteudo scripts/importar scripts/pdf scripts/fixtures e2e
git commit -m "test: a cópia fixa passa pela mescla dos cintos (REFs 1549 e 1691 como no catálogo), os 7 endereços antigos redirecionam (public/_redirects, seguido pelo servidor de teste) e os testes ponta a ponta cobrem variantes, Sortidas e a descrição formatada"
```

---

### Task 12: documentação e as capturas do guia do painel

O guia do painel ganha os botões da descrição, a caixa "A foto N mostra", as Sortidas e o nome reservado; a operação ganha os endereços antigos; o README, a cópia fixa mesclada. As capturas saem do painel de verdade com a cópia fixa, e o exemplo da descrição passa a mostrar subtítulo, lista e negrito.

**Arquivos:**
- Modificar: `docs/guia-do-painel.md`, `docs/operacao.md`, `README.md`, `scripts/guia/capturar.ts`
- Capturas refeitas: `docs/guia-do-painel/02-produtos.png`, `docs/guia-do-painel/04-dados-basicos.png`, `docs/guia-do-painel/09-previa.png`

**Interfaces:** nenhuma (texto e imagens).

- [ ] **Passo 1: o texto**

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index 5782386..de7a029 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -32,7 +32,9 @@ Clique em **Novo produto**, escreva o nome e escolha a linha e a categoria.
 
 ![A janela de produto novo, com nome, linha e categoria](guia-do-painel/03-novo-produto.png)
 
-Depois, preencha os dados básicos. O **resumo** aparece nos cartões do site e no PDF (até 180 caracteres); a **descrição** aparece na página do produto (deixe uma linha em branco entre os parágrafos). A descrição é **obrigatória**: sem ela o produto não pode ser publicado. O resumo pode ficar em branco.
+Depois, preencha os dados básicos. O **resumo** aparece nos cartões do site e no PDF (até 180 caracteres); a **descrição** aparece na página do produto. A descrição é **obrigatória**: sem ela o produto não pode ser publicado. O resumo pode ficar em branco.
+
+Na descrição, deixe uma linha em branco entre os parágrafos e use os botões para formatar: selecione o texto e clique em **B** (negrito), **I** (itálico), **Subtítulo** (a linha vira um título, como "Cuidados") ou **Lista** (cada linha vira um item). Clique de novo para tirar. Logo abaixo da caixa, **Como vai ficar no site** mostra o resultado. Os botões só escrevem marcas no texto (`**negrito**`, `*itálico*`, `## ` no começo do subtítulo e `- ` no começo de cada item da lista), e dá para escrevê-las à mão também.
 
 ![A seção Básico do editor, com nome, linha, categoria, REF, resumo e descrição](guia-do-painel/04-dados-basicos.png)
 
@@ -48,6 +50,7 @@ Clique em **Escolher fotos** (ou, no celular, **Tirar foto**). O painel diminui
 - O **texto alternativo** descreve a foto para quem não consegue vê-la. É obrigatório.
 - Fotos de até 25 MB. Foto do iPhone em HEIC que o navegador não abre: exporte como JPG e envie de novo.
 - Uma foto nova fica marcada como "Nova, ainda não publicada" até você publicar. Logo depois de publicar, ela aparece como "Processando" por alguns minutos, e volta sozinha quando aparece **No ar ✓**.
+- Num produto com grade, cada foto tem **A foto 1 mostra**: escolha a variante que a foto mostra (por exemplo, *Couro*). O site escreve o nome e a REF da variante na foto, mostra a miniatura dela na linha da grade e vai para essa foto quando o lojista mexe na quantidade da variante. **O produto todo** é a foto que vale para todas. Se o valor sair da grade, a foto volta a ser do produto todo.
 
 ## 5. Pontos de anatomia
 
@@ -70,10 +73,12 @@ A grade é a tabela que o lojista preenche com as quantidades.
 ![A grade com um eixo "Tamanho" e os valores P, M e G](guia-do-painel/08-grade.png)
 
 1. **Forma:** *Sem variação* (o lojista só escolhe a quantidade), *Um eixo* (por exemplo, só os tamanhos) ou *Dois eixos* (por exemplo, tamanho × cor).
-2. **Eixo principal:** dê o nome (por exemplo, "Tamanho") e crie os valores. **Colar lista** cria vários de uma vez: escreva "P, M, G" e clique em **Criar valores da lista**. Cada valor pode ter medida e REF própria.
+2. **Eixo principal:** dê o nome (por exemplo, "Tamanho") e crie os valores. **Colar lista** cria vários de uma vez: escreva "P, M, G" e clique em **Criar valores da lista**. Cada valor pode ter medida e REF própria. É assim também com as variantes de um mesmo produto, como a cinta dos cintos: eixo "Cinta", com os valores Polipropileno e Couro, cada um com a sua REF.
 3. **Eixo secundário:** quando é de cor, marque as cores da paleta.
 4. **Combinações que não existem:** clique numa combinação para dizer que ela não é fabricada (por exemplo, Nº 02 em lilás).
 
+Em todo produto com duas cores ou mais, o site põe sozinho a opção **Sortidas** no fim das cores, para o lojista pedir sem escolher a cor (no WhatsApp chega "Nº 05 (Ref. 1596): Preto 10 · Sortidas 20"). Ela não aparece aqui no painel e não precisa ser cadastrada.
+
 ## 8. Ver como vai ficar
 
 No computador, a pré-visualização fica ao lado do editor e acompanha o que você digita. No celular, use **Ver como vai ficar**.
@@ -125,7 +130,7 @@ As duas pedem confirmação e só funcionam sem rascunho pendente: publique ou d
 ## 11. Linhas, cores e configurações
 
 - **Linhas e categorias:** o texto de abertura e a foto de cada linha, a ordem e as categorias. Uma categoria só sai quando está vazia.
-- **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está.
+- **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está. O nome **Sortidas** é reservado: o site já oferece as sortidas sozinho.
 - **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais (Instagram e Facebook podem ficar vazios: o que estiver vazio não aparece), o slogan (no rodapé do site e na contracapa do PDF), os textos da página inicial e o produto em destaque.
 
 ## 12. Se aparecer um conflito
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 6094e13..431f6d4 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -206,6 +206,7 @@ Depois de 2.8 e antes de divulgar. Cada linha diz quem faz e o que tem de aconte
 - **Juntar alterações antes de publicar.** Cada publicação é um build, e o plano gratuito tem 500 por mês.
 - **Conflito se resolve item por item.** Se outra publicação mexeu num item que o rascunho também mexeu, o painel mostra o conflito com duas saídas: "Manter a minha versão" ou "Descartar minhas alterações neste item".
 - **Testes ponta a ponta:** rodam sobre a cópia fixa do conteúdo inicial (`npm run build:teste`), não sobre o `content/` de hoje.
+- **Endereços antigos.** Na fase 7b, os 8 cintos viraram 4 produtos (o tipo de cinta virou variante) pelo `scripts/mesclar-cintos.ts`, que rodou uma vez só. Os 7 endereços antigos continuam valendo: o `public/_redirects` leva cada um ao produto novo. Excluir um produto pelo painel tira o endereço dele do ar; para um endereço antigo levar a outro produto, quem programa acrescenta uma linha nesse arquivo.
 - **Logs da API:** **Workers & Pages** → projeto → **Deployments** → o deploy → **View details** → **Functions** → **Begin log stream**. O log não fica guardado: só aparece o que acontece com a página aberta, então abra o log e repita o que deu erro.
   - Os erros do GitHub aparecem como `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`; o token nunca aparece no log.
   - Exemplos: `HTTP 401 (autenticacao) — Bad credentials` é o token vencido ou apagado (seção 4); `HTTP 403 (sem-permissao) — Resource not accessible by personal access token (permissões aceitas: contents=write)` é o token sem a permissão (seção 10); `HTTP 404 (nao-encontrado)` é o `GITHUB_REPO` errado ou o token sem o repositório.
````

````diff
diff --git a/README.md b/README.md
index 2a52977..88e0c57 100644
--- a/README.md
+++ b/README.md
@@ -23,7 +23,7 @@ src/componentes/    telas (vitrine, grade, pedido, painel)
 src/lib/            regras sem tela: conteúdo, grade, pedido, PDF, painel e a API (src/lib/api roda nos Workers)
 functions/api/      as Pages Functions: um arquivo por rota, que chama src/lib/api
 scripts/            build (validar, imagens, PDFs, índices), servidores locais, conferência e capturas do guia
-scripts/fixtures/   a cópia fixa do conteúdo inicial, gabarito dos testes
+scripts/fixtures/   a cópia fixa do conteúdo inicial (com os cintos já mesclados, fase 7b), gabarito dos testes
 e2e/                testes ponta a ponta (Playwright)
 docs/               spec, planos, operação e guia do painel
 ```
````

````diff
diff --git a/scripts/guia/capturar.ts b/scripts/guia/capturar.ts
index b3b25fe..8ea9715 100644
--- a/scripts/guia/capturar.ts
+++ b/scripts/guia/capturar.ts
@@ -82,7 +82,7 @@ try {
 
   // Dados básicos
   await pagina.getByLabel('Resumo (aparece nos cartões e no PDF)').fill('Guia de couro com costura dupla nas pontas.');
-  await pagina.getByLabel(/^Descrição/).fill('Guia de couro para cães de porte médio.\n\nCostura dupla e argola de metal.');
+  await pagina.getByLabel(/^Descrição/).fill('Guia de couro para cães de porte médio.\n\n## Detalhes\n- Costura **dupla** nas pontas\n- Argola de metal');
   await salvar('04-dados-basicos', pagina.getByRole('region', { name: 'Básico' }));
 
   // Fotos
````

- [ ] **Passo 2: as capturas**

O `out/` tem de ser o da cópia fixa (o da Task 11 serve; se rodou `npm run build` depois, rode `npm run build:teste` antes).

```bash
npm run guia:capturas
git status --short docs/guia-do-painel
```

O script refaz as 14 imagens, e várias mudam alguns pixels a cada rodada (o texto renderizado em outra posição, os horários do histórico e da publicação). Ficam só as 3 que mudaram de verdade:

```bash
git checkout -- docs/guia-do-painel/03-novo-produto.png docs/guia-do-painel/05-fotos.png docs/guia-do-painel/06-pontos.png docs/guia-do-painel/07-ficha.png docs/guia-do-painel/08-grade.png docs/guia-do-painel/10-publicar.png docs/guia-do-painel/11-no-ar.png docs/guia-do-painel/12-historico.png docs/guia-do-painel/13-conflito.png docs/guia-do-painel/14-celular.png docs/guia-do-painel/01-entrar.png 2>/dev/null
git status --short docs/guia-do-painel
```

Esperado: só `02-produtos.png` (a lista com os 12 produtos e as REFs dos cintos mesclados), `04-dados-basicos.png` (a barra B, I, Subtítulo e Lista e a prévia com o subtítulo "Detalhes" e a lista) e `09-previa.png` (o cartão com "Tamanho P · M · G"). Abra as três e confira.

- [ ] **Passo 3: confira os documentos**

```bash
npx vitest run scripts/documentos.test.ts
```

Esperado: `Tests  18 passed (18)`.

- [ ] **Passo 4: commit**

```bash
git add README.md docs scripts/guia/capturar.ts
git commit -m "docs: guia do painel (botões da descrição, a foto que mostra uma variante, Sortidas e o nome reservado), operação (os endereços antigos dos cintos) e README, com as capturas que mudaram refeitas"
```

---

### Task 13: a mescla do conteúdo de verdade (com o João avisado)

Daqui até o push, o João não deve publicar nada pelo painel: o commit desta tarefa troca 19 arquivos do `content/`, e uma publicação no meio daria conflito. O site no ar não muda até o merge.

**Arquivos:** `content/` (pelo script; nenhuma edição à mão).

- [ ] **Passo 1: avise o João e espere o OK**

Mensagem sugerida: "Vou mesclar os cintos no conteúdo agora, numa branch: o site no ar não muda até o merge. Até eu avisar que terminou, não publique nada pelo painel. Posso seguir?"

- [ ] **Passo 2: traga o conteúdo mais novo para a branch**

```bash
git fetch
git log --oneline HEAD..origin/main
```

Se aparecer algum commit (só podem ser "Painel: …"), traga-o: `git rebase origin/main` (a branch não mexeu em `content/` até aqui, então não há conflito).

- [ ] **Passo 3: rode a mescla**

```bash
npx tsx scripts/mesclar-cintos.ts content
npm run validar
git status --short content
```

Esperado: `7 cintos viraram 3 produtos: …`, `Descrições convertidas: 10 de 12.` (pode variar se o João mexeu nas descrições), `Conteúdo válido: 12 produtos`; no `git status`, `config.json` (o destaque passa para `cinto-para-carpinteiro-couro-cromo`), as descrições convertidas, os 7 cintos absorvidos apagados e os 3 novos criados; nenhuma foto. Se o script parar ("Nada foi gravado: …"), o conteúdo mudou pelo painel: leia a mensagem e fale com o João antes de qualquer coisa.

- [ ] **Passo 4: o build de verdade**

```bash
npm run build
```

Esperado: `Conteúdo válido: 12 produtos`, os 3 PDFs (o completo com 10 páginas), nenhum aviso de página estourada e o `next build` sem erro.

- [ ] **Passo 5: commit**

```bash
git add content
git commit -m "conteúdo: os 8 cintos viram 4 produtos (a cinta vira variante, fase 7b) e as descrições ganham os estilos fixos"
```

---

### Task 14: conferência final, revisão, merge e push (com o OK do João)

- [ ] **Passo 1: tudo de novo, do zero**

```bash
npx tsc --noEmit
npx vitest run
npm run build
npm run build:teste
npx playwright test --workers=4
git diff --stat main -- package.json package-lock.json functions
```

Esperado: `tsc` sem saída; `Test Files  150 passed (150)` e `Tests  1381 passed (1381)`; os dois builds passam; e2e com `128 passed` e `39 skipped`; nada em `package.json`, `package-lock.json` e `functions/`.

- [ ] **Passo 2: olhe as telas**

Com `npm run build` (o conteúdo de verdade) e `npm run servir`, abra em `http://127.0.0.1:4173` (o `localhost:4173` desta máquina pode ser outro sistema) e confira, no computador e com 320 e 390 px:
- `/p/cinto-para-carpinteiro-couro-cromo`: "REFS. 1727 · 1690", a legenda "POLIPROPILENO · REF. 1727" na foto, os pontos A–D, a tabela "Referências", a grade com as miniaturas; aumentar "Couro" leva a galeria à foto do couro;
- `/p/cinto-para-eletricista-couro-atanado?ref=1549`: abre na foto do pinhão; com 320 px, os nomes inteiros e os botões na linha de baixo;
- `/p/coleira-dupla-de-polipropileno`: a coluna "Sortidas" com a amostra listrada (computador) e a última faixa "Sortidas" (celular);
- `/p/bainha-couro-para-facao`: os subtítulos e as listas da descrição;
- `/`: o destaque com "REFS. 1727 · 1690" e a seta "Ver todos os 6 produtos da Linha Profissional";
- `/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro`: leva ao `/p/cinto-para-carpinteiro-couro-cromo`;
- o PDF completo (`out/pdf/catalogo-completo.pdf`): o cinto mesclado com a tabela "Cinta / Ref." e a coleira com "… · Verde · ou sortidas" numa linha só.

Encerre o `npm run servir` depois (o Playwright reaproveita um servidor que fique na 4173).

- [ ] **Passo 3: revisão independente**

Peça a revisão da branch inteira (`git diff main...HEAD`), com este plano e a spec. Corrija o que ela achar de importante, cada correção com o seu teste, e rode o Passo 1 de novo.

- [ ] **Passo 4: merge e push, com o OK do João**

Mostre ao João o resumo (o que muda no site e no painel, e que os cintos antigos redirecionam) e peça o OK. Com o OK:

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-7b-variantes-sortidas-descricao
git push
git branch -d fase-7b-variantes-sortidas-descricao
```

- [ ] **Passo 5: confira o site no ar**

Espere o build da Cloudflare (1 a 2 minutos) e:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
npm run conferir -- https://catalogo-3yn.pages.dev
curl -sI https://catalogo-3yn.pages.dev/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro | grep -iE "^HTTP|^location"
curl -s -o /dev/null -w "%{http_code}\n" https://catalogo-3yn.pages.dev/p/cinto-para-carpinteiro-couro-cromo
```

Esperado: o commit do merge no `versao.json`; `12 de 12 conferências passaram.`; o endereço antigo responde 301 (ou 308) com `location` no `/p/cinto-para-carpinteiro-couro-cromo`; a página nova, 200. Se o `conferir` falhar com `fetch failed`, use `NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev`. Avise o João de que ele já pode voltar a publicar pelo painel.

---

## Depois do merge

- **O João revisa no painel os textos que o script montou** (a spec já previa): os nomes dos 3 cintos novos; os resumos (o do carpinteiro em couro atanado veio da REF 105: "Cinto para Carpinteiro"); as fichas ("Medidas da cinta" só vale para a cinta de polipropileno; "Compartimentos: 3" ou "3, reforçados"); as descrições convertidas, com atenção à coleira de couro natural sem destorcedor (REF 12: "cão.Características:") e à coleira de couro cromo sem destorcedor ("Cuidados" sem dois-pontos ficou parágrafo); e o marcador "a revisar: ficha" de cada cinto mesclado, que ele tira quando terminar. Depois, publica pelo painel.
- **Pedido guardado num navegador com um cinto antigo:** ao abrir o site, a faixa "Atualizamos seu pedido" tira o item ("… foi removido porque saiu do catálogo"), como já acontece com qualquer produto que sai; não há migração para o produto novo.
- **Testes em aparelho real** (Android e iPhone), junto com os da 7a: a legenda e as miniaturas das variantes, a grade do cinto com 3 variantes e a faixa "Sortidas".
- **Próximo:** o desenho visual da fase 7c (cores da Pacce e o PDF novo, com as fotos das variantes no PDF).
