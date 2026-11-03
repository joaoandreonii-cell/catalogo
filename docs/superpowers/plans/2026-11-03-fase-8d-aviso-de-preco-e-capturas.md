# Fase 8d: aviso de preço e capturas do guia (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o painel avisa quando o preço de **Atacado** de um tamanho fica **maior** que o de **Lojista**, antes de o João publicar preços:
- **Na tela Preços:** um aviso no alto, com os nomes dos primeiros itens, e uma nota na linha de cada tamanho com o problema. Ele aparece e some na hora, conforme os preços são digitados.
- **No diálogo "Publicar":** o mesmo aviso, em "Atenção (não impede de publicar)", quando o rascunho mexe nos preços. É só um aviso: publicar continua liberado, porque às vezes a diferença é de propósito.
- **No guia do painel:** a explicação e uma captura nova do aviso, e as capturas da tela **Clientes** passam a mostrar o "Último pedido" e a linha "Pedidos" que a fase 8c criou.

Nada disso aparece no site público, e a área do cliente continua **desligada no ar**. Este plano não liga nada.

**Arquitetura:**
- **Contas puras** em `src/lib/precos/operacoes.ts`: `atacadoMaiorQueLojista` acha os itens e `textoDoAtacadoMaior` escreve a frase do aviso. A tela e o diálogo usam as duas, então as mensagens são iguais.
- **Tela:** `TelaDePrecos` calcula o aviso a partir dos preços de trabalho (o rascunho por cima do publicado) e marca a linha.
- **Diálogo:** `validarTrabalho` (`src/lib/painel/validar.ts`) ganha um aviso do painel, no mesmo formato dos avisos do PDF; o diálogo já sabe mostrá-lo e já não deixa o aviso impedir a publicação.
- **Capturas:** o servidor local de teste (`/__teste/*`) ganha uma rota para gravar um pedido de cliente direto no banco de mentira, e `scripts/guia/capturar.ts` a usa.

**Tecnologias:**
- Next.js 16 (export estático), React 19 e Tailwind 4;
- Vitest 5 com Testing Library, e Playwright 1.63 com axe;
- `sharp` e `node:sqlite`, só nos scripts e testes.

Nada é instalado.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md), §6.2 (a tela Preços) e §5 (onde cada fase está). Esta fase não tem uma seção própria na spec: as decisões estão na seção "Decisões do agente" abaixo, para o João conferir lendo.

## Decisões do agente

O João pediu o aviso e as capturas e disse que o e-mail na contracapa do PDF já existe (esse item sai). O resto foi decidido aqui, para ele conferir:

1. **É só um aviso, nunca um bloqueio.** O Atacado maior que o Lojista pode ser de propósito (uma linha de saldo, por exemplo). A tela avisa, o diálogo avisa, e o botão **Publicar agora** continua ligado.
2. **Só avisa quando o Atacado é estritamente maior.** Preços iguais não avisam, e um tamanho sem um dos dois preços também não (não há o que comparar).
3. **A conta usa os preços de trabalho** (o rascunho por cima do publicado), então o aviso muda assim que o campo é confirmado (sair do campo ou Enter), como o resto da tela.
4. **Na tela, o aviso aparece sempre que existir o problema**, até nos preços já publicados: os preços de teste de hoje (cinto de couro, Lojista R$ 15,00 e Atacado R$ 20,50) já o mostram. Isso é de propósito: é o que o João precisa ver antes de lançar os preços reais.
5. **No diálogo, só quando o rascunho mexe nos preços** (como os avisos do PDF, que só cobrem o que o rascunho mexeu): quem publica só um produto não vê um aviso de preços que não tem a ver com a publicação.
6. **Um aviso só no diálogo e no alto da tela**, que nomeia os 3 primeiros itens e conta os outros ("e mais 2"). Cada tamanho com o problema continua marcado na própria linha da tela, então nada se perde. Com dezenas de itens, uma lista no diálogo seria ruído.
7. **O aviso do diálogo leva à tela Preços** (`/admin/precos`), como os outros avisos levam ao campo.
8. **Capturas do guia:** uma nova (`20-atacado-maior.png`), e as de Clientes (`18` e `19`) refeitas com pedidos de exemplo de datas fixas, para não mudarem a cada rodada. As outras ficam como estão: várias capturas mudam alguns pixels a cada rodada (horários, números de commit), e só entram no commit as que mudaram de verdade.

## Restrições globais

- **Idioma e estilo:** textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam. `content/` não muda.
- **O site público não muda:** nada do aviso chega ao site, ao PDF nem às Functions. A guarda `src/lib/precos/isolamento.test.ts` continua valendo (a conta mora em `lib/precos/` e só o painel a usa).
- **O aviso nunca impede de publicar:** só `nivel: 'aviso'`, nunca `'erro'`.
- **Barra invertida:** arquivo com regex ou `\n` se edita com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Heredoc grande no Bash também falha ("unexpected EOF"): texto longo vai por Write. Os blocos `diff` deste plano entram com `git apply`. No Bash, nunca rode `python` sem arquivo: ele trava.
- **Tipos:** rode `npx tsc --noEmit` ao fim de toda tarefa, e de novo depois de editar um e2e (o `next build` confere os tipos de `e2e/`).
- **A suíte inteira ao fim de toda tarefa** (`npx vitest run`), não só os arquivos que ela mexeu: guardas e contagens de documentos só aparecem assim.
- **Testes e carga da máquina:**
  - Não rode duas suítes ao mesmo tempo.
  - Os e2e rodam sempre com `--workers=4`.
  - Se um teste falhar por tempo, com `ERR_ABORTED` ou com `net::ERR_NETWORK_IO_SUSPENDED`, rode o arquivo dele de novo, sozinho.
  - **`scripts/pdf/gerar.test.ts` e `TelaDeHistorico.test.tsx` estouram o limite por teste** (20 s e 5 s) quando a suíte inteira roda em paralelo nesta máquina: no protótipo, de 2 a 9 testes desses dois arquivos (e um ou outro de `DialogoPublicar` e `TelaDeCadastro`) falharam em cada rodada, **sempre por tempo, nunca nos arquivos da fase**, e os dois passaram sozinhos (`gerar.test.ts` leva de 70 a 90 s). O "Esperado" das tarefas é o da suíte com tudo passando; se só esses testes de tempo falharem, rode cada arquivo que falhou sozinho e confira que passa, sem mudar nada.
- **O `npm run conferir` não muda** (continua com 17 conferências): nada de rota ou de site novo.
- **Merge na `main` e `git push` só com o OK do João:** o push publica o site (e o painel).
- **O agente nunca cria conta, banco, chave nem segredo,** e nunca recebe senha, chave ou código.

## Foco da revisão

1. **Falso alarme é pior que silêncio.** Preços iguais, Atacado menor (o certo) e tamanho com um dos preços faltando não avisam. São os testes de `atacadoMaiorQueLojista` (Task 1) e do diálogo (Task 3).
2. **O aviso não impede de publicar.** O botão **Publicar agora** segue ligado com o aviso no diálogo (Task 3 e o e2e da Task 6).
3. **O aviso acompanha a digitação.** Aparece quando o campo é confirmado e some quando a pessoa corrige, no alto e na linha (Task 2). Um produto de preço único é nomeado direito ("Cinto Teste", sem rótulo) (Task 1).
4. **Não repetir o que não é da publicação.** O diálogo só avisa dos preços quando o rascunho mexe neles; um rascunho de produto, ou vazio, não (Task 3).
5. **Celular e acessibilidade.** O aviso do alto e a nota da linha cabem em 304 px (uma janela de 320 px com a barra de rolagem do Windows) sem rolar para os lados, e a tela não ganha violações do axe (Task 6).
6. **O que o teste não vê:** as capturas do guia (Task 5) são conferidas a olho, uma a uma; e o `Publicar` de verdade (GitHub e build da Cloudflare) não muda nesta fase.

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git pull --ff-only
git log --oneline -3
git switch -c fase-8d-aviso-de-preco-e-capturas
```

Esperado: a `main` tem o commit deste plano em cima de `5c74968`, e `git status` só mostra os arquivos soltos de sempre (`TURNSTILE WIDGETS.txt`, `image.png`, `lista_de_melhorias_V1.md`, `logo pdf.pdf`), que não fazem parte do projeto: não os adicione.

- [ ] Rode a linha de base:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  208 passed (208)` e `Tests  2024 passed (2024)`.

---

### Task 1: as contas do aviso (Atacado maior que o Lojista)

Duas funções puras, sem tela, que a tela (Task 2) e o diálogo (Task 3) usam:
- `atacadoMaiorQueLojista` acha os itens com o Atacado estritamente maior que o Lojista. Só conta quem tem os dois preços.
- `textoDoAtacadoMaior` escreve a frase do aviso: nomeia os 3 primeiros itens (o produto e, se o item tem tamanho ou variante, o rótulo) e conta os outros ("e mais 2"). Um item fica no singular.

**Arquivos:**
- Modificar: `src/lib/precos/operacoes.ts`
- Testes: modificar `src/lib/precos/operacoes.test.ts`

**Interfaces:**
- Consome: `precoDe(precos, produtoId, chave, categoria)` (já existe em `operacoes.ts`), `ItemDePreco` (`src/lib/precos/itens.ts`), `plural(n, singular, plural)` (`src/lib/texto/plural.ts`).
- Produz:
  - `atacadoMaiorQueLojista(precos: Precos, itens: readonly ItemDePreco[]): ItemDePreco[]`: os itens de `itens` (na mesma ordem) com `atacado > lojista`.
  - `textoDoAtacadoMaior(itens: readonly ItemDePreco[]): string`: por exemplo, `"1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02."`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/precos/operacoes.test.ts b/src/lib/precos/operacoes.test.ts
index 92e25dd..ea4bdea 100644
--- a/src/lib/precos/operacoes.test.ts
+++ b/src/lib/precos/operacoes.test.ts
@@ -1,7 +1,8 @@
 import { describe, expect, it } from 'vitest';
 import { conteudoExemplo } from '../conteudo/exemplo';
 import { ITEM_UNICO, PRECOS_VAZIOS, type Precos } from './esquema';
-import { comPreco, faltaPreco, podarPrecos, precoDe } from './operacoes';
+import { itensDePreco } from './itens';
+import { atacadoMaiorQueLojista, comPreco, faltaPreco, podarPrecos, precoDe, textoDoAtacadoMaior } from './operacoes';
 
 const precos: Precos = {
   precos: {
@@ -52,6 +53,54 @@ describe('podarPrecos', () => {
   });
 });
 
+describe('atacadoMaiorQueLojista', () => {
+  const itens = itensDePreco(conteudoExemplo());
+  const chaves = (p: Precos) => atacadoMaiorQueLojista(p, itens).map((i) => `${i.produtoId}/${i.chave}`);
+
+  it('lista só os itens com o Atacado maior que o Lojista, na ordem da lista', () => {
+    const p: Precos = {
+      precos: {
+        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 9000 } },
+        'coleira-teste': { 'n-02': { lojista: 780, atacado: 790 }, 'n-03': { lojista: 840, atacado: 700 } },
+      },
+    };
+    expect(chaves(p)).toEqual(['cinto-teste/_', 'coleira-teste/n-02']);
+  });
+
+  it('preços iguais, o certo (Atacado menor) e item sem um dos dois preços não são avisados', () => {
+    const p: Precos = {
+      precos: {
+        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 8900 } },
+        'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { atacado: 900 }, 'n-04': { lojista: 500 } },
+      },
+    };
+    expect(chaves(p)).toEqual([]);
+    expect(chaves(PRECOS_VAZIOS)).toEqual([]);
+  });
+
+  it('devolve o item da lista, com o nome e o rótulo, para a tela nomear', () => {
+    const p: Precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 790 } } } };
+    expect(atacadoMaiorQueLojista(p, itens)).toEqual([expect.objectContaining({ produto: 'Coleira Teste', rotulo: 'Nº 02' })]);
+  });
+});
+
+describe('textoDoAtacadoMaior', () => {
+  const itens = itensDePreco(conteudoExemplo());
+  const nome = (produtoId: string, chave: string) => itens.find((i) => i.produtoId === produtoId && i.chave === chave)!;
+
+  it('nomeia o produto e, se tem tamanho ou variante, o rótulo; um item fica no singular', () => {
+    expect(textoDoAtacadoMaior([nome('coleira-teste', 'n-02')])).toBe('1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02.');
+    expect(textoDoAtacadoMaior([nome('cinto-teste', ITEM_UNICO)])).toBe('1 item está com o preço de Atacado maior que o de Lojista: Cinto Teste.');
+  });
+
+  it('nomeia os 3 primeiros e conta os outros', () => {
+    expect(textoDoAtacadoMaior(itens)).toBe(
+      '5 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02 e mais 2.',
+    );
+    expect(textoDoAtacadoMaior(itens.slice(0, 3))).toBe('3 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02.');
+  });
+});
+
 describe('faltaPreco', () => {
   it('falta quando alguma categoria está sem preço', () => {
     expect(faltaPreco(precos, 'coleira-teste', 'n-02')).toBe(false);
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/operacoes.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  5 failed | 7 passed (12)` (`atacadoMaiorQueLojista is not a function`, e o mesmo para `textoDoAtacadoMaior`).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/precos/operacoes.ts b/src/lib/precos/operacoes.ts
index 6b87084..053a62a 100644
--- a/src/lib/precos/operacoes.ts
+++ b/src/lib/precos/operacoes.ts
@@ -1,5 +1,6 @@
 import { normalizar } from '../busca/normalizar';
 import type { Conteudo } from '../conteudo/esquemas';
+import { plural } from '../texto/plural';
 import { CATEGORIAS_DE_PRECO, type CategoriaDePreco, type PrecoDoItem, type Precos } from './esquema';
 import { itensDePreco, type ItemDePreco } from './itens';
 
@@ -43,6 +44,32 @@ export function faltaPreco(precos: Precos, produtoId: string, chave: string): bo
   return CATEGORIAS_DE_PRECO.some((categoria) => precoDe(precos, produtoId, chave, categoria) === undefined);
 }
 
+/**
+ * Os itens com o preço de Atacado maior que o de Lojista, na ordem de `itens`. Quase sempre é engano (o Atacado costuma ser o
+ * menor), então a tela avisa; não impede de publicar. Só conta quem tem os dois preços e eles são diferentes.
+ */
+export function atacadoMaiorQueLojista(precos: Precos, itens: readonly ItemDePreco[]): ItemDePreco[] {
+  return itens.filter((item) => {
+    const lojista = precoDe(precos, item.produtoId, item.chave, 'lojista');
+    const atacado = precoDe(precos, item.produtoId, item.chave, 'atacado');
+    return lojista !== undefined && atacado !== undefined && atacado > lojista;
+  });
+}
+
+/** Quantos itens o aviso nomeia; os outros entram na conta ("e mais 2") e ficam marcados na tela Preços. */
+const NOMES_NO_AVISO = 3;
+
+/**
+ * A frase do aviso, para a tela Preços e para o diálogo de publicar: "2 itens estão com o preço de Atacado maior que o de
+ * Lojista: Cinto Teste; Coleira Teste, Nº 02." O produto e, se o item tem tamanho ou variante, o rótulo.
+ */
+export function textoDoAtacadoMaior(itens: readonly ItemDePreco[]): string {
+  const nomes = itens.slice(0, NOMES_NO_AVISO).map((i) => (i.rotulo ? `${i.produto}, ${i.rotulo}` : i.produto));
+  const demais = itens.length - nomes.length;
+  const quais = `${nomes.join('; ')}${demais > 0 ? ` e mais ${demais}` : ''}`;
+  return `${itens.length} ${plural(itens.length, 'item está', 'itens estão')} com o preço de Atacado maior que o de Lojista: ${quais}.`;
+}
+
 /** A lista que a tela mostra: a busca acha pelo nome do produto (sem acento, sem maiúscula) ou pela REF; o filtro deixa só os itens sem algum preço. */
 export function filtrarItens(itens: readonly ItemDePreco[], busca: string, soSemPreco: boolean, precos: Precos): ItemDePreco[] {
   const termo = normalizar(busca);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/precos/operacoes.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  1 passed (1)` e `Tests  12 passed (12)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2029 passed (2029)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: as contas do aviso de Atacado maior que o Lojista (atacadoMaiorQueLojista e a frase do aviso)"
```

---

### Task 2: a tela Preços avisa, no alto e na linha

O aviso do alto fica logo abaixo do "N itens estão sem preço", com o mesmo estilo (`AVISO`), e a nota da linha ocupa a largura toda do tamanho (as duas colunas no celular, as três a partir de 640 px). Não usa `role="status"`: esse papel é do aviso das colagens e dos reajustes, e os testes dele procuram um só.

**Arquivos:**
- Modificar: `src/componentes/painel/TelaDePrecos.tsx`
- Testes: modificar `src/componentes/painel/TelaDePrecos.test.tsx`

**Interfaces:**
- Consome: `atacadoMaiorQueLojista` e `textoDoAtacadoMaior` (Task 1), `AVISO` (`classes.ts`).
- Produz: nada que outra tarefa use. O texto da nota da linha é exatamente `Atacado maior que o Lojista. Confira.`, e o do alto é a frase de `textoDoAtacadoMaior` seguida de ` Confira antes de publicar.` (os e2e da Task 6 e a captura da Task 5 procuram esses textos).

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/componentes/painel/TelaDePrecos.test.tsx b/src/componentes/painel/TelaDePrecos.test.tsx
index 9b8854b..21da9b9 100644
--- a/src/componentes/painel/TelaDePrecos.test.tsx
+++ b/src/componentes/painel/TelaDePrecos.test.tsx
@@ -97,6 +97,34 @@ describe('TelaDePrecos (spec da fase 8, §6.2)', () => {
     ]);
   });
 
+  it('avisa quando o Atacado fica maior que o Lojista, no topo e na linha, e o aviso some quando se corrige; publicar não é impedido', async () => {
+    const { campo, central } = await abrir();
+    expect(screen.queryByText(/maior que o de Lojista/)).not.toBeInTheDocument();
+    expect(screen.queryByText('Atacado maior que o Lojista. Confira.')).not.toBeInTheDocument();
+    const atacado = campo('Coleira Teste, Nº 02, preço Atacado');
+    fireEvent.change(atacado, { target: { value: '8,10' } });
+    fireEvent.keyDown(atacado, { key: 'Enter' });
+    expect(screen.getByText('1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02. Confira antes de publicar.')).toBeInTheDocument();
+    const linha = campo('Coleira Teste, Nº 02, preço Lojista').closest('li')!;
+    expect(within(linha).getByText('Atacado maior que o Lojista. Confira.')).toBeInTheDocument();
+    expect(screen.getAllByText('Atacado maior que o Lojista. Confira.')).toHaveLength(1);
+    expect(central.obter().alteracoes).toBe(1);
+    fireEvent.change(atacado, { target: { value: '7,80' } });
+    fireEvent.keyDown(atacado, { key: 'Enter' });
+    expect(screen.queryByText(/maior que o de Lojista/)).not.toBeInTheDocument();
+    expect(screen.queryByText('Atacado maior que o Lojista. Confira.')).not.toBeInTheDocument();
+  });
+
+  it('o aviso no topo nomeia os 3 primeiros itens e conta os outros; cada linha continua marcada', async () => {
+    const { campo } = await abrir();
+    fireEvent.paste(campo('Cinto Teste, preço único, preço Lojista'), { clipboardData: { getData: () => '1,00\n1,00\n1,00\n1,00\n1,00' } });
+    fireEvent.paste(campo('Cinto Teste, preço único, preço Atacado'), { clipboardData: { getData: () => '2,00\n2,00\n2,00\n2,00\n2,00' } });
+    expect(
+      screen.getByText('5 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02 e mais 2. Confira antes de publicar.'),
+    ).toBeInTheDocument();
+    expect(screen.getAllByText('Atacado maior que o Lojista. Confira.')).toHaveLength(5);
+  });
+
   it('com "Só sem preço", o item que acabou de ficar completo continua na lista até o filtro ser refeito: o foco e o valor não somem', async () => {
     const { campo } = await abrir();
     const filtro = screen.getByRole('button', { name: 'Só sem preço (3)' });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/painel/TelaDePrecos.test.tsx
```

Esperado: `Test Files  1 failed (1)` e `Tests  2 failed | 10 passed (12)` (os dois testes novos).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/componentes/painel/TelaDePrecos.tsx b/src/componentes/painel/TelaDePrecos.tsx
index af8bd84..53c39d1 100644
--- a/src/componentes/painel/TelaDePrecos.tsx
+++ b/src/componentes/painel/TelaDePrecos.tsx
@@ -8,7 +8,7 @@ import { formatarReais } from '@/lib/precos/dinheiro';
 import { CAMINHO_DOS_PRECOS, CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/esquema';
 import { itensDePreco, type ItemDePreco } from '@/lib/precos/itens';
 import { ARQUIVO_GRANDE_DEMAIS, LIMITE_DA_PLANILHA, lerPlanilha } from '@/lib/precos/ler-planilha';
-import { colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe } from '@/lib/precos/operacoes';
+import { atacadoMaiorQueLojista, colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe, textoDoAtacadoMaior } from '@/lib/precos/operacoes';
 import { aplicarMudancas, importarPlanilha, nomeDaPlanilha, planilhaDePrecos } from '@/lib/precos/planilha';
 import { formatarPercentual, reajustar } from '@/lib/precos/reajuste';
 import { ErroDePlanilha, escreverXlsx } from '@/lib/precos/xlsx';
@@ -32,7 +32,7 @@ function agrupar(itens: ItemDePreco[]): Grupo[] {
   return grupos;
 }
 
-const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
+const TIPO_XLSX ='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 
 /** Entrega o arquivo para o navegador salvar (a pasta Downloads, em geral). */
 function baixar(bytes: Uint8Array, nome: string) {
@@ -79,6 +79,8 @@ export function TelaDePrecos() {
   const todos = itensDePreco(conteudo);
   const faltando = todos.filter((i) => faltaPreco(precos, i.produtoId, i.chave)).length;
   const chaveDoItem = (i: ItemDePreco) => `${i.produtoId}/${i.chave}`;
+  const atacadoMaior = atacadoMaiorQueLojista(precos, todos);
+  const atacadoMaiorNaTela = new Set(atacadoMaior.map(chaveDoItem));
   // Com o filtro ligado, o item que acabou de ficar completo não some na hora (o valor confirmado e o foco ficam onde estão): a lista só se refaz quando o filtro é ligado de novo.
   const naTela = filtrarItens(todos, busca, false, precos).filter(
     (i) => !soSemPreco || semPrecoAoFiltrar.has(chaveDoItem(i)) || faltaPreco(precos, i.produtoId, i.chave),
@@ -188,6 +190,11 @@ export function TelaDePrecos() {
           {faltando} {plural(faltando, 'item está', 'itens estão')} sem preço em alguma categoria.
         </p>
       )}
+      {atacadoMaior.length > 0 && (
+        <p className={`${AVISO} mt-3`}>
+          {`${textoDoAtacadoMaior(atacadoMaior)} Confira antes de publicar.`}
+        </p>
+      )}
       <p role="status" className="mt-3 text-sm empty:hidden">
         {aviso}
       </p>
@@ -227,6 +234,11 @@ export function TelaDePrecos() {
                       aoColar={(valores) => colar(indice, categoria, valores)}
                     />
                   ))}
+                  {atacadoMaiorNaTela.has(chaveDoItem(item)) && (
+                    <p className="col-span-2 mt-1 border-l-4 border-marinho bg-amarelo-claro px-2 py-1 text-xs text-marinho sm:col-span-3">
+                      Atacado maior que o Lojista. Confira.
+                    </p>
+                  )}
                 </li>
               ))}
             </ul>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/componentes/painel/TelaDePrecos.test.tsx
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  1 passed (1)` e `Tests  12 passed (12)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2031 passed (2031)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a tela Preços avisa quando o Atacado fica maior que o Lojista, no topo e na linha"
```

---

### Task 3: o diálogo Publicar repete o aviso

`validarTrabalho` (o que o diálogo e a publicação consultam) ganha um aviso `Preços`, do nível `aviso`, que o diálogo já mostra em "Atenção (não impede de publicar)" e que não desliga o botão. Só vale quando o rascunho mexe nos preços (`r.globais.precos !== undefined`; o rascunho já descarta o que é igual ao publicado). O link do aviso leva à tela `/admin/precos`.

**Arquivos:**
- Modificar: `src/lib/painel/validar.ts`
- Testes: modificar `src/lib/painel/validar.test.ts`, `src/componentes/painel/DialogoPublicar.test.tsx`

**Interfaces:**
- Consome: `atacadoMaiorQueLojista` e `textoDoAtacadoMaior` (Task 1), `itensDePreco` (`src/lib/precos/itens.ts`), `precosDeTrabalho` (`src/lib/painel/rascunho.ts`).
- Produz: um `ProblemaDoPainel` `{ nivel: 'aviso', onde: 'Preços', mensagem: textoDoAtacadoMaior(itens), href: '/admin/precos' }` na lista de `validarTrabalho`, no máximo um.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/painel/validar.test.ts b/src/lib/painel/validar.test.ts
index 145bc51..0a00ca8 100644
--- a/src/lib/painel/validar.test.ts
+++ b/src/lib/painel/validar.test.ts
@@ -180,6 +180,36 @@ describe('validarTrabalho', () => {
     });
   });
 
+  describe('preços com o Atacado maior que o Lojista', () => {
+    const publicados = { precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840, atacado: 900 } } } };
+    const baseComPrecos = baseDeConteudo(conteudoExemplo(), 'a'.repeat(40), publicados);
+    const mudarPrecos = (precos: typeof publicados) => definirGlobal(rascunhoVazio(baseComPrecos), baseComPrecos, 'precos', precos);
+
+    it('é um aviso (não impede de publicar), com o link da tela Preços, quando o rascunho mexe nos preços', () => {
+      const r = mudarPrecos({ precos: { 'coleira-teste': { ...publicados.precos['coleira-teste'], 'n-02': { lojista: 780, atacado: 800 } } } });
+      const problemas = validarTrabalho(baseComPrecos, r);
+      expect(problemas).toEqual([
+        {
+          nivel: 'aviso',
+          onde: 'Preços',
+          mensagem: '2 itens estão com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02; Coleira Teste, Nº 03.',
+          href: '/admin/precos',
+        },
+      ]);
+      expect(temErro(problemas)).toBe(false);
+    });
+
+    it('só aparece quando o rascunho mexe nos preços: o que já está publicado não é repetido a cada publicação', () => {
+      expect(validarTrabalho(baseComPrecos, rascunhoVazio(baseComPrecos))).toEqual([]);
+      expect(validarTrabalho(baseComPrecos, definirProduto(rascunhoVazio(baseComPrecos), baseComPrecos, { ...coleira, nome: 'Coleira Nova' }))).toEqual([]);
+    });
+
+    it('quando o rascunho corrige os preços, o aviso some', () => {
+      const r = mudarPrecos({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840, atacado: 800 } } } });
+      expect(validarTrabalho(baseComPrecos, r)).toEqual([]);
+    });
+  });
+
   it('não repete a mesma mensagem', () => {
     const r = definirProduto(vazio, base, produtoExemplo({ id: 'guia-nova', nome: '', fotos: [] }));
     const mensagens = validarTrabalho(base, r).map((p) => `${p.onde}|${p.mensagem}`);
````

````diff
diff --git a/src/componentes/painel/DialogoPublicar.test.tsx b/src/componentes/painel/DialogoPublicar.test.tsx
index f9cda7d..5a18dfd 100644
--- a/src/componentes/painel/DialogoPublicar.test.tsx
+++ b/src/componentes/painel/DialogoPublicar.test.tsx
@@ -4,7 +4,9 @@ import { describe, expect, it, vi } from 'vitest';
 import { produtoExemplo } from '@/lib/conteudo/exemplo';
 import { ErroDaApi, type ClienteApi } from '@/lib/painel/api';
 import { URL_DAS_IMPLANTACOES } from '@/lib/painel/links';
+import { editarPrecos } from '@/lib/painel/globais';
 import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
+import { comPreco } from '@/lib/precos/operacoes';
 import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
 import { DialogoPublicar } from './DialogoPublicar';
 import { renderizarNoPainel } from './teste-central';
@@ -78,6 +80,19 @@ describe('DialogoPublicar', () => {
     expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
   });
 
+  it('preço de Atacado maior que o de Lojista aparece como aviso com o link da tela Preços, e não impede de publicar', async () => {
+    await abrir({
+      editar: (central) => {
+        central.editar(editarPrecos((p) => comPreco(comPreco(p, 'coleira-teste', 'n-02', 'lojista', 780), 'coleira-teste', 'n-02', 'atacado', 900)));
+      },
+    });
+    const dialogo = screen.getByRole('dialog');
+    const avisos = within(dialogo).getByRole('region', { name: 'Atenção (não impede de publicar)' });
+    expect(within(avisos).getByRole('link', { name: 'Preços' })).toHaveAttribute('href', '/admin/precos');
+    expect(within(avisos).getByText(/1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02\./)).toBeInTheDocument();
+    expect(within(dialogo).getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
+  });
+
   it('com conflito pendente, pede para resolver antes', async () => {
     const servidor = await criarServidorDeTeste();
     const { central } = await abrir({ servidor });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/painel/validar.test.ts src/componentes/painel/DialogoPublicar.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  2 failed | 35 passed (37)` (o teste do aviso nos dois arquivos; os outros dois testes novos, de "não avisa", já passam).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/painel/validar.ts b/src/lib/painel/validar.ts
index 7df9258..b2b9e58 100644
--- a/src/lib/painel/validar.ts
+++ b/src/lib/painel/validar.ts
@@ -4,6 +4,8 @@ import { esquemaCategoria, esquemaConfig, esquemaCor, esquemaLinha, esquemaProdu
 import { serializarJson } from '../conteudo/serializar';
 import { validarConteudo, type Problema } from '../conteudo/validar';
 import { CAMINHO_DOS_PRECOS, type Precos } from '../precos/esquema';
+import { itensDePreco } from '../precos/itens';
+import { atacadoMaiorQueLojista, textoDoAtacadoMaior } from '../precos/operacoes';
 import type { Base } from './base';
 import { avisosDePdf } from './limites-pdf';
 import { caminhoDaFoto, conteudoDeTrabalho, itensAlterados, precosDeTrabalho, type ItemAlterado, type Rascunho } from './rascunho';
@@ -138,6 +140,13 @@ function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo,
   return achados;
 }
 
+/** O aviso de Atacado maior que Lojista (um só, que nomeia os primeiros itens): só quando o rascunho mexe nos preços, como os avisos do PDF. */
+function avisoDosPrecos(base: Base, r: Rascunho, c: Conteudo): ProblemaDoPainel[] {
+  if (r.globais.precos === undefined) return [];
+  const itens = atacadoMaiorQueLojista(precosDeTrabalho(base, r), itensDePreco(c));
+  return itens.length === 0 ? [] : [{ nivel: 'aviso', onde: 'Preços', mensagem: textoDoAtacadoMaior(itens), href: '/admin/precos' }];
+}
+
 /**
  * Tudo o que impede (erro) ou merece atenção (aviso) no que o rascunho vai publicar: os esquemas e as regras do spec §6.4,
  * as mesmas do build, e os limites da API. A API só confere a forma do pedido, então esta é a defesa contra um conteúdo
@@ -164,7 +173,7 @@ export function validarTrabalho(base: Base, r: Rascunho): ProblemaDoPainel[] {
     .filter((p) => mexidos.has(p.id))
     .flatMap((p) => avisosDePdf(p).map((a) => ({ nivel: 'aviso' as const, onde: p.nome || p.id, mensagem: a.mensagem, href: hrefDoProduto(p.id, a.campo === 'grade' ? 'grade' : a.campo) })));
 
-  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c, precosDeTrabalho(base, r)), ...doPdf];
+  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c, precosDeTrabalho(base, r)), ...doPdf, ...avisoDosPrecos(base, r, c)];
   const vistos = new Set<string>();
   return todos.filter((p) => {
     const chave = `${p.nivel}|${p.onde}|${p.mensagem}`;
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/painel/validar.test.ts src/componentes/painel/DialogoPublicar.test.tsx
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  37 passed (37)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2035 passed (2035)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o diálogo Publicar avisa do Atacado maior que o Lojista quando o rascunho mexe nos preços"
```

---

### Task 4: o servidor local de teste grava um pedido de cliente

As capturas do guia (Task 5) rodam no painel de verdade, num servidor local com banco de mentira. Para a tela **Clientes** mostrar o "Último pedido", o servidor precisa de um jeito de gravar um pedido direto no banco, como o `/__teste/cliente-pendente` já faz com o pedido de cadastro. A rota só existe com `rotasDeTeste: true` (o `npm run servir-painel` normal não a liga).

**Arquivos:**
- Modificar: `scripts/painel/servidor.ts`
- Testes: modificar `scripts/painel/servidor.test.ts`

**Interfaces:**
- Consome: `gravarPedido(db, { clienteId, identificador, enviadoEm, copia })` (`src/lib/api/pedidos-no-banco.ts`), `VERSAO_DA_COPIA` e `CopiaDoPedido` (`src/lib/pedido/copia.ts`).
- Produz: `POST /__teste/pedido-do-cliente` com o corpo `{ clienteId: number, enviadoEm?: number }` (milissegundos; sem ele, agora). Responde `{ numero }` (200) e `{ erro }` (400) quando `clienteId` não é um número inteiro. A Task 5 usa.

- [ ] **Passo 1: escreva o teste**

````diff
diff --git a/scripts/painel/servidor.test.ts b/scripts/painel/servidor.test.ts
index 849a5d4..31575bc 100644
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -159,6 +159,20 @@ describe('servidor local do painel', () => {
     expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: '{}' })).status).toBe(400);
   });
 
+  it('/__teste/pedido-do-cliente grava direto no banco um pedido do cliente, e a lista de clientes mostra a quantidade e o último', async () => {
+    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
+    const cookie = await entrar();
+    const salvo = await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
+    const { id } = (await salvo.json()).cliente as { id: number };
+    const enviar = (corpo: unknown) => fetch(`${url}/__teste/pedido-do-cliente`, { method: 'POST', body: JSON.stringify(corpo) });
+    const primeiro = await enviar({ clienteId: id, enviadoEm: Date.UTC(2026, 10, 3, 15, 0, 0) });
+    expect([primeiro.status, await primeiro.json()]).toEqual([200, { numero: 1 }]);
+    expect((await (await enviar({ clienteId: id, enviadoEm: Date.UTC(2026, 10, 5, 12, 0, 0) })).json()).numero).toBe(2);
+    const lista = (await (await chamar('/api/clientes/lista', { cookie })).json()) as { pedidos: Record<string, { quantidade: number; ultimo: { numero: number; enviadoEm: string } }> };
+    expect(lista.pedidos[String(id)]).toEqual({ quantidade: 2, ultimo: { numero: 2, enviadoEm: '2026-11-05T12:00:00.000Z' } });
+    expect((await enviar({ clienteId: 'x' })).status).toBe(400);
+  });
+
   it('o cliente entra sem conta nenhuma: o Turnstile de mentira aceita o token da página de teste e o código cai na caixa de saída', async () => {
     const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
     const cookie = await entrar();
@@ -204,5 +218,6 @@ describe('servidor local do painel', () => {
     const { url } = await subir();
     expect((await fetch(`${url}/__teste/emails`)).status).toBe(404);
     expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: JSON.stringify(CLIENTE_VALIDO) })).status).toBe(404);
+    expect((await fetch(`${url}/__teste/pedido-do-cliente`, { method: 'POST', body: JSON.stringify({ clienteId: 1 }) })).status).toBe(404);
   });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/painel/servidor.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  1 failed | 14 passed (15)` (o teste "/__teste/pedido-do-cliente grava direto no banco…"; a outra linha nova, a de que a rota fica desligada por padrão, já passa).

- [ ] **Passo 3: implemente**

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index aa89200..c88f5ff 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -10,6 +10,7 @@ import type { Ambiente, Dependencias } from '../../src/lib/api/ambiente';
 import { prepararBanco } from '../../src/lib/api/banco';
 import { inserirCliente } from '../../src/lib/api/clientes-no-banco';
 import { URL_DO_RESEND } from '../../src/lib/api/email';
+import { gravarPedido } from '../../src/lib/api/pedidos-no-banco';
 import { tratarApi } from '../../src/lib/api/roteador';
 import { gerarHashSenha, ITERACOES_MINIMAS } from '../../src/lib/api/senha';
 import { criarD1Falso } from '../../src/lib/api/teste-d1';
@@ -18,6 +19,7 @@ import { criarKvFalso } from '../../src/lib/api/teste-kv';
 import { criarGithubFalso, type ArquivosIniciais, type GithubFalso } from '../../src/lib/api/teste-github';
 import { criarTurnstileFalso } from '../../src/lib/api/teste-turnstile';
 import { URL_DO_TURNSTILE } from '../../src/lib/api/turnstile';
+import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../../src/lib/pedido/copia';
 import { servirEstatico } from '../servidor/estatico';
 
 export type OpcoesDoServidor = {
@@ -32,7 +34,8 @@ export type OpcoesDoServidor = {
   atrasoDoBuildMs?: number;
   /**
    * Liga `/__teste/*`: ver o que há no repositório de mentira, baixar um arquivo dele, simular um commit de outra pessoa, ler
-   * a caixa de saída dos e-mails e criar um pedido de cadastro pendente (como se tivesse vindo do site).
+   * a caixa de saída dos e-mails, criar um pedido de cadastro pendente (como se tivesse vindo do site) e gravar um pedido de um
+   * cliente (como se ele o tivesse mandado pelo WhatsApp).
    */
   rotasDeTeste?: boolean;
 };
@@ -87,6 +90,8 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     adiar: (tarefa) => void tarefa.catch((e: unknown) => console.error('Falha numa tarefa adiada:', e instanceof Error ? e.message : e)),
   };
 
+  let pedidosDeTeste = 0;
+
   // O "build": quando a branch avança, `/versao.json` passa a mostrar o commit novo depois do atraso.
   let versaoNoAr = { commit: github.cabeca(), geradoEm: new Date().toISOString() };
   let ultimaCabeca = github.cabeca();
@@ -162,6 +167,16 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
         const cliente = await inserirCliente(banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: Date.now() });
         return await json(res, { id: cliente.id });
       }
+      if (rotasDeTeste && pathname === '/__teste/pedido-do-cliente' && req.method === 'POST') {
+        // Um pedido que o cliente mandou pelo site (fase 8c), gravado direto no banco: as capturas da tela Clientes mostram o "Último pedido".
+        const corpo = (await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).json()) as { clienteId?: unknown; enviadoEm?: unknown };
+        if (typeof corpo.clienteId !== 'number' || !Number.isInteger(corpo.clienteId)) return await json(res, { erro: 'clienteId inválido' }, 400);
+        const enviadoEm = typeof corpo.enviadoEm === 'number' ? corpo.enviadoEm : Date.now();
+        await prepararBanco(banco);
+        const copia: CopiaDoPedido = { versao: VERSAO_DA_COPIA, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
+        const numero = await gravarPedido(banco, { clienteId: corpo.clienteId, identificador: `pedido-de-teste-${++pedidosDeTeste}-${enviadoEm}`, enviadoEm, copia });
+        return await json(res, { numero });
+      }
       servirEstatico(opcoes.raiz, req, res);
     } catch (e) {
       console.error('Falha no servidor local:', e instanceof Error ? e.message : e);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run scripts/painel/servidor.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  1 passed (1)` e `Tests  15 passed (15)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2036 passed (2036)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o servidor local de teste grava um pedido do cliente direto no banco (para as capturas do guia)"
```

---

### Task 5: o guia e as capturas

O guia do painel explica o aviso (seção 15) e as capturas passam a mostrá-lo. A tela **Clientes** (capturas `18` e `19`) é refeita com pedidos de exemplo: a Boa Vista com 2 pedidos (o último, o nº 2, em 05/11/2026) e o Pet Shop com 1 (o nº 3, em 04/11/2026), com datas fixas.

**Arquivos:**
- Modificar: `scripts/guia/capturar.ts`, `docs/guia-do-painel.md`
- Imagens: modificar `docs/guia-do-painel/18-clientes.png`, `docs/guia-do-painel/19-ficha-do-cliente.png`; criar `docs/guia-do-painel/20-atacado-maior.png`

**Interfaces:**
- Consome: `POST /__teste/pedido-do-cliente` (Task 4); os textos da Task 2 (`1 item está com o preço de Atacado maior que o de Lojista` e `Atacado maior que o Lojista. Confira.`).
- Produz: a imagem `20-atacado-maior.png`, que o guia cita.

Não há teste novo nesta tarefa: `scripts/documentos.test.ts` já confere que todo `npm run` citado no guia existe, e `capturar.ts` não roda na suíte (ele precisa do site gerado). O que prova a tarefa é a captura em si, olhada a olho.

- [ ] **Passo 1: ajuste o script das capturas**

````diff
diff --git a/scripts/guia/capturar.ts b/scripts/guia/capturar.ts
index 7f33713..63a8f41 100644
--- a/scripts/guia/capturar.ts
+++ b/scripts/guia/capturar.ts
@@ -192,6 +192,13 @@ try {
   await salvar('17-importar', importacao);
   await importacao.getByRole('button', { name: 'Cancelar' }).click();
 
+  // O aviso de Atacado maior que o Lojista: o Atacado do Nº 03 passa do Lojista (8,90, o preço mudado acima). Nada é publicado.
+  const atacadoDoN03 = pagina.getByLabel('Coleira Dupla de Polipropileno, Nº 03, preço Atacado');
+  await atacadoDoN03.fill('9,50');
+  await atacadoDoN03.press('Enter');
+  await pagina.getByText(/1 item está com o preço de Atacado maior que o de Lojista/).waitFor();
+  await salvar('20-atacado-maior', pagina);
+
   // O editor no celular
   await entrar(celular, '/admin/produto?id=guia-de-exemplo');
   await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
@@ -208,10 +215,19 @@ try {
   await pagina.getByRole('button', { name: 'Descartar rascunho' }).click();
   await pagina.getByRole('dialog', { name: 'Descartar o rascunho?' }).getByRole('button', { name: 'Descartar rascunho' }).click();
   // Pelo `fetch` da própria página, que leva o cookie da sessão (o do Playwright não manda cookie `Secure` para http).
-  await pagina.evaluate(async (corpos) => {
-    for (const corpo of corpos) await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
+  const ids = await pagina.evaluate(async (corpos) => {
+    const criados: number[] = [];
+    for (const corpo of corpos) {
+      const resposta = await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
+      criados.push(((await resposta.json()) as { cliente: { id: number } }).cliente.id);
+    }
+    return criados;
   }, [{ dados: boaVista, categoria: 'lojista' }, { dados: petShop, categoria: 'atacado' }]);
   await pagina.request.post('/__teste/cliente-pendente', { data: filial });
+  // Pedidos que os dois mandaram pelo site (datas fixas, para as capturas não mudarem a cada rodada): o "Último pedido" da lista e a linha "Pedidos" da ficha.
+  for (const [clienteId, enviadoEm] of [[ids[0], Date.UTC(2026, 10, 3, 15, 0, 0)], [ids[0], Date.UTC(2026, 10, 5, 15, 0, 0)], [ids[1], Date.UTC(2026, 10, 4, 15, 0, 0)]]) {
+    await pagina.request.post('/__teste/pedido-do-cliente', { data: { clienteId, enviadoEm } });
+  }
   await pagina.reload();
   await pagina.getByRole('heading', { name: 'Aguardando aprovação (1)' }).waitFor();
   await pagina.getByRole('heading', { name: 'Clientes cadastrados (2)' }).waitFor();
````

- [ ] **Passo 2: ajuste o guia**

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index b34dfec..bfc4e2e 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -176,6 +176,10 @@ Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacad
 
 ![A janela Importar planilha, com três preços que mudam, os que ficam iguais e o aviso de uma linha ignorada](guia-do-painel/17-importar.png)
 
+- **Atacado maior que o Lojista:** se um tamanho fica com o preço de Atacado maior que o de Lojista (quase sempre é engano de digitação), a tela avisa no alto, com os nomes dos primeiros, e marca a linha do tamanho. É só um aviso: dá para publicar do mesmo jeito, porque às vezes é de propósito. A janela do **Publicar** repete o aviso, em **Atenção (não impede de publicar)**, sempre que você publica uma mudança de preços. Preços iguais não avisam, e um tamanho sem um dos dois preços também não.
+
+![A tela Preços com o aviso no alto e a linha do Nº 03 marcada, porque o Atacado (9,50) ficou maior que o Lojista (8,90)](guia-do-painel/20-atacado-maior.png)
+
 - **Descartar alterações dos preços:** volta todos os preços aos publicados.
 - Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Eles chegam ao cliente junto com a publicação: quando aparecer **No ar ✓**, o cliente que abrir ou recarregar a página já vê os valores novos. Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
 
@@ -183,7 +187,7 @@ Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacad
 
 Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o que você faz nela vale na hora, sem **Publicar**: os clientes ficam num banco de dados à parte, e não no catálogo. Por isso eles também não aparecem no **Histórico**.
 
-![A tela Clientes, com um pedido de cadastro aguardando aprovação, o aviso de CNPJ já cadastrado e a lista dos clientes](guia-do-painel/18-clientes.png)
+![A tela Clientes, com um pedido de cadastro aguardando aprovação, o aviso de CNPJ já cadastrado e a lista dos clientes, cada um com o número e a data do último pedido](guia-do-painel/18-clientes.png)
 
 - **Aguardando aprovação:** os pedidos de cadastro que chegam pelo site, com todos os dados. O número ao lado de **Clientes**, no menu, diz quantos esperam.
   - **Aprovar como Lojista** ou **Aprovar como Atacado** libera o cliente na categoria escolhida. Ele recebe um e-mail com o link para entrar.
@@ -195,7 +199,7 @@ Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o q
 - **Último pedido:** cada cliente da lista mostra o número e a data do último pedido que mandou pelo site, ou "Sem pedidos". Não há uma tela de pedidos: o pedido de verdade chega pelo WhatsApp, e o site guarda só uma cópia para o próprio cliente ver em **Seus pedidos**. Na ficha, a linha **Pedidos** diz quantos ele já mandou. Só o botão **Enviar pelo WhatsApp** do site guarda a cópia: quem usa **Copiar pedido** e cola a mensagem à mão no WhatsApp não aparece aqui, e quem toca em **Enviar pelo WhatsApp** já tem o pedido guardado mesmo que depois responda "Não, manter".
 - **Ficha do cliente:** clique no nome na lista. Dá para corrigir todos os dados, inclusive o e-mail e o CNPJ, e mudar a categoria. O cliente vê só os preços da categoria dele, sem saber que existem outras.
 
-![A ficha de um cliente, com os dados, a categoria de preço e os botões Bloquear acesso e Excluir cliente](guia-do-painel/19-ficha-do-cliente.png)
+![A ficha de um cliente, com os dados, a quantidade de pedidos, a categoria de preço e os botões Bloquear acesso e Excluir cliente](guia-do-painel/19-ficha-do-cliente.png)
 
 - **Bloquear acesso:** o cliente não entra mais no site, e quem estava dentro sai na hora. Os dados ficam guardados, e **Desbloquear acesso** devolve tudo como estava.
 - **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer. Os pedidos que o cliente mandou pelo site somem junto, e o número deles não volta a ser usado.
````

- [ ] **Passo 3: gere o site de teste e as capturas**

```bash
npm run build:teste
npm run guia:capturas
git status --short
```

Esperado: o build termina em `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; as capturas listam 20 arquivos, de `01-entrar.png` a `19-ficha-do-cliente.png`, com `20-atacado-maior.png` logo depois de `17-importar.png`; e o `git status` mostra, além dos dois arquivos de texto, as imagens `10-publicar.png`, `12-historico.png`, `18-clientes.png` e `19-ficha-do-cliente.png` modificadas e `20-atacado-maior.png` nova.

- [ ] **Passo 4: fique só com as capturas que mudaram de verdade**

Várias capturas mudam alguns pixels a cada rodada (a hora, o número do commit de mentira): `10-publicar.png` e `12-historico.png` são assim. Elas não têm nada de novo, então volte as duas:

```bash
git checkout -- docs/guia-do-painel/10-publicar.png docs/guia-do-painel/12-historico.png
git status --short
```

Esperado: só `scripts/guia/capturar.ts`, `docs/guia-do-painel.md`, `18-clientes.png`, `19-ficha-do-cliente.png` (modificadas) e `20-atacado-maior.png` (nova).

Abra as três imagens e confira a olho:
- `20-atacado-maior.png`: no alto, o aviso amarelo "1 item está com o preço de Atacado maior que o de Lojista: Coleira Dupla de Polipropileno, Nº 03. Confira antes de publicar."; na linha do Nº 03, o Atacado `9,50` e o Lojista `8,90` realçados, e embaixo a nota "Atacado maior que o Lojista. Confira.".
- `18-clientes.png`: a Agropecuária Boa Vista com "ÚLTIMO PEDIDO: Nº 2 · 05/11/2026".
- `19-ficha-do-cliente.png`: a ficha do Pet Shop com "PEDIDOS: 1 pedido; o último, o nº 3, em 04/11/2026".

- [ ] **Passo 5: rode a suíte e faça o commit**

```bash
npx tsc --noEmit
npx vitest run
git add -A
git commit -m "docs: o guia do painel explica o aviso de Atacado maior que o Lojista, e as capturas mostram o aviso e o último pedido dos clientes"
```

Esperado: `tsc` sem saída; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2036 passed (2036)`.

---

### Task 6: o e2e do aviso (celular, axe e diálogo)

O que o jsdom não vê: o aviso e a nota da linha em 304 px e o axe numa tela com o aviso. E o diálogo Publicar de verdade, com o botão ligado.

**Arquivos:**
- Testes: modificar `e2e/painel/telas/layout.spec.ts`

**Interfaces:**
- Consome: os textos da Task 2 e o link do aviso da Task 3 (`/admin/precos`).
- Produz: nada.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/e2e/painel/telas/layout.spec.ts b/e2e/painel/telas/layout.spec.ts
index 4c9ad4c..4f97f70 100644
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -1,5 +1,5 @@
 import AxeBuilder from '@axe-core/playwright';
-import { expect, test, type Locator } from '@playwright/test';
+import { expect, test, type Locator, type Page } from '@playwright/test';
 import { SENHA_DO_PAINEL } from '../apoio';
 import { entrarNoPainel, ipDeTeste } from './apoio-telas';
 
@@ -158,3 +158,35 @@ test.describe('acessibilidade e celular', () => {
     }
   });
 });
+
+test.describe('preços: Atacado maior que o Lojista', () => {
+  const campo = (page: Page, rotulo: string, categoria: 'Lojista' | 'Atacado') => page.getByLabel(`Coleira Dupla de Polipropileno, ${rotulo}, preço ${categoria}`);
+
+  async function atacadoMaior(page: Page) {
+    await entrarNoPainel(page, '/admin/precos');
+    await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
+    await campo(page, 'Nº 02', 'Lojista').fill('7,00');
+    await campo(page, 'Nº 02', 'Lojista').press('Enter');
+    await campo(page, 'Nº 02', 'Atacado').fill('9,00');
+    await campo(page, 'Nº 02', 'Atacado').press('Enter');
+    await expect(page.getByText(/1 item está com o preço de Atacado maior que o de Lojista: Coleira Dupla de Polipropileno, Nº 02\./)).toBeVisible();
+  }
+
+  test('o aviso do alto e a nota da linha cabem em 304 px, sem rolar para os lados, e não têm violações do axe', async ({ page }) => {
+    await page.setViewportSize({ width: 304, height: 700 });
+    await atacadoMaior(page);
+    await expect(page.getByText('Atacado maior que o Lojista. Confira.')).toBeVisible();
+    const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
+    expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
+    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
+  });
+
+  test('o diálogo Publicar repete o aviso, com o link da tela Preços, e deixa publicar', async ({ page }) => {
+    await atacadoMaior(page);
+    await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
+    const avisos = page.getByRole('dialog').getByRole('region', { name: 'Atenção (não impede de publicar)' });
+    await expect(avisos.getByText(/1 item está com o preço de Atacado maior que o de Lojista/)).toBeVisible();
+    await expect(avisos.getByRole('link', { name: 'Preços' })).toHaveAttribute('href', '/admin/precos');
+    await expect(page.getByRole('dialog').getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
+  });
+});
````

- [ ] **Passo 2: rode**

```bash
npx tsc --noEmit
npx playwright test e2e/painel/telas/layout.spec.ts -g "Atacado maior" --workers=2
```

Esperado: `tsc` sem saída; `2 passed`. (Os e2e usam o site gerado em `out/`: se a pasta não existe, rode `npm run build:teste` antes.)

- [ ] **Passo 3: rode a suíte e faça o commit**

```bash
npx vitest run
git add -A
git commit -m "test: o aviso de Atacado maior que o Lojista cabe em 304 px e aparece no diálogo Publicar (e2e)"
```

Esperado: na suíte inteira, `Test Files  208 passed (208)` e `Tests  2036 passed (2036)`.

---

### Task 7: verificação final, revisão independente e fechamento da fase

A fase só fecha depois de uma revisão independente e do OK do João para o merge.

- [ ] **Passo 1: rode a verificação final**

```bash
npx tsc --noEmit
npx vitest run
npm run build:teste
npx playwright test --workers=4
```

Esperado: `tsc` sem saída; `Test Files  208 passed (208)` e `Tests  2036 passed (2036)`; o build termina em `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; `173 passed` e `43 skipped` (eram 171 e 43: os 2 testes novos da Task 6). Se um teste falhar por tempo, rode o arquivo dele de novo, sozinho.

Confira também que o que não devia mudar não mudou:

```bash
git diff --stat main -- package.json package-lock.json content functions src/app src/componentes/pedido src/componentes/clientes
```

Esperado: nenhuma linha (nada do site público nem das Functions muda nesta fase).

- [ ] **Passo 2: revisão independente**

Peça uma revisão do diff inteiro da branch (`git diff main...HEAD`) a um revisor independente (por exemplo, `superpowers:requesting-code-review` com o modelo mais capaz disponível), pedindo que:
- leia o diff inteiro e a seção "Decisões do agente" e o "Foco da revisão" deste plano;
- procure o que o plano não exercita (casos limite, o que muda com preços vazios, produto inativo, centavos grandes, o que o diálogo faz com um rascunho de produto);
- reproduza cada achado antes de classificá-lo.

Nas fases anteriores a revisão achou defeitos reais que nenhum teste do plano cobria. Corrija os achados importantes com um teste que falha antes e passa depois. **Corrija também os menores** (o João pede isso desde a 7a): cada um com o seu teste. Rode de novo `tsc`, a suíte e o e2e.

- [ ] **Passo 3: peça o OK do João e feche**

Diga ao João, em português simples, o que mudou, os números da suíte e do e2e, o que a revisão achou e como foi corrigido, e **peça o OK para o merge e o push** (o push publica o painel e o site; a área do cliente continua desligada).

Só com o OK:

```bash
git switch main
git merge --ff-only fase-8d-aviso-de-preco-e-capturas
git push origin main
git branch -d fase-8d-aviso-de-preco-e-capturas
```

Espere o build no ar (uns 80 segundos) e confira por fora:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o `versao.json` com o commit do merge e `17 de 17 conferências passaram.`. O site público não muda (sem "Entrar", sem "R$").

Depois, peça ao João para abrir o painel (**Preços**) e olhar: com os preços de teste de hoje, o aviso já aparece no alto (o cinto de couro tem Atacado maior que Lojista). É o que ele precisa corrigir ao lançar os preços reais.

- [ ] **Passo 4: atualize a memória do projeto**

Registre o estado (8d no ar, área ainda desligada), os números e as lições da fase em `catalogo-8b-estado.md`, e o que falta ligar (o que o João ainda não fez: preços reais, DNS do Resend, `RESEND_API_KEY`, chave pública do Turnstile, conferências 11.5 e 11.6, e remover o MCP e a chave do Resend).

---

## Depois do merge: ligar a área do cliente (com o João)

Esta fase não muda o que falta para ligar a área do cliente. Segue a ordem de sempre (seção 11.4 de `docs/operacao.md`), e o agente guia cada etapa, uma por vez, sem nunca criar conta, banco, chave ou segredo e sem receber segredo na conversa:

1. **Os preços reais**, na tela **Preços** ou pela planilha do Excel (agora com o aviso de Atacado maior que Lojista para ajudar).
2. **O Resend com o DNS de `pacce.com.br`** (3 registros na Merkata) e a chave `RESEND_API_KEY` na Cloudflare.
3. **Por último, a chave pública `NEXT_PUBLIC_TURNSTILE_SITE_KEY`** e o Retry deployment.
4. **A conferência de ponta a ponta com e-mails reais** (seções 11.5 e 11.6), a primeira vez que `INSERT … RETURNING` e `UPDATE … RETURNING` rodam no D1 de verdade.
5. **Limpar:** o João roda `claude mcp remove resend` e apaga no Resend a chave `mcp-claude`. O agente lembra.
