# Fase 8a: preços no painel (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o painel ganha a tela "Preços", com um preço por tamanho ou variante em cada categoria (Lojista e Atacado), busca, filtro "Só sem preço", colagem de uma coluna do Excel e "Reajustar preços" por percentual. Os preços ficam em `content/precos.json`, entram no ar com o Publicar de sempre e nunca vão para o site público.

**Arquitetura:** os preços moram num arquivo próprio (`content/precos.json`, em centavos), fora do `Conteudo` que gera o site: só o painel, a API e a validação do build o leem, e um teste de guarda impede qualquer outro código de importá-lo. A lógica fica em `src/lib/precos/` (formato, itens, poda, validação, reais, colagem e reajuste), sem tela. No painel, o arquivo vira um quinto "global" do rascunho (`ChaveGlobal` ganha `'precos'`): o rascunho guarda o que a pessoa digitou, e a publicação grava os preços **podados** (`precosDeTrabalho`), só dos itens que continuam no catálogo. A API passa a ler e a aceitar gravar o arquivo. A tela usa os padrões do painel (o campo que vale ao sair, como o código da cor; `DialogoConfirmacao`; `Dialogo`).

**Tecnologias:** Next.js 16 (export estático), React 19, Tailwind 4, zod 4, Vitest 5 com Testing Library, Playwright 1.63 com axe. Todos já estão no projeto.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md), §6 (a fase 8a), com os detalhes decididos neste plano na §6.8. O João aprovou a spec em 22/10/2026 e pediu "o mínimo possível de intervenção": o que o plano decidiu está na §6.8 para ele conferir lendo.

## Restrições globais

- Textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- Nenhuma dependência nova: `package.json` e `package-lock.json` não mudam.
- `content/` é do painel e **não muda** nesta fase: o `content/precos.json` de verdade nasce na primeira publicação de um preço pelo painel. Só a cópia fixa (`scripts/fixtures/conteudo-inicial/precos.json`) ganha preços, com um preço-sentinela de R$ 98.765,43 que o e2e procura no `out/`.
- **Nada fora do painel, da API e da validação lê os preços.** O teste `src/lib/precos/isolamento.test.ts` (Task 3) falha se uma página, índice, PDF ou script de build importar `lib/precos` ou abrir `precos.json`.
- Valores em **centavos inteiros**; as categorias são fixas: `lojista` ("Lojista") e `atacado` ("Atacado"). O nome da categoria só aparece no painel.
- Arquivo com barra invertida (regex, `\n`): edite com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Os blocos `diff` deste plano entram com `git apply`. Depois de editar um e2e, rode `npx tsc --noEmit`: o `next build` confere os tipos de `e2e/`.
- Não rode duas suítes ao mesmo tempo, e rode os e2e sempre com `--workers=4`. Se os testes de tela do painel falharem com `net::ERR_NETWORK_IO_SUSPENDED` ou "sair volta para a entrada" falhar por tempo, é a máquina: rode `npx playwright test --project=telas --workers=2` de novo.
- O `npm run conferir` passa de 12 para **13 conferências** (Task 8).
- O `tsc` também lê o `.next/types` do último build. Se aparecer `Cannot find module '../../src/app/admin/(painel)/precos/page.js'` antes da Task 6 (um build de outro estado ficou na pasta), apague a pasta `.next` e rode de novo.
- Merge na `main` e `git push` só com o OK do João: o push publica o site.

## Foco da revisão

1. **Colar do Excel em português.** O Excel copia `R$ 7,80` com um espaço que não quebra depois do `R$` e termina a cópia com uma quebra de linha. A coluna inteira tem de entrar, e uma linha que não é preço não pode colar nada pela metade. São os testes de `lerReais`, `lerColagem` e "colagem que passa do fim da lista…" (Tasks 2 e 6).
2. **Excluir um produto (ou um tamanho) que tem preço.** O preço sai na mesma publicação sem a pessoa abrir a tela de preços, e volta se a exclusão for desfeita antes de publicar. São os testes "excluir um produto com preço…" e "desfazer a exclusão…" (Task 5).
3. **A primeira publicação de um preço**, quando `content/precos.json` ainda não existe no repositório: o arquivo é criado (`shaOriginal: null`, mensagem "Painel: cria Preços"), e o painel abre normalmente sem o arquivo. São os testes "sem content/precos.json…" e "um preço novo é uma alteração…" (Tasks 4 e 5).
4. **Outra publicação mexeu nos preços enquanto o rascunho mexia.** Vira o conflito "Preços" de sempre, ou sai do rascunho se for igual. São os testes de `reconciliar` (Task 5).
5. **Preço vazando para o site.** Nenhum arquivo do `out/` tem o preço-sentinela, `/precos.json` e `/content/precos.json` dão 404, e nada fora do painel importa os preços. São o e2e `precos-fora-do-site.spec.ts`, a guarda `isolamento.test.ts` (Task 3) e a conferência nova do `npm run conferir` (Task 8).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline 43a768e..HEAD
git switch -c fase-8a-precos-no-painel
```

Esperado: depois de `43a768e` (o plano foi conferido sobre ele), só o commit deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  150 passed (150)` e `Tests  1404 passed (1404)`.

---

### Task 1: o formato dos preços, os itens com preço, a poda e a validação

Os preços ficam em `{ precos: { <id do produto>: { <id do valor do eixo principal, ou "_">: { lojista?, atacado? } } } }`, em centavos (spec §6.1). Um produto com eixo principal de texto tem um preço por valor (cada tamanho, mesmo quando todos dividem a REF do produto); sem eixo, ou com eixo principal de cor, um preço só (`ITEM_UNICO = '_'`). A lista da tela segue a ordem do catálogo (linha, categoria, produto), com os inativos no fim.

**Arquivos:**
- Criar: `src/lib/precos/esquema.ts`, `src/lib/precos/itens.ts`, `src/lib/precos/operacoes.ts`, `src/lib/precos/validar.ts`
- Testes: `src/lib/precos/itens.test.ts`, `src/lib/precos/operacoes.test.ts`, `src/lib/precos/validar.test.ts`

**Interfaces:**
- Consome: `esquemaId`, `Conteudo` e `Produto` de `src/lib/conteudo/esquemas.ts`; `Problema` de `src/lib/conteudo/validar.ts`; `conteudoExemplo`, `produtoExemplo` de `src/lib/conteudo/exemplo.ts` (nos testes).
- Produz:
  - `esquema.ts`: `CATEGORIAS_DE_PRECO = ['lojista', 'atacado']`, `type CategoriaDePreco`, `NOME_DA_CATEGORIA`, `ITEM_UNICO = '_'`, `MAXIMO_EM_CENTAVOS = 99_999_999`, `CAMINHO_DOS_PRECOS = 'content/precos.json'`, `esquemaPrecoDoItem`, `esquemaPrecos`, `type PrecoDoItem`, `type Precos`, `PRECOS_VAZIOS`.
  - `itens.ts`: `type ItemDePreco = { produtoId; produto; ativo; chave; rotulo: string | null; medida: string | null; ref: string | null }`, `chavesDoProduto(produto): string[]`, `itensDePreco(conteudo): ItemDePreco[]`.
  - `operacoes.ts`: `precoDe(precos, produtoId, chave, categoria): number | undefined`, `comPreco(precos, produtoId, chave, categoria, centavos | null): Precos`, `podarPrecos(precos, conteudo): Precos`, `faltaPreco(precos, produtoId, chave): boolean`.
  - `validar.ts`: `validarPrecos(precos, conteudo): Problema[]`.

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/itens.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO } from './esquema';
import { chavesDoProduto, itensDePreco } from './itens';

describe('chavesDoProduto', () => {
  it('um preço por valor do eixo principal de texto', () => {
    const coleira = conteudoExemplo().produtos.find((p) => p.id === 'coleira-teste')!;
    expect(chavesDoProduto(coleira)).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('sem eixo, um preço só para o produto', () => {
    expect(chavesDoProduto(produtoExemplo())).toEqual([ITEM_UNICO]);
  });

  it('com o eixo principal de cor, também um preço só: a cor nunca muda o preço', () => {
    const produto = produtoExemplo({
      grade: { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] }, secundario: null, indisponiveis: [] },
    });
    expect(chavesDoProduto(produto)).toEqual([ITEM_UNICO]);
  });
});

describe('itensDePreco', () => {
  it('na ordem do catálogo (linha, categoria, produto), com o rótulo, a medida e a REF de cada item', () => {
    expect(itensDePreco(conteudoExemplo())).toEqual([
      { produtoId: 'cinto-teste', produto: 'Cinto Teste', ativo: true, chave: ITEM_UNICO, rotulo: null, medida: null, ref: '1727' },
      { produtoId: 'bainha-teste', produto: 'Bainha Teste', ativo: true, chave: ITEM_UNICO, rotulo: null, medida: null, ref: '23' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595' },
    ]);
  });

  it('o tamanho sem REF própria leva a REF geral do produto', () => {
    const c = conteudoExemplo();
    const coleira = c.produtos.find((p) => p.id === 'coleira-teste')!;
    coleira.ref = '1656';
    delete coleira.grade.principal!.valores[0].ref;
    expect(itensDePreco(c).find((i) => i.chave === 'n-02')?.ref).toBe('1656');
  });

  it('os produtos inativos vão para o fim da lista', () => {
    const c = conteudoExemplo();
    c.produtos.find((p) => p.id === 'cinto-teste')!.ativo = false;
    const ids = itensDePreco(c).map((i) => i.produtoId);
    expect(ids.at(-1)).toBe('cinto-teste');
    expect(ids[0]).toBe('bainha-teste');
  });
});
````

`src/lib/precos/operacoes.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, PRECOS_VAZIOS, type Precos } from './esquema';
import { comPreco, faltaPreco, podarPrecos, precoDe } from './operacoes';

const precos: Precos = {
  precos: {
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840 } },
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
  },
};

describe('precoDe e comPreco', () => {
  it('lê o preço de uma categoria; sem preço é undefined', () => {
    expect(precoDe(precos, 'coleira-teste', 'n-02', 'atacado')).toBe(690);
    expect(precoDe(precos, 'coleira-teste', 'n-03', 'atacado')).toBeUndefined();
    expect(precoDe(precos, 'bainha-teste', ITEM_UNICO, 'lojista')).toBeUndefined();
  });

  it('troca um preço sem mexer no original', () => {
    const novo = comPreco(precos, 'coleira-teste', 'n-03', 'atacado', 750);
    expect(novo.precos['coleira-teste']['n-03']).toEqual({ lojista: 840, atacado: 750 });
    expect(precos.precos['coleira-teste']['n-03']).toEqual({ lojista: 840 });
  });

  it('tirar o último preço de um item e de um produto tira o item e o produto do arquivo', () => {
    const semN03 = comPreco(precos, 'coleira-teste', 'n-03', 'lojista', null);
    expect(semN03.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 690 } });
    const semCinto = comPreco(comPreco(precos, 'cinto-teste', ITEM_UNICO, 'lojista', null), 'cinto-teste', ITEM_UNICO, 'atacado', null);
    expect('cinto-teste' in semCinto.precos).toBe(false);
  });

  it('o primeiro preço de um produto cria o produto e o item', () => {
    expect(comPreco(PRECOS_VAZIOS, 'bainha-teste', ITEM_UNICO, 'lojista', 4500)).toEqual({ precos: { 'bainha-teste': { [ITEM_UNICO]: { lojista: 4500 } } } });
  });
});

describe('podarPrecos', () => {
  it('tira o preço de produto excluído e de tamanho que saiu do eixo', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.filter((p) => p.id !== 'cinto-teste');
    c.produtos.find((p) => p.id === 'coleira-teste')!.grade.principal!.valores.splice(1, 1); // sai o Nº 03
    expect(podarPrecos(precos, c)).toEqual({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } });
  });

  it('arruma o arquivo na ordem do catálogo, com Lojista antes de Atacado', () => {
    const baguncado: Precos = { precos: { 'coleira-teste': { 'n-03': { atacado: 700, lojista: 840 }, 'n-02': { lojista: 780 } }, 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } } } };
    const podado = podarPrecos(baguncado, conteudoExemplo());
    expect(JSON.stringify(podado)).toBe(
      JSON.stringify({ precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } }, 'coleira-teste': { 'n-02': { lojista: 780 }, 'n-03': { lojista: 840, atacado: 700 } } } }),
    );
  });
});

describe('faltaPreco', () => {
  it('falta quando alguma categoria está sem preço', () => {
    expect(faltaPreco(precos, 'coleira-teste', 'n-02')).toBe(false);
    expect(faltaPreco(precos, 'coleira-teste', 'n-03')).toBe(true);
    expect(faltaPreco(precos, 'coleira-teste', 'n-04')).toBe(true);
  });
});
````

`src/lib/precos/validar.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { esquemaPrecos, ITEM_UNICO } from './esquema';
import { validarPrecos } from './validar';

describe('esquemaPrecos', () => {
  it('aceita centavos inteiros positivos, por categoria', () => {
    expect(esquemaPrecos.safeParse({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } }, 'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } } } }).success).toBe(true);
  });

  it.each([
    ['preço com fração de centavo', { 'coleira-teste': { 'n-02': { lojista: 7.8 } } }],
    ['preço zero', { 'coleira-teste': { 'n-02': { lojista: 0 } } }],
    ['preço negativo', { 'coleira-teste': { 'n-02': { lojista: -780 } } }],
    ['categoria desconhecida', { 'coleira-teste': { 'n-02': { varejo: 780 } } }],
    ['chave de item fora do formato', { 'coleira-teste': { 'Nº 02': { lojista: 780 } } }],
  ])('recusa %s', (_caso, precos) => {
    expect(esquemaPrecos.safeParse({ precos }).success).toBe(false);
  });

  it('recusa campo a mais na raiz', () => {
    expect(esquemaPrecos.safeParse({ precos: {}, categorias: [] }).success).toBe(false);
  });
});

describe('validarPrecos', () => {
  it('preços de itens que existem: nenhum problema (e item sem preço não é problema)', () => {
    expect(validarPrecos({ precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } }, conteudoExemplo())).toEqual([]);
  });

  it('preço de produto que não existe é erro', () => {
    expect(validarPrecos({ precos: { 'guia-teste': { [ITEM_UNICO]: { lojista: 780 } } } }, conteudoExemplo())).toEqual([
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' },
    ]);
  });

  it('preço de tamanho que não existe, ou o item único num produto com eixo, é erro', () => {
    expect(validarPrecos({ precos: { 'coleira-teste': { 'n-09': { lojista: 780 }, [ITEM_UNICO]: { lojista: 780 } } } }, conteudoExemplo())).toEqual([
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um item que não existe em Coleira Teste: n-09' },
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um item que não existe em Coleira Teste: _' },
    ]);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos
```

Esperado: `Test Files  3 failed (3)`, os três com `Error: Cannot find module './esquema'`.

- [ ] **Passo 3: implemente**

`src/lib/precos/esquema.ts`:

````ts
import { z } from 'zod';
import { esquemaId } from '../conteudo/esquemas';

/**
 * Os preços por categoria de cliente (spec da fase 8, §6.1). Ficam em `content/precos.json`, separados dos produtos de
 * propósito: o build do site nunca lê este arquivo, então nenhuma página, índice ou PDF tem como levar preço.
 */
export const CATEGORIAS_DE_PRECO = ['lojista', 'atacado'] as const;
export type CategoriaDePreco = (typeof CATEGORIAS_DE_PRECO)[number];

/** Os nomes só aparecem no painel: o cliente nunca fica sabendo que existem categorias. */
export const NOME_DA_CATEGORIA: Record<CategoriaDePreco, string> = { lojista: 'Lojista', atacado: 'Atacado' };

/** A chave do preço único de um produto sem eixo principal, ou com eixo principal de cor (a cor nunca muda o preço). */
export const ITEM_UNICO = '_';

/** O maior preço aceito: R$ 999.999,99. */
export const MAXIMO_EM_CENTAVOS = 99_999_999;

export const CAMINHO_DOS_PRECOS = 'content/precos.json';

const esquemaCentavos = z
  .number()
  .int('O preço vai em centavos inteiros')
  .min(1, 'O preço precisa ser maior que zero')
  .max(MAXIMO_EM_CENTAVOS, 'O preço passa de R$ 999.999,99');

export const esquemaPrecoDoItem = z.strictObject({ lojista: esquemaCentavos.optional(), atacado: esquemaCentavos.optional() });

/** `{ precos: { <id do produto>: { <id do valor do eixo principal, ou "_">: { lojista?, atacado? } } } }`, em centavos. */
export const esquemaPrecos = z.strictObject({
  precos: z.record(esquemaId, z.record(z.union([esquemaId, z.literal(ITEM_UNICO)]), esquemaPrecoDoItem)),
});

export type PrecoDoItem = z.infer<typeof esquemaPrecoDoItem>;
export type Precos = z.infer<typeof esquemaPrecos>;

export const PRECOS_VAZIOS: Precos = { precos: {} };
````

`src/lib/precos/itens.ts` (o `flatMap` precisa do tipo de retorno `ItemDePreco[]`, senão o `tsc` não aceita o `rotulo: null` do item único ao lado do `string` dos tamanhos):

````ts
import type { Conteudo, Produto } from '../conteudo/esquemas';
import { ITEM_UNICO } from './esquema';

/** Uma linha da tela "Preços": um tamanho ou variante de um produto (ou o produto inteiro, no item único). */
export type ItemDePreco = {
  produtoId: string;
  produto: string;
  ativo: boolean;
  /** O id do valor do eixo principal, ou `ITEM_UNICO`. */
  chave: string;
  /** "Nº 02", "Couro"; `null` no item único. */
  rotulo: string | null;
  medida: string | null;
  /** A REF do valor ou, se ele não tiver, a geral do produto. */
  ref: string | null;
};

/** Um preço por valor do eixo principal de texto; um só (`ITEM_UNICO`) sem eixo ou com eixo principal de cor. */
export function chavesDoProduto(produto: Produto): string[] {
  const principal = produto.grade.principal;
  if (!principal || principal.tipo === 'cor') return [ITEM_UNICO];
  return principal.valores.map((v) => v.id);
}

/** Todos os itens com preço possível, na ordem do catálogo (linha, categoria, produto), com os produtos inativos no fim. */
export function itensDePreco(c: Conteudo): ItemDePreco[] {
  const ordemDaLinha = new Map(c.linhas.map((l) => [l.id, l.ordem]));
  const ordemDaCategoria = new Map(c.categorias.map((cat) => [cat.id, cat.ordem]));
  const produtos = [...c.produtos].sort(
    (a, b) =>
      Number(b.ativo) - Number(a.ativo) ||
      (ordemDaLinha.get(a.linha) ?? 0) - (ordemDaLinha.get(b.linha) ?? 0) ||
      (ordemDaCategoria.get(a.categoria) ?? 0) - (ordemDaCategoria.get(b.categoria) ?? 0) ||
      a.ordem - b.ordem ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  );
  return produtos.flatMap((p): ItemDePreco[] => {
    const base = { produtoId: p.id, produto: p.nome, ativo: p.ativo };
    const principal = p.grade.principal;
    if (!principal || principal.tipo === 'cor') return [{ ...base, chave: ITEM_UNICO, rotulo: null, medida: null, ref: p.ref }];
    return principal.valores.map((v) => ({ ...base, chave: v.id, rotulo: v.rotulo ?? v.id, medida: v.medida ?? null, ref: v.ref ?? p.ref }));
  });
}
````

`src/lib/precos/operacoes.ts` (`podarPrecos` também arruma o arquivo na ordem do catálogo, com Lojista antes de Atacado: o arquivo publicado sai sempre igual):

````ts
import type { Conteudo } from '../conteudo/esquemas';
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco, type PrecoDoItem, type Precos } from './esquema';
import { itensDePreco } from './itens';

export function precoDe(precos: Precos, produtoId: string, chave: string, categoria: CategoriaDePreco): number | undefined {
  return precos.precos[produtoId]?.[chave]?.[categoria];
}

/** Os preços com um valor trocado (`null` tira o preço). Item e produto que ficam sem nenhum preço saem do arquivo. */
export function comPreco(precos: Precos, produtoId: string, chave: string, categoria: CategoriaDePreco, centavos: number | null): Precos {
  const doProduto = { ...precos.precos[produtoId] };
  const doItem: PrecoDoItem = { ...doProduto[chave] };
  if (centavos === null) delete doItem[categoria];
  else doItem[categoria] = centavos;
  if (Object.keys(doItem).length > 0) doProduto[chave] = doItem;
  else delete doProduto[chave];
  const todos = { ...precos.precos };
  if (Object.keys(doProduto).length > 0) todos[produtoId] = doProduto;
  else delete todos[produtoId];
  return { precos: todos };
}

/**
 * Só os preços de itens que existem no catálogo, na ordem dele (o arquivo publicado fica sempre arrumado igual).
 * Excluir um produto ou um valor do eixo tira o preço dele na mesma publicação.
 */
export function podarPrecos(precos: Precos, c: Conteudo): Precos {
  const podados: Precos['precos'] = {};
  for (const item of itensDePreco(c)) {
    const atual = precos.precos[item.produtoId]?.[item.chave];
    if (!atual) continue;
    const doItem: PrecoDoItem = {};
    for (const categoria of CATEGORIAS_DE_PRECO) if (atual[categoria] !== undefined) doItem[categoria] = atual[categoria];
    if (Object.keys(doItem).length === 0) continue;
    podados[item.produtoId] = { ...podados[item.produtoId], [item.chave]: doItem };
  }
  return { precos: podados };
}

/** O item não tem preço em pelo menos uma das categorias. */
export function faltaPreco(precos: Precos, produtoId: string, chave: string): boolean {
  return CATEGORIAS_DE_PRECO.some((categoria) => precoDe(precos, produtoId, chave, categoria) === undefined);
}
````

`src/lib/precos/validar.ts`:

````ts
import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import type { Precos } from './esquema';
import { chavesDoProduto } from './itens';

const CAMINHO = 'precos.json';

/**
 * As regras do build para `precos.json` (spec da fase 8, §6.1), além do esquema: todo preço tem de ser de um produto e de um
 * item que existem. Item sem preço não é problema: para o cliente ele aparece como "sob consulta".
 */
export function validarPrecos(precos: Precos, c: Conteudo): Problema[] {
  const problemas: Problema[] = [];
  for (const [produtoId, doProduto] of Object.entries(precos.precos)) {
    const produto = c.produtos.find((p) => p.id === produtoId);
    if (!produto) {
      problemas.push({ nivel: 'erro', caminho: CAMINHO, mensagem: `Preço de um produto que não existe: ${produtoId}` });
      continue;
    }
    const chaves = new Set(chavesDoProduto(produto));
    for (const chave of Object.keys(doProduto)) {
      if (!chaves.has(chave)) problemas.push({ nivel: 'erro', caminho: CAMINHO, mensagem: `Preço de um item que não existe em ${produto.nome}: ${chave}` });
    }
  }
  return problemas;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  23 passed (23)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos
git commit -m "feat: formato dos preços por categoria (content/precos.json), itens com preço, poda e validação"
```

---

### Task 2: valores em reais, colar uma coluna do Excel e o reajuste percentual

Regras sem tela (spec §6.2 a §6.4). `lerReais` aceita `7,80`, `7.80`, `7`, `R$ 7,80` (inclusive com o espaço que não quebra que o Excel põe) e `1.234,56`; vazio tira o preço; zero, negativo, 3 casas ou acima de R$ 999.999,99 não valem. `lerColagem` lê uma coluna (uma linha por valor; a quebra de linha final do Excel não conta; tabulação é mais de uma coluna e recusa tudo). O reajuste é feito em centavos inteiros, com arredondamento de metade para cima e nunca abaixo de R$ 0,01: `Math.floor((2 × centavos × (10.000 + percentual × 100) + 10.000) / 20.000)`. O percentual aceita até 2 casas, de −99,99 a 1.000, e não pode ser zero.

**Arquivos:**
- Criar: `src/lib/precos/dinheiro.ts`, `src/lib/precos/colagem.ts`, `src/lib/precos/reajuste.ts`
- Testes: `src/lib/precos/dinheiro.test.ts`, `src/lib/precos/colagem.test.ts`, `src/lib/precos/reajuste.test.ts`

**Interfaces:**
- Consome: `MAXIMO_EM_CENTAVOS`, `CATEGORIAS_DE_PRECO`, `CategoriaDePreco`, `Precos`, `ITEM_UNICO` (Task 1).
- Produz:
  - `dinheiro.ts`: `type LeituraDeReais = { tipo: 'vazio' } | { tipo: 'valor'; centavos } | { tipo: 'invalido' }`, `lerReais(texto): LeituraDeReais`, `formatarReais(centavos): string` ("1.234,56", sem o "R$").
  - `colagem.ts`: `type Colagem = { tipo: 'uma' } | { tipo: 'varias'; valores: (number | null)[] } | { tipo: 'invalida'; linha: number }`, `lerColagem(texto): Colagem`.
  - `reajuste.ts`: `lerPercentual(texto): number | null`, `reajustarCentavos(centavos, percentual): number`, `reajustar(precos, percentual, categorias): { precos: Precos; mudados: number }`.

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/dinheiro.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { formatarReais, lerReais } from './dinheiro';

describe('lerReais', () => {
  it.each([
    ['7,80', 780],
    ['7,8', 780],
    ['7.80', 780],
    ['7', 700],
    ['R$ 7,80', 780],
    ['R$ 7,80', 780],
    ['  12,5 ', 1250],
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['1.234', 123400],
    ['0,01', 1],
    ['999.999,99', 99_999_999],
  ])('"%s" é %i centavos', (texto, centavos) => {
    expect(lerReais(texto)).toEqual({ tipo: 'valor', centavos });
  });

  it.each(['', '   ', 'R$ '])('"%s" é vazio (tira o preço)', (texto) => {
    expect(lerReais(texto)).toEqual({ tipo: 'vazio' });
  });

  it.each(['0', '0,00', '-5', '7,805', '7,80,1', '1.23.4', 'abc', '7 reais', '1.000.000,00'])('"%s" não é um preço', (texto) => {
    expect(lerReais(texto)).toEqual({ tipo: 'invalido' });
  });
});

describe('formatarReais', () => {
  it.each([
    [1, '0,01'],
    [780, '7,80'],
    [8900, '89,00'],
    [123456, '1.234,56'],
    [99_999_999, '999.999,99'],
  ])('%i centavos é "%s"', (centavos, texto) => {
    expect(formatarReais(centavos)).toBe(texto);
  });
});
````

`src/lib/precos/colagem.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { lerColagem } from './colagem';

describe('lerColagem', () => {
  it('uma coluna do Excel (com a quebra de linha que ele põe no fim) vira um valor por linha', () => {
    expect(lerColagem('7,80\r\n8,40\r\nR$ 9,10\r\n')).toEqual({ tipo: 'varias', valores: [780, 840, 910] });
  });

  it('linha vazia no meio limpa o campo correspondente', () => {
    expect(lerColagem('7,80\n\n9,10')).toEqual({ tipo: 'varias', valores: [780, null, 910] });
  });

  it('uma linha só cola como sempre', () => {
    expect(lerColagem('7,80')).toEqual({ tipo: 'uma' });
    expect(lerColagem('7,80\n')).toEqual({ tipo: 'uma' });
  });

  it('a primeira linha que não é preço recusa a colagem toda', () => {
    expect(lerColagem('7,80\nNº 03\n9,10')).toEqual({ tipo: 'invalida', linha: 2 });
  });

  it('mais de uma coluna (Excel separa com tabulação) recusa a colagem', () => {
    expect(lerColagem('7,80\t6,90\n8,40\t7,30')).toEqual({ tipo: 'invalida', linha: 1 });
  });
});
````

`src/lib/precos/reajuste.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { ITEM_UNICO, MAXIMO_EM_CENTAVOS, type Precos } from './esquema';
import { lerPercentual, reajustar, reajustarCentavos } from './reajuste';

describe('lerPercentual', () => {
  it.each([
    ['8', 8],
    ['7,5', 7.5],
    ['7.5', 7.5],
    ['-5', -5],
    ['−5', -5],
    ['+3%', 3],
    [' 10 % ', 10],
    ['0,25', 0.25],
  ])('"%s" é %d%%', (texto, percentual) => {
    expect(lerPercentual(texto)).toBe(percentual);
  });

  it.each(['', '0', '0,00', 'abc', '7,555', '-100', '-150', '1000,01', '5 e meio'])('"%s" não serve', (texto) => {
    expect(lerPercentual(texto)).toBeNull();
  });
});

describe('reajustarCentavos', () => {
  it.each([
    [780, 8, 842],
    [690, 8, 745],
    [820, 8, 886],
    [1850, 8, 1998],
    [1640, 8, 1771],
    [8900, 8, 9612],
    [125, 10, 138],
    [780, -5, 741],
    [780, 7.5, 839],
  ])('%i centavos com %d%% = %i (metade para cima, no centavo)', (centavos, percentual, esperado) => {
    expect(reajustarCentavos(centavos, percentual)).toBe(esperado);
  });

  it('nunca abaixo de R$ 0,01 nem acima do máximo', () => {
    expect(reajustarCentavos(1, -99.99)).toBe(1);
    expect(reajustarCentavos(MAXIMO_EM_CENTAVOS, 10)).toBe(MAXIMO_EM_CENTAVOS);
  });
});

describe('reajustar', () => {
  const precos: Precos = {
    precos: {
      'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840 } },
      'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } },
    },
  };

  it('muda todos os preços das categorias marcadas e conta só os que mudaram de valor', () => {
    const { precos: novos, mudados } = reajustar(precos, -10, ['lojista', 'atacado']);
    expect(novos).toEqual({
      precos: {
        'coleira-teste': { 'n-02': { lojista: 702, atacado: 621 }, 'n-03': { lojista: 756 } },
        'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } },
      },
    });
    expect(mudados).toBe(3);
  });

  it('a categoria desmarcada fica como está, e item sem preço continua sem preço', () => {
    const { precos: novos, mudados } = reajustar(precos, 8, ['atacado']);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 745 }, 'n-03': { lojista: 840 } });
    expect(mudados).toBe(1);
  });

  it('não mexe nos preços originais', () => {
    reajustar(precos, 8, ['lojista', 'atacado']);
    expect(precos.precos['coleira-teste']['n-02']).toEqual({ lojista: 780, atacado: 690 });
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/dinheiro.test.ts src/lib/precos/colagem.test.ts src/lib/precos/reajuste.test.ts
```

Esperado: `Test Files  3 failed (3)`, com `Cannot find module './dinheiro'`, `'./colagem'` e `'./reajuste'`.

- [ ] **Passo 3: implemente**

`src/lib/precos/dinheiro.ts`:

````ts
import { MAXIMO_EM_CENTAVOS } from './esquema';

export type LeituraDeReais = { tipo: 'vazio' } | { tipo: 'valor'; centavos: number } | { tipo: 'invalido' };

const INVALIDO: LeituraDeReais = { tipo: 'invalido' };

/** "7,80", "7.80", "7", "R$ 7,80", "1.234,56" (o Excel copia com espaço sem quebra depois do R$) → centavos. Vazio tira o preço. */
export function lerReais(texto: string): LeituraDeReais {
  const limpo = texto.replace(/^\s*R\$/i, '').replace(/\s/g, '');
  if (limpo === '') return { tipo: 'vazio' };
  let inteiro: string;
  let fracao = '';
  if (/^(?:\d{1,3}(?:\.\d{3})+|\d+),\d{1,2}$/.test(limpo)) {
    [inteiro, fracao] = limpo.split(',');
    inteiro = inteiro.replaceAll('.', '');
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    [inteiro, fracao] = limpo.split('.');
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(limpo)) {
    inteiro = limpo.replaceAll('.', '');
  } else if (/^\d+$/.test(limpo)) {
    inteiro = limpo;
  } else {
    return INVALIDO;
  }
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
  if (centavos < 1 || centavos > MAXIMO_EM_CENTAVOS) return INVALIDO;
  return { tipo: 'valor', centavos };
}

/** 78000 → "780,00"; 123456 → "1.234,56" (sem o "R$": o campo do painel já diz que é em reais). */
export function formatarReais(centavos: number): string {
  const reais = Math.floor(centavos / 100);
  const fracao = String(centavos % 100).padStart(2, '0');
  return `${String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${fracao}`;
}
````

`src/lib/precos/colagem.ts`:

````ts
import { lerReais } from './dinheiro';

export type Colagem =
  /** Uma linha só: o campo cola como sempre. */
  | { tipo: 'uma' }
  /** Uma coluna do Excel: um valor por linha (`null` limpa o campo). */
  | { tipo: 'varias'; valores: (number | null)[] }
  /** A linha (contando de 1) que não é um preço, ou que tem mais de uma coluna: nada é colado. */
  | { tipo: 'invalida'; linha: number };

/** O que se colou num campo de preço (spec da fase 8, §6.4). O Excel termina a cópia com uma quebra de linha, que não conta. */
export function lerColagem(texto: string): Colagem {
  const linhas = texto.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  if (linhas.length <= 1) return { tipo: 'uma' };
  const valores: (number | null)[] = [];
  for (const [i, linha] of linhas.entries()) {
    const lido = linha.includes('\t') ? { tipo: 'invalido' as const } : lerReais(linha);
    if (lido.tipo === 'invalido') return { tipo: 'invalida', linha: i + 1 };
    valores.push(lido.tipo === 'valor' ? lido.centavos : null);
  }
  return { tipo: 'varias', valores };
}
````

`src/lib/precos/reajuste.ts`:

````ts
import { CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, type CategoriaDePreco, type Precos } from './esquema';

/** "8", "7,5", "-5", "+3%" → o percentual; `null` se não for um número com até 2 casas, se for zero ou se sair de −99,99 a 1.000. */
export function lerPercentual(texto: string): number | null {
  const limpo = texto.replace(/\s|%/g, '').replace('−', '-').replace(',', '.');
  if (!/^[+-]?\d+(?:\.\d{1,2})?$/.test(limpo)) return null;
  const percentual = Number(limpo);
  if (percentual === 0 || percentual <= -100 || percentual > 1000) return null;
  return percentual;
}

/**
 * O reajuste de um preço, em centavos inteiros e com arredondamento de metade para cima (7,80 + 8% = 8,424 → 8,42;
 * 1,25 + 10% = 1,375 → 1,38). Nunca abaixo de R$ 0,01 nem acima do máximo.
 */
export function reajustarCentavos(centavos: number, percentual: number): number {
  const fator = 10_000 + Math.round(percentual * 100);
  const novo = Math.floor((2 * centavos * fator + 10_000) / 20_000);
  return Math.min(Math.max(novo, 1), MAXIMO_EM_CENTAVOS);
}

/** "Reajustar preços" (spec da fase 8, §6.3): todo preço das categorias marcadas. Item sem preço continua sem preço. */
export function reajustar(precos: Precos, percentual: number, categorias: readonly CategoriaDePreco[]): { precos: Precos; mudados: number } {
  let mudados = 0;
  const novos: Precos['precos'] = {};
  for (const [produtoId, doProduto] of Object.entries(precos.precos)) {
    novos[produtoId] = {};
    for (const [chave, doItem] of Object.entries(doProduto)) {
      const item = { ...doItem };
      for (const categoria of CATEGORIAS_DE_PRECO) {
        const atual = item[categoria];
        if (atual === undefined || !categorias.includes(categoria)) continue;
        const novo = reajustarCentavos(atual, percentual);
        if (novo !== atual) mudados += 1;
        item[categoria] = novo;
      }
      novos[produtoId][chave] = item;
    }
  }
  return { precos: { precos: novos }, mudados };
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/dinheiro.test.ts src/lib/precos/colagem.test.ts src/lib/precos/reajuste.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  64 passed (64)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos
git commit -m "feat: valores em reais, colar uma coluna do Excel e reajuste percentual dos preços"
```

---

### Task 3: o build confere `precos.json`, e nada mais o lê

A validação do build (`scripts/validar-conteudo.ts`, o primeiro passo do `npm run build`) passa a conferir `precos.json`: sem o arquivo, nada; com ele, o esquema e as regras de `validarPrecos` (preço de produto ou item que não existe derruba o build). É a única etapa do build que lê os preços (spec §6.1 e §6.6). A guarda `isolamento.test.ts` lista quem pode ler, e a cópia fixa ganha preços, com o sentinela de R$ 98.765,43 que o e2e procura em todo o `out/`. A guarda já passa no vermelho (é uma garantia para as próximas tarefas), mas o teste do disco falha.

**Arquivos:**
- Criar: `src/lib/precos/disco.ts`, `scripts/fixtures/conteudo-inicial/precos.json`, `e2e/precos-fora-do-site.spec.ts`
- Modificar: `scripts/validar-conteudo.ts`
- Testes: `src/lib/precos/disco.test.ts`, `src/lib/precos/isolamento.test.ts`

**Interfaces:**
- Consome: `esquemaPrecos`, `PRECOS_VAZIOS`, `Precos` (Task 1), `validarPrecos` (Task 1); `criarDiretorioTemporario` de `src/lib/conteudo/teste-disco.ts`.
- Produz: `lerPrecosDaPasta(dir, conteudo): { precos: Precos; problemas: Problema[] }` em `src/lib/precos/disco.ts`; a lista `PODEM_LER` da guarda (a Task 8 acrescenta `scripts/conferir/conferir.ts`).

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/disco.test.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { criarDiretorioTemporario } from '../conteudo/teste-disco';
import { PRECOS_VAZIOS } from './esquema';
import { lerPrecosDaPasta } from './disco';

function pastaCom(texto: string | null): string {
  const dir = criarDiretorioTemporario('precos-');
  if (texto !== null) fs.writeFileSync(path.join(dir, 'precos.json'), texto);
  return dir;
}

describe('lerPrecosDaPasta', () => {
  it('sem precos.json: nenhum preço e nenhum problema', () => {
    expect(lerPrecosDaPasta(pastaCom(null), conteudoExemplo())).toEqual({ precos: PRECOS_VAZIOS, problemas: [] });
  });

  it('um arquivo válido volta lido e sem problemas', () => {
    const precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } };
    expect(lerPrecosDaPasta(pastaCom(JSON.stringify(precos)), conteudoExemplo())).toEqual({ precos, problemas: [] });
  });

  it('JSON malformado é erro', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": '), conteudoExemplo());
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toMatchObject({ nivel: 'erro', caminho: 'precos.json' });
    expect(problemas[0].mensagem).toMatch(/^JSON malformado/);
  });

  it('valor fora do esquema é erro, com o caminho do campo', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": { "coleira-teste": { "n-02": { "lojista": 7.8 } } } }'), conteudoExemplo());
    expect(problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json → precos.coleira-teste.n-02.lojista', mensagem: 'O preço vai em centavos inteiros' }]);
  });

  it('preço de item que não existe é erro (as regras de validarPrecos)', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": { "guia-teste": { "_": { "lojista": 780 } } } }'), conteudoExemplo());
    expect(problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' }]);
  });
});
````

`src/lib/precos/isolamento.test.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A garantia de que o preço não vaza (spec da fase 8, §6.6): só o painel, a API e a validação do build leem os preços.
 * Página, índice, PDF ou imagem que importasse `lib/precos` (ou abrisse `precos.json`) poderia levar preço para o `out/`.
 */
const PODEM_LER = ['src/lib/precos/', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/', 'src/lib/api/', 'scripts/validar-conteudo.ts'];

function codigo(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[])
    .map((arquivo) => path.join(pasta, arquivo).replaceAll('\\', '/'))
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo));
}

const LE_PRECOS = /(?:from\s+|import\(\s*)['"][^'"]*\/precos(?:\/[^'"]*)?['"]|precos\.json/;

describe('isolamento dos preços', () => {
  it('nenhum código fora do painel, da API e da validação importa lib/precos ou abre precos.json', () => {
    const fora = [...codigo('src'), ...codigo('scripts')].filter((arquivo) => !PODEM_LER.some((p) => arquivo.startsWith(p)));
    expect(fora.length).toBeGreaterThan(50);
    expect(fora.filter((arquivo) => LE_PRECOS.test(fs.readFileSync(arquivo, 'utf8')))).toEqual([]);
  });

  it('a regra pega as formas de importar que o projeto usa', () => {
    expect(LE_PRECOS.test("import { reajustar } from '@/lib/precos/reajuste';")).toBe(true);
    expect(LE_PRECOS.test("import { lerPrecosDaPasta } from '../src/lib/precos/disco';")).toBe(true);
    expect(LE_PRECOS.test("const caminho = path.join(dir, 'precos.json');")).toBe(true);
    expect(LE_PRECOS.test("import { lerConteudo } from '../src/lib/conteudo/carregar';")).toBe(false);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/disco.test.ts src/lib/precos/isolamento.test.ts
```

Esperado: `Test Files  1 failed | 1 passed (2)`: o `disco.test.ts` falha com `Cannot find module './disco'`, e a guarda já passa (`Tests  2 passed (2)`).

- [ ] **Passo 3: implemente**

`src/lib/precos/disco.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import { esquemaPrecos, PRECOS_VAZIOS, type Precos } from './esquema';
import { validarPrecos } from './validar';

/**
 * Lê `precos.json` da pasta do conteúdo para a validação do build. Sem o arquivo, não há preço nenhum (e nenhum problema).
 * Só `scripts/validar-conteudo.ts` chama isto: o resto do build (páginas, índices, PDFs) nunca lê os preços.
 */
export function lerPrecosDaPasta(dir: string, conteudo: Conteudo): { precos: Precos; problemas: Problema[] } {
  const arquivo = path.join(dir, 'precos.json');
  if (!fs.existsSync(arquivo)) return { precos: PRECOS_VAZIOS, problemas: [] };
  let dado: unknown;
  try {
    dado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch (e) {
    return { precos: PRECOS_VAZIOS, problemas: [{ nivel: 'erro', caminho: 'precos.json', mensagem: `JSON malformado: ${(e as Error).message}` }] };
  }
  const lido = esquemaPrecos.safeParse(dado);
  if (!lido.success) {
    const problemas = lido.error.issues.map((issue): Problema => {
      const campo = issue.path.join('.');
      return { nivel: 'erro', caminho: campo ? `precos.json → ${campo}` : 'precos.json', mensagem: issue.message };
    });
    return { precos: PRECOS_VAZIOS, problemas };
  }
  return { precos: lido.data, problemas: validarPrecos(lido.data, conteudo) };
}
````

`scripts/validar-conteudo.ts`:

````diff
diff --git a/scripts/validar-conteudo.ts b/scripts/validar-conteudo.ts
index e6dc089..79b9bdd 100644
--- a/scripts/validar-conteudo.ts
+++ b/scripts/validar-conteudo.ts
@@ -1,10 +1,13 @@
 import path from 'node:path';
 import { diretorioConteudo, formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';
+import { lerPrecosDaPasta } from '../src/lib/precos/disco';
 
 // Sem argumento, a pasta do build: content/ ou a de PASTA_DO_CONTEUDO (no build de teste). Na Cloudflare, a variável derruba o build aqui.
 const dir = process.argv[2] ? path.resolve(process.argv[2]) : diretorioConteudo();
 if (!process.argv[2] && process.env.PASTA_DO_CONTEUDO) console.log(`Build de teste: conteúdo de ${process.env.PASTA_DO_CONTEUDO}, não de content/.`);
 const { conteudo, problemas } = lerConteudo(dir);
+// Os preços só são conferidos aqui: nenhuma outra etapa do build os lê (spec da fase 8, §6.1).
+if (conteudo) problemas.push(...lerPrecosDaPasta(dir, conteudo).problemas);
 if (problemas.length > 0) console.log(formatarProblemas(problemas));
 const erros = problemas.filter((p) => p.nivel === 'erro').length;
 if (!conteudo || erros > 0) {
````

`scripts/fixtures/conteudo-inicial/precos.json` (preços inventados; o da Coleira de Couro Natural sem Destorcedor Nº 13 é o sentinela):

````json
{
  "precos": {
    "cinto-para-carpinteiro-couro-cromo": {
      "polipropileno": {
        "lojista": 7900,
        "atacado": 7000
      },
      "couro": {
        "lojista": 8900,
        "atacado": 7900
      }
    },
    "cinto-para-eletricista-em-couro-cromo": {
      "_": {
        "lojista": 9500
      }
    },
    "coleira-de-couro-natural-sem-destorcedor": {
      "n-13": {
        "lojista": 9876543
      }
    },
    "coleira-dupla-de-polipropileno": {
      "n-02": {
        "lojista": 780,
        "atacado": 690
      },
      "n-03": {
        "lojista": 820,
        "atacado": 730
      },
      "n-04": {
        "lojista": 910,
        "atacado": 800
      },
      "n-05": {
        "lojista": 960,
        "atacado": 850
      },
      "n-06": {
        "lojista": 1040,
        "atacado": 920
      }
    }
  }
}
````

`e2e/precos-fora-do-site.spec.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * A cópia fixa do conteúdo (`scripts/fixtures/conteudo-inicial/precos.json`) tem um preço-sentinela de R$ 98.765,43
 * na Coleira de Couro Natural sem Destorcedor, Nº 13. Nenhum arquivo do site público pode trazer esse valor, em nenhuma
 * forma: o build do site nunca lê os preços (spec da fase 8, §6.6).
 */
const SENTINELA = ['9876543', '98.765,43', '98765,43', '98765.43'];

function arquivos(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[]).map((a) => path.join(pasta, a)).filter((a) => fs.statSync(a).isFile());
}

test('nenhum arquivo do out/ traz o preço-sentinela da cópia fixa', ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
  const fixo = JSON.parse(fs.readFileSync('scripts/fixtures/conteudo-inicial/precos.json', 'utf8'));
  expect(fixo.precos['coleira-de-couro-natural-sem-destorcedor']['n-13'].lojista).toBe(9876543);
  const todos = arquivos('out');
  expect(todos.length).toBeGreaterThan(100);
  const comSentinela = todos.filter((a) => {
    const texto = fs.readFileSync(a).toString('latin1');
    return SENTINELA.some((s) => texto.includes(s));
  });
  expect(comSentinela).toEqual([]);
});

test('o site não serve o arquivo de preços', async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Basta uma vez.');
  for (const caminho of ['/precos.json', '/content/precos.json']) expect((await request.get(caminho)).status(), caminho).toBe(404);
});
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos
npx tsc --noEmit
npx tsx scripts/validar-conteudo.ts scripts/fixtures/conteudo-inicial
npm run build:teste
npx playwright test e2e/precos-fora-do-site.spec.ts --project=desktop
```

Esperado: `Test Files  8 passed (8)` e `Tests  94 passed (94)`; `tsc` sem saída; a validação termina com `Conteúdo válido: 12 produtos, 12 aviso(s).`; o build de teste termina sem erro; `2 passed`.

- [ ] **Passo 5: confira que a guarda do `out/` pega um vazamento** (sanidade, nada é commitado):

```bash
echo 'var p="98.765,43"' > out/vazou.js
npx playwright test e2e/precos-fora-do-site.spec.ts --project=desktop -g sentinela
rm out/vazou.js
```

Esperado: `1 failed`, com `"out\\vazou.js"` na lista. Depois do `rm`, o `out/` volta ao que o build gerou.

- [ ] **Passo 6: commit**

```bash
git add src/lib/precos scripts/validar-conteudo.ts scripts/fixtures/conteudo-inicial/precos.json e2e/precos-fora-do-site.spec.ts
git commit -m "feat: o build confere precos.json e nada fora do painel, da API e da validação lê os preços (com sentinela na cópia fixa)"
```

---

### Task 4: a API do painel lê e aceita publicar `content/precos.json`

O `/api/estado` já recebe o texto de todo JSON da raiz de `content/` (a consulta GraphQL pega a pasta inteira), mas `montarConteudo` só devolve os 4 globais e os produtos, e `caminhoPermitido` recusa gravar `content/precos.json`. Sem o arquivo no repositório, a chave `precos` não vem (o painel entende como "sem preços").

**Arquivos:**
- Modificar: `src/lib/api/tipos.ts`, `src/lib/api/estado.ts`, `src/lib/api/caminhos.ts`
- Testes: `src/lib/api/estado.test.ts`, `src/lib/api/caminhos.test.ts`

**Interfaces:**
- Produz: `ConteudoBruto.precos?: unknown` (ausente sem o arquivo); `caminhoPermitido('content/precos.json') === true`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/src/lib/api/estado.test.ts b/src/lib/api/estado.test.ts
index 5279042..938aaa6 100644
--- a/src/lib/api/estado.test.ts
+++ b/src/lib/api/estado.test.ts
@@ -118,4 +118,17 @@ describe('montarConteudo', () => {
     };
     expect(montarConteudo(textos).produtos).toEqual([{ id: 'a' }, { id: 'b' }]);
   });
+
+  it('traz content/precos.json quando ele existe; sem o arquivo, não há a chave', () => {
+    const c = conteudoExemplo();
+    const textos: Record<string, string> = {
+      'content/config.json': serializarJson(c.config),
+      'content/linhas.json': serializarJson(c.linhas),
+      'content/categorias.json': serializarJson(c.categorias),
+      'content/cores.json': serializarJson(c.cores),
+    };
+    expect(montarConteudo(textos).precos).toBeUndefined();
+    const precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } };
+    expect(montarConteudo({ ...textos, 'content/precos.json': serializarJson(precos) }).precos).toEqual(precos);
+  });
 });
````

````diff
diff --git a/src/lib/api/caminhos.test.ts b/src/lib/api/caminhos.test.ts
index 2e8986f..0108667 100644
--- a/src/lib/api/caminhos.test.ts
+++ b/src/lib/api/caminhos.test.ts
@@ -8,12 +8,13 @@ function arquivosDe(dir: string): string[] {
 }
 
 describe('caminhoPermitido', () => {
-  it('aceita os 4 arquivos globais, um produto e uma foto', () => {
+  it('aceita os 5 arquivos globais (os preços inclusive), um produto e uma foto', () => {
     for (const caminho of [
       'content/config.json',
       'content/linhas.json',
       'content/categorias.json',
       'content/cores.json',
+      'content/precos.json',
       'content/produtos/coleira-dupla-de-polipropileno.json',
       'content/fotos/coleira-dupla-de-polipropileno-3f9a1c2e.jpg',
     ]) {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/estado.test.ts src/lib/api/caminhos.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  2 failed | 32 passed (34)`: `content/precos.json: expected false to be true` (caminhos) e `expected undefined to deeply equal { precos: … }` (estado).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 3a64101..63a790f 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -29,7 +29,15 @@ export type CodigoErro =
 export type CorpoErro = { erro: CodigoErro; mensagem: string; conflitos?: string[] };
 
 /** O conteúdo como veio do repositório: ainda não passou pelos esquemas (o painel valida com `lerBase`; o build, depois). */
-export type ConteudoBruto = { config: unknown; linhas: unknown; categorias: unknown; cores: unknown; produtos: unknown[] };
+export type ConteudoBruto = {
+  config: unknown;
+  linhas: unknown;
+  categorias: unknown;
+  cores: unknown;
+  produtos: unknown[];
+  /** `content/precos.json` (fase 8a); ausente quando o arquivo ainda não existe. Só o painel recebe isto. */
+  precos?: unknown;
+};
 
 /** `GET /api/estado`. */
 export type EstadoApi = {
````

````diff
diff --git a/src/lib/api/estado.ts b/src/lib/api/estado.ts
index 7ffc34a..0a17b89 100644
--- a/src/lib/api/estado.ts
+++ b/src/lib/api/estado.ts
@@ -26,6 +26,7 @@ export function montarConteudo(textos: Record<string, string>): ConteudoBruto {
     categorias: lerJsonDoRepositorio(textos, 'content/categorias.json'),
     cores: lerJsonDoRepositorio(textos, 'content/cores.json'),
     produtos,
+    precos: 'content/precos.json' in textos ? lerJsonDoRepositorio(textos, 'content/precos.json') : undefined,
   };
 }
 
````

````diff
diff --git a/src/lib/api/caminhos.ts b/src/lib/api/caminhos.ts
index 9ae9b3c..cd9df13 100644
--- a/src/lib/api/caminhos.ts
+++ b/src/lib/api/caminhos.ts
@@ -1,5 +1,5 @@
 const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
-const GLOBAL = /^content\/(?:config|linhas|categorias|cores)\.json$/;
+const GLOBAL = /^content\/(?:config|linhas|categorias|cores|precos)\.json$/;
 const PRODUTO = new RegExp(`^content/produtos/${SLUG}\\.json$`);
 const FOTO = new RegExp(`^content/fotos/${SLUG}\\.jpg$`);
 
@@ -7,7 +7,7 @@ export const SHA_GIT = /^[0-9a-f]{40}$/;
 
 /**
  * Escopo de escrita da API (spec §10 e §13): só `content/**\/*.json` e `content/fotos/*.jpg`. Aqui vale a forma
- * exata do conteúdo: os 4 arquivos globais, `produtos/<id>.json` e `fotos/<nome>.jpg`, com ids e nomes em slug.
+ * exata do conteúdo: os 5 arquivos globais (os preços inclusive), `produtos/<id>.json` e `fotos/<nome>.jpg`, com ids e nomes em slug.
  * Isso recusa `..`, `//`, barras invertidas, maiúsculas e qualquer subpasta fora desses três lugares.
  */
 export function caminhoPermitido(caminho: string): boolean {
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/estado.test.ts src/lib/api/caminhos.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  2 passed (2)` e `Tests  34 passed (34)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api
git commit -m "feat: a API do painel lê content/precos.json no estado e aceita publicá-lo"
```

---

### Task 5: o painel lê, guarda no rascunho e publica os preços

A `Base` ganha `precos` (validados com o esquema e `validarPrecos`; com erro, o painel não abre o catálogo, como o build recusaria). No rascunho, `'precos'` vira o quinto `ChaveGlobal`, com `ValoresGlobais` dando o tipo de cada global (os preços ficam fora do `Conteudo`, que gera o site). Três regras novas:

- **`precosDeTrabalho(base, r)`** = `podarPrecos(r.globais.precos ?? base.precos, conteudoDeTrabalho(base, r))`. O rascunho guarda o que a pessoa digitou, sem poda: se ela excluir um produto e desfizer, o preço volta.
- **`precosMudam(base, r)`**: os preços entram na publicação quando os podados diferem dos publicados. Por isso, excluir um produto com preço já inclui "Preços" na publicação, sem a pessoa mexer na tela de preços. O item é `novo` quando o arquivo ainda não existe (a mensagem fica "Painel: cria Preços").
- **`shaOriginal` dos preços:** quando a pessoa não mexeu nos preços (só a poda mudou), o painel não guardou o SHA que viu, e vale o do catálogo publicado agora.

Todos os preços são um arquivo só: cem preços mudados contam como **uma** alteração ("Preços").

**Arquivos:**
- Modificar: `src/lib/painel/base.ts`, `src/lib/painel/rascunho.ts`, `src/lib/painel/globais.ts`, `src/lib/painel/reconciliar.ts`, `src/lib/painel/pedido.ts`, `src/lib/painel/validar.ts`, `src/lib/painel/teste-painel.ts`
- Testes: `src/lib/painel/precos.test.ts`

**Interfaces:**
- Consome: `esquemaPrecos`, `PRECOS_VAZIOS`, `CAMINHO_DOS_PRECOS`, `Precos`, `validarPrecos`, `podarPrecos`, `comPreco` (Task 1); `ConteudoBruto.precos` (Task 4).
- Produz:
  - `base.ts`: `Base = { sha; arquivos; conteudo; precos: Precos }`.
  - `rascunho.ts`: `ChaveGlobal` com `'precos'`; `type ValoresGlobais`; `GlobaisDoRascunho = Partial<ValoresGlobais>`; `CHAVES_GLOBAIS` com `'precos'`; `valorPublicado(base, chave)`; `precosDeTrabalho(base, r): Precos`; `precosMudam(base, r): boolean`; `ROTULO_GLOBAL.precos = 'Preços'`; `definirGlobal(r, base, chave, valor: ValoresGlobais[K])`.
  - `globais.ts`: `editarGlobal` só para os 4 globais do conteúdo; `editarPrecos(mudar: (precos: Precos, conteudo: Conteudo) => Precos)` para `central.editar`.
  - `teste-painel.ts`: `estadoDeConteudo(conteudo, sha?, precos?)`, `baseDeConteudo(conteudo?, sha?, precos?)`, `evoluirBase(base, { mudar?, precos?, alterados?, removidos?, sha? })`.

- [ ] **Passo 1: escreva os testes**

`src/lib/painel/precos.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { CAMINHO_DOS_PRECOS, ITEM_UNICO, PRECOS_VAZIOS, type Precos } from '../precos/esquema';
import { comPreco } from '../precos/operacoes';
import { lerBase } from './base';
import { editarPrecos } from './globais';
import { mensagemAutomatica, montarPedido } from './pedido';
import { contarAlteracoes, descartarItem, excluirProduto, itensAlterados, precosDeTrabalho, rascunhoVazio } from './rascunho';
import { reconciliar } from './reconciliar';
import { baseDeConteudo, estadoDeConteudo, evoluirBase } from './teste-painel';

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } },
  },
};

const comPrecos = () => baseDeConteudo(conteudoExemplo(), 'a'.repeat(40), PUBLICADOS);
const trocar = (produtoId: string, chave: string, categoria: 'lojista' | 'atacado', centavos: number | null) =>
  editarPrecos((precos) => comPreco(precos, produtoId, chave, categoria, centavos));

describe('lerBase com preços', () => {
  it('sem content/precos.json, nenhum item tem preço', () => {
    expect(baseDeConteudo().precos).toEqual(PRECOS_VAZIOS);
  });

  it('lê os preços publicados', () => {
    expect(comPrecos().precos).toEqual(PUBLICADOS);
  });

  it('preço fora do esquema ou de item que não existe: o painel não abre o catálogo, como o build recusaria', () => {
    const quebrado = lerBase(estadoDeConteudo(conteudoExemplo(), 'a'.repeat(40), { precos: { 'coleira-teste': { 'n-02': { lojista: 7.8 } } } }));
    expect(quebrado.base).toBeNull();
    expect(quebrado.problemas.map((p) => p.caminho)).toEqual(['precos.json → precos.coleira-teste.n-02.lojista']);
    const orfao = lerBase(estadoDeConteudo(conteudoExemplo(), 'a'.repeat(40), { precos: { 'guia-teste': { [ITEM_UNICO]: { lojista: 1 } } } }));
    expect(orfao.base).toBeNull();
    expect(orfao.problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' }]);
  });
});

describe('preços no rascunho', () => {
  it('um preço novo é uma alteração "Preços"; o arquivo é criado quando ainda não existe', () => {
    const base = baseDeConteudo();
    const r = trocar('coleira-teste', 'n-03', 'lojista', 840)(rascunhoVazio(base), base);
    expect(itensAlterados(base, r)).toEqual([{ caminho: CAMINHO_DOS_PRECOS, tipo: 'global', acao: 'gravar', rotulo: 'Preços', novo: true }]);
    expect(mensagemAutomatica(base, r)).toBe('Painel: cria Preços');
    expect(mensagemAutomatica(comPrecos(), trocar('coleira-teste', 'n-03', 'lojista', 840)(rascunhoVazio(comPrecos()), comPrecos()))).toBe('Painel: altera Preços');
    const pedido = montarPedido(base, r, {});
    expect(pedido.arquivos).toEqual([
      { caminho: CAMINHO_DOS_PRECOS, acao: 'gravar', texto: serializarJson({ precos: { 'coleira-teste': { 'n-03': { lojista: 840 } } } }), shaOriginal: null },
    ]);
  });

  it('cem preços mudados continuam sendo uma alteração só (um arquivo)', () => {
    const base = comPrecos();
    let r = rascunhoVazio(base);
    for (const chave of ['n-02', 'n-03', 'n-04']) r = trocar('coleira-teste', chave, 'atacado', 500)(r, base);
    expect(contarAlteracoes(base, r)).toBe(1);
  });

  it('voltar ao preço publicado tira a alteração', () => {
    const base = comPrecos();
    const mudado = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const voltou = trocar('coleira-teste', 'n-02', 'lojista', 780)(mudado, base);
    expect(itensAlterados(base, voltou)).toEqual([]);
  });

  it('o arquivo publicado leva o SHA que o painel viu quando o preço foi mexido', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const [arquivo] = montarPedido(base, r, {}).arquivos;
    expect(arquivo.shaOriginal).toBe(base.arquivos[CAMINHO_DOS_PRECOS]);
  });

  it('excluir um produto com preço tira o preço dele na mesma publicação, sem a pessoa mexer nos preços', () => {
    const base = comPrecos();
    const r = excluirProduto(rascunhoVazio(base), base, 'cinto-teste');
    expect(itensAlterados(base, r).map((i) => i.rotulo)).toEqual(['Cinto Teste', 'Preços', 'cinto-teste-11111111.jpg']);
    const precos = montarPedido(base, r, {}).arquivos.find((a) => a.caminho === CAMINHO_DOS_PRECOS)!;
    expect(precos).toEqual({
      caminho: CAMINHO_DOS_PRECOS,
      acao: 'gravar',
      texto: serializarJson({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } }),
      shaOriginal: base.arquivos[CAMINHO_DOS_PRECOS],
    });
  });

  it('desfazer a exclusão devolve o preço que a pessoa tinha digitado', () => {
    const base = comPrecos();
    let r = trocar('cinto-teste', ITEM_UNICO, 'lojista', 9500)(rascunhoVazio(base), base);
    r = excluirProduto(r, base, 'cinto-teste');
    expect(precosDeTrabalho(base, r).precos['cinto-teste']).toBeUndefined();
    r = descartarItem(r, base, 'content/produtos/cinto-teste.json');
    expect(precosDeTrabalho(base, r).precos['cinto-teste']).toEqual({ [ITEM_UNICO]: { lojista: 9500, atacado: 7900 } });
  });

  it('"Descartar" nos preços volta aos publicados', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    expect(itensAlterados(base, descartarItem(r, base, CAMINHO_DOS_PRECOS))).toEqual([]);
  });
});

describe('reconciliar preços', () => {
  it('outra publicação mudou os preços enquanto eu mexia: conflito "Preços"', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const nova = evoluirBase(base, { precos: comPreco(PUBLICADOS, 'coleira-teste', 'n-02', 'lojista', 820), alterados: [CAMINHO_DOS_PRECOS] });
    expect(reconciliar(r, nova).conflitos).toEqual([{ caminho: CAMINHO_DOS_PRECOS, tipo: 'global', rotulo: 'Preços', motivo: 'alterado', minha: 'gravar' }]);
  });

  it('a outra publicação já tem os meus preços: sai do rascunho como já publicado', () => {
    const base = comPrecos();
    const r = trocar('coleira-teste', 'n-02', 'lojista', 800)(rascunhoVazio(base), base);
    const nova = evoluirBase(base, { precos: comPreco(PUBLICADOS, 'coleira-teste', 'n-02', 'lojista', 800), alterados: [CAMINHO_DOS_PRECOS] });
    const { conflitos, jaPublicados, rascunho } = reconciliar(r, nova);
    expect(conflitos).toEqual([]);
    expect(jaPublicados).toEqual(['Preços']);
    expect(itensAlterados(nova, rascunho)).toEqual([]);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/painel/precos.test.ts
```

Esperado: os 12 testes falham; o primeiro, com `expected undefined to deeply equal { precos: {} }` (a `Base` ainda não tem `precos`).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/painel/base.ts b/src/lib/painel/base.ts
index 811dfff..cc7d0a5 100644
--- a/src/lib/painel/base.ts
+++ b/src/lib/painel/base.ts
@@ -9,9 +9,14 @@ import {
   type Conteudo,
 } from '../conteudo/esquemas';
 import { validarConteudo, type Problema } from '../conteudo/validar';
+import { esquemaPrecos, PRECOS_VAZIOS, type Precos } from '../precos/esquema';
+import { validarPrecos } from '../precos/validar';
 
-/** O catálogo publicado como o painel o enxerga: o commit, o SHA de cada arquivo e o conteúdo já validado. */
-export type Base = { sha: string; arquivos: Record<string, string>; conteudo: Conteudo };
+/**
+ * O catálogo publicado como o painel o enxerga: o commit, o SHA de cada arquivo, o conteúdo já validado e os preços
+ * (fora do `Conteudo` de propósito: o site é feito do `Conteudo` e nunca vê preço).
+ */
+export type Base = { sha: string; arquivos: Record<string, string>; conteudo: Conteudo; precos: Precos };
 
 const PASTA_PRODUTOS = 'content/produtos/';
 const PASTA_FOTOS = 'content/fotos/';
@@ -53,10 +58,13 @@ export function lerBase(estado: EstadoApi): { base: Base | null; problemas: Prob
     return [produto];
   });
 
-  if (!config || !linhas || !categorias || !cores) return { base: null, problemas };
+  // Sem o arquivo de preços (antes da primeira publicação de um preço), nenhum item tem preço.
+  const precos = bruto.precos === undefined ? PRECOS_VAZIOS : ler(bruto.precos, 'precos.json', esquemaPrecos, problemas);
+
+  if (!config || !linhas || !categorias || !cores || !precos) return { base: null, problemas };
   const conteudo: Conteudo = { config, linhas, categorias, cores, produtos };
   const fotos = new Set(Object.keys(estado.arquivos).filter((c) => c.startsWith(PASTA_FOTOS)).map((c) => c.slice(PASTA_FOTOS.length)));
-  problemas.push(...validarConteudo(conteudo, fotos));
+  problemas.push(...validarConteudo(conteudo, fotos), ...validarPrecos(precos, conteudo));
   if (problemas.some((p) => p.nivel === 'erro')) return { base: null, problemas };
-  return { base: { sha: estado.sha, arquivos: estado.arquivos, conteudo }, problemas };
+  return { base: { sha: estado.sha, arquivos: estado.arquivos, conteudo, precos }, problemas };
 }
````

````diff
diff --git a/src/lib/painel/rascunho.ts b/src/lib/painel/rascunho.ts
index 63a4c9b..36bdfef 100644
--- a/src/lib/painel/rascunho.ts
+++ b/src/lib/painel/rascunho.ts
@@ -1,12 +1,16 @@
-import type { Categoria, Config, Conteudo, Cor, Linha, Produto } from '../conteudo/esquemas';
+import type { Config, Conteudo, Produto } from '../conteudo/esquemas';
+import type { Precos } from '../precos/esquema';
+import { podarPrecos } from '../precos/operacoes';
 import type { Base } from './base';
 
 /**
  * O rascunho do painel (spec §9.5): só o que mudou, sobreposto ao catálogo publicado (a `Base`).
  * Assim, ao abrir com um catálogo publicado mais novo, o que não foi mexido já vem atualizado.
  */
-export type ChaveGlobal = 'config' | 'linhas' | 'categorias' | 'cores';
-export type GlobaisDoRascunho = { config?: Config; linhas?: Linha[]; categorias?: Categoria[]; cores?: Cor[] };
+export type ChaveGlobal = 'config' | 'linhas' | 'categorias' | 'cores' | 'precos';
+/** O valor de cada arquivo global. Os preços ficam fora do `Conteudo` (o site nunca os vê), mas no rascunho são um global como os outros. */
+export type ValoresGlobais = Pick<Conteudo, 'config' | 'linhas' | 'categorias' | 'cores'> & { precos: Precos };
+export type GlobaisDoRascunho = Partial<ValoresGlobais>;
 
 export type Rascunho = {
   versao: 1;
@@ -25,7 +29,12 @@ export type Rascunho = {
 export const caminhoDoProduto = (id: string) => `content/produtos/${id}.json`;
 export const caminhoDaFoto = (arquivo: string) => `content/fotos/${arquivo}`;
 export const caminhoGlobal = (chave: ChaveGlobal) => `content/${chave}.json`;
-export const CHAVES_GLOBAIS: readonly ChaveGlobal[] = ['config', 'linhas', 'categorias', 'cores'];
+export const CHAVES_GLOBAIS: readonly ChaveGlobal[] = ['config', 'linhas', 'categorias', 'cores', 'precos'];
+
+/** O valor publicado de um arquivo global. */
+export function valorPublicado<K extends ChaveGlobal>(base: Base, chave: K): ValoresGlobais[K] {
+  return (chave === 'precos' ? base.precos : base.conteudo[chave as Exclude<ChaveGlobal, 'precos'>]) as ValoresGlobais[K];
+}
 
 export function rascunhoVazio(base: Base, agora: Date = new Date()): Rascunho {
   return { versao: 1, baseSha: base.sha, iniciadoEm: agora.toISOString(), produtos: {}, globais: {}, fotos: {}, shaOriginal: {} };
@@ -73,6 +82,15 @@ export function conteudoDeTrabalho(base: Base, r: Rascunho): Conteudo {
   };
 }
 
+/**
+ * Os preços como o painel os mostra e os publica: os do rascunho (ou os publicados) só dos itens que existem no catálogo
+ * de trabalho. Excluir um produto ou um tamanho tira o preço dele na mesma publicação, sem apagar o que a pessoa digitou:
+ * se ela desfizer a exclusão, o preço volta.
+ */
+export function precosDeTrabalho(base: Base, r: Rascunho): Precos {
+  return podarPrecos(r.globais.precos ?? base.precos, conteudoDeTrabalho(base, r));
+}
+
 /** Tira do rascunho o que voltou a ser igual ao publicado, as fotos novas que ninguém cita (ou que já estão publicadas) e os SHAs que sobraram. */
 export function normalizar(r: Rascunho, base: Base): Rascunho {
   const produtos: Rascunho['produtos'] = {};
@@ -84,7 +102,7 @@ export function normalizar(r: Rascunho, base: Base): Rascunho {
   const globais: GlobaisDoRascunho = {};
   for (const chave of CHAVES_GLOBAIS) {
     const valor = r.globais[chave];
-    if (valor !== undefined && !igualJson(valor, base.conteudo[chave])) (globais as Record<string, unknown>)[chave] = valor;
+    if (valor !== undefined && !igualJson(valor, valorPublicado(base, chave))) (globais as Record<string, unknown>)[chave] = valor;
   }
   const semFotos: Rascunho = { ...r, produtos, globais };
   const usadas = fotosEmUso(conteudoDeTrabalho(base, semFotos));
@@ -114,7 +132,7 @@ export function excluirProduto(r: Rascunho, base: Base, id: string): Rascunho {
   return normalizar({ ...r, produtos, shaOriginal: publicado ? comShaOriginal(r, base, caminhoDoProduto(id)) : r.shaOriginal }, base);
 }
 
-export function definirGlobal<K extends ChaveGlobal>(r: Rascunho, base: Base, chave: K, valor: Conteudo[K]): Rascunho {
+export function definirGlobal<K extends ChaveGlobal>(r: Rascunho, base: Base, chave: K, valor: ValoresGlobais[K]): Rascunho {
   return normalizar({ ...r, globais: { ...r.globais, [chave]: valor }, shaOriginal: comShaOriginal(r, base, caminhoGlobal(chave)) }, base);
 }
 
@@ -169,8 +187,14 @@ export const ROTULO_GLOBAL: Record<ChaveGlobal, string> = {
   linhas: 'Linhas',
   categorias: 'Categorias',
   cores: 'Cores',
+  precos: 'Preços',
 };
 
+/** Os preços mudam na publicação quando a pessoa os mexeu ou quando um produto ou tamanho com preço foi excluído. */
+export function precosMudam(base: Base, r: Rascunho): boolean {
+  return !igualJson(precosDeTrabalho(base, r), base.precos);
+}
+
 /** Cada arquivo que a publicação mexe, na ordem: produtos, arquivos globais, fotos novas e fotos apagadas. */
 export function itensAlterados(base: Base, r: Rascunho): ItemAlterado[] {
   const itens: ItemAlterado[] = [];
@@ -185,7 +209,9 @@ export function itensAlterados(base: Base, r: Rascunho): ItemAlterado[] {
     });
   }
   for (const chave of CHAVES_GLOBAIS) {
-    if (r.globais[chave] !== undefined) itens.push({ caminho: caminhoGlobal(chave), tipo: 'global', acao: 'gravar', rotulo: ROTULO_GLOBAL[chave], novo: false });
+    const muda = chave === 'precos' ? precosMudam(base, r) : r.globais[chave] !== undefined;
+    const caminho = caminhoGlobal(chave);
+    if (muda) itens.push({ caminho, tipo: 'global', acao: 'gravar', rotulo: ROTULO_GLOBAL[chave], novo: !(caminho in base.arquivos) });
   }
   const usadas = fotosEmUso(conteudoDeTrabalho(base, r));
   // Uma foto com esse nome que já está no repositório já foi publicada (um envio que deu 5xx, por exemplo): não vai de novo.
````

````diff
diff --git a/src/lib/painel/globais.ts b/src/lib/painel/globais.ts
index 46ac703..ecc6541 100644
--- a/src/lib/painel/globais.ts
+++ b/src/lib/painel/globais.ts
@@ -1,20 +1,30 @@
 import { esquemaConfig, type Config, type Conteudo, type Cor, type Produto } from '../conteudo/esquemas';
 import { ID_SORTIDAS } from '../grade/sortidas';
+import type { Precos } from '../precos/esquema';
 import { slugify, slugUnico } from '../texto/slug';
 import type { Base } from './base';
-import { conteudoDeTrabalho, definirGlobal, type ChaveGlobal, type Rascunho } from './rascunho';
+import { conteudoDeTrabalho, definirGlobal, type ChaveGlobal, type Rascunho, type ValoresGlobais } from './rascunho';
 
 /**
  * A alteração de um arquivo global (`linhas`, `categorias`, `cores` ou `config`) para `central.editar`: `mudar` recebe o valor
  * como o painel o mostra agora (o do rascunho, se já foi mexido) e o catálogo de trabalho inteiro, e devolve o valor novo.
  */
-export function editarGlobal<K extends ChaveGlobal>(chave: K, mudar: (valor: Conteudo[K], conteudo: Conteudo) => Conteudo[K]) {
+export function editarGlobal<K extends Exclude<ChaveGlobal, 'precos'>>(chave: K, mudar: (valor: Conteudo[K], conteudo: Conteudo) => Conteudo[K]) {
   return (rascunho: Rascunho, base: Base): Rascunho => {
     const conteudo = conteudoDeTrabalho(base, rascunho);
-    return definirGlobal(rascunho, base, chave, mudar(conteudo[chave], conteudo));
+    return definirGlobal(rascunho, base, chave, mudar(conteudo[chave], conteudo) as ValoresGlobais[K]);
   };
 }
 
+/**
+ * A alteração dos preços para `central.editar`. `mudar` recebe os preços do rascunho sem a poda (um preço de produto
+ * excluído no rascunho continua lá e volta se a exclusão for desfeita) e o catálogo de trabalho.
+ */
+export function editarPrecos(mudar: (precos: Precos, conteudo: Conteudo) => Precos) {
+  return (rascunho: Rascunho, base: Base): Rascunho =>
+    definirGlobal(rascunho, base, 'precos', mudar(rascunho.globais.precos ?? base.precos, conteudoDeTrabalho(base, rascunho)));
+}
+
 /** `#RRGGBB` em maiúsculas a partir do que a pessoa digitou (com ou sem `#`, 3 ou 6 dígitos), ou `null` se não for uma cor. */
 export function normalizarHex(texto: string): string | null {
   const digitos = texto.trim().replace(/^#/, '');
````

````diff
diff --git a/src/lib/painel/reconciliar.ts b/src/lib/painel/reconciliar.ts
index bfe93bb..743520b 100644
--- a/src/lib/painel/reconciliar.ts
+++ b/src/lib/painel/reconciliar.ts
@@ -8,6 +8,7 @@ import {
   estaVazio,
   igualJson,
   normalizar,
+  valorPublicado,
   type Rascunho,
 } from './rascunho';
 
@@ -62,7 +63,7 @@ export function reconciliar(r: Rascunho, base: Base): Reconciliacao {
   }
   for (const chave of CHAVES_GLOBAIS) {
     const minha = r.globais[chave];
-    if (minha !== undefined) conferir(caminhoGlobal(chave), ROTULO_GLOBAL[chave], 'global', minha, base.conteudo[chave]);
+    if (minha !== undefined) conferir(caminhoGlobal(chave), ROTULO_GLOBAL[chave], 'global', minha, valorPublicado(base, chave));
   }
   return { rascunho: normalizar({ ...atual, baseSha: base.sha }, base), conflitos, jaPublicados, desatualizado };
 }
````

````diff
diff --git a/src/lib/painel/pedido.ts b/src/lib/painel/pedido.ts
index 3f8834a..b93954a 100644
--- a/src/lib/painel/pedido.ts
+++ b/src/lib/painel/pedido.ts
@@ -1,7 +1,18 @@
 import type { ArquivoPublicacao, PedidoPublicar } from '../api/tipos';
 import { serializarJson } from '../conteudo/serializar';
 import type { Base } from './base';
-import { CHAVES_GLOBAIS, caminhoDaFoto, caminhoGlobal, itensAlterados, type ChaveGlobal, type ItemAlterado, type Rascunho } from './rascunho';
+import { CAMINHO_DOS_PRECOS } from '../precos/esquema';
+import { CHAVES_GLOBAIS, caminhoDaFoto, caminhoGlobal, itensAlterados, precosDeTrabalho, type ChaveGlobal, type ItemAlterado, type Rascunho } from './rascunho';
+
+/**
+ * O SHA que a publicação confere. Os preços podem mudar sem a pessoa ter mexido neles (a exclusão de um produto com preço
+ * os poda): aí o painel não guardou o SHA que viu, e vale o do catálogo publicado agora.
+ */
+function shaOriginalDe(base: Base, r: Rascunho, item: ItemAlterado): string | null {
+  if (item.tipo === 'foto') return item.novo ? null : (base.arquivos[item.caminho] ?? null);
+  if (item.caminho === CAMINHO_DOS_PRECOS && !(item.caminho in r.shaOriginal)) return base.arquivos[item.caminho] ?? null;
+  return r.shaOriginal[item.caminho] ?? null;
+}
 
 const VERBOS = ['altera', 'cria', 'exclui'] as const;
 const MAXIMO_DE_NOMES = 3;
@@ -36,7 +47,7 @@ export function mensagemAutomatica(base: Base, r: Rascunho): string {
 export function montarPedido(base: Base, r: Rascunho, blobShas: Record<string, string>): PedidoPublicar {
   const arquivos: ArquivoPublicacao[] = [];
   for (const item of itensAlterados(base, r)) {
-    const shaOriginal = item.tipo === 'foto' ? (item.novo ? null : (base.arquivos[item.caminho] ?? null)) : (r.shaOriginal[item.caminho] ?? null);
+    const shaOriginal = shaOriginalDe(base, r, item);
     if (item.acao === 'apagar') {
       if (shaOriginal) arquivos.push({ caminho: item.caminho, acao: 'apagar', shaOriginal });
       continue;
@@ -51,7 +62,9 @@ export function montarPedido(base: Base, r: Rascunho, blobShas: Record<string, s
       arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(r.produtos[id]), shaOriginal });
     } else {
       const chave = CHAVES_GLOBAIS.find((c) => caminhoGlobal(c) === item.caminho) as ChaveGlobal;
-      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(r.globais[chave]), shaOriginal });
+      // Os preços vão podados: só os de itens que continuam no catálogo.
+      const valor = chave === 'precos' ? precosDeTrabalho(base, r) : r.globais[chave];
+      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(valor), shaOriginal });
     }
   }
   return { mensagem: mensagemAutomatica(base, r), arquivos };
````

````diff
diff --git a/src/lib/painel/validar.ts b/src/lib/painel/validar.ts
index ac969e9..7df9258 100644
--- a/src/lib/painel/validar.ts
+++ b/src/lib/painel/validar.ts
@@ -3,9 +3,10 @@ import { LIMITE_ARQUIVOS, LIMITE_TEXTO_JSON, LIMITE_TOTAL_TEXTO } from '../api/l
 import { esquemaCategoria, esquemaConfig, esquemaCor, esquemaLinha, esquemaProduto, type Conteudo } from '../conteudo/esquemas';
 import { serializarJson } from '../conteudo/serializar';
 import { validarConteudo, type Problema } from '../conteudo/validar';
+import { CAMINHO_DOS_PRECOS, type Precos } from '../precos/esquema';
 import type { Base } from './base';
 import { avisosDePdf } from './limites-pdf';
-import { caminhoDaFoto, conteudoDeTrabalho, itensAlterados, type ItemAlterado, type Rascunho } from './rascunho';
+import { caminhoDaFoto, conteudoDeTrabalho, itensAlterados, precosDeTrabalho, type ItemAlterado, type Rascunho } from './rascunho';
 
 /** Um problema do que vai ser publicado, escrito para a pessoa e com o link da tela onde se corrige (spec §12). */
 export type ProblemaDoPainel = { nivel: 'erro' | 'aviso'; onde: string; mensagem: string; href: string };
@@ -114,7 +115,7 @@ function problemasDeEsquema(c: Conteudo): ProblemaDoPainel[] {
   return achados;
 }
 
-function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo): ProblemaDoPainel[] {
+function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo, precos: Precos): ProblemaDoPainel[] {
   const achados: ProblemaDoPainel[] = [];
   const href = '/admin';
   if (itens.length > LIMITE_ARQUIVOS) {
@@ -123,7 +124,10 @@ function problemasDeLimiteDaApi(itens: ItemAlterado[], r: Rascunho, c: Conteudo)
   let total = 0;
   for (const item of itens) {
     if (item.tipo === 'foto' || item.acao === 'apagar') continue;
-    const dado = item.tipo === 'produto' ? r.produtos[item.caminho.slice('content/produtos/'.length, -'.json'.length)] : c[item.caminho.slice('content/'.length, -'.json'.length) as 'cores'];
+    let dado: unknown;
+    if (item.tipo === 'produto') dado = r.produtos[item.caminho.slice('content/produtos/'.length, -'.json'.length)];
+    else if (item.caminho === CAMINHO_DOS_PRECOS) dado = precos;
+    else dado = c[item.caminho.slice('content/'.length, -'.json'.length) as 'cores'];
     const bytes = new TextEncoder().encode(serializarJson(dado)).length;
     total += bytes;
     if (bytes > LIMITE_TEXTO_JSON) achados.push({ nivel: 'erro', onde: item.rotulo, mensagem: `O arquivo tem ${Math.ceil(bytes / 1024)} KB; o máximo é ${LIMITE_TEXTO_JSON / 1024} KB.`, href });
@@ -160,7 +164,7 @@ export function validarTrabalho(base: Base, r: Rascunho): ProblemaDoPainel[] {
     .filter((p) => mexidos.has(p.id))
     .flatMap((p) => avisosDePdf(p).map((a) => ({ nivel: 'aviso' as const, onde: p.nome || p.id, mensagem: a.mensagem, href: hrefDoProduto(p.id, a.campo === 'grade' ? 'grade' : a.campo) })));
 
-  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c), ...doPdf];
+  const todos = [...problemasDeEsquema(c), ...regras.map((p) => deProblemaDoConteudo(p, c)), ...problemasDeLimiteDaApi(itens, r, c, precosDeTrabalho(base, r)), ...doPdf];
   const vistos = new Set<string>();
   return todos.filter((p) => {
     const chave = `${p.nivel}|${p.onde}|${p.mensagem}`;
````

````diff
diff --git a/src/lib/painel/teste-painel.ts b/src/lib/painel/teste-painel.ts
index f0bf889..23453b7 100644
--- a/src/lib/painel/teste-painel.ts
+++ b/src/lib/painel/teste-painel.ts
@@ -3,6 +3,7 @@ import type { EstadoApi } from '../api/tipos';
 import type { ArquivosIniciais } from '../api/teste-github';
 import type { Conteudo } from '../conteudo/esquemas';
 import { conteudoExemplo } from '../conteudo/exemplo';
+import type { Precos } from '../precos/esquema';
 import { tratarApi } from '../api/roteador';
 import { criarAmbienteComGithub, ORIGEM_DE_TESTE, SENHA_DE_TESTE } from '../api/teste-api';
 import type { Ambiente } from '../api/ambiente';
@@ -55,10 +56,14 @@ export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras:
 
 const shaDeMentira = (texto: string) => createHash('sha1').update(texto).digest('hex');
 
-/** Um `EstadoApi` montado à mão a partir de um conteúdo (SHAs de mentira, um por arquivo), para os testes que não precisam de servidor. */
-export function estadoDeConteudo(conteudo: Conteudo, sha = 'a'.repeat(40)): EstadoApi {
+/**
+ * Um `EstadoApi` montado à mão a partir de um conteúdo (SHAs de mentira, um por arquivo), para os testes que não precisam de
+ * servidor. Com `precos`, o repositório também tem `content/precos.json`.
+ */
+export function estadoDeConteudo(conteudo: Conteudo, sha = 'a'.repeat(40), precos?: Precos): EstadoApi {
   const arquivos: Record<string, string> = {};
   for (const caminho of ['config', 'linhas', 'categorias', 'cores']) arquivos[`content/${caminho}.json`] = shaDeMentira(caminho);
+  if (precos) arquivos['content/precos.json'] = shaDeMentira('precos');
   for (const produto of conteudo.produtos) {
     arquivos[`content/produtos/${produto.id}.json`] = shaDeMentira(`produto:${produto.id}`);
     for (const foto of produto.fotos) arquivos[`content/fotos/${foto.arquivo}`] = shaDeMentira(`foto:${foto.arquivo}`);
@@ -74,26 +79,36 @@ export function estadoDeConteudo(conteudo: Conteudo, sha = 'a'.repeat(40)): Esta
       cores: conteudo.cores,
       // Na ordem dos nomes de arquivo, como a API monta (`montarConteudo`).
       produtos: [...conteudo.produtos].sort((a, b) => (`${a.id}.json` < `${b.id}.json` ? -1 : 1)),
+      ...(precos ? { precos } : {}),
     },
   };
 }
 
-/** A `Base` do conteúdo de exemplo (ou de outro conteúdo), já validada. */
-export function baseDeConteudo(conteudo: Conteudo = conteudoExemplo(), sha = 'a'.repeat(40)): Base {
-  const { base, problemas } = lerBase(estadoDeConteudo(conteudo, sha));
+/** A `Base` do conteúdo de exemplo (ou de outro conteúdo, com ou sem preços), já validada. */
+export function baseDeConteudo(conteudo: Conteudo = conteudoExemplo(), sha = 'a'.repeat(40), precos?: Precos): Base {
+  const { base, problemas } = lerBase(estadoDeConteudo(conteudo, sha, precos));
   if (!base) throw new Error(`Conteúdo de teste inválido: ${JSON.stringify(problemas)}`);
   return base;
 }
 
-/** O catálogo publicado depois de alguém mexer nele: o conteúdo muda, e cada arquivo alterado ou removido ganha (ou perde) o SHA. */
+/**
+ * O catálogo publicado depois de alguém mexer nele: o conteúdo (e, com `precos`, os preços) muda, e cada arquivo alterado
+ * ou removido ganha (ou perde) o SHA.
+ */
 export function evoluirBase(
   base: Base,
-  { mudar, alterados = [], removidos = [], sha = 'b'.repeat(40) }: { mudar: (c: Conteudo) => void; alterados?: string[]; removidos?: string[]; sha?: string },
+  {
+    mudar = () => {},
+    precos = base.precos,
+    alterados = [],
+    removidos = [],
+    sha = 'b'.repeat(40),
+  }: { mudar?: (c: Conteudo) => void; precos?: Precos; alterados?: string[]; removidos?: string[]; sha?: string },
 ): Base {
   const conteudo: Conteudo = JSON.parse(JSON.stringify(base.conteudo));
   mudar(conteudo);
   const arquivos = { ...base.arquivos };
   for (const caminho of alterados) arquivos[caminho] = shaDeMentira(`novo:${caminho}:${sha}`);
   for (const caminho of removidos) delete arquivos[caminho];
-  return { sha, arquivos, conteudo };
+  return { sha, arquivos, conteudo, precos };
 }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/painel src/lib/api
npx tsc --noEmit
```

Esperado: `Test Files  39 passed (39)` e `Tests  625 passed (625)`; `tsc` sem saída. Os testes que já existiam no painel e na API continuam passando (sem os preços, nada muda).

- [ ] **Passo 5: commit**

```bash
git add src/lib/painel
git commit -m "feat: o painel lê, guarda no rascunho e publica os preços (podados quando um produto ou tamanho sai)"
```

---

### Task 6: a tela "Preços"

A tela (spec §6.2) mostra cada produto num cartão, com uma linha por item: o rótulo, a medida e a REF, e um campo por categoria. No celular, o nome fica em cima e os dois campos lado a lado embaixo; a partir de 640 px, tudo numa linha, e a lista tem no máximo `max-w-3xl` no computador. O campo de preço vale ao sair dele ou com Enter, como o código da cor em Cores: enquanto o texto não é um preço, o campo avisa ("Use um valor como 7,80.") e o preço guardado continua o de antes. O preço mudado fica com fundo amarelo-claro e o publicado riscado embaixo ("Publicado: 7,80" para o leitor de tela). Colar várias linhas desce pela lista que está na tela (`colarNaColuna`), e a tela diz quantos preços foram colados e quantas linhas sobraram. "Descartar alterações dos preços" (só com preço mexido) pede confirmação e volta aos publicados.

O menu do painel ganha "Preços" logo depois de "Produtos". No celular, são 6 telas na barra de baixo: os rótulos curtos passam da JetBrains Mono para a Archivo estreita (`[font-stretch:75%]`, negrito), porque em 304 px a mono não cabe em "HISTÓRICO" (55 px numa coluna de 51). No computador, o menu continua igual.

**Arquivos:**
- Criar: `src/app/admin/(painel)/precos/page.tsx`, `src/componentes/painel/CampoDePreco.tsx`, `src/componentes/painel/TelaDePrecos.tsx`
- Modificar: `src/lib/precos/operacoes.ts`, `src/lib/painel/navegacao.ts`, `src/componentes/painel/MoldeDoPainel.tsx`, `e2e/painel/telas/layout.spec.ts`
- Testes: `src/lib/precos/lista.test.ts`, `src/componentes/painel/TelaDePrecos.test.tsx`, `src/lib/painel/navegacao.test.ts`, `src/componentes/painel/MoldeDoPainel.test.tsx`

**Interfaces:**
- Consome: `itensDePreco`, `precoDe`, `comPreco`, `faltaPreco` (Task 1); `lerReais`, `formatarReais`, `lerColagem` (Task 2); `precosDeTrabalho`, `descartarItem`, `editarPrecos` (Task 5); `normalizar` de `src/lib/busca/normalizar.ts`; `renderizarNoPainel` de `src/componentes/painel/teste-central.tsx`; `criarServidorDeTeste` (painel) e `arquivosDoRepositorioDeTeste` (API) nos testes.
- Produz:
  - `operacoes.ts`: `filtrarItens(itens, busca, soSemPreco, precos): ItemDePreco[]` (nome do produto sem acento nem maiúscula, ou REF) e `colarNaColuna(precos, itens, inicio, categoria, valores): { precos; colados; sobraram }`.
  - `CampoDePreco({ id, rotulo, valor, publicado, aoConfirmar, aoColar })`.
  - `TelaDePrecos()`; a rota `/admin/precos`; `TELAS` com `{ href: '/admin/precos', rotulo: 'Preços', curto: 'Preços' }`.
  - O nome acessível de cada campo: `"<produto>, <rótulo ou 'preço único'>, preço <Lojista|Atacado>"` (os e2e e a Task 7 usam).

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/lista.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, type Precos } from './esquema';
import { itensDePreco } from './itens';
import { colarNaColuna, filtrarItens } from './operacoes';

const itens = itensDePreco(conteudoExemplo());
const precos: Precos = { precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } }, 'coleira-teste': { 'n-02': { lojista: 780 } } } };
const chaves = (lista: { produtoId: string; chave: string }[]) => lista.map((i) => `${i.produtoId}/${i.chave}`);

describe('filtrarItens', () => {
  it('sem busca e sem filtro, a lista inteira', () => {
    expect(filtrarItens(itens, '', false, precos)).toHaveLength(5);
  });

  it('acha pelo nome do produto, sem acento nem maiúscula', () => {
    expect(chaves(filtrarItens(itens, 'COLEIRA', false, precos))).toEqual(['coleira-teste/n-02', 'coleira-teste/n-03', 'coleira-teste/n-04']);
  });

  it('acha pela REF do item (a do tamanho ou a geral)', () => {
    expect(chaves(filtrarItens(itens, '1594', false, precos))).toEqual(['coleira-teste/n-03']);
    expect(chaves(filtrarItens(itens, ' 1727 ', false, precos))).toEqual(['cinto-teste/_']);
  });

  it('"Só sem preço" deixa os itens sem preço em alguma categoria', () => {
    expect(chaves(filtrarItens(itens, '', true, precos))).toEqual(['bainha-teste/_', 'coleira-teste/n-02', 'coleira-teste/n-03', 'coleira-teste/n-04']);
  });
});

describe('colarNaColuna', () => {
  it('preenche o campo e os de baixo, na mesma categoria; null limpa', () => {
    const { precos: novos, colados, sobraram } = colarNaColuna(precos, itens, 2, 'atacado', [690, null, 800]);
    expect([colados, sobraram]).toEqual([3, 0]);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 690 }, 'n-04': { atacado: 800 } });
  });

  it('o que passa do fim da lista sobra', () => {
    const { colados, sobraram } = colarNaColuna(precos, itens, 3, 'lojista', [1, 2, 3, 4]);
    expect([colados, sobraram]).toEqual([2, 2]);
  });

  it('segue a lista que está na tela (já filtrada), e não a do catálogo', () => {
    const naTela = filtrarItens(itens, 'coleira', false, precos);
    const { precos: novos } = colarNaColuna(precos, naTela, 0, 'lojista', [700, 710, 720]);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 700 }, 'n-03': { lojista: 710 }, 'n-04': { lojista: 720 } });
    expect(novos.precos['cinto-teste']).toEqual(precos.precos['cinto-teste']);
  });
});
````

`src/componentes/painel/TelaDePrecos.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { renderizarNoPainel } from './teste-central';
import { TelaDePrecos } from './TelaDePrecos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/precos' }));

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } },
  },
};

async function abrir() {
  const servidor = await criarServidorDeTeste({ ...arquivosDoRepositorioDeTeste(), 'content/precos.json': serializarJson(PUBLICADOS) });
  const painel = await renderizarNoPainel(<TelaDePrecos />, { servidor });
  const precos = () => {
    const { base, rascunho } = painel.central.obter();
    return precosDeTrabalho(base!, rascunho!);
  };
  const campo = (nome: string) => screen.getByLabelText(nome) as HTMLInputElement;
  return { ...painel, precos, campo };
}

describe('TelaDePrecos (spec da fase 8, §6.2)', () => {
  it('lista cada produto com seus tamanhos, a medida, a REF e um campo por categoria', async () => {
    const { campo } = await abrir();
    const coleira = within(screen.getByRole('region', { name: 'Coleira Teste' }));
    expect(coleira.getByText('Nº 02')).toBeInTheDocument();
    expect(coleira.getByText('1,5 × 33 cm')).toBeInTheDocument();
    expect(coleira.getByText('REF 1593')).toBeInTheDocument();
    expect(campo('Coleira Teste, Nº 02, preço Lojista')).toHaveValue('7,80');
    expect(campo('Coleira Teste, Nº 02, preço Atacado')).toHaveValue('6,90');
    expect(campo('Coleira Teste, Nº 03, preço Lojista')).toHaveValue('');
    expect(campo('Cinto Teste, preço único, preço Lojista')).toHaveValue('89,00');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Cinto Teste', 'Bainha Teste', 'Coleira Teste']);
  });

  it('o preço vale ao sair do campo, fica realçado com o publicado riscado, e é uma alteração', async () => {
    const { campo, precos, central } = await abrir();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '8,4' } });
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(780);
    fireEvent.blur(lojista);
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(840);
    expect(lojista).toHaveValue('8,40');
    expect(lojista).toHaveAccessibleDescription('Publicado: 7,80');
    expect(central.obter().alteracoes).toBe(1);
  });

  it('Enter também confirma; campo vazio tira o preço', async () => {
    const { campo, precos } = await abrir();
    const atacado = campo('Coleira Teste, Nº 02, preço Atacado');
    fireEvent.change(atacado, { target: { value: '' } });
    fireEvent.keyDown(atacado, { key: 'Enter' });
    expect(precos().precos['coleira-teste']['n-02']).toEqual({ lojista: 780 });
    expect(atacado).toHaveAccessibleDescription('Publicado: 6,90');
  });

  it('um texto que não é preço é apontado, e o preço guardado continua o de antes', async () => {
    const { campo, precos, central } = await abrir();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '7,805' } });
    fireEvent.blur(lojista);
    expect(lojista).toHaveAttribute('aria-invalid', 'true');
    expect(lojista).toHaveAccessibleDescription('Use um valor como 7,80.');
    expect(precos().precos['coleira-teste']['n-02'].lojista).toBe(780);
    expect(central.obter().alteracoes).toBe(0);
  });

  it('a busca acha pelo nome ou pela REF', async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText('Buscar produto ou REF'), { target: { value: '1594' } });
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Coleira Teste']);
    expect(screen.getAllByLabelText(/, preço Lojista$/)).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Buscar produto ou REF'), { target: { value: 'nada disso' } });
    expect(screen.getByText('Nenhum item encontrado.')).toBeInTheDocument();
  });

  it('conta os itens sem preço e o filtro deixa só eles', async () => {
    await abrir();
    expect(screen.getByText('3 itens estão sem preço em alguma categoria.')).toBeInTheDocument();
    const filtro = screen.getByRole('button', { name: 'Só sem preço (3)' });
    fireEvent.click(filtro);
    expect(filtro).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByLabelText(/, preço Lojista$/).map((c) => c.getAttribute('aria-label'))).toEqual([
      'Bainha Teste, preço único, preço Lojista',
      'Coleira Teste, Nº 03, preço Lojista',
      'Coleira Teste, Nº 04, preço Lojista',
    ]);
  });

  it('colar uma coluna do Excel preenche o campo e os de baixo, e diz quantos foram colados', async () => {
    const { campo, precos } = await abrir();
    fireEvent.paste(campo('Bainha Teste, preço único, preço Atacado'), { clipboardData: { getData: () => '45,00\r\n7,10\r\n7,50\r\n' } });
    expect(precos().precos['bainha-teste'][ITEM_UNICO]).toEqual({ atacado: 4500 });
    expect(precos().precos['coleira-teste']['n-02']).toEqual({ lojista: 780, atacado: 710 });
    expect(precos().precos['coleira-teste']['n-03']).toEqual({ atacado: 750 });
    expect(screen.getByRole('status')).toHaveTextContent('3 preços colados em Atacado.');
  });

  it('colagem que passa do fim da lista avisa o que sobrou; linha que não é preço não cola nada', async () => {
    const { campo, precos } = await abrir();
    fireEvent.paste(campo('Coleira Teste, Nº 04, preço Lojista'), { clipboardData: { getData: () => '9,10\n9,60\n10,40' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 preço colado em Lojista. 2 linhas sobraram: a lista acabou antes.');
    const antes = precos();
    const bainha = campo('Bainha Teste, preço único, preço Lojista');
    fireEvent.paste(bainha, { clipboardData: { getData: () => '45,00\nNº 02\n7,80' } });
    expect(precos()).toEqual(antes);
    expect(bainha).toHaveAccessibleDescription('A linha 2 do que foi colado não é um preço. Nada foi colado.');
  });

  it('"Descartar alterações dos preços" volta aos publicados, depois de confirmar', async () => {
    const { campo, precos, central } = await abrir();
    expect(screen.queryByRole('button', { name: 'Descartar alterações dos preços' })).not.toBeInTheDocument();
    const lojista = campo('Coleira Teste, Nº 02, preço Lojista');
    fireEvent.change(lojista, { target: { value: '9' } });
    fireEvent.blur(lojista);
    fireEvent.click(screen.getByRole('button', { name: 'Descartar alterações dos preços' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Descartar as alterações dos preços?' })).getByRole('button', { name: 'Descartar' }));
    expect(precos()).toEqual(PUBLICADOS);
    expect(central.obter().alteracoes).toBe(0);
    expect(lojista).toHaveValue('7,80');
  });
});
````

````diff
diff --git a/src/lib/painel/navegacao.test.ts b/src/lib/painel/navegacao.test.ts
index e58bcb3..946d70c 100644
--- a/src/lib/painel/navegacao.test.ts
+++ b/src/lib/painel/navegacao.test.ts
@@ -38,11 +38,11 @@ describe('enderecoDeEntrada', () => {
 
 describe('telas', () => {
   it('são cinco, na ordem do spec §9.2', () => {
-    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
+    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Preços', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
   });
 
   it('cada uma tem um nome curto para a barra do celular', () => {
-    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Linhas', 'Cores', 'Config.', 'Histórico']);
+    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Preços', 'Linhas', 'Cores', 'Config.', 'Histórico']);
   });
 
   it('o editor de produto pertence a "Produtos"', () => {
````

````diff
diff --git a/src/componentes/painel/MoldeDoPainel.test.tsx b/src/componentes/painel/MoldeDoPainel.test.tsx
index ed4ec5d..3f9c007 100644
--- a/src/componentes/painel/MoldeDoPainel.test.tsx
+++ b/src/componentes/painel/MoldeDoPainel.test.tsx
@@ -26,12 +26,13 @@ beforeEach(() => {
 const tela = <MoldeDoPainel><h1>Tela de teste</h1></MoldeDoPainel>;
 
 describe('MoldeDoPainel', () => {
-  it('aberto: a barra, o menu com as 5 telas e a tela no meio', async () => {
+  it('aberto: a barra, o menu com as 6 telas e a tela no meio', async () => {
     await renderizarNoPainel(tela);
     expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
     const menu = screen.getByRole('navigation', { name: 'Telas do painel' });
     expect(within(menu).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
       ['/admin', 'ProdutosProdutos'],
+      ['/admin/precos', 'PreçosPreços'],
       ['/admin/linhas', 'LinhasLinhas e categorias'],
       ['/admin/cores', 'CoresCores'],
       ['/admin/configuracoes', 'Config.Configurações'],
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/lista.test.ts src/componentes/painel/TelaDePrecos.test.tsx src/lib/painel/navegacao.test.ts src/componentes/painel/MoldeDoPainel.test.tsx
```

Esperado: o `TelaDePrecos.test.tsx` não carrega (`Cannot find module './TelaDePrecos'`), e falham 10 testes: o menu com 6 telas (`MoldeDoPainel`), as duas listas de `TELAS` (`navegacao`) e os 7 de `lista.test.ts` (`filtrarItens` e `colarNaColuna` ainda não existem).

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/precos/operacoes.ts b/src/lib/precos/operacoes.ts
index 08fe819..a1099d8 100644
--- a/src/lib/precos/operacoes.ts
+++ b/src/lib/precos/operacoes.ts
@@ -1,6 +1,7 @@
+import { normalizar } from '../busca/normalizar';
 import type { Conteudo } from '../conteudo/esquemas';
 import { CATEGORIAS_DE_PRECO, type CategoriaDePreco, type PrecoDoItem, type Precos } from './esquema';
-import { itensDePreco } from './itens';
+import { itensDePreco, type ItemDePreco } from './itens';
 
 export function precoDe(precos: Precos, produtoId: string, chave: string, categoria: CategoriaDePreco): number | undefined {
   return precos.precos[produtoId]?.[chave]?.[categoria];
@@ -41,3 +42,32 @@ export function podarPrecos(precos: Precos, c: Conteudo): Precos {
 export function faltaPreco(precos: Precos, produtoId: string, chave: string): boolean {
   return CATEGORIAS_DE_PRECO.some((categoria) => precoDe(precos, produtoId, chave, categoria) === undefined);
 }
+
+/** A lista que a tela mostra: a busca acha pelo nome do produto (sem acento, sem maiúscula) ou pela REF; o filtro deixa só os itens sem algum preço. */
+export function filtrarItens(itens: readonly ItemDePreco[], busca: string, soSemPreco: boolean, precos: Precos): ItemDePreco[] {
+  const termo = normalizar(busca);
+  return itens.filter((item) => {
+    if (soSemPreco && !faltaPreco(precos, item.produtoId, item.chave)) return false;
+    return termo === '' || normalizar(item.produto).includes(termo) || (item.ref ?? '').includes(termo);
+  });
+}
+
+/**
+ * Colar uma coluna (spec da fase 8, §6.4): o campo do item `inicio` e os de baixo, na ordem da lista que está na tela, recebem
+ * os valores na mesma categoria (`null` limpa). O que passa do fim da lista sobra e não é colado.
+ */
+export function colarNaColuna(
+  precos: Precos,
+  itens: readonly ItemDePreco[],
+  inicio: number,
+  categoria: CategoriaDePreco,
+  valores: readonly (number | null)[],
+): { precos: Precos; colados: number; sobraram: number } {
+  const colados = Math.min(valores.length, Math.max(itens.length - inicio, 0));
+  let novos = precos;
+  for (let i = 0; i < colados; i += 1) {
+    const item = itens[inicio + i];
+    novos = comPreco(novos, item.produtoId, item.chave, categoria, valores[i]);
+  }
+  return { precos: novos, colados, sobraram: valores.length - colados };
+}
````

````diff
diff --git a/src/lib/painel/navegacao.ts b/src/lib/painel/navegacao.ts
index 840bcd3..433a87d 100644
--- a/src/lib/painel/navegacao.ts
+++ b/src/lib/painel/navegacao.ts
@@ -5,6 +5,7 @@ export const ROTA_DE_ENTRADA = '/admin/entrar';
 /** As telas do painel (spec §9.1 e §9.2), na ordem do menu. `curto` cabe na barra de baixo do celular. */
 export const TELAS = [
   { href: '/admin', rotulo: 'Produtos', curto: 'Produtos' },
+  { href: '/admin/precos', rotulo: 'Preços', curto: 'Preços' },
   { href: '/admin/linhas', rotulo: 'Linhas e categorias', curto: 'Linhas' },
   { href: '/admin/cores', rotulo: 'Cores', curto: 'Cores' },
   { href: '/admin/configuracoes', rotulo: 'Configurações', curto: 'Config.' },
````

````diff
diff --git a/src/componentes/painel/MoldeDoPainel.tsx b/src/componentes/painel/MoldeDoPainel.tsx
index 82fcc5f..e160143 100644
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -138,13 +138,14 @@ function Estrutura({ children }: { children: ReactNode }) {
           aria-label="Telas do painel"
           className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-marinho bg-papel md:sticky md:inset-x-auto md:bottom-auto md:top-16 md:h-fit md:w-52 md:shrink-0 md:border-t-0 md:py-6"
         >
-          <ul className="grid grid-cols-5 md:grid-cols-1">
+          {/* No celular, seis telas em 304 px: o rótulo curto usa a Archivo estreita (a mono não cabe em "Histórico"). */}
+          <ul className="grid grid-cols-6 md:grid-cols-1">
             {TELAS.map((t) => (
               <li key={t.href}>
                 <Link
                   href={t.href}
                   aria-current={tela === t.href ? 'page' : undefined}
-                  className="flex min-h-14 items-center justify-center px-1 text-center font-mono text-[11px] font-semibold uppercase text-marinho aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
+                  className="flex min-h-14 items-center justify-center px-0.5 text-center text-[11px] font-bold uppercase text-marinho [font-stretch:75%] md:font-mono md:font-semibold md:[font-stretch:100%] aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
                 >
                   <span className="md:hidden">{t.curto}</span>
                   <span className="hidden md:inline">{t.rotulo}</span>
````

`src/componentes/painel/CampoDePreco.tsx` (o contorno do foco fica na caixa inteira, com o "R$", e não só no texto):

````tsx
'use client';

import { useEffect, useState, type ClipboardEvent } from 'react';
import { lerColagem } from '@/lib/precos/colagem';
import { formatarReais, lerReais } from '@/lib/precos/dinheiro';

type Props = {
  id: string;
  /** O nome acessível completo: "Coleira Dupla de Polipropileno, Nº 02, preço Lojista". */
  rotulo: string;
  valor: number | undefined;
  /** O preço publicado: quando é outro, aparece riscado embaixo até a publicação. */
  publicado: number | undefined;
  aoConfirmar: (centavos: number | null) => void;
  /** Uma coluna colada (várias linhas): quem desenha a lista preenche este campo e os de baixo. */
  aoColar: (valores: (number | null)[]) => void;
};

const textoDe = (centavos: number | undefined) => (centavos === undefined ? '' : formatarReais(centavos));

/**
 * Um preço em reais. Como o código da cor (`TelaDeCores`), vale quando a pessoa sai do campo ou tecla Enter, não a cada letra.
 * Enquanto o texto não é um preço, o campo avisa e o preço guardado continua o de antes.
 */
export function CampoDePreco({ id, rotulo, valor, publicado, aoConfirmar, aoColar }: Props) {
  const [texto, setTexto] = useState(textoDe(valor));
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    setTexto(textoDe(valor));
    setErro(null);
  }, [valor]);

  function confirmar() {
    const lido = lerReais(texto);
    if (lido.tipo === 'invalido') {
      setErro('Use um valor como 7,80.');
      return;
    }
    setErro(null);
    const novo = lido.tipo === 'valor' ? lido.centavos : null;
    setTexto(textoDe(novo ?? undefined));
    if (novo !== (valor ?? null)) aoConfirmar(novo);
  }

  function colar(e: ClipboardEvent<HTMLInputElement>) {
    const colagem = lerColagem(e.clipboardData.getData('text'));
    if (colagem.tipo === 'uma') return;
    e.preventDefault();
    if (colagem.tipo === 'invalida') {
      setErro(`A linha ${colagem.linha} do que foi colado não é um preço. Nada foi colado.`);
      return;
    }
    setErro(null);
    aoColar(colagem.valores);
  }

  const mudou = (publicado ?? null) !== (valor ?? null);
  const antes = publicado === undefined ? 'sem preço' : formatarReais(publicado);
  return (
    <div className="min-w-0">
      {/* O contorno do foco fica na caixa inteira (com o "R$"), e não só no texto. */}
      <div
        className={`flex items-center border-2 border-marinho outline-offset-2 outline-marinho has-[:focus-visible]:outline-2 has-[[aria-invalid=true]]:border-erro ${mudou ? 'bg-amarelo-claro' : 'bg-white'}`}
      >
        <span aria-hidden="true" className="pl-2 font-mono text-xs text-cinza">
          R$
        </span>
        <input
          id={id}
          aria-label={rotulo}
          inputMode="decimal"
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && confirmar()}
          onPaste={colar}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : mudou ? `${id}-antes` : undefined}
          className={`block min-h-11 w-full min-w-0 bg-transparent px-1.5 text-right font-mono text-base focus-visible:outline-none ${mudou ? 'font-semibold text-marinho' : 'text-tinta'}`}
        />
      </div>
      {mudou && !erro && (
        <p id={`${id}-antes`} className="mt-0.5 text-right font-mono text-[11px] text-cinza">
          <span className="sr-only">{`Publicado: ${antes}`}</span>
          <s aria-hidden="true">{antes}</s>
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="mt-0.5 text-[11px] leading-tight text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
````

`src/componentes/painel/TelaDePrecos.tsx`:

````tsx
'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { editarPrecos } from '@/lib/painel/globais';
import { descartarItem, precosDeTrabalho } from '@/lib/painel/rascunho';
import { CAMINHO_DOS_PRECOS, CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/esquema';
import { itensDePreco, type ItemDePreco } from '@/lib/precos/itens';
import { colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe } from '@/lib/precos/operacoes';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
import { CampoDePreco } from './CampoDePreco';
import { useCentral, usePainel } from './ProvedorDoPainel';

type Grupo = { produtoId: string; produto: string; ativo: boolean; itens: { item: ItemDePreco; indice: number }[] };

/** Os itens da tela juntos por produto, guardando a posição de cada um na lista (é dela que a colagem desce). */
function agrupar(itens: ItemDePreco[]): Grupo[] {
  const grupos: Grupo[] = [];
  itens.forEach((item, indice) => {
    const ultimo = grupos.at(-1);
    if (ultimo?.produtoId === item.produtoId) ultimo.itens.push({ item, indice });
    else grupos.push({ produtoId: item.produtoId, produto: item.produto, ativo: item.ativo, itens: [{ item, indice }] });
  });
  return grupos;
}

/** No celular, o nome do tamanho em cima e os dois campos lado a lado embaixo; a partir de 640 px, tudo numa linha. */
const COLUNAS = 'grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]';

/** A tela "Preços" (spec da fase 8, §6.2): um preço por tamanho ou variante em cada categoria, com busca, filtro e colagem do Excel. */
export function TelaDePrecos() {
  const painel = usePainel();
  const central = useCentral();
  const [busca, setBusca] = useState('');
  const [soSemPreco, setSoSemPreco] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);
  const { base, rascunho, conteudo } = painel;
  if (!base || !rascunho || !conteudo || !central) return null;

  const precos = precosDeTrabalho(base, rascunho);
  const todos = itensDePreco(conteudo);
  const faltando = todos.filter((i) => faltaPreco(precos, i.produtoId, i.chave)).length;
  const naTela = filtrarItens(todos, busca, soSemPreco, precos);
  const grupos = agrupar(naTela);

  const trocar = (item: ItemDePreco, categoria: CategoriaDePreco, centavos: number | null) =>
    central.editar(editarPrecos((p) => comPreco(p, item.produtoId, item.chave, categoria, centavos)));

  const colar = (indice: number, categoria: CategoriaDePreco, valores: (number | null)[]) => {
    const colagem = colarNaColuna(precos, naTela, indice, categoria, valores);
    central.editar(editarPrecos((p) => colarNaColuna(p, naTela, indice, categoria, valores).precos));
    const sobra = colagem.sobraram > 0 ? ` ${colagem.sobraram} ${plural(colagem.sobraram, 'linha sobrou', 'linhas sobraram')}: a lista acabou antes.` : '';
    setAviso(`${colagem.colados} ${plural(colagem.colados, 'preço colado', 'preços colados')} em ${NOME_DA_CATEGORIA[categoria]}.${sobra}`);
  };

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Preços</h1>
      <p className="mt-1 max-w-prose text-sm text-cinza">
        Um preço por tamanho ou variante, em cada categoria. Os preços nunca aparecem no site público: quando a área do cliente entrar no
        ar, cada cliente vai ver só os da categoria dele. Para colar uma coluna do Excel, cole no primeiro campo: os de baixo são preenchidos
        na ordem da lista.
      </p>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="busca-precos" className={ROTULO}>
            Buscar produto ou REF
          </label>
          <input id="busca-precos" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} className={CAMPO} />
        </div>
        <button
          type="button"
          aria-pressed={soSemPreco}
          onClick={() => setSoSemPreco(!soSemPreco)}
          className={`${BOTAO_SECUNDARIO} aria-pressed:bg-marinho aria-pressed:text-white`}
        >
          Só sem preço ({faltando})
        </button>
        {rascunho.globais.precos !== undefined && (
          <button type="button" onClick={() => setConfirmarDescarte(true)} className={BOTAO_PERIGO}>
            Descartar alterações dos preços
          </button>
        )}
      </form>

      {faltando > 0 && (
        <p className={`${AVISO} mt-3`}>
          {faltando} {plural(faltando, 'item está', 'itens estão')} sem preço em alguma categoria.
        </p>
      )}
      <p role="status" className="mt-3 text-sm empty:hidden">
        {aviso}
      </p>
      {grupos.length === 0 && <p className="mt-8 text-center text-cinza">Nenhum item encontrado.</p>}

      <div className="mt-4 grid max-w-3xl gap-6">
        {grupos.map((grupo) => (
          <section key={grupo.produtoId} aria-labelledby={`precos-${grupo.produtoId}`} className={CARTAO}>
            <h2 id={`precos-${grupo.produtoId}`} className="texto-secao text-lg text-marinho">
              {grupo.produto}
              {!grupo.ativo && <span className="ml-2 align-middle font-mono text-[11px] uppercase text-cinza">inativo</span>}
            </h2>
            <div aria-hidden="true" className={`${COLUNAS} mt-2 font-mono text-[11px] uppercase text-cinza`}>
              <span className="hidden sm:block">Tamanho ou variante</span>
              {CATEGORIAS_DE_PRECO.map((categoria) => (
                <span key={categoria} className="text-right">
                  {NOME_DA_CATEGORIA[categoria]}
                </span>
              ))}
            </div>
            <ul>
              {grupo.itens.map(({ item, indice }) => (
                <li key={item.chave} className={`${COLUNAS} items-start border-b border-borda py-2 last:border-b-0`}>
                  <div className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-2 [overflow-wrap:anywhere] sm:col-span-1 sm:pt-2.5">
                    <span className="font-semibold text-marinho">{item.rotulo ?? 'Preço único'}</span>
                    {item.medida && <span className="font-mono text-[11px] text-cinza">{item.medida}</span>}
                    {item.ref && <span className="font-mono text-[11px] text-cinza">REF {item.ref}</span>}
                  </div>
                  {CATEGORIAS_DE_PRECO.map((categoria) => (
                    <CampoDePreco
                      key={categoria}
                      id={`preco-${item.produtoId}-${item.chave}-${categoria}`}
                      rotulo={`${item.produto}, ${item.rotulo ?? 'preço único'}, preço ${NOME_DA_CATEGORIA[categoria]}`}
                      valor={precoDe(precos, item.produtoId, item.chave, categoria)}
                      publicado={precoDe(base.precos, item.produtoId, item.chave, categoria)}
                      aoConfirmar={(centavos) => trocar(item, categoria, centavos)}
                      aoColar={(valores) => colar(indice, categoria, valores)}
                    />
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <DialogoConfirmacao
        aberto={confirmarDescarte}
        titulo="Descartar as alterações dos preços?"
        confirmar="Descartar"
        aoConfirmar={() => {
          central.editar((r, b) => descartarItem(r, b, CAMINHO_DOS_PRECOS));
          setConfirmarDescarte(false);
          setAviso(null);
        }}
        aoFechar={() => setConfirmarDescarte(false)}
      >
        Os preços voltam a ser os publicados.
      </DialogoConfirmacao>
    </div>
  );
}
````

`src/app/admin/(painel)/precos/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { TelaDePrecos } from '@/componentes/painel/TelaDePrecos';

export const metadata: Metadata = { title: 'Preços' };

export default function PaginaDePrecos() {
  return <TelaDePrecos />;
}
````

A tela entra na lista que o e2e de layout confere (axe e 304 px sem rolagem para os lados):

````diff
diff --git a/e2e/painel/telas/layout.spec.ts b/e2e/painel/telas/layout.spec.ts
index f125ead..54089b0 100644
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -8,6 +8,7 @@ test.use({ extraHTTPHeaders: ipDeTeste(11) });
 const TELAS = [
   { caminho: '/admin', titulo: 'Produtos' },
   { caminho: '/admin/produto?id=coleira-dupla-de-polipropileno', titulo: 'Coleira Dupla de Polipropileno' },
+  { caminho: '/admin/precos', titulo: 'Preços' },
   { caminho: '/admin/linhas', titulo: 'Linhas e categorias' },
   { caminho: '/admin/cores', titulo: 'Cores' },
   { caminho: '/admin/configuracoes', titulo: 'Configurações' },
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/lista.test.ts src/componentes/painel/TelaDePrecos.test.tsx src/lib/painel/navegacao.test.ts src/componentes/painel/MoldeDoPainel.test.tsx
npx tsc --noEmit
npm run build:teste
npx playwright test e2e/painel/telas/layout.spec.ts --project=telas --workers=4
```

Esperado: `Test Files  4 passed (4)` e `Tests  52 passed (52)`; `tsc` sem saída; o e2e de layout passa inteiro (se só "sair volta para a entrada" falhar por tempo, rode `-g "sair volta"` sozinho: passa).

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos src/lib/painel/navegacao.ts src/lib/painel/navegacao.test.ts src/componentes/painel "src/app/admin/(painel)/precos/page.tsx" e2e/painel/telas/layout.spec.ts
git commit -m "feat: tela Preços no painel, com busca, filtro sem preço, colagem de coluna do Excel e descarte"
```

---

### Task 7: Reajustar preços

A janela "Reajustar preços" (spec §6.3) tem as duas categorias marcadas (dá para desmarcar uma), o percentual (com a ajuda "Para baixar os preços, use um número negativo"), o exemplo ao vivo do primeiro item com preço numa categoria marcada ("antes → depois") e "Aplicar reajuste", desabilitado sem percentual válido ou sem categoria. Aplicar muda só o rascunho: a tela diz "Reajuste de +8% aplicado em Lojista e Atacado: 5 preços mudaram. Confira e clique em Publicar, ou descarte as alterações.", e cada preço mudado mostra o publicado riscado (Task 6). Não há reajuste em reais (o João recusou: os preços variam muito entre si).

**Arquivos:**
- Criar: `src/componentes/painel/DialogoDeReajuste.tsx`
- Modificar: `src/lib/precos/reajuste.ts`, `src/componentes/painel/TelaDePrecos.tsx`
- Testes: `src/componentes/painel/DialogoDeReajuste.test.tsx`, `src/lib/precos/reajuste.test.ts`

**Interfaces:**
- Consome: `lerPercentual`, `reajustarCentavos`, `reajustar` (Task 2); `TelaDePrecos` (Task 6); `Dialogo` de `src/componentes/comum/Dialogo.tsx`.
- Produz: `formatarPercentual(percentual): string` ("+8%", "−5%", "+7,5%"); `DialogoDeReajuste({ aberto, precos, itens, aoAplicar, aoFechar })`; o botão "Reajustar preços…" na tela.

- [ ] **Passo 1: escreva os testes**

`src/componentes/painel/DialogoDeReajuste.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { renderizarNoPainel } from './teste-central';
import { TelaDePrecos } from './TelaDePrecos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/precos' }));

const PUBLICADOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
  },
};

async function abrirReajuste() {
  const servidor = await criarServidorDeTeste({ ...arquivosDoRepositorioDeTeste(), 'content/precos.json': serializarJson(PUBLICADOS) });
  const painel = await renderizarNoPainel(<TelaDePrecos />, { servidor });
  fireEvent.click(screen.getByRole('button', { name: 'Reajustar preços…' }));
  const dialogo = within(screen.getByRole('dialog', { name: 'Reajustar preços' }));
  const precos = () => {
    const { base, rascunho } = painel.central.obter();
    return precosDeTrabalho(base!, rascunho!);
  };
  return { ...painel, dialogo, precos };
}

describe('Reajustar preços (spec da fase 8, §6.3)', () => {
  it('as duas categorias vêm marcadas; sem percentual, não dá para aplicar', async () => {
    const { dialogo } = await abrirReajuste();
    expect(dialogo.getByRole('checkbox', { name: 'Lojista' })).toBeChecked();
    expect(dialogo.getByRole('checkbox', { name: 'Atacado' })).toBeChecked();
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
  });

  it('mostra o exemplo e aplica em todos os preços das categorias marcadas, só no rascunho', async () => {
    const { dialogo, precos, central } = await abrirReajuste();
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '8' } });
    expect(dialogo.getByText(/^Exemplo: Cinto Teste, Lojista:/)).toHaveTextContent('Exemplo: Cinto Teste, Lojista: R$ 89,00 → R$ 96,12');
    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar reajuste' }));
    expect(precos()).toEqual({
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 9612, atacado: 8532 } },
        'coleira-teste': { 'n-02': { lojista: 842, atacado: 745 }, 'n-03': { lojista: 886 } },
      },
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Reajuste de +8% aplicado em Lojista e Atacado: 5 preços mudaram. Confira e clique em Publicar, ou descarte as alterações.',
    );
    expect(screen.getByLabelText('Coleira Teste, Nº 02, preço Lojista')).toHaveAccessibleDescription('Publicado: 7,80');
    expect(central.obter().alteracoes).toBe(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a categoria desmarcada fica como está; percentual negativo baixa', async () => {
    const { dialogo, precos } = await abrirReajuste();
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Lojista' }));
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '-10' } });
    expect(dialogo.getByText(/^Exemplo:/)).toHaveTextContent('Exemplo: Cinto Teste, Atacado: R$ 79,00 → R$ 71,10');
    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar reajuste' }));
    expect(precos().precos['cinto-teste'][ITEM_UNICO]).toEqual({ lojista: 8900, atacado: 7110 });
    expect(precos().precos['coleira-teste']['n-03']).toEqual({ lojista: 820 });
    expect(screen.getByRole('status')).toHaveTextContent('Reajuste de −10% aplicado em Atacado: 2 preços mudaram.');
  });

  it('percentual que não serve é apontado e não aplica; sem categoria marcada também não', async () => {
    const { dialogo } = await abrirReajuste();
    const campo = dialogo.getByLabelText('Percentual (%)');
    fireEvent.change(campo, { target: { value: '0' } });
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Use um percentual como 8 ou 7,5, diferente de zero.');
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
    fireEvent.change(campo, { target: { value: '5' } });
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Lojista' }));
    fireEvent.click(dialogo.getByRole('checkbox', { name: 'Atacado' }));
    expect(dialogo.getByRole('button', { name: 'Aplicar reajuste' })).toBeDisabled();
  });

  it('Cancelar fecha sem mudar nada', async () => {
    const { dialogo, precos, central } = await abrirReajuste();
    fireEvent.change(dialogo.getByLabelText('Percentual (%)'), { target: { value: '8' } });
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }));
    expect(precos()).toEqual(PUBLICADOS);
    expect(central.obter().alteracoes).toBe(0);
  });
});
````

````diff
diff --git a/src/lib/precos/reajuste.test.ts b/src/lib/precos/reajuste.test.ts
index ed9aef9..2110ceb 100644
--- a/src/lib/precos/reajuste.test.ts
+++ b/src/lib/precos/reajuste.test.ts
@@ -1,6 +1,6 @@
 import { describe, expect, it } from 'vitest';
 import { ITEM_UNICO, MAXIMO_EM_CENTAVOS, type Precos } from './esquema';
-import { lerPercentual, reajustar, reajustarCentavos } from './reajuste';
+import { formatarPercentual, lerPercentual, reajustar, reajustarCentavos } from './reajuste';
 
 describe('lerPercentual', () => {
   it.each([
@@ -72,3 +72,14 @@ describe('reajustar', () => {
     expect(precos.precos['coleira-teste']['n-02']).toEqual({ lojista: 780, atacado: 690 });
   });
 });
+
+describe('formatarPercentual', () => {
+  it.each([
+    [8, '+8%'],
+    [-5, '−5%'],
+    [7.5, '+7,5%'],
+    [-0.25, '−0,25%'],
+  ])('%d é "%s"', (percentual, texto) => {
+    expect(formatarPercentual(percentual)).toBe(texto);
+  });
+});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/painel/DialogoDeReajuste.test.tsx src/lib/precos/reajuste.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  9 failed | 30 passed (39)`: os 5 do diálogo (o botão "Reajustar preços…" ainda não existe) e os 4 de `formatarPercentual`.

- [ ] **Passo 3: implemente**

````diff
diff --git a/src/lib/precos/reajuste.ts b/src/lib/precos/reajuste.ts
index e2986e6..876e13f 100644
--- a/src/lib/precos/reajuste.ts
+++ b/src/lib/precos/reajuste.ts
@@ -39,3 +39,8 @@ export function reajustar(precos: Precos, percentual: number, categorias: readon
   }
   return { precos: { precos: novos }, mudados };
 }
+
+/** 8 → "+8%"; -5 → "−5%"; 7.5 → "+7,5%" (o aviso do reajuste aplicado). */
+export function formatarPercentual(percentual: number): string {
+  return `${percentual > 0 ? '+' : '−'}${String(Math.abs(percentual)).replace('.', ',')}%`;
+}
````

`src/componentes/painel/DialogoDeReajuste.tsx`:

````tsx
'use client';

import { useEffect, useState } from 'react';
import { Dialogo } from '@/componentes/comum/Dialogo';
import { formatarReais } from '@/lib/precos/dinheiro';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco, type Precos } from '@/lib/precos/esquema';
import type { ItemDePreco } from '@/lib/precos/itens';
import { precoDe } from '@/lib/precos/operacoes';
import { lerPercentual, reajustarCentavos } from '@/lib/precos/reajuste';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';

type Props = {
  aberto: boolean;
  precos: Precos;
  /** Na ordem do catálogo: o exemplo é o primeiro item com preço numa categoria marcada. */
  itens: ItemDePreco[];
  aoAplicar: (percentual: number, categorias: CategoriaDePreco[]) => void;
  aoFechar: () => void;
};

/** "Reajustar preços" (spec da fase 8, §6.3): um percentual, em todos os itens com preço das categorias marcadas. Só mexe no rascunho. */
export function DialogoDeReajuste({ aberto, precos, itens, aoAplicar, aoFechar }: Props) {
  const [texto, setTexto] = useState('');
  const [marcadas, setMarcadas] = useState<CategoriaDePreco[]>([...CATEGORIAS_DE_PRECO]);
  useEffect(() => {
    if (!aberto) return;
    setTexto('');
    setMarcadas([...CATEGORIAS_DE_PRECO]);
  }, [aberto]);

  const percentual = lerPercentual(texto);
  const invalido = texto.trim() !== '' && percentual === null;
  const exemplo = itens
    .flatMap((item) => marcadas.map((categoria) => ({ item, categoria, centavos: precoDe(precos, item.produtoId, item.chave, categoria) })))
    .find((e) => e.centavos !== undefined);

  function alternar(categoria: CategoriaDePreco) {
    setMarcadas((atuais) => (atuais.includes(categoria) ? atuais.filter((c) => c !== categoria) : CATEGORIAS_DE_PRECO.filter((c) => c === categoria || atuais.includes(c))));
  }

  return (
    <Dialogo aberto={aberto} titulo="Reajustar preços" aoFechar={aoFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (percentual !== null && marcadas.length > 0) aoAplicar(percentual, marcadas);
        }}
        className="grid gap-4"
      >
        <fieldset>
          <legend className={ROTULO}>Aplicar em</legend>
          <div className="mt-1 flex flex-wrap gap-4">
            {CATEGORIAS_DE_PRECO.map((categoria) => (
              <label key={categoria} className="inline-flex min-h-11 items-center gap-2 text-base">
                <input type="checkbox" checked={marcadas.includes(categoria)} onChange={() => alternar(categoria)} className="size-5 accent-marinho" />
                {NOME_DA_CATEGORIA[categoria]}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="percentual-do-reajuste" className={ROTULO}>
            Percentual (%)
          </label>
          <input
            id="percentual-do-reajuste"
            inputMode="decimal"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-invalid={invalido ? true : undefined}
            aria-describedby="percentual-do-reajuste-ajuda"
            className={`${CAMPO} max-w-40 font-mono`}
          />
          <p id="percentual-do-reajuste-ajuda" className={`mt-1 text-xs ${invalido ? 'text-erro' : 'text-cinza'}`}>
            {invalido ? 'Use um percentual como 8 ou 7,5, diferente de zero.' : 'Para baixar os preços, use um número negativo (por exemplo, −5).'}
          </p>
        </div>
        {exemplo && percentual !== null && (
          <p className="bg-white px-3 py-2">
            Exemplo: {exemplo.item.produto}
            {exemplo.item.rotulo ? `, ${exemplo.item.rotulo}` : ''}, {NOME_DA_CATEGORIA[exemplo.categoria]}:{' '}
            <strong className="whitespace-nowrap text-marinho">
              R$ {formatarReais(exemplo.centavos!)} → R$ {formatarReais(reajustarCentavos(exemplo.centavos!, percentual))}
            </strong>
          </p>
        )}
        <p className="text-cinza">
          Vale para todos os produtos. O valor é arredondado para o centavo, e os itens sem preço continuam sem preço. Nada é publicado até
          você clicar em Publicar.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={aoFechar} className={BOTAO_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={percentual === null || marcadas.length === 0} className={BOTAO_PRIMARIO}>
            Aplicar reajuste
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
````

````diff
diff --git a/src/componentes/painel/TelaDePrecos.tsx b/src/componentes/painel/TelaDePrecos.tsx
index f947f7d..a74b46e 100644
--- a/src/componentes/painel/TelaDePrecos.tsx
+++ b/src/componentes/painel/TelaDePrecos.tsx
@@ -7,9 +7,11 @@ import { descartarItem, precosDeTrabalho } from '@/lib/painel/rascunho';
 import { CAMINHO_DOS_PRECOS, CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/esquema';
 import { itensDePreco, type ItemDePreco } from '@/lib/precos/itens';
 import { colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe } from '@/lib/precos/operacoes';
+import { formatarPercentual, reajustar } from '@/lib/precos/reajuste';
 import { plural } from '@/lib/texto/plural';
 import { AVISO, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
 import { CampoDePreco } from './CampoDePreco';
+import { DialogoDeReajuste } from './DialogoDeReajuste';
 import { useCentral, usePainel } from './ProvedorDoPainel';
 
 type Grupo = { produtoId: string; produto: string; ativo: boolean; itens: { item: ItemDePreco; indice: number }[] };
@@ -36,6 +38,7 @@ export function TelaDePrecos() {
   const [soSemPreco, setSoSemPreco] = useState(false);
   const [aviso, setAviso] = useState<string | null>(null);
   const [confirmarDescarte, setConfirmarDescarte] = useState(false);
+  const [reajustando, setReajustando] = useState(false);
   const { base, rascunho, conteudo } = painel;
   if (!base || !rascunho || !conteudo || !central) return null;
 
@@ -55,6 +58,16 @@ export function TelaDePrecos() {
     setAviso(`${colagem.colados} ${plural(colagem.colados, 'preço colado', 'preços colados')} em ${NOME_DA_CATEGORIA[categoria]}.${sobra}`);
   };
 
+  const aplicarReajuste = (percentual: number, categorias: CategoriaDePreco[]) => {
+    const { mudados } = reajustar(precos, percentual, categorias);
+    central.editar(editarPrecos((p) => reajustar(p, percentual, categorias).precos));
+    setReajustando(false);
+    const onde = categorias.map((c) => NOME_DA_CATEGORIA[c]).join(' e ');
+    setAviso(
+      `Reajuste de ${formatarPercentual(percentual)} aplicado em ${onde}: ${mudados} ${plural(mudados, 'preço mudou', 'preços mudaram')}. Confira e clique em Publicar, ou descarte as alterações.`,
+    );
+  };
+
   return (
     <div>
       <h1 className="texto-secao text-3xl text-marinho">Preços</h1>
@@ -79,6 +92,9 @@ export function TelaDePrecos() {
         >
           Só sem preço ({faltando})
         </button>
+        <button type="button" onClick={() => setReajustando(true)} className={BOTAO_SECUNDARIO}>
+          Reajustar preços…
+        </button>
         {rascunho.globais.precos !== undefined && (
           <button type="button" onClick={() => setConfirmarDescarte(true)} className={BOTAO_PERIGO}>
             Descartar alterações dos preços
@@ -137,6 +153,7 @@ export function TelaDePrecos() {
         ))}
       </div>
 
+      <DialogoDeReajuste aberto={reajustando} precos={precos} itens={todos} aoAplicar={aplicarReajuste} aoFechar={() => setReajustando(false)} />
       <DialogoConfirmacao
         aberto={confirmarDescarte}
         titulo="Descartar as alterações dos preços?"
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/painel src/lib/precos
npx tsc --noEmit
```

Esperado: `Test Files  31 passed (31)` e `Tests  345 passed (345)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/reajuste.ts src/lib/precos/reajuste.test.ts src/componentes/painel/DialogoDeReajuste.tsx src/componentes/painel/DialogoDeReajuste.test.tsx src/componentes/painel/TelaDePrecos.tsx
git commit -m "feat: Reajustar preços por percentual, nas categorias marcadas, com exemplo e aviso do que mudou"
```

---

### Task 8: publicar de ponta a ponta, a conferência do site e o guia

O e2e de fluxo ganha um teste que digita, cola uma coluna (um evento de colar de verdade, com `DataTransfer`), reajusta só o Atacado e publica, e confere o `content/precos.json` gravado no repositório de mentira. Ele entra no fim de `fluxo.spec.ts`, que roda em série: publicar em paralelo com os outros testes de fluxo atrapalharia o "No ar ✓" deles. O `npm run conferir` ganha a 13ª conferência, "Preços fora do site público" (`/precos.json` e `/content/precos.json` dão 404), e os documentos passam a dizer 13 de 13. A guarda da Task 3 aceita que o `conferir` cite o arquivo (ele só confere que o site não o serve). O guia do painel ganha a seção 15, "Preços", no fim (para não renumerar as referências "seção 9" e "seção 12"), com duas capturas novas.

**Arquivos:**
- Modificar: `scripts/conferir/conferir.ts`, `README.md`, `docs/operacao.md`, `docs/guia-do-painel.md`, `scripts/guia/capturar.ts`, `e2e/painel/telas/fluxo.spec.ts`
- Capturas: `docs/guia-do-painel/15-precos.png` e `16-reajuste.png` (novas); `02-produtos.png`, `12-historico.png` e `14-celular.png` (o menu com "Preços")
- Testes: `scripts/conferir/conferir.test.ts`, `src/lib/precos/isolamento.test.ts`

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/scripts/conferir/conferir.test.ts b/scripts/conferir/conferir.test.ts
index 0e01c88..0d77a03 100644
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -63,6 +63,7 @@ describe('conferirSite', () => {
       'Página que não existe',
       'Versão no ar (versao.json)',
       'Catálogo (catalogo.json)',
+      'Preços fora do site público',
       'PDF completo',
       'Fotos guardadas por um ano',
       'SITE_URL no sitemap e no robots.txt',
@@ -73,6 +74,14 @@ describe('conferirSite', () => {
     expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('1,7 MB (o critério é até 8 MB)');
   });
 
+  it('o arquivo de preços servido pelo site falha, com o endereço e o status', async () => {
+    const lista = await conferir((site) => {
+      site['GET /content/precos.json'] = { cabecalhos: JSON_, corpo: '{"precos":{}}' };
+    });
+    expect(falhas(lista)).toEqual(['Preços fora do site público: /content/precos.json respondeu 200, esperado 404']);
+    expect((await conferir()).find((c) => c.item === 'Preços fora do site público')?.detalhe).toBe('precos.json não é servido (404)');
+  });
+
   it('não segue redirecionamentos: o endereço tem de responder ele mesmo', async () => {
     const pedidos: string[] = [];
     await conferirSite(BASE, buscarDe(siteCerto(), pedidos));
````

````diff
diff --git a/src/lib/precos/isolamento.test.ts b/src/lib/precos/isolamento.test.ts
index 1744281..0bc9ad4 100644
--- a/src/lib/precos/isolamento.test.ts
+++ b/src/lib/precos/isolamento.test.ts
@@ -6,7 +6,16 @@ import { describe, expect, it } from 'vitest';
  * A garantia de que o preço não vaza (spec da fase 8, §6.6): só o painel, a API e a validação do build leem os preços.
  * Página, índice, PDF ou imagem que importasse `lib/precos` (ou abrisse `precos.json`) poderia levar preço para o `out/`.
  */
-const PODEM_LER = ['src/lib/precos/', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/', 'src/lib/api/', 'scripts/validar-conteudo.ts'];
+const PODEM_LER = [
+  'src/lib/precos/',
+  'src/lib/painel/',
+  'src/componentes/painel/',
+  'src/app/admin/',
+  'src/lib/api/',
+  'scripts/validar-conteudo.ts',
+  // Cita o arquivo só para conferir, de fora, que o site publicado NÃO o serve.
+  'scripts/conferir/conferir.ts',
+];
 
 function codigo(pasta: string): string[] {
   return (fs.readdirSync(pasta, { recursive: true }) as string[])
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conferir/conferir.test.ts src/lib/precos/isolamento.test.ts
```

Esperado: `Test Files  1 failed | 1 passed (2)` e `Tests  2 failed | 23 passed (25)`: a lista ainda tem 12 conferências, e o site que serve `/content/precos.json` não falha.

- [ ] **Passo 3: implemente a conferência e os documentos**

````diff
diff --git a/scripts/conferir/conferir.ts b/scripts/conferir/conferir.ts
index 289af3c..25dfc46 100644
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -77,6 +77,18 @@ const CONFERENCIAS: [string, Conferir][] = [
       return erros.length > 0 ? erros : `${produtos} produtos ativos`;
     },
   ],
+  [
+    'Preços fora do site público',
+    async ({ pedir }) => {
+      // Os preços ficam no repositório (content/precos.json) e nunca no site (spec da fase 8, §6.6).
+      const erros: string[] = [];
+      for (const caminho of ['/precos.json', '/content/precos.json']) {
+        const r = await pedir(caminho);
+        if (r.status !== 404) erros.push(`${caminho} respondeu ${r.status}, esperado 404`);
+      }
+      return erros.length > 0 ? erros : 'precos.json não é servido (404)';
+    },
+  ],
   [
     'PDF completo',
     async ({ pedir }) => {
````

````diff
diff --git a/README.md b/README.md
index 88e0c57..84b5f84 100644
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, PDF, API): 12 conferências |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API): 13 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 36c7378..cc8adae 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -21,10 +21,11 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 
 ## 1. Como o catálogo funciona
 
-- **GitHub:** um repositório **privado** (na conta de quem cuida do site ou numa organização da loja) guarda o código e o conteúdo. A branch `main` é o que está no ar. O conteúdo fica em `content/` (produtos, fotos, linhas, categorias, cores e configurações).
+- **GitHub:** um repositório **privado** (na conta de quem cuida do site ou numa organização da loja) guarda o código e o conteúdo. A branch `main` é o que está no ar. O conteúdo fica em `content/` (produtos, fotos, linhas, categorias, cores, configurações e preços).
 - **Cloudflare Pages:** a cada commit na `main`, roda `npm run build` (valida o conteúdo, reduz as fotos, gera os 3 PDFs e o site) e publica a pasta `out/`. Se o build falhar, a versão anterior continua no ar.
 - **Pages Functions:** a API do painel (`functions/api/`, só em `/api/*`). É ela que guarda o token do GitHub e grava os commits.
 - **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
+- **Preços (fase 8a).** Os preços por categoria (Lojista e Atacado) ficam em `content/precos.json`, gravado pela tela **Preços** do painel, em centavos. O build só confere esse arquivo (preço de produto ou tamanho que não existe derruba o build) e **nunca o publica**: nenhuma página, índice ou PDF tem preço, e o `npm run conferir` confirma que `/precos.json` e `/content/precos.json` dão 404. Os preços só vão aparecer para os clientes com a área do cliente (fase 8b).
 - **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).
 - **Dois tipos de endereço.** O endereço principal, `https://<projeto>.pages.dev`, é o site de verdade e sempre mostra a publicação mais recente. Cada build também ganha um link com um número na frente (`https://<número>.<projeto>.pages.dev`): é um retrato daquela versão e nunca se atualiza. Use e divulgue só o endereço principal. O `/versao.json` de cada endereço diz de qual commit ele é.
 - **A marca.** O nome da loja (nos títulos das páginas, no rodapé, na mensagem do WhatsApp e nos PDFs), o e-mail, o telefone, o endereço, as redes sociais e o slogan vêm de **Configurações** no painel. Instagram, Facebook e slogan podem ficar vazios, e o que estiver vazio não aparece. O logo e os ícones do site saem do PDF do logo da loja, `assets/marca/logo-pacce.pdf`, pelo `npm run logos`. Esse passo conhece este PDF (as cores e a posição de cada parte do logo): trocar o arquivo por um logo de outro desenho **não é só substituir**, pede ajuste no programa que lê o PDF (`scripts/marca/logo-do-pdf.ts`) e nos testes dele, então peça a quem programa. Trocar nome, e-mail, redes e slogan não pede isso: é só em **Configurações**.
@@ -137,7 +138,7 @@ Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) ac
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"12 de 12 conferências passaram."**
+Tem de terminar em **"13 de 13 conferências passaram."**
 - Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
 - Se "API (Pages Functions)" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` está no repositório e o log do build.
 - Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
@@ -239,7 +240,7 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 12 de 12.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 13 de 13.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index 3730f94..5d6bc6d 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -157,3 +157,19 @@ Se alguém publicou o mesmo produto depois de você começar o rascunho, o paine
 O painel funciona no celular: o menu fica embaixo, e a pré-visualização abre pelo botão **Ver como vai ficar**.
 
 ![O editor de produto no celular, com o menu embaixo](guia-do-painel/14-celular.png)
+
+## 15. Preços
+
+Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacado**. Os preços nunca aparecem no site público nem no PDF: quando a área do cliente entrar no ar, cada cliente vai ver só os da categoria dele.
+
+![A tela Preços, com a busca, o filtro "Só sem preço", o botão de reajuste e um preço mudado, realçado, com o publicado riscado embaixo](guia-do-painel/15-precos.png)
+
+- **Digitar:** escreva o valor (por exemplo, 7,80) e saia do campo ou tecle Enter. O preço mudado fica realçado, com o publicado riscado embaixo, até você publicar. Campo vazio tira o preço.
+- **Colar do Excel:** copie uma coluna de preços e cole no campo do primeiro tamanho. Os campos de baixo são preenchidos na ordem da lista que está na tela (com uma busca, só a lista filtrada). Se alguma linha não for um preço, nada é colado.
+- **Só sem preço:** mostra só os itens que estão sem preço em alguma categoria.
+- **Reajustar preços…:** muda todos os preços de uma vez por um percentual (8 para subir 8%, −5 para baixar 5%). Escolha as categorias, confira o exemplo e clique em **Aplicar reajuste**. O valor é arredondado para o centavo, e os itens sem preço continuam sem preço.
+
+![A janela Reajustar preços, com as duas categorias marcadas, 8% e o exemplo de um preço antes e depois](guia-do-painel/16-reajuste.png)
+
+- **Descartar alterações dos preços:** volta todos os preços aos publicados.
+- Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
````

- [ ] **Passo 4: o e2e de publicar preços**

````diff
diff --git a/e2e/painel/telas/fluxo.spec.ts b/e2e/painel/telas/fluxo.spec.ts
index 040444a..91128b6 100644
--- a/e2e/painel/telas/fluxo.spec.ts
+++ b/e2e/painel/telas/fluxo.spec.ts
@@ -179,3 +179,40 @@ test('o histórico desfaz a última publicação e o catálogo volta ao que era'
   const { historico } = await repositorio(request);
   expect(historico[0].mensagem).toMatch(/^Painel: volta o catálogo para/);
 });
+
+test('digita, cola uma coluna do Excel, reajusta só o Atacado e publica os preços', async ({ page, request }) => {
+  await entrarNoPainel(page, '/admin/precos');
+  await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
+  const campo = (rotulo: string, categoria: 'Lojista' | 'Atacado') => page.getByLabel(`Coleira Dupla de Polipropileno, ${rotulo}, preço ${categoria}`);
+
+  await campo('Nº 07', 'Lojista').fill('11,20');
+  await campo('Nº 07', 'Lojista').press('Enter');
+  // O Excel copia uma coluna com uma quebra de linha no fim; o evento de colar leva o texto como na área de transferência.
+  await campo('Nº 07', 'Atacado').evaluate((el, texto) => {
+    const dados = new DataTransfer();
+    dados.setData('text/plain', texto);
+    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dados, bubbles: true, cancelable: true }));
+  }, '9,90\r\n10,50\r\n11,00\r\n');
+  await expect(page.getByText('3 preços colados em Atacado.')).toBeVisible();
+  await expect(campo('Nº 09', 'Atacado')).toHaveValue('11,00');
+
+  await page.getByRole('button', { name: 'Reajustar preços…' }).click();
+  const dialogo = page.getByRole('dialog', { name: 'Reajustar preços' });
+  await dialogo.getByRole('checkbox', { name: 'Lojista' }).uncheck();
+  await dialogo.getByLabel('Percentual (%)').fill('10');
+  await dialogo.getByRole('button', { name: 'Aplicar reajuste' }).click();
+  await expect(page.getByText(/^Reajuste de \+10% aplicado em Atacado: 10 preços mudaram\./)).toBeVisible();
+  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
+  await publicar(page);
+
+  const { arquivos, historico } = await repositorio(request);
+  const publicados = JSON.parse(arquivos['content/precos.json']) as { precos: Record<string, Record<string, { lojista?: number; atacado?: number }>> };
+  expect(publicados.precos['coleira-dupla-de-polipropileno']).toMatchObject({
+    'n-02': { lojista: 780, atacado: 759 },
+    'n-07': { lojista: 1120, atacado: 1089 },
+    'n-08': { atacado: 1155 },
+    'n-09': { atacado: 1210 },
+  });
+  expect(publicados.precos['cinto-para-carpinteiro-couro-cromo']).toEqual({ polipropileno: { lojista: 7900, atacado: 7700 }, couro: { lojista: 8900, atacado: 8690 } });
+  expect(historico[0].mensagem).toBe('Painel: altera Preços');
+});
````

- [ ] **Passo 5: as capturas do guia**

````diff
diff --git a/scripts/guia/capturar.ts b/scripts/guia/capturar.ts
index 8ea9715..53a7ddd 100644
--- a/scripts/guia/capturar.ts
+++ b/scripts/guia/capturar.ts
@@ -155,6 +155,23 @@ try {
   await salvar('13-conflito', conflitos);
   await conflitos.getByRole('button', { name: 'Descartar minhas alterações neste item' }).click();
 
+  // Preços: um preço mudado (realçado, com o publicado riscado) e a janela do reajuste. Nada disso é publicado.
+  await pagina.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: 'Preços' }).click();
+  await pagina.getByRole('heading', { name: 'Preços', level: 1 }).waitFor();
+  // O aviso "o catálogo publicado mudou" sobrou do conflito: fechado, a captura mostra só a tela.
+  const entendi = pagina.getByRole('button', { name: 'Entendi' });
+  if (await entendi.isVisible()) await entendi.click();
+  await pagina.getByLabel('Buscar produto ou REF').fill('polipropileno');
+  const lojista = pagina.getByLabel('Coleira Dupla de Polipropileno, Nº 03, preço Lojista');
+  await lojista.fill('8,90');
+  await lojista.press('Enter');
+  await salvar('15-precos', pagina);
+  await pagina.getByRole('button', { name: 'Reajustar preços…' }).click();
+  const reajuste = pagina.getByRole('dialog', { name: 'Reajustar preços' });
+  await reajuste.getByLabel('Percentual (%)').fill('8');
+  await salvar('16-reajuste', reajuste);
+  await reajuste.getByRole('button', { name: 'Cancelar' }).click();
+
   // O editor no celular
   await entrar(celular, '/admin/produto?id=guia-de-exemplo');
   await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
````

```bash
npm run build:teste
cp -r docs/guia-do-painel ../guia-antes-8a
npm run guia:capturas
```

O script regrava as 16 capturas, mas só 5 mudam de verdade: as duas novas e as três com o menu do computador ou do celular à vista. As outras mudam alguns bytes a cada rodada (a `10-publicar` traz o horário). Devolva as que não deviam mudar, para o commit ficar só com as 5:

```bash
for f in 01-entrar 03-novo-produto 04-dados-basicos 05-fotos 06-pontos 07-ficha 08-grade 09-previa 10-publicar 11-no-ar 13-conflito; do cp "../guia-antes-8a/$f.png" "docs/guia-do-painel/$f.png"; done
rm -r ../guia-antes-8a
git status --short docs/guia-do-painel
```

Esperado: `M` em `02-produtos.png`, `12-historico.png` e `14-celular.png`, e `??` em `15-precos.png` e `16-reajuste.png`. Abra a `15-precos.png` e a `16-reajuste.png`: a tela de preços com o Nº 03 em amarelo-claro e "8,20" riscado embaixo, e a janela com "R$ 79,00 → R$ 85,32".

- [ ] **Passo 6: rode tudo**

```bash
npx tsc --noEmit
npx vitest run
npx playwright test --workers=4
```

Esperado: `tsc` sem saída; `Test Files  162 passed (162)` e `Tests  1537 passed (1537)`; `134 passed` e `41 skipped` (sem a 8a: 129 e 39).

- [ ] **Passo 7: commit**

```bash
git add scripts/conferir README.md docs/operacao.md docs/guia-do-painel.md docs/guia-do-painel scripts/guia/capturar.ts e2e/painel/telas/fluxo.spec.ts src/lib/precos/isolamento.test.ts
git commit -m "feat: publicar preços de ponta a ponta no e2e, conferir que o site não serve precos.json, guia e operação"
```

---

### Task 9: revisão, merge e conferência no ar

- [ ] **Passo 1: revisão independente da branch inteira** (superpowers:requesting-code-review), com este plano e a spec §6. Corrija o que ela achar, cada correção com um teste que falha antes e passa depois, e rode a suíte e os e2e de novo. Nas fases 7a a 7c o João pediu que os menores também fossem corrigidos: ao pedir o OK, já diga que eles serão corrigidos antes do push.

- [ ] **Passo 2: o OK do João.** Mostre o que muda (a tela Preços, o menu com 6 telas, o reajuste, o `conferir` com 13) e peça o OK explícito para o merge e o push. O push publica o site, mas o site público não muda: só o painel ganha a tela.

- [ ] **Passo 3: merge e push**, só com o OK:

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-8a-precos-no-painel
git push
```

- [ ] **Passo 4: conferência no ar.** Espere o build da Cloudflare (de 1,5 a 3 minutos; até 30 minutos não é integração quebrada) e confira:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o commit do merge no `versao.json` e "13 de 13 conferências passaram." (sem o `--use-system-ca`, nesta máquina dá `fetch failed`).

- [ ] **Passo 5: o primeiro preço de verdade.** Guie o João: no painel, **Preços** → digitar um preço → **Publicar**. Confira por fora que o commit "Painel: cria Preços" tem `content/precos.json`, que o site continua igual e que `/content/precos.json` dá 404. Depois disso, ele digita o resto quando quiser (ou cola do Excel).
