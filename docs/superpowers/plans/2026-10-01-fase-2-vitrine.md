# Fase 2: Vitrine, plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a página de produto (`/p/<id>`) com galeria, anatomia, ficha e medidas, a busca no cabeçalho sobre `/catalogo.json`, os índices do build (`catalogo.json` e `versao.json`) e o SEO do site (títulos, Open Graph, sitemap, robots e cabeçalhos).

**Architecture:** O site continua 100% estático (`output: 'export'`). A lógica pura nova fica em `src/lib`, com testes ao lado: consultas, células e medidas da grade, índice público, busca, enquadramento da foto, URL do site e metadados. O script `scripts/gerar-indices.ts` entra no `npm run preparar` e grava `public/catalogo.json` e `public/versao.json`. A rota `/p/[id]` é um Server Component que monta os componentes de `src/componentes/produto/`. Só as partes interativas são Client Components pequenos: a galeria com os pontos, o destaque do `?ref=` e a busca. A busca baixa o `catalogo.json` só quando o painel abre.

**Tech Stack:** as mesmas versões da fase 1: Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, sharp 0.35.5, tsx 4.23.15, Vitest 5.0.3 (+ jsdom 30.1.1 e Testing Library), Playwright 1.63.0 e @axe-core/playwright 4.13.0. **Nenhuma dependência nova.**

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase cobre a seção 16, item 2:

- §5.4, passos 4 e 5;
- §6.3 (chaves de célula);
- §8.1 (página 404);
- §8.4, §8.6 e §8.8;
- as regras de §13 sobre cabeçalhos e `/admin`.

**Ponto de partida:** a `main` no commit `0f5fc22`. A fase 1 está integrada, com 106 testes unitários em 23 arquivos e 18 testes ponta a ponta passando.

**Fora desta fase (vêm nos próximos planos):**

- grade de pedido (planilha e sanfona), estado do pedido, botão "Pedido" no cabeçalho, selo "No pedido" e página `/pedido` (fase 3);
- PDFs e o menu "PDF ↓"; o campo `pdfs` do `catalogo.json` fica vazio até lá (fase 4);
- painel `/admin`, API e o marcador "a revisar" (fase 5). Nesta fase, `/admin` só ganha a regra de `noindex`;
- publicação na Cloudflare (fase 6).

## Decisões desta fase

Fechadas com o João em 01/10/2026, porque o spec deixava em aberto:

1. **Foto principal da página de produto.** Fica num quadro 1:1 com a **foto inteira dentro** (como `object-fit: contain`), centralizada, e a sobra na cor `fundo-foto`. Assim os pontos de anatomia, gravados em % da foto, caem sempre no lugar certo. As 16 fotos atuais são 1000 × 1000 e ocupam o quadro todo. A regra vale para as fotos novas. Os cartões e as miniaturas continuam em `cover` (spec §7.4).
2. **Âncora `#grade` até a fase 3.** É uma seção "Grade de pedido" com as variações disponíveis (resumo do eixo principal, eixo secundário e amostras de cor) e um link "Falar no WhatsApp →" para o número da loja. A fase 3 troca o conteúdo da seção pela grade de pedido.
3. **Busca.** É um painel sobreposto (`<dialog>` modal). No computador, o cabeçalho mostra um campo falso "Buscar produto ou REF /"; clicar nele ou apertar `/` abre o painel. No celular, o mesmo botão aparece só com o ícone. O foco fica preso no painel, e Esc fecha.

Decididas neste plano, seguindo o spec:

4. **Tabela de medidas.**
   - A primeira coluna leva o nome do eixo (ex.: "Tamanho").
   - As colunas "Ref." e "Medida" só aparecem se algum valor tiver referência ou medida, respectivamente.
   - Numa coluna que existe, o valor que falta aparece como "—".
   - Sem eixo principal, ou sem nenhuma medida e nenhuma referência, não há tabela (ex.: as bainhas).
5. **`?ref=`.** Destaca a linha da tabela de medidas com fundo `caramelo-claro`, negrito e `aria-current="true"`, e rola até ela. Uma referência que não está na tabela é ignorada.
6. **Regras da busca** (spec §8.6):
   - termos separados por espaço, e todos precisam casar;
   - nome, categoria, linha e valores da ficha casam por trecho;
   - referências (geral e das variações) casam pelo começo;
   - ordem: referência exata → começo de referência → nome → demais campos, e depois a ordem do catálogo;
   - até 12 resultados.
7. **`SITE_URL`.** É obrigatória quando `CF_PAGES=1` (build da Cloudflare): sem ela, o `npm run build` para em `gerar-indices`. Fora da Cloudflare, cai em `http://localhost:4173` (o servidor estático dos testes), com um aviso.
8. **`versao.json`.** `{ commit, geradoEm }`, com `commit` vindo de `CF_PAGES_COMMIT_SHA`, ou `null` fora da Cloudflare.
9. **Indexação.**
   - `robots.txt` libera tudo e aponta o sitemap.
   - `/admin` recebe `X-Robots-Tag: noindex` no `public/_headers`. O arquivo já sai com todas as regras de §13, porque `catalogo.json` e `versao.json` nascem nesta fase.
10. **Página 404.** Título e `<h1>` "Produto não encontrado" (spec §8.1).

## Global Constraints

- **Node ≥ 22** (`.nvmrc` = `22`). Valem as versões fixas da fase 1, e **esta fase não instala nenhuma dependência**. O TypeScript fica na 6.0.3 (nunca o 7).
- **O Next 16 tem APIs que mudaram.** Antes de usar uma API do Next que não aparece no código da fase 1, leia o guia correspondente em `node_modules/next/dist/docs/`, por exemplo:
  - `01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`;
  - `01-app/03-api-reference/04-functions/use-search-params.md`.
- **Nenhum preço** em nenhum lugar: código, `catalogo.json` ou textos (spec §2).
- **Termos de domínio em português** no código: `produto`, `linha`, `categoria`, `grade`, `pedido`, `eixo principal` / `eixo secundário`.
- **Todo texto visível em português do Brasil.**
- **Cores só pelos tokens** de `src/app/globals.css` (spec §7.1, mais `caramelo-luz` e `papel`), além de branco.
- **Cantos retos:** nenhum `rounded-*`, exceto nos marcadores circulares dos pontos de anatomia.
- **Acessibilidade WCAG AA:**
  - contraste AA;
  - alvos de toque com pelo menos 44 px no celular (`min-h-11`, `size-11`);
  - foco visível;
  - texto branco pequeno só sobre `caramelo-acao`.
- **Nunca inventar dado de produto.** Esta fase não altera `content/`.
- **Imports:**
  - em `src/lib` e `scripts`, só relativos;
  - `@/` só em `src/app` e `src/componentes`;
  - um componente importa um irmão da mesma pasta com `./`.
- **Client Components** (`'use client'`) importam de `lib/conteudo` **só tipos** (`import type`), para não levar zod nem `node:fs` ao navegador. `lib/conteudo/carregar.ts` e `lib/imagens/dimensoes.ts` nunca entram num Client Component.
- **`useSearchParams` só dentro de `<Suspense>`.** É exigência da exportação estática; sem isso, o `next build` falha.
- **Nada de `flex`, `grid` ou `block` no próprio `<dialog>`.** É o `display: none` do navegador que o esconde fechado. O layout vai num `div` interno.
- **Testes de componente** começam com `// @vitest-environment jsdom` na primeira linha.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição que a **sessão de execução** receber. Não copie as desta sessão de planejamento.

## Review Focus

1. **Busca com acentos, maiúsculas, espaços nas pontas ou só espaços.** "  CÍNTO ", "facão" e "PET" acham os mesmos produtos que "cinto", "facao" e "pet". Uma consulta só de espaços não lista nada e não quebra. Teste: Tarefa 4 (`buscar`).
2. **`?ref=` que não existe ou tem caracteres estranhos** (`?ref=%22%5D%3Cb%3E`). Nenhuma linha fica destacada, não há rolagem e nada quebra. Teste: Tarefa 6 (`TabelaMedidasComRef`).
3. **Produto com várias fotos de proporções diferentes, uma com pontos e outra sem.** A miniatura troca a foto e zera o ponto ativo. A legenda some na foto sem pontos. A foto em pé ocupa a altura do quadro, centralizada. Teste: Tarefa 5 (`Galeria`).
4. **Produto mínimo:** sem ficha, sem grade e sozinho na categoria. A página não mostra tabela vazia nem a seção "Mesma categoria", e a âncora `#grade` continua existindo para os cartões. Testes: Tarefa 2 (`medidasDaGrade` e `produtosDaMesmaCategoria`) e Tarefa 6 (`FichaTecnica`, `MesmaCategoria` e `SecaoGrade`).
5. **`catalogo.json` fora do ar ao abrir a busca, ou `/` digitado dentro de um campo.**
   - A busca mostra o erro e um "Tentar de novo" que funciona.
   - O atalho não rouba o `/` de quem está digitando.
   - Testes: Tarefa 4 (`carregarIndice`) e Tarefa 9 (`Busca`).

---

## Estrutura de arquivos desta fase

```
public/_headers                              cabeçalhos da Cloudflare (spec §13)
src/
  app/
    p/[id]/page.tsx                          página de produto
    sitemap.ts, robots.ts                    sitemap.xml e robots.txt
    layout.tsx, page.tsx, not-found.tsx      (alterados: metadataBase, Open Graph, 404)
    linha/[linha]/page.tsx                   (alterado: plural, h2 nos cartões, Open Graph)
  componentes/
    produto/Trilha.tsx, Galeria.tsx, FichaTecnica.tsx, TabelaMedidas.tsx,
            TabelaMedidasComRef.tsx, SecaoGrade.tsx, MesmaCategoria.tsx
    vitrine/anatomia.tsx                     letra, marcador e legenda dos pontos (Destaque e Galeria)
    layout/Busca.tsx, LinkLinha.tsx          busca do cabeçalho e linha atual no menu
  lib/
    texto/plural.ts, paragrafos.ts
    conteudo/consultas.ts                    (+ produtosAtivos, produtosDaMesmaCategoria, fotoDaLinha)
    conteudo/indice.ts                       catalogo.json e versao.json
    grade/celulas.ts, medidas.ts             chaves de célula e tabela de medidas
    imagens/enquadramento.ts                 foto inteira no quadro 1:1
    busca/normalizar.ts, buscar.ts, carregar-indice.ts
    site/url.ts, metadados.ts, rotas.ts      SITE_URL, metadados e rotas do sitemap
scripts/
  gerar-indices.ts
  indices/gravar.ts
e2e/produto.spec.ts, busca.spec.ts, seo.spec.ts   (+ vitrine.spec.ts e celular.spec.ts alterados)
```

## Notas para as próximas fases

- **Fase 3:**
  - a grade de pedido substitui o conteúdo de `SecaoGrade` (a seção continua com `id="grade"`);
  - o `?ref=` também deve destacar a linha da grade, reaproveitando o padrão de `TabelaMedidasComRef`;
  - a reconciliação do pedido usa `carregarIndice()` e `ProdutoIndice.celulas`;
  - o botão "Pedido" entra no cabeçalho, ao lado da `Busca`.
- **Fase 4:** os PDFs são gerados antes dos índices no `preparar`, e preenchem `CatalogoIndice.pdfs`.
- **Fase 5:**
  - **`dimensoes.json` ignora a orientação EXIF.** `dimensoesDaOrigem`, em `scripts/imagens/variantes-sharp.ts`, lê `width`/`height` sem considerar a rotação. Hoje isso é inofensivo, porque a importação regravou as fotos sem EXIF. Com fotos enviadas pelo painel, use as dimensões já orientadas (`autoOrient` nos metadados do sharp, ou trocar largura e altura quando `orientation >= 5`). A galeria desta fase depende dessas dimensões para posicionar a foto no quadro.
  - O layout de `/admin` deve exportar `robots: { index: false }`, além do `X-Robots-Tag` desta fase.
  - O teste "content/ commitado bate com a curadoria" (Tarefa 1) sai quando o painel passar a editar `content/`.
  - O marcador "a revisar" aparece só no painel.
- **Pendências de negócio (spec §17):**
  - nenhuma bloqueia esta fase;
  - o site público mostra o conteúdo atual normalmente, inclusive os 12 produtos marcados "a revisar".

---

### Task 1: Ajustes adiados da fase 1 (plural, ordem dos títulos e regressão da curadoria)

**Files:**
- Create: `src/lib/texto/plural.ts`
- Test: `src/lib/texto/plural.test.ts`
- Modify: `src/componentes/vitrine/SecaoLinha.tsx`, `src/componentes/vitrine/SecaoLinha.test.tsx`
- Modify: `src/componentes/inicio/Abertura.tsx`, `src/componentes/inicio/Abertura.test.tsx`
- Modify: `src/componentes/vitrine/CartaoProduto.tsx`, `src/componentes/vitrine/CartaoProduto.test.tsx`
- Modify: `src/app/linha/[linha]/page.tsx`
- Modify: `scripts/importar/curadoria.test.ts`

**Interfaces:**
- Consumes: `CartaoProduto`, `SecaoLinha` e `Abertura` (fase 1); `lerConteudo` (`src/lib/conteudo/carregar.ts`); `curadoria` e `IDS_ESPERADOS` (`scripts/importar/curadoria.ts`).
- Produces:
  - `plural(n: number, singular: string, formaPlural: string): string`, em que só `n === 1` usa o singular;
  - `contagem(n: number, singular: string, formaPlural: string): string`, que devolve `"01 produto"` ou `"16 produtos"` (dois dígitos);
  - `CartaoProduto` aceita `nivelTitulo?: 2 | 3` (padrão `3`).

**Por quê:**
- "01 produtos" aparecia no singular errado.
- A página de linha pulava do `<h1>` para os `<h3>` dos cartões.
- Nada garante que `content/` continue igual ao que a curadoria declara.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/texto/plural.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { contagem, plural } from './plural';

describe('plural', () => {
  it('usa o singular só para 1', () => {
    expect(plural(1, 'produto', 'produtos')).toBe('produto');
    expect(plural(0, 'produto', 'produtos')).toBe('produtos');
    expect(plural(2, 'linha', 'linhas')).toBe('linhas');
  });
});

describe('contagem', () => {
  it('mostra o número com dois dígitos e a palavra concordando', () => {
    expect(contagem(1, 'produto', 'produtos')).toBe('01 produto');
    expect(contagem(10, 'produto', 'produtos')).toBe('10 produtos');
    expect(contagem(120, 'produto', 'produtos')).toBe('120 produtos');
  });
});
```

Em `src/componentes/vitrine/SecaoLinha.test.tsx`, acrescentar dentro do `describe('SecaoLinha')`:
```tsx
  it('concorda "produto" no singular quando a linha tem 1 produto', () => {
    const c = conteudoExemplo();
    const pet = linhasVisiveis(c).find((l) => l.linha.id === 'pet')!;
    render(<SecaoLinha linhaVisivel={pet} produtos={produtosDaLinha(c, 'pet')} categorias={c.categorias} cores={c.cores} />);
    expect(screen.getByRole('link', { name: '01 produto — ver todos →' })).toHaveAttribute('href', '/linha/pet');
  });
```

Em `src/componentes/inicio/Abertura.test.tsx`, acrescentar dentro do `describe('Abertura')`:
```tsx
  it('concorda no singular com 1 produto e 1 linha', () => {
    render(
      <Abertura config={conteudoExemplo().config} totalLinhas={1} totalProdutos={1} hrefPedido="/linha/pet" destaque={null} />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 1 produto — 1 linha')).toBeInTheDocument();
    expect(screen.getByText('linha')).toBeInTheDocument();
    expect(screen.getByText('produto')).toBeInTheDocument();
  });
```

Em `src/componentes/vitrine/CartaoProduto.test.tsx`, acrescentar dentro do `describe('CartaoProduto')`:
```tsx
  it('usa h2 no nome quando a página não tem título de seção entre o h1 e os cartões', () => {
    render(<CartaoProduto produto={cinto} categoriaNome="Cintos para Carpinteiro" cores={cores} nivelTitulo={2} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Cinto Teste' })).toBeInTheDocument();
  });
```

Em `scripts/importar/curadoria.test.ts`, acrescentar no topo os imports:
```ts
import path from 'node:path';
import { lerConteudo } from '../../src/lib/conteudo/carregar';
```
e, no fim do arquivo:
```ts
describe('content/ commitado', () => {
  // Vale enquanto content/ só muda pela importação. Quando o painel (fase 5) passar a editar content/, este teste sai.
  it('bate com a curadoria: textos, fichas, grades, pontos e marcadores', () => {
    const { conteudo, problemas } = lerConteudo(path.resolve('content'));
    expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
    const { config, linhas, categorias, cores, produtos } = conteudo!;
    expect({ config, linhas, categorias, cores }).toEqual({
      config: curadoria.config,
      linhas: curadoria.linhas,
      categorias: curadoria.categorias,
      cores: curadoria.cores,
    });
    expect(produtos.map((p) => p.id).sort()).toEqual([...IDS_ESPERADOS].sort());
    for (const [id, cur] of Object.entries(curadoria.produtos)) {
      const p = produtos.find((x) => x.id === id)!;
      expect(
        {
          nome: p.nome,
          categoria: p.categoria,
          ordem: p.ordem,
          resumo: p.resumo,
          ficha: p.ficha,
          grade: p.grade,
          revisar: p.revisar,
          pontos: p.fotos[0].pontos,
        },
        id,
      ).toEqual({
        nome: cur.nome,
        categoria: cur.categoria,
        ordem: cur.ordem,
        resumo: cur.resumo,
        ficha: cur.ficha,
        grade: cur.grade ?? { principal: null, secundario: null, indisponiveis: [] },
        revisar: cur.revisar,
        pontos: cur.pontos ?? [],
      });
    }
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/texto/plural src/componentes/vitrine src/componentes/inicio/Abertura scripts/importar/curadoria`

Expected:
- FAIL em `plural.test.ts` (`./plural` não existe), no singular de `SecaoLinha` (mostra "01 produtos") e de `Abertura` (mostra "1 produtos — 1 linhas"), e no `h2` de `CartaoProduto` (ainda é `h3`).
- O teste "content/ commitado" **já passa**: é um teste de regressão, que protege o que já está certo. Se falhar, pare e mostre a diferença ao João antes de mexer em `content/` ou na curadoria.

- [ ] **Step 3: Implementar o plural**

`src/lib/texto/plural.ts`:
```ts
/** Palavra no singular só para 1 ("1 produto", "0 produtos", "2 produtos"). */
export function plural(n: number, singular: string, formaPlural: string): string {
  return n === 1 ? singular : formaPlural;
}

/** Número com dois dígitos e a palavra concordando: "01 produto", "16 produtos". */
export function contagem(n: number, singular: string, formaPlural: string): string {
  return `${String(n).padStart(2, '0')} ${plural(n, singular, formaPlural)}`;
}
```

- [ ] **Step 4: Aplicar nos componentes e na página de linha**

Em `src/componentes/vitrine/SecaoLinha.tsx`, acrescentar o import:
```tsx
import { contagem } from '@/lib/texto/plural';
```
e trocar
```tsx
          {String(quantidade).padStart(2, '0')} produtos — ver todos →
```
por
```tsx
          {contagem(quantidade, 'produto', 'produtos')} — ver todos →
```

`src/componentes/inicio/Abertura.tsx` (arquivo inteiro):
```tsx
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import { plural } from '@/lib/texto/plural';

type Props = { config: Config; totalLinhas: number; totalProdutos: number; hrefPedido: string; destaque: ReactNode };

export function Abertura({ config, totalLinhas, totalProdutos, hrefPedido, destaque }: Props) {
  const palavras = config.catalogo.titulo.trim().split(/\s+/);
  const ultima = palavras.pop() ?? '';
  const nomeProdutos = plural(totalProdutos, 'produto', 'produtos');
  const nomeLinhas = plural(totalLinhas, 'linha', 'linhas');
  const meta = ['Catálogo atacado', `Ed. ${config.catalogo.edicao}`, `${totalProdutos} ${nomeProdutos}`, `${totalLinhas} ${nomeLinhas}`].join(' — ');
  const numeros: [string, string][] = [
    [String(config.loja.fundacao), 'fundação'],
    [String(totalLinhas).padStart(2, '0'), nomeLinhas],
    [String(totalProdutos).padStart(2, '0'), nomeProdutos],
  ];
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-14">
      <div>
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
          <span aria-hidden="true" className="size-2.5 shrink-0 bg-caramelo" />
          {meta}
        </p>
        <h1 className="texto-display mt-5 text-[clamp(3.25rem,9vw,6.5rem)] text-marinho">
          {palavras.join(' ')} <span className="block text-caramelo">{ultima}</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta/85">{config.catalogo.subtitulo}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={hrefPedido}
            className="inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90"
          >
            Montar pedido →
          </Link>
        </div>
        <dl className="mt-10 flex w-max gap-10 border-t-2 border-marinho pt-4">
          {numeros.map(([valor, rotulo]) => (
            <div key={rotulo} className="flex flex-col-reverse">
              <dt className="font-mono text-[10px] uppercase text-cinza">{rotulo}</dt>
              <dd className="texto-display text-4xl text-marinho">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
      {destaque}
    </section>
  );
}
```

Em `src/componentes/vitrine/CartaoProduto.tsx`:
- trocar o tipo `Props` por
  ```tsx
  type Props = { produto: Produto; categoriaNome: string; cores: Cor[]; nivelTitulo?: 2 | 3 };
  ```
- trocar a assinatura e o início do componente por
  ```tsx
  export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3 }: Props) {
    const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
  ```
- trocar a linha do `<h3>` por
  ```tsx
        <Titulo className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">{produto.nome}</Titulo>
  ```

Em `src/app/linha/[linha]/page.tsx`:
- acrescentar o import
  ```tsx
  import { contagem } from '@/lib/texto/plural';
  ```
- trocar `{visivel.numero} — {String(produtos.length).padStart(2, '0')} produtos` por
  ```tsx
          {visivel.numero} — {contagem(produtos.length, 'produto', 'produtos')}
  ```
- no `<CartaoProduto … />` da página, acrescentar `nivelTitulo={2}` (na página de linha não há título de seção entre o `<h1>` e os cartões).

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: todos os testes passam (106 da fase 1 + 6 novos), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/lib/texto/ src/componentes/vitrine/ src/componentes/inicio/Abertura.tsx src/componentes/inicio/Abertura.test.tsx "src/app/linha/[linha]/page.tsx" scripts/importar/curadoria.test.ts
git commit -m "fix: \"01 produto\" no singular, títulos em ordem na página de linha e regressão do content/ com a curadoria"
```

---

### Task 2: Consultas, células e medidas da grade

**Files:**
- Modify: `src/lib/conteudo/consultas.ts`
- Test: `src/lib/conteudo/consultas.test.ts`
- Create: `src/lib/grade/celulas.ts`
- Test: `src/lib/grade/celulas.test.ts`
- Create: `src/lib/grade/medidas.ts`
- Test: `src/lib/grade/medidas.test.ts`

**Interfaces:**
- Consumes: `linhasVisiveis`, `produtosDaLinha` e `obterLinha` (consultas da fase 1); `rotuloValor` (`src/lib/grade/resumo.ts`); `conteudoExemplo`, `produtoExemplo` e `gradeTamanhoCor` (`src/lib/conteudo/exemplo.ts`).
- Produces:
  - `produtosAtivos(c: Conteudo): Produto[]`: ativos na ordem do catálogo (linha → categoria → produto);
  - `produtosDaMesmaCategoria(c: Conteudo, produto: Produto, limite = 4): Produto[]`;
  - `fotoDaLinha(c: Conteudo, linhaId: string): { arquivo: string; alt: string } | null`;
  - `CHAVE_SEM_EIXOS = '_'`, `chaveCelula(principal: string | null, secundario: string | null): string` e `chavesValidas(grade: Grade): string[]`;
  - `type LinhaMedida = { id: string; rotulo: string; ref: string | null; medida: string | null }`;
  - `type Medidas = { nomeEixo: string; temRef: boolean; temMedida: boolean; linhas: LinhaMedida[] }`;
  - `medidasDaGrade(grade: Grade, cores: readonly Cor[]): Medidas | null`.

**Regras:**
- Chave de célula (spec §6.3): `"_"` sem eixos, `"<principal>"` com um eixo e `"<principal>|<secundario>"` com dois. As combinações de `indisponiveis` não entram.
- A foto da linha (spec §6.1) é a `fotoAbertura`, ou então a capa do primeiro produto da linha.
- A tabela de medidas (spec §8.4) só existe quando o eixo principal tem `medida` ou `ref` em algum valor.

- [ ] **Step 1: Escrever os testes das consultas (falhando)**

Em `src/lib/conteudo/consultas.test.ts`, trocar o import de `./consultas` por:
```ts
import {
  categoriasDaLinha,
  fotoDaLinha,
  linhasVisiveis,
  obterProduto,
  produtosAtivos,
  produtosDaLinha,
  produtosDaMesmaCategoria,
  resumoTexto,
} from './consultas';
```
e acrescentar no fim do arquivo:
```ts
describe('produtosAtivos', () => {
  it('lista os ativos na ordem do catálogo: linha, categoria e produto', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    expect(produtosAtivos(c).map((p) => p.id)).toEqual(['cinto-teste', 'bainha-teste', 'coleira-teste']);
  });
});

describe('produtosDaMesmaCategoria', () => {
  it('traz até 4 outros produtos ativos da mesma categoria, na ordem da linha', () => {
    const c = conteudoExemplo();
    for (let i = 1; i <= 5; i += 1) c.produtos.push(produtoExemplo({ id: `coleira-${i}`, nome: `Coleira ${i}`, ordem: i }));
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ordem: 0, ativo: false }));
    const coleira = obterProduto(c, 'coleira-teste')!;
    expect(produtosDaMesmaCategoria(c, coleira).map((p) => p.id)).toEqual(['coleira-1', 'coleira-2', 'coleira-3', 'coleira-4']);
  });

  it('devolve lista vazia quando o produto está sozinho na categoria', () => {
    const c = conteudoExemplo();
    expect(produtosDaMesmaCategoria(c, obterProduto(c, 'bainha-teste')!)).toEqual([]);
  });
});

describe('fotoDaLinha', () => {
  it('usa a capa do primeiro produto quando a linha não tem foto de abertura', () => {
    expect(fotoDaLinha(conteudoExemplo(), 'profissional')).toEqual({ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' });
  });

  it('prefere a foto de abertura, com o nome da linha como texto alternativo', () => {
    const c = conteudoExemplo();
    c.linhas[1] = { ...c.linhas[1], fotoAbertura: 'abertura-pet-12345678.jpg' };
    expect(fotoDaLinha(c, 'pet')).toEqual({ arquivo: 'abertura-pet-12345678.jpg', alt: 'Linha Pet' });
  });

  it('devolve null para linha sem produtos e sem foto, ou inexistente', () => {
    expect(fotoDaLinha(conteudoExemplo(), 'pecuaria')).toBeNull();
    expect(fotoDaLinha(conteudoExemplo(), 'nao-existe')).toBeNull();
  });
});
```

- [ ] **Step 2: Escrever os testes das células e das medidas (falhando)**

`src/lib/grade/celulas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { gradeTamanhoCor } from '../conteudo/exemplo';
import { CHAVE_SEM_EIXOS, chaveCelula, chavesValidas } from './celulas';

describe('chaveCelula', () => {
  it('segue o formato da spec §6.3', () => {
    expect(chaveCelula(null, null)).toBe('_');
    expect(chaveCelula('n-05', null)).toBe('n-05');
    expect(chaveCelula('n-05', 'preto')).toBe('n-05|preto');
  });
});

describe('chavesValidas', () => {
  it('sem eixos, a única célula é "_"', () => {
    expect(chavesValidas({ principal: null, secundario: null, indisponiveis: [] })).toEqual([CHAVE_SEM_EIXOS]);
  });

  it('com um eixo, uma célula por valor, na ordem do eixo', () => {
    expect(chavesValidas({ ...gradeTamanhoCor(), secundario: null, indisponiveis: [] })).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('com dois eixos, todas as combinações em ordem de leitura, menos as indisponíveis', () => {
    expect(chavesValidas(gradeTamanhoCor())).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });
});
```

`src/lib/grade/medidas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import type { Grade } from '../conteudo/esquemas';
import { conteudoExemplo, gradeTamanhoCor } from '../conteudo/exemplo';
import { medidasDaGrade } from './medidas';

const { cores } = conteudoExemplo();

describe('medidasDaGrade', () => {
  it('monta a tabela Valor · Ref. · Medida a partir do eixo principal', () => {
    expect(medidasDaGrade(gradeTamanhoCor(), cores)).toEqual({
      nomeEixo: 'Tamanho',
      temRef: true,
      temMedida: true,
      linhas: [
        { id: 'n-02', rotulo: 'Nº 02', ref: '1593', medida: '1,5 × 33 cm' },
        { id: 'n-03', rotulo: 'Nº 03', ref: '1594', medida: '1,5 × 36 cm' },
        { id: 'n-04', rotulo: 'Nº 04', ref: '1595', medida: '2 × 40 cm' },
      ],
    });
  });

  it('indica a falta de referência ou de medida, para a tabela esconder a coluna', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'n-08', rotulo: 'Nº 08', medida: '51 cm' }, { id: 'n-09', rotulo: 'Nº 09' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(medidasDaGrade(grade, cores)).toMatchObject({
      temRef: false,
      temMedida: true,
      linhas: [{ ref: null, medida: '51 cm' }, { ref: null, medida: null }],
    });
  });

  it('não há tabela sem eixo principal, nem quando nenhum valor tem medida ou referência', () => {
    expect(medidasDaGrade({ principal: null, secundario: null, indisponiveis: [] }, cores)).toBeNull();
    const bainha: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(medidasDaGrade(bainha, cores)).toBeNull();
  });

  it('usa o nome da paleta quando o eixo principal é de cor', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto', ref: '2001' }] }, secundario: null, indisponiveis: [] };
    expect(medidasDaGrade(grade, cores)?.linhas[0]).toEqual({ id: 'preto', rotulo: 'Preto', ref: '2001', medida: null });
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/consultas src/lib/grade`
Expected: FAIL: `produtosAtivos`, `produtosDaMesmaCategoria` e `fotoDaLinha` não existem, e `./celulas` e `./medidas` também não.

- [ ] **Step 4: Implementar as consultas**

No fim de `src/lib/conteudo/consultas.ts`, acrescentar:
```ts
/** Todos os produtos ativos na ordem do catálogo (linha → categoria → produto). */
export function produtosAtivos(c: Conteudo): Produto[] {
  return linhasVisiveis(c).flatMap(({ linha }) => produtosDaLinha(c, linha.id));
}

/** Seção "Mesma categoria" da página de produto (spec §8.4). */
export function produtosDaMesmaCategoria(c: Conteudo, produto: Produto, limite = 4): Produto[] {
  return produtosDaLinha(c, produto.linha)
    .filter((p) => p.categoria === produto.categoria && p.id !== produto.id)
    .slice(0, limite);
}

/** Foto que representa a linha (spec §6.1): a de abertura ou a capa do primeiro produto. */
export function fotoDaLinha(c: Conteudo, linhaId: string): { arquivo: string; alt: string } | null {
  const linha = obterLinha(c, linhaId);
  if (!linha) return null;
  if (linha.fotoAbertura) return { arquivo: linha.fotoAbertura, alt: linha.nome };
  const capa = produtosDaLinha(c, linhaId)[0]?.fotos[0];
  return capa ? { arquivo: capa.arquivo, alt: capa.alt } : null;
}
```

- [ ] **Step 5: Implementar células e medidas**

`src/lib/grade/celulas.ts`:
```ts
import type { Grade } from '../conteudo/esquemas';

export const CHAVE_SEM_EIXOS = '_';

/** Chave de uma célula da grade (spec §6.3): "_", "<principal>" ou "<principal>|<secundario>". */
export function chaveCelula(principal: string | null, secundario: string | null): string {
  if (!principal) return CHAVE_SEM_EIXOS;
  return secundario ? `${principal}|${secundario}` : principal;
}

/** Células que o lojista pode preencher, em ordem de leitura (linha a linha da matriz). */
export function chavesValidas(grade: Grade): string[] {
  const { principal, secundario, indisponiveis } = grade;
  if (!principal) return [CHAVE_SEM_EIXOS];
  if (!secundario) return principal.valores.map((v) => chaveCelula(v.id, null));
  const fora = new Set(indisponiveis);
  return principal.valores
    .flatMap((p) => secundario.valores.map((s) => chaveCelula(p.id, s.id)))
    .filter((chave) => !fora.has(chave));
}
```

`src/lib/grade/medidas.ts`:
```ts
import type { Cor, Grade } from '../conteudo/esquemas';
import { rotuloValor } from './resumo';

export type LinhaMedida = { id: string; rotulo: string; ref: string | null; medida: string | null };
export type Medidas = { nomeEixo: string; temRef: boolean; temMedida: boolean; linhas: LinhaMedida[] };

/** Tabela de medidas da página de produto (spec §8.4): só existe quando o eixo principal tem medida ou ref. */
export function medidasDaGrade(grade: Grade, cores: readonly Cor[]): Medidas | null {
  const eixo = grade.principal;
  if (!eixo) return null;
  const temRef = eixo.valores.some((v) => Boolean(v.ref));
  const temMedida = eixo.valores.some((v) => Boolean(v.medida));
  if (!temRef && !temMedida) return null;
  return {
    nomeEixo: eixo.nome,
    temRef,
    temMedida,
    linhas: eixo.valores.map((v) => ({ id: v.id, rotulo: rotuloValor(eixo, v, cores), ref: v.ref ?? null, medida: v.medida ?? null })),
  };
}
```

- [ ] **Step 6: Rodar os testes e a checagem de tipos**

Run: `npm test -- src/lib/conteudo/consultas src/lib/grade && npm run typecheck`
Expected: PASS, sem erros de tipo.

- [ ] **Step 7: Commit**

```bash
git add src/lib/conteudo/consultas.ts src/lib/conteudo/consultas.test.ts src/lib/grade/
git commit -m "feat: consultas da página de produto, chaves de célula e tabela de medidas"
```

---

### Task 3: Índices do build (catalogo.json e versao.json) e SITE_URL

**Files:**
- Create: `src/lib/conteudo/indice.ts`
- Test: `src/lib/conteudo/indice.test.ts`
- Create: `src/lib/site/url.ts`
- Test: `src/lib/site/url.test.ts`
- Create: `scripts/indices/gravar.ts`
- Test: `scripts/indices/gravar.test.ts`
- Create: `scripts/gerar-indices.ts`
- Modify: `package.json` (scripts `preparar` e `indices`)

**Interfaces:**
- Consumes: `produtosAtivos`, `obterLinha` e `obterCategoria` (Tarefa 2 e fase 1); `chavesValidas` (Tarefa 2); `faixaReferencias` e `rotuloValor` (`src/lib/grade/resumo.ts`); `obterConteudo` (`src/lib/conteudo/carregar.ts`); `criarDiretorioTemporario` (`src/lib/conteudo/teste-disco.ts`).
- Produces:
  - `type ValorIndice = { id: string; rotulo: string; ref: string | null }`;
  - `type EixoIndice = { nome: string; tipo: 'texto' | 'cor'; valores: ValorIndice[] }`;
  - `type ProdutoIndice = { id; nome; linha: { id; nome }; categoria: { id; nome }; ref: string | null; faixaRef: string | null; foto: { arquivo; alt }; ficha: string[]; principal: EixoIndice | null; secundario: EixoIndice | null; celulas: string[] }`;
  - `type PdfIndice = { arquivo: string; titulo: string; bytes: number; atualizadoEm: string }`;
  - `type CatalogoIndice = { versao: 1; geradoEm: string; produtos: ProdutoIndice[]; pdfs: PdfIndice[] }`;
  - `type VersaoPublicada = { commit: string | null; geradoEm: string }`;
  - `gerarCatalogo(c: Conteudo, geradoEm: string): CatalogoIndice` e `gerarVersao(env: Record<string, string | undefined>, geradoEm: string): VersaoPublicada`;
  - `URL_LOCAL = 'http://localhost:4173'`, `urlDoSite(env = process.env): string` (sem barra no fim) e `urlAbsoluta(caminho: string, env?): string`;
  - `gravarIndices(destinoDir, conteudo, env, geradoEm): { catalogo; versao }`;
  - `npm run indices`, e o `npm run preparar` passa a gerar os índices.

**Regras:**
- `catalogo.json` (spec §5.4) leva:
  - os produtos ativos na ordem do catálogo;
  - as chaves de célula válidas;
  - as referências e a capa;
  - os valores da ficha, para a busca;
  - `pdfs: []`, preenchido na fase 4.
- Nada de preço, nada de `revisar`.
- `versao.json` = `{ commit: CF_PAGES_COMMIT_SHA ou null, geradoEm }`.
- `SITE_URL` é obrigatória quando `CF_PAGES=1`. O `gerar-indices` falha logo nesse caso, antes do `next build`.

- [ ] **Step 1: Escrever os testes do índice e da URL (falhando)**

`src/lib/conteudo/indice.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from './exemplo';
import { gerarCatalogo, gerarVersao } from './indice';

const GERADO_EM = '2026-10-01T12:00:00.000Z';

describe('gerarCatalogo', () => {
  it('lista só os produtos ativos, na ordem do catálogo, e deixa os PDFs para a fase 4', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    const catalogo = gerarCatalogo(c, GERADO_EM);
    expect(catalogo.versao).toBe(1);
    expect(catalogo.geradoEm).toBe(GERADO_EM);
    expect(catalogo.produtos.map((p) => p.id)).toEqual(['cinto-teste', 'bainha-teste', 'coleira-teste']);
    expect(catalogo.pdfs).toEqual([]);
  });

  it('produto sem grade: ref geral, capa, valores da ficha e a célula "_"', () => {
    const cinto = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[0];
    expect(cinto).toEqual({
      id: 'cinto-teste',
      nome: 'Cinto Teste',
      linha: { id: 'profissional', nome: 'Linha Profissional' },
      categoria: { id: 'cintos-carpinteiro', nome: 'Cintos para Carpinteiro' },
      ref: '1727',
      faixaRef: 'REF. 1727',
      foto: { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' },
      ficha: ['Couro', 'Sim', 'Natural'],
      principal: null,
      secundario: null,
      celulas: ['_'],
    });
  });

  it('produto com grade: rótulos, refs das variações, nomes das cores e só as células válidas', () => {
    const coleira = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[2];
    expect(coleira.ref).toBeNull();
    expect(coleira.faixaRef).toBe('REFS. 1593–1595');
    expect(coleira.principal).toEqual({
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', ref: '1593' },
        { id: 'n-03', rotulo: 'Nº 03', ref: '1594' },
        { id: 'n-04', rotulo: 'Nº 04', ref: '1595' },
      ],
    });
    expect(coleira.secundario).toEqual({
      nome: 'Cor',
      tipo: 'cor',
      valores: [
        { id: 'preto', rotulo: 'Preto', ref: null },
        { id: 'azul', rotulo: 'Azul', ref: null },
      ],
    });
    expect(coleira.celulas).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });

  it('não leva preço nem os marcadores internos de revisão', () => {
    const c = conteudoExemplo();
    c.produtos[0] = { ...c.produtos[0], revisar: ['ficha'] };
    const texto = JSON.stringify(gerarCatalogo(c, GERADO_EM));
    expect(texto).not.toMatch(/pre[cç]o/i);
    expect(texto).not.toContain('revisar');
  });
});

describe('gerarVersao', () => {
  it('usa o commit do build da Cloudflare', () => {
    expect(gerarVersao({ CF_PAGES_COMMIT_SHA: 'abc123' }, GERADO_EM)).toEqual({ commit: 'abc123', geradoEm: GERADO_EM });
  });

  it('fora da Cloudflare, o commit fica nulo', () => {
    expect(gerarVersao({}, GERADO_EM)).toEqual({ commit: null, geradoEm: GERADO_EM });
  });
});
```

`src/lib/site/url.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { URL_LOCAL, urlAbsoluta, urlDoSite } from './url';

describe('urlDoSite', () => {
  it('usa SITE_URL, sem espaços e sem barra no fim', () => {
    expect(urlDoSite({ SITE_URL: 'https://realacessorios.pages.dev/' })).toBe('https://realacessorios.pages.dev');
    expect(urlDoSite({ SITE_URL: ' https://catalogo.realacessoriosloja.com.br ' })).toBe('https://catalogo.realacessoriosloja.com.br');
  });

  it('é obrigatória no build da Cloudflare', () => {
    expect(() => urlDoSite({ CF_PAGES: '1' })).toThrow(/SITE_URL/);
  });

  it('fora da Cloudflare, cai no servidor estático local', () => {
    expect(urlDoSite({})).toBe(URL_LOCAL);
    expect(URL_LOCAL).toBe('http://localhost:4173');
  });

  it('recusa endereço sem protocolo', () => {
    expect(() => urlDoSite({ SITE_URL: 'realacessorios.pages.dev' })).toThrow(/SITE_URL inválida/);
    expect(() => urlDoSite({ SITE_URL: 'localhost:4173' })).toThrow(/SITE_URL inválida/);
  });
});

describe('urlAbsoluta', () => {
  it('junta o caminho ao endereço do site', () => {
    const env = { SITE_URL: 'https://realacessorios.pages.dev' };
    expect(urlAbsoluta('/', env)).toBe('https://realacessorios.pages.dev/');
    expect(urlAbsoluta('/p/coleira', env)).toBe('https://realacessorios.pages.dev/p/coleira');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/indice src/lib/site`
Expected: FAIL (`./indice` e `./url` não existem).

- [ ] **Step 3: Implementar o índice**

`src/lib/conteudo/indice.ts`:
```ts
import { chavesValidas } from '../grade/celulas';
import { faixaReferencias, rotuloValor } from '../grade/resumo';
import { obterCategoria, obterLinha, produtosAtivos } from './consultas';
import type { Conteudo, Cor, Eixo, Produto } from './esquemas';

export type ValorIndice = { id: string; rotulo: string; ref: string | null };
export type EixoIndice = { nome: string; tipo: Eixo['tipo']; valores: ValorIndice[] };

/** Um produto ativo no `/catalogo.json`: busca (fase 2) e reconciliação do pedido (fase 3). */
export type ProdutoIndice = {
  id: string;
  nome: string;
  linha: { id: string; nome: string };
  categoria: { id: string; nome: string };
  ref: string | null;
  faixaRef: string | null;
  foto: { arquivo: string; alt: string };
  ficha: string[];
  principal: EixoIndice | null;
  secundario: EixoIndice | null;
  celulas: string[];
};

/** Metadados de um PDF do catálogo (preenchidos na fase 4). */
export type PdfIndice = { arquivo: string; titulo: string; bytes: number; atualizadoEm: string };

export type CatalogoIndice = { versao: 1; geradoEm: string; produtos: ProdutoIndice[]; pdfs: PdfIndice[] };
export type VersaoPublicada = { commit: string | null; geradoEm: string };

function eixoIndice(eixo: Eixo | null, cores: readonly Cor[]): EixoIndice | null {
  if (!eixo) return null;
  return {
    nome: eixo.nome,
    tipo: eixo.tipo,
    valores: eixo.valores.map((v) => ({ id: v.id, rotulo: rotuloValor(eixo, v, cores), ref: v.ref ?? null })),
  };
}

function produtoIndice(c: Conteudo, p: Produto): ProdutoIndice {
  const capa = p.fotos[0];
  return {
    id: p.id,
    nome: p.nome,
    linha: { id: p.linha, nome: obterLinha(c, p.linha)?.nome ?? p.linha },
    categoria: { id: p.categoria, nome: obterCategoria(c, p.categoria)?.nome ?? p.categoria },
    ref: p.ref,
    faixaRef: faixaReferencias(p),
    foto: { arquivo: capa.arquivo, alt: capa.alt },
    ficha: p.ficha.map((item) => item.valor),
    principal: eixoIndice(p.grade.principal, c.cores),
    secundario: eixoIndice(p.grade.secundario, c.cores),
    celulas: chavesValidas(p.grade),
  };
}

/** `/catalogo.json` (spec §5.4, passo 4). */
export function gerarCatalogo(c: Conteudo, geradoEm: string): CatalogoIndice {
  return { versao: 1, geradoEm, produtos: produtosAtivos(c).map((p) => produtoIndice(c, p)), pdfs: [] };
}

/** `/versao.json`: o painel (fase 5) compara `commit` com o SHA que acabou de publicar. */
export function gerarVersao(env: Record<string, string | undefined>, geradoEm: string): VersaoPublicada {
  return { commit: env.CF_PAGES_COMMIT_SHA?.trim() || null, geradoEm };
}
```

- [ ] **Step 4: Implementar a URL do site**

`src/lib/site/url.ts`:
```ts
export const URL_LOCAL = 'http://localhost:4173';

type Ambiente = Record<string, string | undefined>;

/**
 * Endereço público do site (spec §5.4), sem barra no fim. `SITE_URL` é obrigatória no build da
 * Cloudflare (`CF_PAGES=1`). Fora dela, o padrão é o servidor estático local usado nos testes.
 */
export function urlDoSite(env: Ambiente = process.env): string {
  const valor = env.SITE_URL?.trim();
  if (!valor) {
    if (env.CF_PAGES === '1') {
      throw new Error('Defina a variável de build SITE_URL (ex.: https://realacessorios.pages.dev). Ela é obrigatória no build da Cloudflare.');
    }
    return URL_LOCAL;
  }
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    throw new Error(`SITE_URL inválida: ${valor}. Use o endereço completo, com https://.`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`SITE_URL inválida: ${valor}. Use o endereço completo, com https://.`);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

/** URL absoluta de um caminho do site ("/" vira "https://…/"). */
export function urlAbsoluta(caminho: string, env?: Ambiente): string {
  const base = urlDoSite(env);
  return caminho === '/' ? `${base}/` : `${base}${caminho}`;
}
```

- [ ] **Step 5: Rodar os testes do índice e da URL**

Run: `npm test -- src/lib/conteudo/indice src/lib/site`
Expected: PASS.

- [ ] **Step 6: Escrever o teste da gravação (falhando)**

`scripts/indices/gravar.test.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { gravarIndices } from './gravar';

describe('gravarIndices', () => {
  it('grava catalogo.json e versao.json no diretório de destino, criando-o', () => {
    const destino = path.join(criarDiretorioTemporario('indices-'), 'public');
    const geradoEm = '2026-10-01T12:00:00.000Z';
    const { catalogo, versao } = gravarIndices(destino, conteudoExemplo(), { CF_PAGES_COMMIT_SHA: 'abc123' }, geradoEm);
    expect(catalogo.produtos).toHaveLength(3);
    expect(versao).toEqual({ commit: 'abc123', geradoEm });
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'catalogo.json'), 'utf8'))).toEqual(catalogo);
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'versao.json'), 'utf8'))).toEqual(versao);
  });
});
```

Run: `npm test -- scripts/indices`
Expected: FAIL (`./gravar` não existe).

- [ ] **Step 7: Implementar a gravação e o script**

`scripts/indices/gravar.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { gerarCatalogo, gerarVersao, type CatalogoIndice, type VersaoPublicada } from '../../src/lib/conteudo/indice';

/** Grava os índices públicos do build (spec §5.4, passo 4). */
export function gravarIndices(
  destinoDir: string,
  conteudo: Conteudo,
  env: Record<string, string | undefined>,
  geradoEm: string,
): { catalogo: CatalogoIndice; versao: VersaoPublicada } {
  fs.mkdirSync(destinoDir, { recursive: true });
  const catalogo = gerarCatalogo(conteudo, geradoEm);
  const versao = gerarVersao(env, geradoEm);
  fs.writeFileSync(path.join(destinoDir, 'catalogo.json'), JSON.stringify(catalogo));
  fs.writeFileSync(path.join(destinoDir, 'versao.json'), JSON.stringify(versao));
  return { catalogo, versao };
}
```

`scripts/gerar-indices.ts`:
```ts
import path from 'node:path';
import { obterConteudo } from '../src/lib/conteudo/carregar';
import { urlDoSite } from '../src/lib/site/url';
import { gravarIndices } from './indices/gravar';

// Falha aqui, antes do next build, se o build da Cloudflare estiver sem SITE_URL.
const site = urlDoSite();
if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: usando ${site} (só serve para uso local).`);

const conteudo = obterConteudo(path.resolve('content'));
const { catalogo } = gravarIndices(path.resolve('public'), conteudo, process.env, new Date().toISOString());
console.log(`Índices prontos: catalogo.json com ${catalogo.produtos.length} produtos e versao.json.`);
```

No `package.json`, trocar o script `preparar` e acrescentar `indices`. Na fase 4, os PDFs entram entre as imagens e os índices.
```json
"preparar": "tsx scripts/validar-conteudo.ts && tsx scripts/gerar-imagens.ts && tsx scripts/gerar-indices.ts",
"indices": "tsx scripts/gerar-indices.ts",
```

- [ ] **Step 8: Rodar os testes e o script**

Run: `npm test -- scripts/indices && npm run indices`

Expected:
- o teste passa;
- o script avisa `SITE_URL não definida: usando http://localhost:4173 (só serve para uso local).` e termina com `Índices prontos: catalogo.json com 16 produtos e versao.json.`

Run: `CF_PAGES=1 npm run indices`
Expected: o script falha com `Defina a variável de build SITE_URL (ex.: https://realacessorios.pages.dev). Ela é obrigatória no build da Cloudflare.`

Run: `CF_PAGES=1 SITE_URL=https://realacessorios.pages.dev npm run indices && git status --short`

Expected:
- `Índices prontos: catalogo.json com 16 produtos e versao.json.`;
- o `git status` não lista `public/catalogo.json` nem `public/versao.json` (já estão no `.gitignore`).

- [ ] **Step 9: Checar tipos e commitar**

Run: `npm test && npm run typecheck`
Expected: tudo passando.

```bash
git add src/lib/conteudo/indice.ts src/lib/conteudo/indice.test.ts src/lib/site/ scripts/indices/ scripts/gerar-indices.ts package.json
git commit -m "feat: catalogo.json, versao.json e SITE_URL obrigatória no build da Cloudflare"
```

---

### Task 4: Lógica da busca

**Files:**
- Create: `src/lib/busca/normalizar.ts`
- Test: `src/lib/busca/normalizar.test.ts`
- Create: `src/lib/busca/buscar.ts`
- Test: `src/lib/busca/buscar.test.ts`
- Create: `src/lib/busca/carregar-indice.ts`
- Test: `src/lib/busca/carregar-indice.test.ts`

**Interfaces:**
- Consumes: `ProdutoIndice`, `CatalogoIndice` e `gerarCatalogo` (Tarefa 3, só como tipo no código de produção); `conteudoExemplo` (testes).
- Produces:
  - `normalizar(texto: string): string`, que tira os acentos, passa para minúsculas, junta os espaços e apara as pontas;
  - `type ResultadoBusca = { produto: ProdutoIndice; variacao: { rotulo: string; ref: string } | null; href: string }`;
  - `buscar(produtos: readonly ProdutoIndice[], consulta: string, limite = 12): ResultadoBusca[]`;
  - `carregarIndice(buscarArquivo?: (url: string) => Promise<Response>): Promise<CatalogoIndice>`, que guarda o resultado para as próximas chamadas e, se falhar, deixa a próxima chamada tentar de novo;
  - `limparCacheIndice(): void` (só para testes).

**Regras** (spec §8.6 e Decisão 6):
- A consulta normalizada é dividida em termos por espaço, e **todos** os termos precisam casar.
- Nome, categoria, linha e valores da ficha casam **por trecho**. Referências, a geral e as das variações, casam **pelo começo**.
- Se algum termo for o começo da referência de uma variação, e os outros termos casarem com o produto, o resultado é a **variação**: `variacao = { rotulo: "Nº 05", ref: "1596" }`, com `href = /p/<id>?ref=1596`. Nesse caso, o mesmo produto não aparece de novo como resultado simples.
- Ordem dos resultados: referência exata (peso 0) → começo de referência (1) → todos os termos no nome (2) → demais (3). No empate, vale a ordem do catálogo, e as variações seguem a ordem do eixo.
- O rótulo das variações ("Nº 05") **não** é pesquisável: o spec não o inclui.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/busca/normalizar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { normalizar } from './normalizar';

describe('normalizar', () => {
  it('tira acentos, passa para minúsculas e junta os espaços', () => {
    expect(normalizar('  Bainha para FACÃO  ')).toBe('bainha para facao');
    expect(normalizar('Lilás\tVerde-musgo')).toBe('lilas verde-musgo');
    expect(normalizar('Ç')).toBe('c');
  });
});
```

`src/lib/busca/buscar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { buscar } from './buscar';

/** Exemplo com uma ficha própria no cinto: "Cromo" e "Para bainha". */
function indice() {
  const c = conteudoExemplo();
  c.produtos[0] = {
    ...c.produtos[0],
    ficha: [
      { rotulo: 'Couro', valor: 'Cromo' },
      { rotulo: 'Encaixe', valor: 'Para bainha' },
    ],
  };
  return gerarCatalogo(c, '2026-10-01T12:00:00.000Z').produtos;
}

const hrefs = (consulta: string, limite?: number) => buscar(indice(), consulta, limite).map((r) => r.href);

describe('buscar', () => {
  it('acha pelo nome sem ligar para acentos, maiúsculas e espaços nas pontas', () => {
    expect(hrefs('  CÍNTO ')).toEqual(['/p/cinto-teste']);
  });

  it('acha pela categoria, pela linha e pelos valores da ficha', () => {
    expect(hrefs('facão')).toEqual(['/p/bainha-teste']);
    expect(hrefs('PET')).toEqual(['/p/coleira-teste']);
    expect(hrefs('cromo')).toEqual(['/p/cinto-teste']);
  });

  it('põe quem casa pelo nome antes de quem casa só pela ficha', () => {
    expect(hrefs('bainha')).toEqual(['/p/bainha-teste', '/p/cinto-teste']);
  });

  it('exige todos os termos', () => {
    expect(hrefs('cinto cromo')).toEqual(['/p/cinto-teste']);
    expect(hrefs('cinto pet')).toEqual([]);
  });

  it('referência geral exata leva ao produto', () => {
    expect(buscar(indice(), '1727')).toEqual([expect.objectContaining({ href: '/p/cinto-teste', variacao: null })]);
  });

  it('referência de variação vira resultado da variação, com rótulo e ?ref=', () => {
    expect(buscar(indice(), '1594')).toEqual([
      expect.objectContaining({ href: '/p/coleira-teste?ref=1594', variacao: { rotulo: 'Nº 03', ref: '1594' } }),
    ]);
  });

  it('o começo de uma referência lista as variações na ordem do eixo', () => {
    expect(hrefs('159')).toEqual(['/p/coleira-teste?ref=1593', '/p/coleira-teste?ref=1594', '/p/coleira-teste?ref=1595']);
  });

  it('combina nome e referência de variação', () => {
    expect(hrefs('coleira 1595')).toEqual(['/p/coleira-teste?ref=1595']);
    expect(hrefs('cinto 1595')).toEqual([]);
  });

  it('consulta vazia ou só com espaços não devolve nada', () => {
    expect(hrefs('')).toEqual([]);
    expect(hrefs('   ')).toEqual([]);
  });

  it('respeita o limite de resultados', () => {
    expect(hrefs('159', 2)).toEqual(['/p/coleira-teste?ref=1593', '/p/coleira-teste?ref=1594']);
  });
});
```

`src/lib/busca/carregar-indice.test.ts`:
```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { carregarIndice, limparCacheIndice } from './carregar-indice';

const CATALOGO = { versao: 1, geradoEm: '2026-10-01T12:00:00.000Z', produtos: [], pdfs: [] };
const resposta = (ok: boolean) => ({ ok, status: ok ? 200 : 404, json: async () => CATALOGO }) as Response;

describe('carregarIndice', () => {
  afterEach(() => limparCacheIndice());

  it('baixa /catalogo.json uma vez só', async () => {
    const buscarArquivo = vi.fn(async (_url: string) => resposta(true));
    await carregarIndice(buscarArquivo);
    await expect(carregarIndice(buscarArquivo)).resolves.toEqual(CATALOGO);
    expect(buscarArquivo).toHaveBeenCalledTimes(1);
    expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json');
  });

  it('depois de uma falha, tenta de novo na próxima chamada', async () => {
    const buscarArquivo = vi
      .fn(async (_url: string) => resposta(true))
      .mockResolvedValueOnce(resposta(false))
      .mockResolvedValueOnce(resposta(true));
    await expect(carregarIndice(buscarArquivo)).rejects.toThrow('HTTP 404');
    await expect(carregarIndice(buscarArquivo)).resolves.toEqual(CATALOGO);
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/busca`
Expected: FAIL (`./normalizar`, `./buscar` e `./carregar-indice` não existem).

- [ ] **Step 3: Implementar**

`src/lib/busca/normalizar.ts`:
```ts
/** Texto comparável na busca: sem acentos, em minúsculas e com os espaços juntados. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
```

`src/lib/busca/buscar.ts`:
```ts
import type { ProdutoIndice } from '../conteudo/indice';
import { normalizar } from './normalizar';

export type ResultadoBusca = {
  produto: ProdutoIndice;
  variacao: { rotulo: string; ref: string } | null;
  href: string;
};

type Achado = ResultadoBusca & { peso: number; ordem: number };

const LIMITE_PADRAO = 12;

/**
 * Busca no índice público (spec §8.6). Nome, categoria, linha e valores da ficha casam por trecho;
 * referências casam pelo começo. Uma referência de variação vira resultado da própria variação.
 */
export function buscar(produtos: readonly ProdutoIndice[], consulta: string, limite = LIMITE_PADRAO): ResultadoBusca[] {
  const termos = normalizar(consulta).split(' ').filter(Boolean);
  if (termos.length === 0) return [];
  const achados: Achado[] = [];

  produtos.forEach((produto, ordem) => {
    const texto = normalizar([produto.nome, produto.categoria.nome, produto.linha.nome, ...produto.ficha].join(' '));
    const refGeral = produto.ref ? normalizar(produto.ref) : null;
    const casaNoProduto = (t: string) => texto.includes(t) || (refGeral?.startsWith(t) ?? false);

    const variacoes = (produto.principal?.valores ?? []).flatMap((v) =>
      v.ref ? [{ rotulo: v.rotulo, ref: v.ref, normalizada: normalizar(v.ref) }] : [],
    );
    const porVariacao = variacoes.filter(
      (v) => termos.some((t) => v.normalizada.startsWith(t)) && termos.every((t) => v.normalizada.startsWith(t) || casaNoProduto(t)),
    );
    if (porVariacao.length > 0) {
      for (const v of porVariacao) {
        achados.push({
          produto,
          variacao: { rotulo: v.rotulo, ref: v.ref },
          href: `/p/${produto.id}?ref=${encodeURIComponent(v.ref)}`,
          peso: termos.includes(v.normalizada) ? 0 : 1,
          ordem,
        });
      }
      return;
    }

    if (!termos.every(casaNoProduto)) return;
    const nome = normalizar(produto.nome);
    let peso = 3;
    if (refGeral !== null && termos.includes(refGeral)) peso = 0;
    else if (refGeral !== null && termos.some((t) => refGeral.startsWith(t))) peso = 1;
    else if (termos.every((t) => nome.includes(t))) peso = 2;
    achados.push({ produto, variacao: null, href: `/p/${produto.id}`, peso, ordem });
  });

  return achados
    .sort((a, b) => a.peso - b.peso || a.ordem - b.ordem)
    .slice(0, limite)
    .map(({ produto, variacao, href }) => ({ produto, variacao, href }));
}
```

`src/lib/busca/carregar-indice.ts`:
```ts
import type { CatalogoIndice } from '../conteudo/indice';

type BuscarArquivo = (url: string) => Promise<Response>;

let promessa: Promise<CatalogoIndice> | null = null;

/** Baixa o `/catalogo.json` uma vez por página. Se falhar, a próxima chamada tenta de novo. */
export function carregarIndice(buscarArquivo: BuscarArquivo = (url) => fetch(url)): Promise<CatalogoIndice> {
  promessa ??= buscarArquivo('/catalogo.json')
    .then(async (resposta) => {
      if (!resposta.ok) throw new Error(`Não foi possível baixar o catálogo (HTTP ${resposta.status}).`);
      return (await resposta.json()) as CatalogoIndice;
    })
    .catch((erro: unknown) => {
      promessa = null;
      throw erro;
    });
  return promessa;
}

/** Só para testes: esquece o catálogo baixado. */
export function limparCacheIndice(): void {
  promessa = null;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test -- src/lib/busca && npm run typecheck`
Expected: PASS, sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/busca/
git commit -m "feat: busca por nome, ficha e referência sobre o catalogo.json"
```

---

### Task 5: Anatomia compartilhada e galeria do produto

**Files:**
- Create: `src/lib/imagens/enquadramento.ts`
- Test: `src/lib/imagens/enquadramento.test.ts`
- Create: `src/componentes/vitrine/anatomia.tsx`
- Test: `src/componentes/vitrine/anatomia.test.tsx`
- Modify: `src/componentes/inicio/Destaque.tsx`, `src/componentes/inicio/Destaque.test.tsx`
- Create: `src/componentes/produto/Galeria.tsx`
- Test: `src/componentes/produto/Galeria.test.tsx`

**Interfaces:**
- Consumes: `urlWebp` e `srcSetWebp` (`src/lib/imagens/variantes.ts`); os tipos `Foto` e `Ponto` (`src/lib/conteudo/esquemas.ts`); `EtiquetaRef`.
- Produces:
  - `type Caixa = { esquerda: number; topo: number; largura: number; altura: number }` (em % do quadro, com 3 casas);
  - `caixaNoQuadrado(dims: { largura: number; altura: number }): Caixa`;
  - `letraPonto(i: number): string`, que **sai de `Destaque.tsx`** e passa para `anatomia.tsx`;
  - `Marcador({ indice, tamanho?: 'grande' | 'pequeno', ativo?: boolean })`;
  - `LegendaPontos({ pontos: Ponto[]; ativo?: number | null })`;
  - componente cliente `Galeria({ fotos: Foto[]; dimensoes: { largura: number; altura: number }[] })`, com `dimensoes[i]` correspondendo a `fotos[i]`.

**Regras** (spec §7.3, §8.4 e Decisão 1):
- O quadro é 1:1 (`aspect-square`, fundo `fundo-foto`), e a foto fica inteira dentro dele, numa caixa posicionada por `caixaNoQuadrado`. Os pontos são posicionados em % **dessa caixa**, como no `Destaque`.
- Os pontos da galeria são botões de 44 × 44 px com o círculo de 28 px dentro. Tocar num ponto destaca o item da legenda; tocar de novo desfaz.
- Miniaturas só aparecem com 2 ou mais fotos. Trocar de foto zera o ponto ativo.
- As chaves dos pontos e da legenda passam a ser **o índice**. Antes eram `x-y`, que se repetia quando dois pontos tinham as mesmas coordenadas.

- [ ] **Step 1: Escrever os testes do enquadramento e da anatomia (falhando)**

`src/lib/imagens/enquadramento.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { caixaNoQuadrado } from './enquadramento';

describe('caixaNoQuadrado', () => {
  it('foto quadrada ocupa o quadro todo', () => {
    expect(caixaNoQuadrado({ largura: 1000, altura: 1000 })).toEqual({ esquerda: 0, topo: 0, largura: 100, altura: 100 });
  });

  it('foto deitada ocupa a largura e fica centralizada na vertical', () => {
    expect(caixaNoQuadrado({ largura: 1500, altura: 1000 })).toEqual({ esquerda: 0, topo: 16.667, largura: 100, altura: 66.667 });
  });

  it('foto em pé ocupa a altura e fica centralizada na horizontal', () => {
    expect(caixaNoQuadrado({ largura: 800, altura: 1200 })).toEqual({ esquerda: 16.667, topo: 0, largura: 66.667, altura: 100 });
  });

  it('dimensões inválidas ocupam o quadro todo', () => {
    expect(caixaNoQuadrado({ largura: 0, altura: 0 })).toEqual({ esquerda: 0, topo: 0, largura: 100, altura: 100 });
  });
});
```

`src/componentes/vitrine/anatomia.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LegendaPontos, letraPonto } from './anatomia';

const pontos = [
  { x: 10, y: 20, texto: 'Fivela de metal' },
  { x: 10, y: 20, texto: 'Mesmo lugar, outro detalhe' },
];

describe('letraPonto', () => {
  it('converte índice em letra', () => {
    expect([0, 1, 2].map(letraPonto)).toEqual(['A', 'B', 'C']);
  });
});

describe('LegendaPontos', () => {
  it('lista os pontos com a letra, sem chave repetida quando dois têm as mesmas coordenadas', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<LegendaPontos pontos={pontos} />);
    const itens = screen.getAllByRole('listitem');
    expect(itens.map((li) => li.textContent)).toEqual(['AFivela de metal', 'BMesmo lugar, outro detalhe']);
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });

  it('marca o item ativo', () => {
    render(<LegendaPontos pontos={pontos} ativo={1} />);
    const itens = screen.getAllByRole('listitem');
    expect(itens[1]).toHaveAttribute('aria-current', 'true');
    expect(itens[0]).not.toHaveAttribute('aria-current');
  });
});
```

Em `src/componentes/inicio/Destaque.test.tsx`:
- trocar os imports do topo por
  ```tsx
  import { render, screen } from '@testing-library/react';
  import { describe, expect, it, vi } from 'vitest';
  import { conteudoExemplo } from '@/lib/conteudo/exemplo';
  import { Destaque } from './Destaque';
  ```
- apagar o bloco `describe('letraPonto', …)`, que foi para `anatomia.test.tsx`;
- acrescentar dentro do `describe('Destaque')`:
  ```tsx
    it('não repete chaves quando dois pontos têm as mesmas coordenadas', () => {
      const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
      const foto = { ...cinto.fotos[0], pontos: [{ x: 50, y: 50, texto: 'Um' }, { x: 50, y: 50, texto: 'Outro' }] };
      render(<Destaque produto={{ ...cinto, fotos: [foto] }} dimensoes={{ largura: 1000, altura: 1000 }} rotuloRef={null} />);
      expect(screen.getByTestId('ponto-1')).toHaveTextContent('B');
      expect(erro).not.toHaveBeenCalled();
      erro.mockRestore();
    });
  ```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/imagens/enquadramento src/componentes/vitrine/anatomia src/componentes/inicio/Destaque`

Expected:
- FAIL (`./enquadramento` e `./anatomia` não existem);
- no `Destaque`, o novo teste falha porque o React avisa no `console.error` sobre a chave repetida (`50-50`).

- [ ] **Step 3: Implementar o enquadramento e a anatomia**

`src/lib/imagens/enquadramento.ts`:
```ts
/** Posição da foto dentro do quadro 1:1 da página de produto, em % do quadro. */
export type Caixa = { esquerda: number; topo: number; largura: number; altura: number };

const arredondar = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A foto aparece inteira no quadro quadrado (decisão da fase 2). Os pontos de anatomia, gravados
 * em % da foto, caem sempre no lugar certo. A sobra fica na cor do fundo das fotos.
 */
export function caixaNoQuadrado({ largura, altura }: { largura: number; altura: number }): Caixa {
  if (largura <= 0 || altura <= 0) return { esquerda: 0, topo: 0, largura: 100, altura: 100 };
  if (largura >= altura) {
    const h = (altura / largura) * 100;
    return { esquerda: 0, topo: arredondar((100 - h) / 2), largura: 100, altura: arredondar(h) };
  }
  const l = (largura / altura) * 100;
  return { esquerda: arredondar((100 - l) / 2), topo: 0, largura: arredondar(l), altura: 100 };
}
```

`src/componentes/vitrine/anatomia.tsx`:
```tsx
import type { Ponto } from '@/lib/conteudo/esquemas';

export function letraPonto(i: number): string {
  return String.fromCharCode(65 + i);
}

type PropsMarcador = { indice: number; tamanho?: 'grande' | 'pequeno'; ativo?: boolean };

/** Círculo caramelo com a letra do ponto (spec §7.3). O grande pulsa uma vez ao aparecer. */
export function Marcador({ indice, tamanho = 'grande', ativo = false }: PropsMarcador) {
  const medida = tamanho === 'grande' ? 'size-7 text-xs animate-pulso' : 'size-5 text-[10px]';
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-caramelo-acao font-mono font-bold text-white ${medida} ${
        ativo ? 'ring-4 ring-caramelo/40' : ''
      }`}
    >
      {letraPonto(indice)}
    </span>
  );
}

/** Legenda dos pontos de anatomia, em mono (spec §7.3). `ativo` destaca o item tocado na foto. */
export function LegendaPontos({ pontos, ativo = null }: { pontos: Ponto[]; ativo?: number | null }) {
  return (
    <ol className="grid gap-1.5 font-mono text-xs uppercase">
      {pontos.map((ponto, i) => (
        <li
          key={i}
          aria-current={ativo === i ? 'true' : undefined}
          className={`flex items-center gap-2 px-1 py-0.5 ${ativo === i ? 'bg-caramelo-claro' : ''}`}
        >
          <Marcador indice={i} tamanho="pequeno" />
          {ponto.texto}
        </li>
      ))}
    </ol>
  );
}
```

`src/componentes/inicio/Destaque.tsx` (arquivo inteiro: mesmo visual, agora com `Marcador` e `LegendaPontos`):
```tsx
import Link from 'next/link';
import { LegendaPontos, Marcador } from '@/componentes/vitrine/anatomia';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Produto } from '@/lib/conteudo/esquemas';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Props = { produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null };

/** Foto do produto em destaque com réguas decorativas e pontos de anatomia (spec §7.3 e §8.2). */
export function Destaque({ produto, dimensoes, rotuloRef }: Props) {
  const foto = produto.fotos[0];
  return (
    <figure className="relative pl-5 pt-5">
      <div aria-hidden="true" className="regua-horizontal absolute left-5 right-0 top-0 h-3" />
      <div aria-hidden="true" className="regua-vertical absolute bottom-0 left-0 top-5 w-3" />
      <Link href={`/p/${produto.id}`} aria-label={`Ver ${produto.nome}`} className="relative block bg-fundo-foto">
        <img
          src={urlWebp(foto.arquivo, 1200)}
          srcSet={srcSetWebp(foto.arquivo)}
          sizes="(min-width: 1024px) 50vw, 100vw"
          width={dimensoes.largura}
          height={dimensoes.altura}
          alt={foto.alt}
          fetchPriority="high"
          className="block h-auto w-full mix-blend-multiply"
        />
        {foto.pontos.map((ponto, i) => (
          <span
            key={i}
            data-testid={`ponto-${i}`}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
          >
            <Marcador indice={i} />
          </span>
        ))}
        {rotuloRef && (
          <span className="absolute right-3 top-3">
            <EtiquetaRef>{rotuloRef}</EtiquetaRef>
          </span>
        )}
      </Link>
      {foto.pontos.length > 0 && (
        <figcaption className="mt-3 border-t-2 border-marinho bg-cartao p-3">
          <LegendaPontos pontos={foto.pontos} />
        </figcaption>
      )}
    </figure>
  );
}
```

- [ ] **Step 4: Rodar os testes do enquadramento, da anatomia e do destaque**

Run: `npm test -- src/lib/imagens/enquadramento src/componentes/vitrine/anatomia src/componentes/inicio/Destaque`
Expected: PASS. Os testes antigos do `Destaque` continuam passando: o ponto A em 50% × 50% e a legenda "Porta-pregos".

- [ ] **Step 5: Escrever os testes da galeria (falhando)**

`src/componentes/produto/Galeria.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Foto } from '@/lib/conteudo/esquemas';
import { Galeria } from './Galeria';

const comPontos: Foto = {
  arquivo: 'cinto-11111111.jpg',
  alt: 'Cinto vestido',
  pontos: [
    { x: 72, y: 54, texto: 'Porta-pregos' },
    { x: 42, y: 51, texto: '3 compartimentos' },
  ],
};
const semPontos: Foto = { arquivo: 'cinto-22222222.jpg', alt: 'Cinto de costas', pontos: [] };
const QUADRADA = { largura: 1000, altura: 1000 };

const itensDaLegenda = () => screen.queryAllByRole('listitem').filter((li) => li.closest('ol'));

describe('Galeria', () => {
  it('foto quadrada ocupa o quadro; os pontos são botões na posição da foto, com legenda', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[QUADRADA]} />);
    expect(screen.getByAltText('Cinto vestido')).toHaveAttribute('src', '/img/cinto-11111111-1200.webp');
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '0%', top: '0%', width: '100%', height: '100%' });
    expect(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' })).toHaveStyle({ left: '72%', top: '54%' });
    expect(itensDaLegenda().map((li) => li.textContent)).toEqual(['APorta-pregos', 'B3 compartimentos']);
    expect(screen.queryByRole('list', { name: 'Fotos do produto' })).toBeNull();
  });

  it('tocar num ponto destaca o item da legenda; tocar de novo desfaz', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[QUADRADA]} />);
    const ponto = screen.getByRole('button', { name: 'Ponto B: 3 compartimentos' });
    fireEvent.click(ponto);
    expect(ponto).toHaveAttribute('aria-pressed', 'true');
    expect(itensDaLegenda()[1]).toHaveAttribute('aria-current', 'true');
    fireEvent.click(ponto);
    expect(ponto).toHaveAttribute('aria-pressed', 'false');
    expect(itensDaLegenda()[1]).not.toHaveAttribute('aria-current');
  });

  it('foto deitada aparece inteira, centralizada na vertical', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[{ largura: 1500, altura: 1000 }]} />);
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '0%', top: '16.667%', width: '100%', height: '66.667%' });
  });

  it('miniaturas trocam a foto, zeram o ponto ativo e escondem a legenda da foto sem pontos', () => {
    render(<Galeria fotos={[comPontos, semPontos]} dimensoes={[QUADRADA, { largura: 800, altura: 1200 }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' }));
    expect(screen.getByRole('list', { name: 'Fotos do produto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Foto 1 de 2' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 2' }));
    expect(screen.getByAltText('Cinto de costas')).toBeInTheDocument();
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '16.667%', top: '0%', width: '66.667%', height: '100%' });
    expect(screen.queryByRole('button', { name: /^Ponto/ })).toBeNull();
    expect(itensDaLegenda()).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Foto 1 de 2' }));
    expect(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' })).toHaveAttribute('aria-pressed', 'false');
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test -- src/componentes/produto/Galeria`
Expected: FAIL (`./Galeria` não existe).

- [ ] **Step 7: Implementar a galeria**

`src/componentes/produto/Galeria.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto } from '@/lib/conteudo/esquemas';
import { caixaNoQuadrado } from '@/lib/imagens/enquadramento';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Dimensoes = { largura: number; altura: number };
type Props = { fotos: Foto[]; dimensoes: Dimensoes[] };

const PADRAO: Dimensoes = { largura: 1000, altura: 1000 };

/** Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. */
export function Galeria({ fotos, dimensoes }: Props) {
  const [atual, setAtual] = useState(0);
  const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
  const foto = fotos[atual];
  const dims = dimensoes[atual] ?? PADRAO;
  const caixa = caixaNoQuadrado(dims);

  function trocarFoto(i: number) {
    setAtual(i);
    setPontoAtivo(null);
  }

  return (
    <div className="min-w-0">
      <div className="relative aspect-square overflow-hidden bg-fundo-foto">
        <div
          data-testid="caixa-foto"
          className="absolute"
          style={{ left: `${caixa.esquerda}%`, top: `${caixa.topo}%`, width: `${caixa.largura}%`, height: `${caixa.altura}%` }}
        >
          <img
            key={foto.arquivo}
            src={urlWebp(foto.arquivo, 1200)}
            srcSet={srcSetWebp(foto.arquivo)}
            sizes="(min-width: 1024px) 50vw, 100vw"
            width={dims.largura}
            height={dims.altura}
            alt={foto.alt}
            fetchPriority={atual === 0 ? 'high' : 'auto'}
            className="absolute inset-0 h-full w-full object-contain mix-blend-multiply"
          />
          {foto.pontos.map((ponto, i) => (
            <button
              key={`${atual}-${i}`}
              type="button"
              aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto}`}
              aria-pressed={pontoAtivo === i}
              onClick={() => setPontoAtivo(pontoAtivo === i ? null : i)}
              className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
            >
              <Marcador indice={i} ativo={pontoAtivo === i} />
            </button>
          ))}
        </div>
      </div>
      {foto.pontos.length > 0 && (
        <div className="mt-3 border-t-2 border-marinho bg-cartao p-3">
          <LegendaPontos pontos={foto.pontos} ativo={pontoAtivo} />
        </div>
      )}
      {fotos.length > 1 && (
        <ul aria-label="Fotos do produto" className="mt-3 flex flex-wrap gap-2">
          {fotos.map((f, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`Foto ${i + 1} de ${fotos.length}`}
                aria-pressed={i === atual}
                onClick={() => trocarFoto(i)}
                className={`block size-16 border-2 bg-fundo-foto ${i === atual ? 'border-marinho' : 'border-transparent hover:border-borda'}`}
              >
                <img
                  src={urlWebp(f.arquivo, 400)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover mix-blend-multiply"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

As miniaturas usam `<img>` direto, não o componente `Foto`. O `Foto` envolve a imagem num `<div>`, e `<div>` não é conteúdo válido dentro de `<button>`.

- [ ] **Step 8: Rodar os testes e a checagem de tipos**

Run: `npm test -- src/componentes/produto/Galeria && npm test && npm run typecheck`
Expected: tudo passando, sem erros de tipo.

- [ ] **Step 9: Commit**

```bash
git add src/lib/imagens/enquadramento.ts src/lib/imagens/enquadramento.test.ts src/componentes/vitrine/anatomia.tsx src/componentes/vitrine/anatomia.test.tsx src/componentes/inicio/Destaque.tsx src/componentes/inicio/Destaque.test.tsx src/componentes/produto/
git commit -m "feat: galeria do produto com pontos de anatomia e foto inteira no quadro 1:1"
```

---

### Task 6: Informações do produto (trilha, ficha, medidas com ?ref=, grade reservada e mesma categoria)

**Files:**
- Create: `src/lib/texto/paragrafos.ts`
- Test: `src/lib/texto/paragrafos.test.ts`
- Create: `src/componentes/produto/Trilha.tsx`
- Test: `src/componentes/produto/Trilha.test.tsx`
- Create: `src/componentes/produto/FichaTecnica.tsx`
- Test: `src/componentes/produto/FichaTecnica.test.tsx`
- Create: `src/componentes/produto/TabelaMedidas.tsx`, `src/componentes/produto/TabelaMedidasComRef.tsx`
- Test: `src/componentes/produto/TabelaMedidas.test.tsx`
- Create: `src/componentes/produto/SecaoGrade.tsx`
- Test: `src/componentes/produto/SecaoGrade.test.tsx`
- Create: `src/componentes/produto/MesmaCategoria.tsx`
- Test: `src/componentes/produto/MesmaCategoria.test.tsx`

**Interfaces:**
- Consumes:
  - `Medidas`, `LinhaMedida` e `medidasDaGrade` (Tarefa 2);
  - `resumoGrade` (`src/lib/grade/resumo.ts`);
  - `AmostrasCor`, `CartaoProduto`, `CLASSE_GRADE_CARTOES` e `CLASSE_CELULA_CARTAO` (fase 1).
- Produces:
  - `paragrafos(texto: string): string[]`;
  - `Trilha({ linha: { id; nome }; categoria: { id; nome }; nome: string })`;
  - `FichaTecnica({ itens: ItemFicha[] })`, que não renderiza nada sem itens;
  - `TabelaMedidas({ medidas: Medidas; refDestacada: string | null })`, sem hooks: serve no servidor (fallback) e no cliente;
  - componente cliente `TabelaMedidasComRef({ medidas: Medidas })`, que lê `?ref=` com `useSearchParams` e **precisa ficar dentro de `<Suspense>`**;
  - `SecaoGrade({ produto: Produto; cores: Cor[]; whatsapp: string })`, com `id="grade"`;
  - `MesmaCategoria({ produtos: Produto[]; categoriaNome: string; cores: Cor[] })`, que não renderiza nada com lista vazia.

**Regras:**
- **Trilha** (spec §8.4): linha / categoria / nome.
  - A categoria leva a `/linha/<linha>?categoria=<categoria>`, que o filtro da fase 1 já entende.
  - O nome é a página atual (`aria-current="page"`).
  - Os links têm 44 px de altura.
- **Descrição:** parágrafos separados por linha em branco. As quebras simples dentro do parágrafo são mantidas (`whitespace-pre-line`), porque as descrições importadas têm listas linha a linha.
- **Ficha técnica:** tabela mono, com `<th scope="row">` no rótulo.
- **Tabela de medidas:** Decisões 4 e 5. A linha destacada leva `aria-current="true"` e rola até o centro da tela.
- **`#grade`:** Decisão 2. Tem `scroll-mt-20` para não ficar escondida atrás do cabeçalho fixo.
- **Mesma categoria:** até 4 cartões, com o nome em `<h3>` abaixo do `<h2>` da seção.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/texto/paragrafos.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { paragrafos } from './paragrafos';

describe('paragrafos', () => {
  it('separa por linha em branco e mantém as quebras simples dentro do parágrafo', () => {
    expect(paragrafos('Primeiro.\n\nLista:\nitem 1;\nitem 2\n\n\n  Último.  ')).toEqual([
      'Primeiro.',
      'Lista:\nitem 1;\nitem 2',
      'Último.',
    ]);
  });

  it('texto vazio não gera parágrafo', () => {
    expect(paragrafos('  \n\n ')).toEqual([]);
  });
});
```

`src/componentes/produto/Trilha.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Trilha } from './Trilha';

describe('Trilha', () => {
  it('liga a linha e a categoria e marca o produto como página atual', () => {
    render(<Trilha linha={{ id: 'pet', nome: 'Linha Pet' }} categoria={{ id: 'coleiras', nome: 'Coleiras' }} nome="Coleira Teste" />);
    const nav = screen.getByRole('navigation', { name: 'Trilha' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
    expect(within(nav).getByRole('link', { name: 'Linha Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(within(nav).getByRole('link', { name: 'Coleiras' })).toHaveAttribute('href', '/linha/pet?categoria=coleiras');
    expect(within(nav).getByText('Coleira Teste')).toHaveAttribute('aria-current', 'page');
  });
});
```

`src/componentes/produto/FichaTecnica.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FichaTecnica } from './FichaTecnica';

describe('FichaTecnica', () => {
  it('mostra a ficha como tabela de rótulo e valor', () => {
    render(
      <FichaTecnica
        itens={[
          { rotulo: 'Couro', valor: 'Cromo' },
          { rotulo: 'Porta-pregos', valor: 'Suporta mais de 1 kg' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Ficha técnica' })).toBeInTheDocument();
    const linhas = within(screen.getByRole('table', { name: 'Ficha técnica' })).getAllByRole('row');
    expect(linhas).toHaveLength(2);
    expect(within(linhas[1]).getByRole('rowheader')).toHaveTextContent('Porta-pregos');
    expect(within(linhas[1]).getByRole('cell')).toHaveTextContent('Suporta mais de 1 kg');
  });

  it('não renderiza nada sem itens', () => {
    const { container } = render(<FichaTecnica itens={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
```

`src/componentes/produto/TabelaMedidas.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor } from '@/lib/conteudo/exemplo';
import { medidasDaGrade, type Medidas } from '@/lib/grade/medidas';
import { TabelaMedidas } from './TabelaMedidas';
import { TabelaMedidasComRef } from './TabelaMedidasComRef';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

const medidas = medidasDaGrade(gradeTamanhoCor(), conteudoExemplo().cores)!;
const linhasDoCorpo = () => within(screen.getByRole('table', { name: 'Medidas' })).getAllByRole('row').slice(1);

describe('TabelaMedidas', () => {
  it('tem as colunas Tamanho · Ref. · Medida, na ordem do PDF', () => {
    render(<TabelaMedidas medidas={medidas} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Ref.', 'Medida']);
    const [primeira] = linhasDoCorpo();
    expect(within(primeira).getByRole('rowheader')).toHaveTextContent('Nº 02');
    expect(within(primeira).getAllByRole('cell').map((td) => td.textContent)).toEqual(['1593', '1,5 × 33 cm']);
  });

  it('esconde a coluna sem dados e usa "—" no valor que falta', () => {
    const semRef: Medidas = {
      nomeEixo: 'Tamanho',
      temRef: false,
      temMedida: true,
      linhas: [
        { id: 'n-08', rotulo: 'Nº 08', ref: null, medida: '51 cm' },
        { id: 'n-09', rotulo: 'Nº 09', ref: null, medida: null },
      ],
    };
    render(<TabelaMedidas medidas={semRef} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida']);
    expect(within(linhasDoCorpo()[1]).getByRole('cell')).toHaveTextContent('—');
  });

  it('destaca só a linha da referência pedida', () => {
    render(<TabelaMedidas medidas={medidas} refDestacada="1594" />);
    const linhas = linhasDoCorpo();
    expect(linhas[1]).toHaveAttribute('aria-current', 'true');
    expect(linhas.filter((tr) => tr.hasAttribute('aria-current'))).toHaveLength(1);
  });
});

describe('TabelaMedidasComRef', () => {
  const rolar = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = rolar;
  });
  afterEach(() => {
    rolar.mockReset();
    window.history.replaceState(null, '', '/');
  });

  it('lê ?ref= da URL, destaca a linha e rola até ela', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=1595');
    render(<TabelaMedidasComRef medidas={medidas} />);
    expect(linhasDoCorpo()[2]).toHaveAttribute('aria-current', 'true');
    expect(rolar).toHaveBeenCalledWith({ block: 'center' });
  });

  it('ignora referência que não está na tabela, mesmo com caracteres estranhos', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=%22%5D%3Cb%3E');
    render(<TabelaMedidasComRef medidas={medidas} />);
    expect(linhasDoCorpo().some((tr) => tr.hasAttribute('aria-current'))).toBe(false);
    expect(rolar).not.toHaveBeenCalled();
  });
});
```

`src/componentes/produto/SecaoGrade.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { SecaoGrade } from './SecaoGrade';

const { cores, produtos } = conteudoExemplo();

describe('SecaoGrade', () => {
  it('é a âncora #grade e mostra as variações e o WhatsApp da loja', () => {
    const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
    render(<SecaoGrade produto={coleira} cores={cores} whatsapp="554935552636" />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByText('Tamanho')).toBeInTheDocument();
    expect(within(secao).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
    expect(within(secao).getByRole('list', { name: 'Cores: Preto, Azul' })).toBeInTheDocument();
    expect(within(secao).getByText('Preto · Azul')).toBeInTheDocument();
    expect(within(secao).getByRole('link', { name: 'Falar no WhatsApp →' })).toHaveAttribute('href', 'https://wa.me/554935552636');
  });

  it('produto sem grade continua com a âncora e diz que não há variações', () => {
    const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
    render(<SecaoGrade produto={cinto} cores={cores} whatsapp="554935552636" />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByText('Sem variações de tamanho ou cor.')).toBeInTheDocument();
  });
});
```

`src/componentes/produto/MesmaCategoria.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { MesmaCategoria } from './MesmaCategoria';

const { cores, produtos } = conteudoExemplo();

describe('MesmaCategoria', () => {
  it('mostra os cartões com o nome em h3, abaixo do título da seção', () => {
    render(<MesmaCategoria produtos={produtos.slice(0, 2)} categoriaNome="Cintos para Carpinteiro" cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Mesma categoria' });
    expect(within(secao).getByRole('heading', { level: 2, name: 'Mesma categoria' })).toBeInTheDocument();
    expect(within(secao).getAllByRole('article')).toHaveLength(2);
    expect(within(secao).getByRole('heading', { level: 3, name: 'Cinto Teste' })).toBeInTheDocument();
  });

  it('some quando não há outros produtos na categoria', () => {
    const { container } = render(<MesmaCategoria produtos={[]} categoriaNome="Bainhas" cores={cores} />);
    expect(container).toBeEmptyDOMElement();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/texto/paragrafos src/componentes/produto`
Expected: FAIL nos arquivos novos (os módulos não existem). Os testes da `Galeria` (Tarefa 5) continuam passando.

- [ ] **Step 3: Implementar os parágrafos, a trilha e a ficha**

`src/lib/texto/paragrafos.ts`:
```ts
/** Parágrafos da descrição (spec §6.2): separados por linha em branco; as quebras simples ficam. */
export function paragrafos(texto: string): string[] {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
```

`src/componentes/produto/Trilha.tsx`:
```tsx
import Link from 'next/link';

type Props = { linha: { id: string; nome: string }; categoria: { id: string; nome: string }; nome: string };

const CLASSE_LINK = 'inline-flex min-h-11 items-center text-marinho hover:underline';

/** Trilha da página de produto (spec §8.4): linha / categoria / nome. */
export function Trilha({ linha, categoria, nome }: Props) {
  return (
    <nav aria-label="Trilha" className="font-mono text-[11px] uppercase">
      <ol className="flex flex-wrap items-center gap-x-2 text-cinza">
        <li>
          <Link href={`/linha/${linha.id}`} className={CLASSE_LINK}>
            {linha.nome}
          </Link>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true">/</span>
          <Link href={`/linha/${linha.id}?categoria=${categoria.id}`} className={CLASSE_LINK}>
            {categoria.nome}
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="py-3 text-tinta [overflow-wrap:anywhere]">
            {nome}
          </span>
        </li>
      </ol>
    </nav>
  );
}
```

`src/componentes/produto/FichaTecnica.tsx`:
```tsx
import type { ItemFicha } from '@/lib/conteudo/esquemas';

/** Ficha técnica em tabela mono (spec §8.4). */
export function FichaTecnica({ itens }: { itens: ItemFicha[] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="ficha-titulo" className="border-t-2 border-marinho pt-3">
      <h2 id="ficha-titulo" className="texto-secao text-xl text-marinho">
        Ficha técnica
      </h2>
      <table aria-labelledby="ficha-titulo" className="mt-3 w-full border-collapse font-mono text-xs">
        <tbody>
          {itens.map((item, i) => (
            <tr key={i} className="border-b border-borda">
              <th scope="row" className="w-2/5 py-2 pr-3 text-left align-top font-normal uppercase text-cinza">
                {item.rotulo}
              </th>
              <td className="py-2 align-top [overflow-wrap:anywhere]">{item.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
```

- [ ] **Step 4: Implementar a tabela de medidas e o destaque do `?ref=`**

`src/componentes/produto/TabelaMedidas.tsx`:
```tsx
import type { Medidas } from '@/lib/grade/medidas';

type Props = { medidas: Medidas; refDestacada: string | null };

const CELULA = 'py-2 pr-3 text-left';

/** Tabela de medidas (spec §8.4): colunas Valor · Ref. · Medida, a mesma ordem do PDF. */
export function TabelaMedidas({ medidas, refDestacada }: Props) {
  return (
    <section aria-labelledby="medidas-titulo" className="border-t-2 border-marinho pt-3">
      <h2 id="medidas-titulo" className="texto-secao text-xl text-marinho">
        Medidas
      </h2>
      <table aria-labelledby="medidas-titulo" className="mt-3 w-full border-collapse font-mono text-xs">
        <thead>
          <tr className="border-b-2 border-marinho uppercase text-cinza">
            <th scope="col" className={`${CELULA} font-normal`}>
              {medidas.nomeEixo}
            </th>
            {medidas.temRef && (
              <th scope="col" className={`${CELULA} font-normal`}>
                Ref.
              </th>
            )}
            {medidas.temMedida && (
              <th scope="col" className={`${CELULA} font-normal`}>
                Medida
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {medidas.linhas.map((linha) => {
            const destacada = refDestacada !== null && linha.ref === refDestacada;
            return (
              <tr
                key={linha.id}
                aria-current={destacada ? 'true' : undefined}
                className={`border-b border-borda ${destacada ? 'bg-caramelo-claro font-semibold' : ''}`}
              >
                <th scope="row" className={`${CELULA} font-semibold text-marinho`}>
                  {linha.rotulo}
                </th>
                {medidas.temRef && <td className={CELULA}>{linha.ref ?? '—'}</td>}
                {medidas.temMedida && <td className={CELULA}>{linha.medida ?? '—'}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
```

`src/componentes/produto/TabelaMedidasComRef.tsx`:
```tsx
'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { Medidas } from '@/lib/grade/medidas';
import { TabelaMedidas } from './TabelaMedidas';

/**
 * Lê `?ref=` (vindo da busca) e destaca a linha da tabela (spec §8.4). Fica dentro de um <Suspense>
 * cujo fallback é a própria TabelaMedidas sem destaque: assim a tabela continua no HTML estático.
 */
export function TabelaMedidasComRef({ medidas }: { medidas: Medidas }) {
  const ref = useSearchParams().get('ref');
  const destacada = ref !== null && medidas.linhas.some((l) => l.ref === ref) ? ref : null;
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (destacada) caixa.current?.querySelector('tr[aria-current="true"]')?.scrollIntoView({ block: 'center' });
  }, [destacada]);

  return (
    <div ref={caixa}>
      <TabelaMedidas medidas={medidas} refDestacada={destacada} />
    </div>
  );
}
```

- [ ] **Step 5: Implementar a grade reservada e a mesma categoria**

`src/componentes/produto/SecaoGrade.tsx`:
```tsx
import { AmostrasCor } from '@/componentes/vitrine/AmostrasCor';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { resumoGrade } from '@/lib/grade/resumo';

type Props = { produto: Produto; cores: Cor[]; whatsapp: string };

/**
 * Lugar da grade de pedido: é a âncora #grade dos cartões. Até a fase 3, mostra as variações do
 * produto e o WhatsApp da loja; a fase 3 troca o conteúdo pela grade (planilha e sanfona).
 */
export function SecaoGrade({ produto, cores, whatsapp }: Props) {
  const { principal, secundario } = produto.grade;
  const resumo = resumoGrade(produto.grade, cores);
  return (
    <section id="grade" aria-labelledby="grade-titulo" className="scroll-mt-20 border-t-2 border-marinho bg-cartao p-4 sm:p-6">
      <h2 id="grade-titulo" className="texto-secao text-2xl text-marinho">
        Grade de pedido
      </h2>
      {principal ? (
        <dl className="mt-4 grid gap-x-6 gap-y-2 font-mono text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
          {resumo.principal && (
            <div className="contents">
              <dt className="uppercase text-cinza">{principal.nome}</dt>
              <dd className="[overflow-wrap:anywhere]">{resumo.principal}</dd>
            </div>
          )}
          {secundario && resumo.secundarioTexto && (
            <div className="contents">
              <dt className="uppercase text-cinza">{secundario.nome}</dt>
              <dd className="[overflow-wrap:anywhere]">{resumo.secundarioTexto}</dd>
            </div>
          )}
          {resumo.cores.length > 0 && (
            <div className="contents">
              <dt className="uppercase text-cinza">Cores</dt>
              <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <AmostrasCor cores={resumo.cores} tamanho="medio" />
                <span>{resumo.cores.map((c) => c.nome).join(' · ')}</span>
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 font-mono text-xs uppercase text-cinza">Sem variações de tamanho ou cor.</p>
      )}
      <p className="mt-5 max-w-xl text-sm">Para pedir este produto, fale com a loja pelo WhatsApp.</p>
      <a
        href={`https://wa.me/${whatsapp}`}
        className="mt-4 inline-flex min-h-11 items-center bg-caramelo-acao px-5 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
      >
        Falar no WhatsApp →
      </a>
    </section>
  );
}
```

`src/componentes/produto/MesmaCategoria.tsx`:
```tsx
import { CartaoProduto } from '@/componentes/vitrine/CartaoProduto';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from '@/componentes/vitrine/classes';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';

type Props = { produtos: Produto[]; categoriaNome: string; cores: Cor[] };

/** Seção "Mesma categoria" da página de produto (spec §8.4): até 4 cartões. */
export function MesmaCategoria({ produtos, categoriaNome, cores }: Props) {
  if (produtos.length === 0) return null;
  return (
    <section aria-labelledby="mesma-categoria" className="mt-14">
      <h2 id="mesma-categoria" className="texto-secao text-3xl text-marinho">
        Mesma categoria
      </h2>
      <ul className={`mt-4 ${CLASSE_GRADE_CARTOES}`}>
        {produtos.map((produto) => (
          <li key={produto.id} className={CLASSE_CELULA_CARTAO}>
            <CartaoProduto produto={produto} categoriaNome={categoriaNome} cores={cores} />
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- [ ] **Step 6: Rodar os testes e a checagem de tipos**

Run: `npm test -- src/lib/texto/paragrafos src/componentes/produto && npm test && npm run typecheck`
Expected: tudo passando, sem erros de tipo.

- [ ] **Step 7: Commit**

```bash
git add src/lib/texto/paragrafos.ts src/lib/texto/paragrafos.test.ts src/componentes/produto/
git commit -m "feat: trilha, ficha técnica, tabela de medidas com ?ref=, grade reservada e mesma categoria"
```

---

### Task 7: SEO do site (metadados, Open Graph, sitemap, robots, cabeçalhos e 404)

**Files:**
- Create: `src/lib/site/metadados.ts`
- Test: `src/lib/site/metadados.test.ts`
- Create: `src/lib/site/rotas.ts`
- Test: `src/lib/site/rotas.test.ts`
- Create: `public/_headers`
- Test: `src/lib/site/cabecalhos.test.ts`
- Create: `src/app/sitemap.ts`, `src/app/robots.ts`
- Modify: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/linha/[linha]/page.tsx`, `src/app/not-found.tsx`
- Modify: `e2e/vitrine.spec.ts` (título do 404)

**Interfaces:**
- Consumes: `urlOg` (`src/lib/imagens/variantes.ts`); `urlDoSite` e `urlAbsoluta` (Tarefa 3); `produtosAtivos` e `fotoDaLinha` (Tarefa 2); `dimensoesDe` (`src/lib/imagens/dimensoes.ts`).
- Produces:
  - `NOME_SITE`, `TITULO_PADRAO` e `DESCRICAO_PADRAO`;
  - `type ImagemOg = { url: string; largura: number; altura: number; alt: string }`;
  - `imagemOg(foto: { arquivo: string; alt: string }, dims: { largura: number; altura: number }): ImagemOg`;
  - `metadadosDaPagina({ titulo?: string; descricao: string; caminho: string; imagem: ImagemOg | null }): Metadata`;
  - `rotasPublicas(c: Conteudo): string[]`;
  - `/sitemap.xml`, `/robots.txt` e `out/_headers` no build.

**Regras** (spec §8.8 e §13):
- O Open Graph de uma página **substitui** o do layout inteiro (o Next não mescla objetos aninhados). Por isso, toda página monta o seu completo com `metadadosDaPagina`.
- O `metadataBase` do layout vem de `urlDoSite()`, e as URLs relativas (`/img/…-og.jpg`, `/p/…`) viram absolutas.
- A imagem de Open Graph é a variante `-og.jpg`, com até 1200 px de largura. Ela nunca é ampliada: uma foto de 1000 px gera um `-og.jpg` de 1000 px, e `imagemOg` informa o tamanho real.
- Imagem por página:
  - início: a capa do produto em destaque;
  - linha: `fotoDaLinha`;
  - produto: a capa (Tarefa 8).
- O sitemap lista o início, as linhas que não estão "em breve" e os produtos ativos, com URLs absolutas.
- O 404 tem o título "Produto não encontrado" e o mesmo texto no `<h1>`. O Next acrescenta `noindex` às páginas 404 sozinho.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/site/metadados.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina, NOME_SITE, TITULO_PADRAO } from './metadados';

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

  it('monta título, descrição, endereço canônico e Open Graph com a foto', () => {
    expect(metadadosDaPagina({ titulo: 'Coleira Teste', descricao: 'Coleira de teste.', caminho: '/p/coleira-teste', imagem })).toEqual({
      title: 'Coleira Teste',
      description: 'Coleira de teste.',
      alternates: { canonical: '/p/coleira-teste' },
      openGraph: {
        type: 'website',
        locale: 'pt_BR',
        siteName: NOME_SITE,
        url: '/p/coleira-teste',
        title: 'Coleira Teste',
        description: 'Coleira de teste.',
        images: [{ url: '/img/coleira-1a2b3c4d-og.jpg', width: 1000, height: 1000, alt: 'Coleira' }],
      },
    });
  });

  it('sem título próprio, não define title e usa o título padrão no Open Graph', () => {
    const meta = metadadosDaPagina({ descricao: DESCRICAO_PADRAO, caminho: '/', imagem: null });
    expect(meta).not.toHaveProperty('title');
    expect(meta.openGraph).toMatchObject({ title: TITULO_PADRAO, images: [] });
  });
});
```

`src/lib/site/rotas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { rotasPublicas } from './rotas';

describe('rotasPublicas', () => {
  it('início, linhas com produtos e produtos ativos; nem linha "em breve" nem produto inativo', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    expect(rotasPublicas(c)).toEqual([
      '/',
      '/linha/profissional',
      '/linha/pet',
      '/p/cinto-teste',
      '/p/bainha-teste',
      '/p/coleira-teste',
    ]);
  });
});
```

`src/lib/site/cabecalhos.test.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Lê o formato do `_headers` da Cloudflare: um caminho por bloco, com os cabeçalhos indentados abaixo. */
function regras(texto: string): Map<string, Record<string, string>> {
  const mapa = new Map<string, Record<string, string>>();
  let atual: Record<string, string> | null = null;
  for (const linha of texto.split(/\r?\n/)) {
    if (!linha.trim() || linha.trim().startsWith('#')) continue;
    if (!/^\s/.test(linha)) {
      atual = {};
      mapa.set(linha.trim(), atual);
      continue;
    }
    const [nome, ...valor] = linha.trim().split(':');
    if (atual) atual[nome.trim()] = valor.join(':').trim();
  }
  return mapa;
}

describe('public/_headers (spec §13)', () => {
  const r = regras(fs.readFileSync(path.resolve('public/_headers'), 'utf8'));

  it('protege o site todo e tira /admin dos buscadores', () => {
    expect(r.get('/*')).toEqual({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    for (const caminho of ['/admin', '/admin/*']) {
      expect(r.get(caminho), caminho).toEqual({ 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex' });
    }
  });

  it('não guarda versao.json em cache e guarda pouco o catálogo e os PDFs', () => {
    expect(r.get('/versao.json')).toEqual({ 'Cache-Control': 'no-store' });
    expect(r.get('/catalogo.json')).toEqual({ 'Cache-Control': 'public, max-age=60' });
    expect(r.get('/pdf/*')).toEqual({ 'Cache-Control': 'public, max-age=300' });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/site`
Expected: FAIL (`./metadados` e `./rotas` não existem, e `public/_headers` também não). Os testes de `url.test.ts` (Tarefa 3) continuam passando.

- [ ] **Step 3: Implementar metadados, rotas e cabeçalhos**

`src/lib/site/metadados.ts`:
```ts
import type { Metadata } from 'next';
import { urlOg } from '../imagens/variantes';

export const NOME_SITE = 'Real Acessórios';
export const TITULO_PADRAO = 'Real Acessórios | Catálogo de atacado';
export const DESCRICAO_PADRAO =
  'Catálogo de atacado da Real Acessórios: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde 1988.';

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
export function metadadosDaPagina({ titulo, descricao, caminho, imagem }: Pagina): Metadata {
  return {
    ...(titulo ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: NOME_SITE,
      url: caminho,
      title: titulo ?? TITULO_PADRAO,
      description: descricao,
      images: imagem ? [{ url: imagem.url, width: imagem.largura, height: imagem.altura, alt: imagem.alt }] : [],
    },
  };
}
```

`src/lib/site/rotas.ts`:
```ts
import { linhasVisiveis, produtosAtivos } from '../conteudo/consultas';
import type { Conteudo } from '../conteudo/esquemas';

/** Páginas públicas que vão para o sitemap (spec §8.8). */
export function rotasPublicas(c: Conteudo): string[] {
  return [
    '/',
    ...linhasVisiveis(c)
      .filter((l) => !l.emBreve)
      .map((l) => `/linha/${l.linha.id}`),
    ...produtosAtivos(c).map((p) => `/p/${p.id}`),
  ];
}
```

`public/_headers`:
```
# Cabeçalhos do Cloudflare Pages (spec §13). O next build copia este arquivo para out/.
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

/catalogo.json
  Cache-Control: public, max-age=60

/pdf/*
  Cache-Control: public, max-age=300
```

- [ ] **Step 4: Rodar os testes de `src/lib/site`**

Run: `npm test -- src/lib/site`
Expected: PASS.

- [ ] **Step 5: Ligar os metadados nas páginas, o sitemap e o robots**

`src/app/sitemap.ts`:
```ts
import type { MetadataRoute } from 'next';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { rotasPublicas } from '@/lib/site/rotas';
import { urlAbsoluta } from '@/lib/site/url';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return rotasPublicas(obterConteudo()).map((caminho) => ({ url: urlAbsoluta(caminho) }));
}
```

`src/app/robots.ts`:
```ts
import type { MetadataRoute } from 'next';
import { urlAbsoluta } from '@/lib/site/url';

export const dynamic = 'force-static';

/** Indexação liberada no site público. /admin sai pelo X-Robots-Tag do public/_headers (spec §8.8 e §13). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: urlAbsoluta('/sitemap.xml') };
}
```

Em `src/app/layout.tsx`, acrescentar os imports
```tsx
import { DESCRICAO_PADRAO, TITULO_PADRAO } from '@/lib/site/metadados';
import { urlDoSite } from '@/lib/site/url';
```
e trocar o `export const metadata` por:
```tsx
export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: TITULO_PADRAO, template: '%s | Real Acessórios' },
  description: DESCRICAO_PADRAO,
};
```

Em `src/app/page.tsx`, acrescentar os imports
```tsx
import type { Metadata } from 'next';
import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
```
e, antes de `export default function Inicio()`:
```tsx
export async function generateMetadata(): Promise<Metadata> {
  const conteudo = obterConteudo();
  const capa = obterProduto(conteudo, conteudo.config.catalogo.destaqueInicio)?.fotos[0];
  return metadadosDaPagina({
    descricao: DESCRICAO_PADRAO,
    caminho: '/',
    imagem: capa ? imagemOg(capa, dimensoesDe(capa.arquivo)) : null,
  });
}
```

Em `src/app/linha/[linha]/page.tsx`:
- trocar o import de consultas por
  ```tsx
  import { categoriasDaLinha, fotoDaLinha, linhasVisiveis, obterLinha, produtosDaLinha } from '@/lib/conteudo/consultas';
  ```
- acrescentar
  ```tsx
  import { dimensoesDe } from '@/lib/imagens/dimensoes';
  import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
  ```
- trocar o `generateMetadata` por:
  ```tsx
  export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { linha: id } = await params;
    const conteudo = obterConteudo();
    const linha = obterLinha(conteudo, id);
    if (!linha) return {};
    const foto = fotoDaLinha(conteudo, id);
    return metadadosDaPagina({
      titulo: linha.nome,
      descricao: linha.abertura || DESCRICAO_PADRAO,
      caminho: `/linha/${id}`,
      imagem: foto ? imagemOg(foto, dimensoesDe(foto.arquivo)) : null,
    });
  }
  ```

`src/app/not-found.tsx` (arquivo inteiro):
```tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';

export const metadata: Metadata = { title: 'Produto não encontrado' };

export default function NaoEncontrado() {
  const linhas = linhasVisiveis(obterConteudo()).filter((l) => !l.emBreve);
  return (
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
  );
}
```

Em `e2e/vitrine.spec.ts`, no teste `linha "em breve" não tem página`, trocar `'Página não encontrada'` por `'Produto não encontrado'`.

- [ ] **Step 6: Rodar o build e conferir a saída**

Run: `npm run build`
Expected:
- `Conteúdo válido: 16 produtos, 12 aviso(s).`, `Imagens prontas: 16 foto(s).`, o aviso de `SITE_URL` e `Índices prontos: catalogo.json com 16 produtos e versao.json.`;
- o `next build` termina e lista `/sitemap.xml` e `/robots.txt`.

Run: `grep -o '<title>[^<]*</title>' out/404.html`
Expected: `<title>Produto não encontrado | Real Acessórios</title>`.

Run: `grep -o '<loc>' out/sitemap.xml | wc -l && cat out/robots.txt && ls out/_headers`

Expected:
- `19` (início + 2 linhas + 16 produtos; as páginas `/p/` chegam na Tarefa 8);
- o robots com `Allow: /` e `Sitemap: http://localhost:4173/sitemap.xml`;
- o arquivo `out/_headers` existe.

Run: `grep -o 'property="og:image" content="[^"]*"' out/index.html out/linha/pet.html`
Expected: duas URLs absolutas `http://localhost:4173/img/…-og.jpg`. A do início é a da foto da ref. 1727 (`cinto-para-carpinteiro-couro-cromo-e-polipropileno-…-og.jpg`).

Se o Next recusar `export const dynamic` em `sitemap.ts` ou `robots.ts`, conferir `node_modules/next/dist/docs/01-app/02-guides/static-exports.md` (seção Route Handlers) e seguir o que o guia da versão instalada pedir.

- [ ] **Step 7: Rodar os testes ponta a ponta que já existem**

Run: `npx playwright test e2e/vitrine.spec.ts e2e/celular.spec.ts`
Expected: PASS em `desktop` e `celular`. O 404 agora mostra "Produto não encontrado".

- [ ] **Step 8: Checar tipos e commitar**

Run: `npm test && npm run typecheck`
Expected: tudo passando.

```bash
git add src/lib/site/ public/_headers src/app/ e2e/vitrine.spec.ts
git commit -m "feat: SEO com Open Graph, sitemap, robots, cabeçalhos da Cloudflare e título do 404"
```

---

### Task 8: Página de produto `/p/[id]`

**Files:**
- Create: `src/app/p/[id]/page.tsx`
- Test: `e2e/produto.spec.ts`

**Interfaces:**
- Consumes:
  - `obterConteudo` (`src/lib/conteudo/carregar.ts`);
  - `obterProduto`, `obterLinha`, `obterCategoria` e `resumoTexto` (fase 1);
  - `produtosAtivos` e `produtosDaMesmaCategoria` (Tarefa 2), `medidasDaGrade` (Tarefa 2);
  - `faixaReferencias` (`src/lib/grade/resumo.ts`) e `lerDimensoes`/`dimensoesDe` (`src/lib/imagens/dimensoes.ts`);
  - `Galeria` (Tarefa 5);
  - `Trilha`, `FichaTecnica`, `TabelaMedidas`, `TabelaMedidasComRef`, `SecaoGrade` e `MesmaCategoria` (Tarefa 6);
  - `metadadosDaPagina` e `imagemOg` (Tarefa 7);
  - `paragrafos` (Tarefa 6) e `EtiquetaRef`.
- Produces: as rotas estáticas `/p/<id>`, uma para cada produto ativo (`dynamicParams = false`). Produto inativo ou inexistente cai no 404.

**Layout** (spec §8.4):
- no topo, a trilha;
- abaixo, duas colunas a partir de `lg`, uma só no celular:
  - à esquerda, a galeria;
  - à direita, a etiqueta REF (geral ou faixa), o nome em `<h1>`, a descrição, a ficha técnica e a tabela de medidas;
- depois, a seção `#grade`;
- por fim, "Mesma categoria".

A tabela de medidas vai dentro de `<Suspense>`. O fallback é a `TabelaMedidas` sem destaque, para que a tabela continue no HTML estático.

- [ ] **Step 1: Escrever os testes ponta a ponta (falhando)**

`e2e/produto.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const CINTO = '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno';
const COLEIRA = '/p/coleira-dupla-de-polipropileno';

test.describe('produto', () => {
  test('cinto da ref. 1727: trilha, REF, ficha e pontos de anatomia que destacam a legenda', async ({ page }) => {
    await page.goto(CINTO);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno');
    const trilha = page.getByRole('navigation', { name: 'Trilha' });
    await expect(trilha.getByRole('link', { name: 'Linha Profissional' })).toHaveAttribute('href', '/linha/profissional');
    await expect(trilha.getByRole('link', { name: 'Cintos para Carpinteiro' })).toHaveAttribute(
      'href',
      '/linha/profissional?categoria=cintos-carpinteiro',
    );
    await expect(page.getByRole('main').getByText('REF. 1727')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Ficha técnica' }).getByRole('row', { name: /Porta-pregos/ })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);

    const ponto = page.getByRole('button', { name: /^Ponto A:/ });
    await ponto.click();
    await expect(ponto).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[aria-current="true"]')).toHaveText(/Porta-pregos/);
    await semViolacoesGraves(page);
  });

  test('coleira de polipropileno: tabela Tamanho · Ref. · Medida e ?ref= destaca a linha', async ({ page }) => {
    await page.goto(`${COLEIRA}?ref=1596`);
    const tabela = page.getByRole('table', { name: 'Medidas' });
    await expect(tabela.getByRole('columnheader')).toHaveText(['Tamanho', 'Ref.', 'Medida']);
    await expect(tabela.getByRole('row')).toHaveCount(14);
    const linha = tabela.locator('tr[aria-current="true"]');
    await expect(linha).toHaveCount(1);
    await expect(linha.getByRole('rowheader')).toHaveText('Nº 05');
    await expect(linha).toBeInViewport();
    await semViolacoesGraves(page);
  });

  test('bainha: sem tabela de medidas, com os tamanhos e o WhatsApp na grade de pedido', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await expect(grade.getByText('10" a 20"')).toBeVisible();
    await expect(grade.getByRole('link', { name: 'Falar no WhatsApp →' })).toHaveAttribute('href', 'https://wa.me/554935552636');
  });

  test('"+ Montar grade" no cartão leva à grade de pedido do produto', async ({ page }) => {
    await page.goto('/linha/pet');
    await page
      .getByRole('article')
      .filter({ hasText: 'Coleira Dupla de Polipropileno' })
      .getByRole('link', { name: '+ Montar grade' })
      .click();
    await expect(page).toHaveURL(/\/p\/coleira-dupla-de-polipropileno#grade$/);
    await expect(page.getByRole('region', { name: 'Grade de pedido' })).toBeInViewport();
  });

  test('"Mesma categoria" mostra até 4 outras coleiras', async ({ page }) => {
    await page.goto(COLEIRA);
    const secao = page.getByRole('region', { name: 'Mesma categoria' });
    await expect(secao.getByRole('article')).toHaveCount(4);
    await expect(secao.getByText('Coleira Dupla de Polipropileno', { exact: true })).toHaveCount(0);
  });

  test('a categoria da trilha abre a linha já filtrada', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    await page.getByRole('navigation', { name: 'Trilha' }).getByRole('link', { name: 'Bainhas para Facão' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional\?categoria=bainhas$/);
    await expect(page.getByRole('article')).toHaveCount(2);
  });

  test('produto que não existe cai no 404 "Produto não encontrado"', async ({ page }) => {
    const resposta = await page.goto('/p/nao-existe');
    expect(resposta?.status()).toBe(404);
    await expect(page).toHaveTitle('Produto não encontrado | Real Acessórios');
    await expect(page.getByRole('heading', { level: 1, name: 'Produto não encontrado' })).toBeVisible();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run build && npx playwright test e2e/produto.spec.ts`
Expected: FAIL nos testes que abrem `/p/<id>` (ainda são 404). O teste do produto que não existe já passa.

- [ ] **Step 3: Implementar a página**

`src/app/p/[id]/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
import { Galeria } from '@/componentes/produto/Galeria';
import { MesmaCategoria } from '@/componentes/produto/MesmaCategoria';
import { SecaoGrade } from '@/componentes/produto/SecaoGrade';
import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
import { TabelaMedidasComRef } from '@/componentes/produto/TabelaMedidasComRef';
import { Trilha } from '@/componentes/produto/Trilha';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import { obterConteudo } from '@/lib/conteudo/carregar';
import {
  obterCategoria,
  obterLinha,
  obterProduto,
  produtosAtivos,
  produtosDaMesmaCategoria,
  resumoTexto,
} from '@/lib/conteudo/consultas';
import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
import { medidasDaGrade } from '@/lib/grade/medidas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { dimensoesDe, lerDimensoes } from '@/lib/imagens/dimensoes';
import { imagemOg, metadadosDaPagina } from '@/lib/site/metadados';
import { paragrafos } from '@/lib/texto/paragrafos';

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return produtosAtivos(obterConteudo()).map((p) => ({ id: p.id }));
}

function produtoAtivo(conteudo: Conteudo, id: string): Produto | undefined {
  const produto = obterProduto(conteudo, id);
  return produto?.ativo ? produto : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const produto = produtoAtivo(obterConteudo(), id);
  if (!produto) return {};
  const capa = produto.fotos[0];
  return metadadosDaPagina({
    titulo: produto.nome,
    descricao: resumoTexto(produto),
    caminho: `/p/${produto.id}`,
    imagem: imagemOg(capa, dimensoesDe(capa.arquivo)),
  });
}

export default async function PaginaProduto({ params }: Props) {
  const { id } = await params;
  const conteudo = obterConteudo();
  const produto = produtoAtivo(conteudo, id);
  if (!produto) notFound();
  const linha = obterLinha(conteudo, produto.linha);
  const categoria = obterCategoria(conteudo, produto.categoria);
  if (!linha || !categoria) notFound();

  const dims = lerDimensoes();
  const medidas = medidasDaGrade(produto.grade, conteudo.cores);
  const faixa = faixaReferencias(produto);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Trilha linha={linha} categoria={categoria} nome={produto.nome} />
      <div className="mt-4 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Galeria fotos={produto.fotos} dimensoes={produto.fotos.map((f) => dimensoesDe(f.arquivo, dims))} />
        <div className="min-w-0">
          {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
          <h1 className="texto-secao mt-3 text-[clamp(1.875rem,4.5vw,3rem)] text-marinho [overflow-wrap:anywhere]">
            {produto.nome}
          </h1>
          <div className="mt-5 space-y-3 leading-relaxed text-tinta/85">
            {paragrafos(produto.descricao).map((paragrafo, i) => (
              <p key={i} className="whitespace-pre-line">
                {paragrafo}
              </p>
            ))}
          </div>
          <div className="mt-8 grid gap-8">
            <FichaTecnica itens={produto.ficha} />
            {medidas && (
              <Suspense fallback={<TabelaMedidas medidas={medidas} refDestacada={null} />}>
                <TabelaMedidasComRef medidas={medidas} />
              </Suspense>
            )}
          </div>
        </div>
      </div>
      <div className="mt-12">
        <SecaoGrade produto={produto} cores={conteudo.cores} whatsapp={conteudo.config.loja.whatsapp} />
      </div>
      <MesmaCategoria
        produtos={produtosDaMesmaCategoria(conteudo, produto)}
        categoriaNome={categoria.nome}
        cores={conteudo.cores}
      />
    </div>
  );
}
```

O nome usa `texto-secao` (entrelinha 0,95) e não `texto-display` (0,86). Os nomes dos produtos quebram em 2 a 4 linhas, e com 0,86 os acentos das maiúsculas ("Ã", "Ç") encostam na linha de cima.

- [ ] **Step 4: Rodar o build e os testes ponta a ponta**

Run: `npm run build && npx playwright test e2e/produto.spec.ts`
Expected:
- o `next build` lista `/p/[id]` com 16 caminhos;
- todos os testes de `produto.spec.ts` passam em `desktop` e `celular`.

Se o axe acusar `color-contrast`, confira se algum texto pequeno branco está sobre `caramelo` (o certo é `caramelo-acao`) e corrija a classe no componente apontado.

- [ ] **Step 5: Rodar os testes, a checagem de tipos e commitar**

Run: `npm test && npm run typecheck`
Expected: tudo passando.

```bash
git add "src/app/p/" e2e/produto.spec.ts
git commit -m "feat: página de produto com galeria, ficha, medidas, grade reservada e mesma categoria"
```

---

### Task 9: Busca no cabeçalho e linha atual no menu

**Files:**
- Modify: `vitest.setup.ts` (stub do `<dialog>` para o jsdom)
- Create: `src/componentes/layout/Busca.tsx`
- Test: `src/componentes/layout/Busca.test.tsx`
- Create: `src/componentes/layout/LinkLinha.tsx`
- Modify: `src/componentes/layout/Cabecalho.tsx`, `src/componentes/layout/Cabecalho.test.tsx`
- Modify: `src/componentes/layout/MenuCelular.tsx`
- Test: `e2e/busca.spec.ts`

**Interfaces:**
- Consumes:
  - `buscar` e `ResultadoBusca`, `carregarIndice` e `limparCacheIndice` (Tarefa 4);
  - o tipo `ProdutoIndice` e `gerarCatalogo` (Tarefa 3; `gerarCatalogo` só nos testes);
  - `urlWebp` e `plural` (Tarefa 1);
  - `useRouter` e `usePathname` de `next/navigation`.
- Produces:
  - componente cliente `Busca()`: o botão do cabeçalho e o painel `<dialog>`;
  - componente cliente `LinkLinha({ href, className, children })`, que põe `aria-current="page"` na linha da página atual;
  - o `Cabecalho` passa a ter, à direita, `Busca` e o menu do celular.

**Regras** (spec §8.1, §8.6 e Decisão 3):
- **O botão:** nome acessível "Buscar produto ou REF" e `aria-keyshortcuts="/"`. A partir de `lg`, mostra o texto e a tecla `/`; abaixo disso, só a lupa, num alvo de 44 × 44 px.
  - Entre `md` e `lg` também fica só a lupa. Com o texto, o menu de 3 linhas não cabe em 768 px.
- **O atalho `/`:** abre o painel, exceto quando o foco está num campo editável (input, textarea, select ou contenteditable), ou com Ctrl/Alt/Meta.
- **O painel:**
  - `<dialog>` aberto com `showModal()`; o foco vai para o campo `type="search"` (rótulo "Buscar produto ou referência");
  - Esc, o botão "Fechar" e um clique fora (no fundo) fecham;
  - o `catalogo.json` é baixado na primeira abertura;
  - se falhar, aparece a mensagem de erro e o botão "Tentar de novo".
- **As mensagens** (`aria-live="polite"`):
  - "Carregando o catálogo…";
  - "Digite o nome, a referência ou um material.";
  - "Nenhum produto encontrado para "x".";
  - "N resultado(s)";
  - "Não foi possível carregar a busca.".
- **Os resultados** são links com miniatura, nome e uma linha mono:
  - "Nº 05 · Ref. 1596" para variação;
  - a faixa de REF e a categoria para produto.
- **A navegação no painel:**
  - Enter vai para o primeiro resultado;
  - as setas ↓/↑ passam do campo para os resultados e de volta;
  - clicar num resultado fecha o painel.
- **`LinkLinha`:** a linha atual fica em branco com sublinhado `caramelo-luz` (borda inferior de 2 px; a borda transparente nas demais evita salto).

- [ ] **Step 1: Preparar o jsdom para o `<dialog>`**

O jsdom 30 não implementa `showModal()` nem `close()`, mas reflete o atributo `open`. Em `vitest.setup.ts`, acrescentar antes do `afterEach(() => cleanup());`:
```ts
// O jsdom não implementa showModal()/close() do <dialog> (usados pela busca).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}
```

- [ ] **Step 2: Escrever os testes da busca e do cabeçalho (falhando)**

`src/componentes/layout/Busca.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { Busca } from './Busca';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/' }));

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

function abrir(): HTMLDialogElement {
  fireEvent.click(screen.getByRole('button', { name: 'Buscar produto ou REF' }));
  return document.querySelector('dialog')!;
}

const campo = () => screen.getByRole('searchbox', { name: 'Buscar produto ou referência' });
const digitar = (texto: string) => fireEvent.change(campo(), { target: { value: texto } });

describe('Busca', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
    push.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('abre o painel, baixa o catálogo uma vez só e acha pelo nome', async () => {
    render(<Busca />);
    const dialogo = abrir();
    expect(dialogo).toHaveAttribute('open');
    expect(campo()).toHaveFocus();
    digitar('cinto');
    expect(await screen.findByRole('link', { name: /Cinto Teste/ })).toHaveAttribute('href', '/p/cinto-teste');
    expect(screen.getByText('1 resultado')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(dialogo).not.toHaveAttribute('open');
    abrir();
    expect(buscarArquivo).toHaveBeenCalledTimes(1);
    expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json');
  });

  it('referência de variação mostra "Nº 03 · Ref. 1594" e leva a ?ref=', async () => {
    render(<Busca />);
    abrir();
    digitar('1594');
    expect(await screen.findByRole('link', { name: /Nº 03 · Ref\. 1594/ })).toHaveAttribute('href', '/p/coleira-teste?ref=1594');
  });

  it('Enter vai para o primeiro resultado e fecha o painel', async () => {
    render(<Busca />);
    const dialogo = abrir();
    digitar('bainha');
    await screen.findByRole('link', { name: /Bainha Teste/ });
    fireEvent.submit(screen.getByRole('search'));
    expect(push).toHaveBeenCalledWith('/p/bainha-teste');
    expect(dialogo).not.toHaveAttribute('open');
  });

  it('as setas levam do campo aos resultados e de volta', async () => {
    render(<Busca />);
    abrir();
    digitar('159');
    const links = await screen.findAllByRole('link');
    expect(links).toHaveLength(3);
    fireEvent.keyDown(campo(), { key: 'ArrowDown' });
    expect(links[0]).toHaveFocus();
    fireEvent.keyDown(links[0], { key: 'ArrowDown' });
    expect(links[1]).toHaveFocus();
    fireEvent.keyDown(links[1], { key: 'ArrowUp' });
    fireEvent.keyDown(links[0], { key: 'ArrowUp' });
    expect(campo()).toHaveFocus();
  });

  it('avisa quando nada é encontrado', async () => {
    render(<Busca />);
    abrir();
    digitar('remo');
    expect(await screen.findByText('Nenhum produto encontrado para "remo".')).toBeInTheDocument();
  });

  it('se o catálogo não carregar, mostra o erro e "Tentar de novo" funciona', async () => {
    buscarArquivo.mockReset().mockResolvedValueOnce(falha()).mockResolvedValueOnce(ok());
    render(<Busca />);
    abrir();
    expect(await screen.findByText('Não foi possível carregar a busca.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    digitar('cinto');
    expect(await screen.findByRole('link', { name: /Cinto Teste/ })).toBeInTheDocument();
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });

  it('o atalho "/" abre o painel, mas não quando se digita num campo', () => {
    render(
      <>
        <input aria-label="Outro campo" />
        <Busca />
      </>,
    );
    const dialogo = document.querySelector('dialog')!;
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Outro campo' }), { key: '/' });
    expect(dialogo).not.toHaveAttribute('open');
    fireEvent.keyDown(document.body, { key: '/' });
    expect(dialogo).toHaveAttribute('open');
  });
});
```

`src/componentes/layout/Cabecalho.test.tsx` (arquivo inteiro):
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { Cabecalho, nomeCurto } from './Cabecalho';

vi.mock('next/navigation', () => ({ usePathname: () => '/linha/pet', useRouter: () => ({ push: vi.fn() }) }));

describe('Cabecalho', () => {
  it('lista as linhas numeradas com links e a linha "em breve" sem link', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).toHaveAttribute('href', '/linha/profissional');
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(within(nav).queryByRole('link', { name: /pecuária/i })).toBeNull();
    expect(within(nav).getByText('em breve')).toBeInTheDocument();
  });

  it('tem o mesmo menu no celular e o logo levando ao início', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const menu = screen.getByRole('navigation', { name: 'Linhas de produtos (menu)' });
    expect(within(menu).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(screen.getByRole('link', { name: 'Real Acessórios, página inicial' })).toHaveAttribute('href', '/');
  });

  it('marca a linha da página atual com aria-current', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).not.toHaveAttribute('aria-current');
  });

  it('tem o botão da busca com o atalho "/"', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    expect(screen.getByRole('button', { name: 'Buscar produto ou REF' })).toHaveAttribute('aria-keyshortcuts', '/');
  });
});

describe('nomeCurto', () => {
  it('tira o prefixo "Linha"', () => {
    expect(nomeCurto('Linha Pet')).toBe('Pet');
    expect(nomeCurto('Acessórios')).toBe('Acessórios');
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/componentes/layout`
Expected: FAIL. `./Busca` não existe; no `Cabecalho`, os testes de `aria-current` e do botão de busca falham.

- [ ] **Step 4: Implementar a busca**

`src/componentes/layout/Busca.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { buscar } from '@/lib/busca/buscar';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import type { ProdutoIndice } from '@/lib/conteudo/indice';
import { urlWebp } from '@/lib/imagens/variantes';
import { plural } from '@/lib/texto/plural';

type Estado =
  | { tipo: 'ocioso' }
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; produtos: ProdutoIndice[] }
  | { tipo: 'erro' };

function editavel(alvo: EventTarget | null): boolean {
  return alvo instanceof HTMLElement && (alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName));
}

function Lupa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

/** Busca do cabeçalho (spec §8.6): painel sobreposto com atalho "/", sobre o /catalogo.json. */
export function Busca() {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [aberto, setAberto] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [estado, setEstado] = useState<Estado>({ tipo: 'ocioso' });

  function carregar() {
    setEstado({ tipo: 'carregando' });
    carregarIndice().then(
      (indice) => setEstado({ tipo: 'pronto', produtos: indice.produtos }),
      () => setEstado({ tipo: 'erro' }),
    );
  }

  useEffect(() => {
    function aoTeclar(e: globalThis.KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || editavel(e.target)) return;
      e.preventDefault();
      setAberto(true);
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      campo.current?.focus();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  useEffect(() => {
    if (aberto && estado.tipo === 'ocioso') carregar();
  }, [aberto, estado.tipo]);

  const resultados = estado.tipo === 'pronto' ? buscar(estado.produtos, consulta) : [];

  let mensagem = '';
  if (estado.tipo === 'carregando') mensagem = 'Carregando o catálogo…';
  else if (estado.tipo === 'erro') mensagem = 'Não foi possível carregar a busca.';
  else if (estado.tipo === 'pronto') {
    if (!consulta.trim()) mensagem = 'Digite o nome, a referência ou um material.';
    else if (resultados.length === 0) mensagem = `Nenhum produto encontrado para "${consulta.trim()}".`;
    else mensagem = `${resultados.length} ${plural(resultados.length, 'resultado', 'resultados')}`;
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (!resultados[0]) return;
    setAberto(false);
    router.push(resultados[0].href);
  }

  function navegar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = Array.from(lista.current?.querySelectorAll('a') ?? []);
    if (links.length === 0) return;
    e.preventDefault();
    const atual = links.indexOf(document.activeElement as HTMLAnchorElement);
    const proximo = e.key === 'ArrowDown' ? Math.min(atual + 1, links.length - 1) : atual - 1;
    if (proximo < 0) campo.current?.focus();
    else links[proximo].focus();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Buscar produto ou REF"
        aria-haspopup="dialog"
        aria-keyshortcuts="/"
        className="flex min-h-11 min-w-11 items-center justify-center gap-3 border border-papel/40 px-3 text-papel hover:bg-white/10 lg:w-72 lg:justify-start"
      >
        <Lupa />
        <span aria-hidden="true" className="hidden font-mono text-xs uppercase text-papel/80 lg:inline">
          Buscar produto ou REF
        </span>
        <kbd aria-hidden="true" className="ml-auto hidden border border-papel/40 px-1.5 font-mono text-[10px] lg:inline">
          /
        </kbd>
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby="busca-titulo"
        onClose={() => setAberto(false)}
        onClick={(e) => {
          if (e.target === dialogo.current) setAberto(false);
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-concreto p-0 text-tinta backdrop:bg-marinho/70 md:mx-auto md:mt-[10vh] md:h-fit md:max-w-2xl"
      >
        <div onKeyDown={navegar} className="flex h-full flex-col border-t-2 border-marinho p-4 md:h-auto md:max-h-[75vh]">
          <h2 id="busca-titulo" className="sr-only">
            Buscar no catálogo
          </h2>
          <form role="search" onSubmit={aoEnviar} className="flex gap-2">
            <label htmlFor="busca-campo" className="sr-only">
              Buscar produto ou referência
            </label>
            <input
              id="busca-campo"
              ref={campo}
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Nome, REF ou material"
              className="min-h-11 min-w-0 flex-1 border-2 border-marinho bg-white px-3 text-base placeholder:text-cinza"
            />
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="min-h-11 border border-marinho px-3 font-mono text-xs uppercase text-marinho hover:bg-white"
            >
              Fechar
            </button>
          </form>
          <p aria-live="polite" className="mt-3 font-mono text-[11px] uppercase text-cinza">
            {mensagem}
          </p>
          {estado.tipo === 'erro' && (
            <button
              type="button"
              onClick={carregar}
              className="mt-2 min-h-11 self-start border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
            >
              Tentar de novo
            </button>
          )}
          <ul ref={lista} className="mt-2 min-h-0 flex-1 overflow-y-auto">
            {resultados.map((r) => (
              <li key={r.href} className="border-b border-borda">
                <Link
                  href={r.href}
                  onClick={() => setAberto(false)}
                  className="flex min-h-11 items-center gap-3 p-2 hover:bg-caramelo-claro focus-visible:bg-caramelo-claro"
                >
                  <span className="size-12 shrink-0 bg-fundo-foto">
                    <img
                      src={urlWebp(r.produto.foto.arquivo, 400)}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      className="size-full object-cover mix-blend-multiply"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold [font-stretch:85%]">{r.produto.nome}</span>
                    <span className="block font-mono text-[11px] uppercase text-cinza">
                      {r.variacao
                        ? `${r.variacao.rotulo} · Ref. ${r.variacao.ref}`
                        : [r.produto.faixaRef, r.produto.categoria.nome].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
```

Observações para quem implementa:
- **O `<dialog>`:**
  - não leva `flex`, `grid` nem `block` (ver Global Constraints);
  - `h-dvh w-full max-*-none m-0` o deixa em tela cheia no celular;
  - `md:h-fit` mantém a altura do conteúdo. `h-auto` faria o diálogo esticar até o fim da tela, porque o modal é `position: fixed; inset: 0`.
- **A ordem dos efeitos garante o fechamento em um só lugar.** Toda abertura e fechamento passa pelo estado `aberto`, inclusive o Esc nativo, que dispara `close` e chama `onClose`.

- [ ] **Step 5: Implementar o link da linha atual e ligar a busca no cabeçalho**

`src/componentes/layout/LinkLinha.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Link de uma linha no menu: marca com aria-current a linha da página atual. */
export function LinkLinha({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const atual = usePathname() === href;
  return (
    <Link href={href} aria-current={atual ? 'page' : undefined} className={className}>
      {children}
    </Link>
  );
}
```

`src/componentes/layout/Cabecalho.tsx` (arquivo inteiro):
```tsx
import Link from 'next/link';
import { Logo } from '@/componentes/marca/Logo';
import type { LinhaVisivel } from '@/lib/conteudo/consultas';
import { Busca } from './Busca';
import { LinkLinha } from './LinkLinha';
import { MenuCelular } from './MenuCelular';

export function nomeCurto(nome: string): string {
  return nome.replace(/^Linha\s+/i, '');
}

const ATUAL = 'border-b-2 border-transparent aria-[current=page]:border-caramelo-luz aria-[current=page]:text-white';

function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; vertical?: boolean }) {
  const item = `flex items-center gap-2 text-sm font-bold uppercase [font-stretch:75%] ${vertical ? 'min-h-11 px-4' : ''}`;
  return (
    <ul className={vertical ? 'flex flex-col' : 'flex items-center gap-7'}>
      {linhas.map(({ linha, numero, emBreve }) => (
        <li key={linha.id}>
          {emBreve ? (
            <span className={`${item} opacity-60`}>
              <span className="font-mono text-[10px] font-normal">{numero}</span> {nomeCurto(linha.nome)}
              <span className="border border-current px-1 font-mono text-[9px] font-normal">em breve</span>
            </span>
          ) : (
            <LinkLinha href={`/linha/${linha.id}`} className={`${item} ${ATUAL} hover:text-white`}>
              <span className="font-mono text-[10px] font-normal opacity-70">{numero}</span> {nomeCurto(linha.nome)}
            </LinkLinha>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Cabecalho({ linhas }: { linhas: LinhaVisivel[] }) {
  return (
    <header className="sticky top-0 z-40 bg-marinho text-papel">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 sm:px-6 md:gap-8">
        <Link href="/" aria-label="Real Acessórios, página inicial" className="shrink-0">
          <Logo variante="clara" className="h-11 w-auto sm:h-12" />
        </Link>
        <nav aria-label="Linhas de produtos" className="hidden md:block">
          <ItensLinhas linhas={linhas} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Busca />
          <MenuCelular>
            <nav aria-label="Linhas de produtos (menu)" className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
              <ItensLinhas linhas={linhas} vertical />
            </nav>
          </MenuCelular>
        </div>
      </div>
    </header>
  );
}
```

Em `src/componentes/layout/MenuCelular.tsx`, trocar `className="relative ml-auto md:hidden"` por `className="relative md:hidden"`. A margem automática agora fica no grupo da busca com o menu.

- [ ] **Step 6: Rodar os testes de componente e a checagem de tipos**

Run: `npm test -- src/componentes/layout && npm test && npm run typecheck`
Expected: tudo passando, sem erros de tipo.

- [ ] **Step 7: Escrever os testes ponta a ponta da busca**

`e2e/busca.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const nomeDoCampo = 'Buscar produto ou referência';

test.describe('busca', () => {
  test('"/" abre a busca; a ref. 1596 leva à coleira com o Nº 05 destacado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'atalho de teclado');
    await page.goto('/');
    await page.keyboard.press('/');
    const campo = page.getByRole('searchbox', { name: nomeDoCampo });
    await expect(campo).toBeFocused();
    await campo.fill('1596');
    const resultado = page.getByRole('link', { name: /Nº 05 · Ref\. 1596/ });
    await expect(resultado).toBeVisible();
    await resultado.click();
    await expect(page).toHaveURL(/\/p\/coleira-dupla-de-polipropileno\?ref=1596$/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const linha = page.getByRole('table', { name: 'Medidas' }).locator('tr[aria-current="true"]');
    await expect(linha.getByRole('rowheader')).toHaveText('Nº 05');
  });

  test('no celular, a lupa abre a busca e o resultado leva ao produto', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'botão do celular');
    await page.goto('/linha/pet');
    await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
    await page.getByRole('searchbox', { name: nomeDoCampo }).fill('bainha esquerda');
    await page.getByRole('link', { name: /Bainha para Facão em Couro · Esquerda/ }).click();
    await expect(page).toHaveURL(/\/p\/bainha-de-facao-esquerda$/);
  });

  test('ignora acentos e maiúsculas, passa no axe e fecha com Esc', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
    await page.getByRole('searchbox', { name: nomeDoCampo }).fill('FACÃO');
    await expect(page.getByRole('link', { name: /Bainha para Facão em Couro/ })).toHaveCount(2);
    const resultado = await new AxeBuilder({ page }).include('dialog').analyze();
    const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
});
```

- [ ] **Step 8: Rodar o build e os testes ponta a ponta**

Run: `npm run build && npx playwright test e2e/busca.spec.ts e2e/vitrine.spec.ts e2e/celular.spec.ts`
Expected:
- tudo passando em `desktop` e `celular`;
- os testes marcados para um só aparelho são pulados no outro;
- o cabeçalho continua sem rolagem horizontal a 320 e 360 px.

- [ ] **Step 9: Commit**

```bash
git add vitest.setup.ts src/componentes/layout/ e2e/busca.spec.ts
git commit -m "feat: busca no cabeçalho com atalho \"/\" e linha atual marcada no menu"
```

---

### Task 10: Testes ponta a ponta de SEO e celular, e verificação final

**Files:**
- Create: `e2e/seo.spec.ts`
- Modify: `e2e/celular.spec.ts`
- Modify: `e2e/vitrine.spec.ts`

**Interfaces:**
- Consumes: tudo das Tarefas 1 a 9.
- Produces: a cobertura ponta a ponta do que a spec §8.8 e §7.5 pedem para esta fase:
  - metadados;
  - sitemap e robots;
  - índices;
  - a página de produto sem rolagem horizontal a 320 e 360 px;
  - alvos de toque de 44 px;
  - os títulos em ordem na página de linha.

- [ ] **Step 1: Escrever os testes de SEO e índices**

`e2e/seo.spec.ts`:
```ts
import { expect, test } from '@playwright/test';

const COLEIRA = '/p/coleira-dupla-de-polipropileno';

test.describe('SEO e índices', () => {
  test.skip(({ isMobile }) => isMobile, 'o conteúdo é o mesmo no celular');

  test('página de produto tem título, descrição, canônico e Open Graph com a foto', async ({ page, request }) => {
    await page.goto(COLEIRA);
    await expect(page).toHaveTitle('Coleira Dupla de Polipropileno | Real Acessórios');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Coleira em polipropileno de camada dupla/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'http://localhost:4173/p/coleira-dupla-de-polipropileno');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Coleira Dupla de Polipropileno');
    const imagem = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(imagem).toMatch(/^http:\/\/localhost:4173\/img\/coleira-dupla-de-polipropileno-[0-9a-f]{8}-og\.jpg$/);
    const resposta = await request.get(imagem!);
    expect(resposta.status()).toBe(200);
    expect(resposta.headers()['content-type']).toBe('image/jpeg');
  });

  test('início e linha também têm Open Graph', async ({ page }) => {
    await page.goto('/linha/pet');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Linha Pet');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /-og\.jpg$/);
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /cinto-para-carpinteiro-couro-cromo-e-polipropileno-[0-9a-f]{8}-og\.jpg$/,
    );
  });

  test('sitemap.xml lista o início, as linhas e os 16 produtos, sem a linha "em breve"', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    expect(xml.match(/<loc>/g)).toHaveLength(19);
    expect(xml).toContain('<loc>http://localhost:4173/p/coleira-dupla-de-polipropileno</loc>');
    expect(xml).toContain('<loc>http://localhost:4173/linha/pet</loc>');
    expect(xml).not.toContain('pecuaria');
  });

  test('robots.txt libera o site e aponta o sitemap', async ({ request }) => {
    const texto = await (await request.get('/robots.txt')).text();
    expect(texto).toContain('Allow: /');
    expect(texto).toContain('Sitemap: http://localhost:4173/sitemap.xml');
  });

  test('catalogo.json e versao.json saem no build', async ({ request }) => {
    const catalogo = await (await request.get('/catalogo.json')).json();
    expect(catalogo.produtos).toHaveLength(16);
    const coleira = catalogo.produtos.find((p: { id: string }) => p.id === 'coleira-dupla-de-polipropileno');
    expect(coleira.celulas).toHaveLength(104);
    expect(catalogo.pdfs).toEqual([]);
    const versao = await (await request.get('/versao.json')).json();
    expect(versao.geradoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
```

- [ ] **Step 2: Estender os testes do celular e da linha**

Em `e2e/celular.spec.ts`:
- trocar a lista de rotas do laço de 320 e 360 px por
  ```ts
      for (const rota of [
        '/',
        '/linha/profissional',
        '/linha/pet',
        '/p/coleira-dupla-de-polipropileno?ref=1596',
        '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno',
        '/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
      ]) {
  ```
  A última rota tem o nome de produto mais longo do catálogo.
- acrescentar no fim do `describe('celular')`:
  ```ts
    test('na página de produto, trilha, pontos, busca e WhatsApp têm alvo de pelo menos 44 px', async ({ page }) => {
      await page.goto('/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno');
      const trilha = page.getByRole('navigation', { name: 'Trilha' });
      const alvos = [
        trilha.getByRole('link', { name: 'Linha Profissional' }),
        trilha.getByRole('link', { name: 'Cintos para Carpinteiro' }),
        page.getByRole('button', { name: /^Ponto A:/ }),
        page.getByRole('button', { name: 'Buscar produto ou REF' }),
        page.getByRole('link', { name: 'Falar no WhatsApp →' }),
      ];
      for (const alvo of alvos) {
        const caixa = await alvo.boundingBox();
        const nome = (await alvo.getAttribute('aria-label')) ?? (await alvo.innerText());
        expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(44);
        expect(caixa?.width ?? 0, nome).toBeGreaterThanOrEqual(44);
      }
    });

    test('o painel da busca cabe em 320 px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto('/');
      await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
      await page.getByRole('searchbox', { name: 'Buscar produto ou referência' }).fill('cinto para eletricista');
      const largura = await page.locator('dialog[open]').evaluate((d) => d.scrollWidth);
      expect(largura).toBeLessThanOrEqual(320);
    });
  ```

Em `e2e/vitrine.spec.ts`, acrescentar dentro do `describe('linha')`:
```ts
  test('na página de linha, os nomes dos produtos são h2 logo abaixo do h1', async ({ page }) => {
    await page.goto('/linha/pet');
    const principal = page.getByRole('main');
    await expect(principal.getByRole('heading', { level: 2 })).toHaveCount(6);
    await expect(principal.getByRole('heading', { level: 3 })).toHaveCount(0);
  });
```

- [ ] **Step 3: Rodar a suíte completa**

Run: `npm test && npm run typecheck`
Expected: todos os testes unitários e de componentes passando, sem erros de tipo.

Run: `npm run build`
Expected:
- `Conteúdo válido: 16 produtos, 12 aviso(s).` → `Imagens prontas: 16 foto(s).` → o aviso de `SITE_URL` → `Índices prontos: catalogo.json com 16 produtos e versao.json.`;
- o `next build` termina, listando `/`, `/linha/[linha]`, `/p/[id]` (16 caminhos), `/sitemap.xml` e `/robots.txt`.

Run: `npm run test:e2e`
Expected:
- tudo passando em `desktop` e `celular`;
- os testes marcados para um só aparelho são pulados no outro.

Se algum teste de rolagem horizontal falhar numa página de produto, procure o elemento mais largo que a tela com `page.evaluate` (ex.: `[...document.querySelectorAll('*')].filter((e) => e.scrollWidth > 320)`). Corrija com `min-w-0` ou `[overflow-wrap:anywhere]` no componente apontado.

- [ ] **Step 4: Conferência visual**

Run: `npm run servir` e abrir `http://localhost:4173` no navegador, em largura de desktop e com a emulação de celular (360 px) do DevTools.

Conferir, comparando com `docs/superpowers/specs/referencias/oficina-direcao-visual.png`:
- `/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno`:
  - os pontos A, B e C caem nos mesmos lugares que no destaque da página inicial (mesma foto, mesmas coordenadas);
  - tocar num ponto destaca o item da legenda.
- `/p/coleira-dupla-de-polipropileno?ref=1596`:
  - a linha Nº 05 aparece destacada e centralizada;
  - a ficha e as medidas têm a borda superior marinho de 2 px e o texto em mono.
- Apertar `/` em qualquer página:
  - o painel abre com o foco no campo;
  - "1596" mostra "Nº 05 · Ref. 1596";
  - Esc fecha.
- No celular:
  - a lupa e o menu "Linhas" cabem no cabeçalho;
  - o painel ocupa a tela toda;
  - a página de produto empilha a galeria e as informações.

- [ ] **Step 5: Commit**

```bash
git add e2e/
git commit -m "test: SEO, índices e página de produto no celular"
```

---

## Ao final da fase

- O `npm run build` gera:
  - o site estático com início, linhas, as 16 páginas de produto e o 404 "Produto não encontrado";
  - `catalogo.json`, `versao.json`, `sitemap.xml`, `robots.txt` e `_headers`.
- A busca funciona no computador (atalho `/`) e no celular (lupa), inclusive por referência de variação.
- Os testes unitários, de componentes e ponta a ponta (desktop e celular, com axe) passam.
- **Próximo plano (fase 3):** grade de pedido (planilha e sanfona, dentro da `SecaoGrade`), estado do pedido com reconciliação pelo `catalogo.json`, botão "Pedido" no cabeçalho, selo "No pedido" nos cartões, página `/pedido` e o envio pelo WhatsApp. Veja as "Notas para as próximas fases" no topo deste plano.
