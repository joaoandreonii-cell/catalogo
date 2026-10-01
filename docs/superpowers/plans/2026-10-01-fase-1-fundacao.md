# Fase 1: Fundação, plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ter o projeto Next.js funcionando com o conteúdo real importado do protótipo, validado por esquemas, com fotos otimizadas e a identidade visual Oficina aplicada nas páginas **início** e **linha**.

**Architecture:** O site é Next.js (App Router) com exportação estática. O conteúdo fica em `content/` (JSON + fotos), é validado por esquemas zod e lido no build por funções em `src/lib/conteudo`. Os scripts em `scripts/` importam o protótipo, validam o conteúdo e geram as variantes das fotos antes do `next build`. Os componentes ficam em `src/componentes`, e a lógica pura em `src/lib`, com testes ao lado de cada módulo.

**Tech Stack:** Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, sharp 0.35.5, svgo 4.1.0, tsx 4.23.15, Vitest 5.0.3 (+ Vite 8, jsdom, Testing Library), Playwright 1.63.0 + @axe-core/playwright 4.13.0.

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase cobre a seção 16, item 1: as seções 5.2–5.4 (parcial), 6, 7, 8.1 (parcial), 8.2 e 8.3.

**Fora desta fase (vêm nos próximos planos):**
- página de produto, busca, `catalogo.json`, `versao.json` e `sitemap.xml` (fase 2);
- botão "Pedido" no cabeçalho, selo "No pedido" no cartão e a grade de pedido (fase 3);
- menu "PDF ↓" e a variante de foto para o PDF (fase 4);
- painel e API (fase 5);
- publicação na Cloudflare (fase 6).

Os links de cartão para `/p/<id>` só passam a funcionar na fase 2; os testes desta fase não seguem esses links.

## Global Constraints

- **Node ≥ 22** (`.nvmrc` = `22`). As versões das dependências são as fixadas na Tarefa 1. **Não usar TypeScript 7** (o compilador nativo): o Next ainda depende da API JavaScript do TypeScript, então fica a 6.0.3.
- **Nenhum preço** em nenhum lugar: código, conteúdo ou textos (spec §2).
- **Termos de domínio em português** no código: `produto`, `linha`, `categoria`, `grade`, `pedido`, `eixo principal` / `eixo secundário` (spec §5.2 e §6.3). "Linha" significa sempre linha de produtos; as linhas e colunas da matriz são os eixos principal e secundário.
- **Todo texto visível em português do Brasil.**
- **Cores só pelos tokens** da spec §7.1, mais um token extra, `caramelo-luz` `#E89A62`, para texto caramelo sobre fundo marinho (o `#BF6429` não atinge contraste AA sobre o marinho).
- **Cantos retos:** nenhum `rounded-*`, exceto nos marcadores circulares dos pontos de anatomia.
- **Acessibilidade WCAG AA:**
  - contraste AA;
  - alvos de toque com pelo menos 44 px (`min-h-11`) no celular;
  - foco visível;
  - texto branco só sobre `caramelo-acao` (nunca sobre `caramelo`) quando o texto for pequeno.
- **Nunca inventar dado de produto.** Tudo o que entra em `content/` vem do protótipo ou da curadoria desta fase, que só usa fatos presentes nas descrições (spec §6.5).
- **Imports:**
  - dentro de `src/lib` e `scripts`, só relativos;
  - `@/` só em `src/app` e `src/componentes`.
- **Testes de componente** começam com `// @vitest-environment jsdom` na primeira linha.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição da sessão:

  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_017ogLdKsZQDBYKSfH2zgsEx
  ```

## Review Focus

1. **Rótulos com caracteres especiais** (`10"`, "Nº 02", acentos) precisam gerar ids estáveis e aparecer intactos no cartão. Teste: Tarefa 1 (`slugify`) e Tarefa 9 (cartão da bainha mostra `10" a 20"`).
2. **Produto cadastrado sem ficha técnica e sem grade** deve mostrar o cartão sem lista vazia e ainda com "+ Adicionar". Teste: Tarefa 9.
3. **Linha com todos os produtos desativados e sem "em breve"** some do menu e da página inicial, e não gera página. Teste: Tarefa 4 (`linhasVisiveis`).
4. **Foto pequena (menos de 400 px) ou em pé** gera todas as variantes sem ampliar nem distorcer, e o `dimensoes.json` guarda o tamanho real. Teste: Tarefa 5.
5. **`?categoria=` com valor que não existe** na URL mostra todos os produtos, nunca uma grade vazia. Teste: Tarefa 10.

---

## Estrutura de arquivos desta fase

```
.gitattributes, .gitignore, .nvmrc, package.json, tsconfig.json, next.config.ts,
postcss.config.mjs, vitest.config.mts, vitest.setup.ts, playwright.config.ts
assets/marca/logo-original.svg            logo oficial (fonte)
content/                                  conteúdo importado (Tarefa 6)
public/marca/logo.svg, logo-clara.svg     logos otimizados (Tarefa 7)
src/
  app/
    globals.css                           tokens e utilitários Oficina
    layout.tsx                            fontes, cabeçalho, rodapé
    page.tsx                              início
    not-found.tsx                         404 com links para as linhas
    linha/[linha]/page.tsx                página da linha
  componentes/
    marca/Logo.tsx
    layout/Cabecalho.tsx, Rodape.tsx
    vitrine/Foto.tsx, EtiquetaRef.tsx, AmostrasCor.tsx, CartaoProduto.tsx,
            SecaoLinha.tsx, GradeFiltravel.tsx, classes.ts
    inicio/Abertura.tsx, Destaque.tsx
  lib/
    texto/slug.ts                         slugify e slugUnico
    conteudo/esquemas.ts                  esquemas zod e tipos
    conteudo/exemplo.ts                   conteúdo de exemplo para testes
    conteudo/validar.ts                   regras cruzadas (spec §6.4)
    conteudo/escrever.ts                  gravação de content/ em disco
    conteudo/carregar.ts                  leitura + validação + cache
    conteudo/teste-disco.ts               helpers de teste com diretório temporário
    conteudo/consultas.ts                 linhas visíveis, produtos, resumo
    grade/resumo.ts                       faixa de refs e resumo da grade
    imagens/variantes.ts                  URLs das variantes
    imagens/dimensoes.ts                  leitura de public/img/dimensoes.json
scripts/
  validar-conteudo.ts, gerar-imagens.ts, importar-prototipo.ts, gerar-logos.ts,
  servir-estatico.ts
  imagens/variantes-sharp.ts              geração das variantes com sharp
  importar/tipos.ts, transformar.ts, curadoria.ts, fotos.ts, __fixtures__/
  marca/cores-svg.ts
e2e/vitrine.spec.ts
```

---

### Task 1: Esqueleto do projeto e utilitário de slug

**Files:**
- Create: `.gitattributes`, `.nvmrc`, `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.mts`, `vitest.setup.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
- Create: `src/lib/texto/slug.ts`
- Test: `src/lib/texto/slug.test.ts`
- Modify: `.gitignore`

**Interfaces:**
- Produces:
  - `slugify(texto: string): string`;
  - `slugUnico(base: string, existentes: Iterable<string>): string`;
  - os scripts `npm test`, `npm run typecheck`, `npm run dev` e `npm run build`.

- [ ] **Step 1: Criar os arquivos de configuração**

`.gitattributes`:
```
* text=auto eol=lf
*.jpg binary
*.png binary
*.webp binary
*.pdf binary
*.woff2 binary
*.ttf binary
```

`.nvmrc`:
```
22
```

Acrescentar ao final do `.gitignore`:
```
# Next e TypeScript
next-env.d.ts
*.tsbuildinfo

# Playwright
test-results/
playwright-report/
```

`package.json`:
```json
{
  "name": "catalogo-real-acessorios",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", "**/*.mts", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "out"]
}
```

`next.config.ts`:
```ts
import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
};

export default config;
```

`postcss.config.mjs`:
```js
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
```

`vitest.config.mts`:
```ts
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 20_000,
  },
});
```

`vitest.setup.ts`:
```ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

class IntersectionObserverFalso {
  readonly root = null;
  readonly rootMargin = '';
  readonly thresholds: number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

globalThis.IntersectionObserver ??= IntersectionObserverFalso as unknown as typeof IntersectionObserver;

afterEach(() => cleanup());
```

`src/app/globals.css`:
```css
@import "tailwindcss";
```

`src/app/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Real Acessórios | Catálogo de atacado',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
```

`src/app/page.tsx`:
```tsx
export default function Inicio() {
  return (
    <main>
      <h1>Real Acessórios</h1>
    </main>
  );
}
```

- [ ] **Step 2: Instalar as dependências com versões fixas**

Run:
```bash
npm install next@16.3.8 react@19.3.0 react-dom@19.3.0 zod@4.6.5
npm install -D typescript@6.0.3 @types/node@22 @types/react@19.3.0 @types/react-dom@19.3.0 tailwindcss@4.3.3 @tailwindcss/postcss@4.3.3 vitest@5.0.3 vite@8.3.2 @vitejs/plugin-react@6.1.1 jsdom@30.1.1 @testing-library/react@16.3.3 @testing-library/dom@10.4.2 @testing-library/jest-dom@7.0.1 tsx@4.23.15
```
Expected: `package.json` ganha `dependencies` e `devDependencies`, e o `package-lock.json` é criado sem erros de peer dependency.

- [ ] **Step 3: Escrever o teste do slug (falhando)**

`src/lib/texto/slug.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { slugify, slugUnico } from './slug';

describe('slugify', () => {
  it('remove acentos e símbolos e separa com hífen', () => {
    expect(slugify('Coleira Dupla de Polipropileno')).toBe('coleira-dupla-de-polipropileno');
    expect(slugify('Bainha p/ Facão — Esquerda')).toBe('bainha-p-facao-esquerda');
  });

  it('trata o "Nº" dos tamanhos', () => {
    expect(slugify('Nº 02')).toBe('n-02');
    expect(slugify('nº 14')).toBe('n-14');
  });

  it('mantém só o número quando o rótulo está em polegadas', () => {
    expect(slugify('10"')).toBe('10');
  });

  it('devolve texto vazio quando não sobra nenhum caractere válido', () => {
    expect(slugify('—')).toBe('');
  });
});

describe('slugUnico', () => {
  it('devolve a base quando ela está livre', () => {
    expect(slugUnico('n-02', ['n-03'])).toBe('n-02');
  });

  it('acrescenta sufixo numérico quando a base já existe', () => {
    expect(slugUnico('n-02', ['n-02'])).toBe('n-02-2');
    expect(slugUnico('n-02', ['n-02', 'n-02-2'])).toBe('n-02-3');
  });
});
```

- [ ] **Step 4: Rodar o teste e ver falhar**

Run: `npm test -- src/lib/texto/slug.test.ts`
Expected: FAIL com "Failed to resolve import "./slug"" (ou equivalente).

- [ ] **Step 5: Implementar o slug**

`src/lib/texto/slug.ts`:
```ts
/** Converte um texto em slug ASCII: minúsculas, números e hífens. */
export function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Devolve `base` ou `base-2`, `base-3`… o primeiro que ainda não existe. */
export function slugUnico(base: string, existentes: Iterable<string>): string {
  const usados = new Set(existentes);
  if (!usados.has(base)) return base;
  let n = 2;
  while (usados.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
```

- [ ] **Step 6: Rodar os testes, a checagem de tipos e o build**

Run: `npm test -- src/lib/texto/slug.test.ts`
Expected: PASS (6 testes).

Run: `npm run typecheck`
Expected: sem erros.

Run: `npm run build`
Expected: build concluído e `out/index.html` existe. Conferir com `grep -c "Real Acessórios" out/index.html`, que deve imprimir `1` ou mais.

- [ ] **Step 7: Commit**

```bash
git add .gitattributes .gitignore .nvmrc package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.mts vitest.setup.ts src/
git commit -m "chore: esqueleto Next.js com testes e utilitário de slug"
```

### Task 2: Esquemas de conteúdo e conteúdo de exemplo

**Files:**
- Create: `src/lib/conteudo/esquemas.ts`
- Create: `src/lib/conteudo/exemplo.ts`
- Test: `src/lib/conteudo/esquemas.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces (todos em `src/lib/conteudo/esquemas.ts`):
  - **esquemas zod:** `esquemaId`, `esquemaCor`, `esquemaLinha`, `esquemaCategoria`, `esquemaValorEixo`, `esquemaEixo`, `esquemaGrade`, `esquemaPonto`, `esquemaFoto`, `esquemaItemFicha`, `esquemaProduto` e `esquemaConfig`;
  - **constante** `MARCADORES_REVISAR`;
  - **tipos:** `Cor`, `Linha`, `Categoria`, `ValorEixo`, `Eixo`, `Grade`, `Ponto`, `Foto`, `ItemFicha`, `MarcadorRevisar`, `Produto`, `Config` e `Conteudo` (`{ config; linhas; categorias; cores; produtos }`).
- Produces (em `exemplo.ts`):
  - `gradeTamanhoCor(): Grade`;
  - `produtoExemplo(sobrescrever?: Partial<Produto>): Produto`;
  - `conteudoExemplo(): Conteudo`;
  - `FOTOS_EXEMPLO: ReadonlySet<string>`.

O conteúdo de exemplo tem:
- linhas `profissional`, `pet` e `pecuaria` (esta com `emBreve`);
- categorias `cintos-carpinteiro`, `bainhas` e `coleiras`;
- cores `preto` e `azul`;
- produtos `cinto-teste` (ref. 1727, com 1 ponto de anatomia), `bainha-teste` (ref. 23) e `coleira-teste` (grade tamanho × cor com refs. 1593–1595).

- [ ] **Step 1: Escrever os testes dos esquemas (falhando)**

`src/lib/conteudo/esquemas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { esquemaConfig, esquemaFoto, esquemaProduto } from './esquemas';
import { conteudoExemplo, produtoExemplo } from './exemplo';

describe('esquemaProduto', () => {
  it('aceita os produtos do conteúdo de exemplo', () => {
    for (const produto of conteudoExemplo().produtos) {
      expect(esquemaProduto.safeParse(produto).success, produto.id).toBe(true);
    }
  });

  it('recusa id que não é slug', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ id: 'Coleira Teste' }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(['id']);
  });

  it('recusa resumo com mais de 180 caracteres', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ resumo: 'a'.repeat(181) }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('O resumo pode ter no máximo 180 caracteres');
  });

  it('exige pelo menos uma foto', () => {
    const r = esquemaProduto.safeParse(produtoExemplo({ fotos: [] }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe('Cadastre pelo menos uma foto');
  });
});

describe('esquemaFoto', () => {
  it('limita a 6 pontos de anatomia por foto', () => {
    const ponto = { x: 10, y: 10, texto: 'Detalhe' };
    const r = esquemaFoto.safeParse({ arquivo: 'cinto-0a1b2c3d.jpg', alt: 'Cinto', pontos: Array(7).fill(ponto) });
    expect(r.success).toBe(false);
  });

  it('recusa nome de arquivo que não é .jpg em slug', () => {
    expect(esquemaFoto.safeParse({ arquivo: 'Cinto Novo.png', alt: 'Cinto', pontos: [] }).success).toBe(false);
  });
});

describe('esquemaConfig', () => {
  it('aceita a configuração de exemplo', () => {
    expect(esquemaConfig.safeParse(conteudoExemplo().config).success).toBe(true);
  });

  it('exige WhatsApp só com dígitos, começando por 55', () => {
    const config = conteudoExemplo().config;
    const formatado = { ...config, loja: { ...config.loja, whatsapp: '(49) 3555-2636' } };
    expect(esquemaConfig.safeParse(formatado).success).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/esquemas.test.ts`
Expected: FAIL (módulos `./esquemas` e `./exemplo` não existem).

- [ ] **Step 3: Implementar os esquemas**

`src/lib/conteudo/esquemas.ts`:
```ts
import { z } from 'zod';

z.config(z.locales.pt());

export const esquemaId = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use só letras minúsculas sem acento, números e hífens');

const textoObrigatorio = z.string().trim().min(1, 'Campo obrigatório');

export const esquemaCor = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use o formato #RRGGBB'),
});

export const esquemaLinha = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  ordem: z.number().int(),
  abertura: z.string(),
  fotoAbertura: z.string().nullable(),
  emBreve: z.boolean(),
});

export const esquemaCategoria = z.object({
  id: esquemaId,
  linha: esquemaId,
  nome: textoObrigatorio,
  ordem: z.number().int(),
});

export const esquemaValorEixo = z.object({
  id: esquemaId,
  rotulo: textoObrigatorio.optional(),
  medida: textoObrigatorio.optional(),
  ref: textoObrigatorio.optional(),
});

export const esquemaEixo = z.object({
  nome: textoObrigatorio,
  tipo: z.enum(['texto', 'cor']),
  valores: z.array(esquemaValorEixo).min(1, 'O eixo precisa de pelo menos um valor'),
});

export const esquemaGrade = z.object({
  principal: esquemaEixo.nullable(),
  secundario: esquemaEixo.nullable(),
  indisponiveis: z.array(z.string()),
});

export const esquemaPonto = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  texto: textoObrigatorio,
});

export const esquemaFoto = z.object({
  arquivo: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/, 'Nome de foto inválido'),
  alt: textoObrigatorio,
  pontos: z.array(esquemaPonto).max(6, 'No máximo 6 pontos por foto'),
});

export const esquemaItemFicha = z.object({
  rotulo: textoObrigatorio,
  valor: textoObrigatorio,
});

export const MARCADORES_REVISAR = ['cores', 'medidas', 'referencia', 'grade', 'ficha', 'fotos'] as const;

export const esquemaProduto = z.object({
  id: esquemaId,
  nome: textoObrigatorio,
  linha: esquemaId,
  categoria: esquemaId,
  ordem: z.number().int(),
  ativo: z.boolean(),
  ref: textoObrigatorio.nullable(),
  resumo: z.string().max(180, 'O resumo pode ter no máximo 180 caracteres'),
  descricao: textoObrigatorio,
  ficha: z.array(esquemaItemFicha),
  fotos: z.array(esquemaFoto).min(1, 'Cadastre pelo menos uma foto'),
  grade: esquemaGrade,
  pdfPaginaInteira: z.boolean(),
  revisar: z.array(z.enum(MARCADORES_REVISAR)),
});

export const esquemaConfig = z.object({
  loja: z.object({
    nome: textoObrigatorio,
    fundacao: z.number().int().min(1900).max(2100),
    whatsapp: z.string().regex(/^55\d{10,11}$/, 'WhatsApp só com dígitos: 55 + DDD + número'),
    telefone: textoObrigatorio,
    email: z.email(),
    endereco: textoObrigatorio,
    instagram: z.url(),
    facebook: z.url(),
  }),
  catalogo: z.object({
    edicao: textoObrigatorio,
    titulo: textoObrigatorio,
    subtitulo: textoObrigatorio,
    destaqueInicio: esquemaId,
  }),
});

export type Cor = z.infer<typeof esquemaCor>;
export type Linha = z.infer<typeof esquemaLinha>;
export type Categoria = z.infer<typeof esquemaCategoria>;
export type ValorEixo = z.infer<typeof esquemaValorEixo>;
export type Eixo = z.infer<typeof esquemaEixo>;
export type Grade = z.infer<typeof esquemaGrade>;
export type Ponto = z.infer<typeof esquemaPonto>;
export type Foto = z.infer<typeof esquemaFoto>;
export type ItemFicha = z.infer<typeof esquemaItemFicha>;
export type MarcadorRevisar = (typeof MARCADORES_REVISAR)[number];
export type Produto = z.infer<typeof esquemaProduto>;
export type Config = z.infer<typeof esquemaConfig>;

export type Conteudo = {
  config: Config;
  linhas: Linha[];
  categorias: Categoria[];
  cores: Cor[];
  produtos: Produto[];
};
```

- [ ] **Step 4: Implementar o conteúdo de exemplo**

`src/lib/conteudo/exemplo.ts`:
```ts
import type { Conteudo, Grade, Produto } from './esquemas';

/** Grade tamanho × cor usada nos testes (3 tamanhos × 2 cores, Nº 02 sem azul). */
export function gradeTamanhoCor(): Grade {
  return {
    principal: {
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' },
        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594' },
        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595' },
      ],
    },
    secundario: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] },
    indisponiveis: ['n-02|azul'],
  };
}

export function produtoExemplo(sobrescrever: Partial<Produto> = {}): Produto {
  return {
    id: 'coleira-teste',
    nome: 'Coleira Teste',
    linha: 'pet',
    categoria: 'coleiras',
    ordem: 10,
    ativo: true,
    ref: '1000',
    resumo: 'Coleira de teste.',
    descricao: 'Descrição de teste.',
    ficha: [
      { rotulo: 'Material', valor: 'Couro' },
      { rotulo: 'Destorcedor', valor: 'Sim' },
      { rotulo: 'Cor', valor: 'Natural' },
    ],
    fotos: [{ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Coleira de teste', pontos: [] }],
    grade: { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: [],
    ...sobrescrever,
  };
}

export function conteudoExemplo(): Conteudo {
  return {
    config: {
      loja: {
        nome: 'Real Acessórios',
        fundacao: 1988,
        whatsapp: '554935552636',
        telefone: '(49) 3555-2636',
        email: 'atendimento@realacessoriosloja.com.br',
        endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
        instagram: 'https://www.instagram.com/realacessorios.sc/',
        facebook: 'https://www.facebook.com/realacessorios.sc',
      },
      catalogo: {
        edicao: '2026',
        titulo: 'Feito para o trabalho.',
        subtitulo: 'Subtítulo de teste.',
        destaqueInicio: 'cinto-teste',
      },
    },
    linhas: [
      { id: 'profissional', nome: 'Linha Profissional', ordem: 1, abertura: 'Abertura profissional.', fotoAbertura: null, emBreve: false },
      { id: 'pet', nome: 'Linha Pet', ordem: 2, abertura: 'Abertura pet.', fotoAbertura: null, emBreve: false },
      { id: 'pecuaria', nome: 'Linha Pecuária', ordem: 3, abertura: 'Em breve.', fotoAbertura: null, emBreve: true },
    ],
    categorias: [
      { id: 'cintos-carpinteiro', linha: 'profissional', nome: 'Cintos para Carpinteiro', ordem: 1 },
      { id: 'bainhas', linha: 'profissional', nome: 'Bainhas para Facão', ordem: 2 },
      { id: 'coleiras', linha: 'pet', nome: 'Coleiras', ordem: 1 },
    ],
    cores: [
      { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
      { id: 'azul', nome: 'Azul', hex: '#1447C4' },
    ],
    produtos: [
      produtoExemplo({
        id: 'cinto-teste',
        nome: 'Cinto Teste',
        linha: 'profissional',
        categoria: 'cintos-carpinteiro',
        ref: '1727',
        fotos: [
          { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }] },
        ],
      }),
      produtoExemplo({
        id: 'bainha-teste',
        nome: 'Bainha Teste',
        linha: 'profissional',
        categoria: 'bainhas',
        ref: '23',
        fotos: [{ arquivo: 'bainha-teste-22222222.jpg', alt: 'Bainha de teste', pontos: [] }],
      }),
      produtoExemplo({ ref: null, grade: gradeTamanhoCor() }),
    ],
  };
}

export const FOTOS_EXEMPLO: ReadonlySet<string> = new Set([
  'cinto-teste-11111111.jpg',
  'bainha-teste-22222222.jpg',
  'coleira-teste-0a1b2c3d.jpg',
]);
```

- [ ] **Step 5: Rodar os testes**

Run: `npm test -- src/lib/conteudo/esquemas.test.ts`
Expected: PASS (8 testes).

- [ ] **Step 6: Commit**

```bash
git add src/lib/conteudo/
git commit -m "feat: esquemas zod do conteúdo e conteúdo de exemplo"
```

### Task 3: Validação cruzada, leitura e gravação do conteúdo

**Files:**
- Create: `src/lib/conteudo/validar.ts`
- Create: `src/lib/conteudo/escrever.ts`
- Create: `src/lib/conteudo/carregar.ts`
- Create: `src/lib/conteudo/teste-disco.ts`
- Create: `scripts/validar-conteudo.ts`
- Test: `src/lib/conteudo/validar.test.ts`, `src/lib/conteudo/carregar.test.ts`
- Modify: `package.json` (script `validar`)

**Interfaces:**
- Consumes: os tipos e esquemas da Tarefa 2, e `conteudoExemplo` / `FOTOS_EXEMPLO`.
- Produces:
  - `type Problema = { nivel: 'erro' | 'aviso'; caminho: string; mensagem: string }`;
  - `validarConteudo(c: Conteudo, fotosExistentes: ReadonlySet<string>): Problema[]`;
  - `serializarJson(valor: unknown): string` e `escreverConteudo(dir: string, c: Conteudo): void`;
  - `lerConteudo(dir: string): { conteudo: Conteudo | null; problemas: Problema[] }`;
  - `class ErroConteudo extends Error { problemas: Problema[] }`;
  - `formatarProblemas(problemas: Problema[]): string`;
  - `diretorioConteudo(): string` (`<cwd>/content`);
  - `obterConteudo(dir?: string): Conteudo` (lança `ErroConteudo` se houver erro; tem cache em produção);
  - nos helpers de teste: `criarDiretorioTemporario(prefixo?: string): string` e `escreverConteudoComFotos(dir: string, c: Conteudo): void`.

As regras implementadas são as da spec §6.4. A ordem das mensagens não importa; os testes procuram por conteúdo.

- [ ] **Step 1: Escrever os testes de validação (falhando)**

`src/lib/conteudo/validar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, FOTOS_EXEMPLO, gradeTamanhoCor, produtoExemplo } from './exemplo';
import type { Conteudo } from './esquemas';
import { validarConteudo } from './validar';

const erros = (c: Conteudo, fotos: ReadonlySet<string> = FOTOS_EXEMPLO) =>
  validarConteudo(c, fotos).filter((p) => p.nivel === 'erro');

function trocarProduto(c: Conteudo, id: string, mudanca: Parameters<typeof produtoExemplo>[0]): Conteudo {
  return { ...c, produtos: c.produtos.map((p) => (p.id === id ? { ...p, ...mudanca } : p)) };
}

describe('validarConteudo', () => {
  it('não acusa nada no conteúdo de exemplo', () => {
    expect(validarConteudo(conteudoExemplo(), FOTOS_EXEMPLO)).toEqual([]);
  });

  it('acusa categoria de outra linha', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { categoria: 'coleiras' });
    expect(erros(c)).toContainEqual(
      expect.objectContaining({ caminho: 'produtos/cinto-teste.json', mensagem: expect.stringContaining('não pertence à linha') }),
    );
  });

  it('acusa linha e categoria inexistentes', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { linha: 'nautica', categoria: 'remos' });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Linha inexistente: nautica');
    expect(mensagens).toContain('Categoria inexistente: remos');
  });

  it('acusa foto que não está em content/fotos', () => {
    expect(erros(conteudoExemplo(), new Set())).toHaveLength(3);
  });

  it('acusa ids de produto repetidos', () => {
    const c = conteudoExemplo();
    c.produtos.push({ ...c.produtos[0] });
    expect(erros(c).map((p) => p.mensagem)).toContain('Id de produto repetido: cinto-teste');
  });

  it('acusa eixo secundário sem eixo principal', () => {
    const grade = { ...gradeTamanhoCor(), principal: null, indisponiveis: [] };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('A grade tem eixo secundário sem eixo principal');
  });

  it('acusa valor de texto sem rótulo, cor fora da paleta e ref no eixo secundário', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores[0] = { id: 'n-02' };
    grade.secundario!.valores = [{ id: 'preto', ref: '999' }, { id: 'roxo' }];
    grade.indisponiveis = [];
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Valor n-02 do eixo Tamanho sem rótulo');
    expect(mensagens).toContain('Cor inexistente na paleta: roxo');
    expect(mensagens).toContain('Medida e referência só podem ficar no eixo principal (valor preto)');
  });

  it('acusa valores repetidos no mesmo eixo', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores.push({ id: 'n-02', rotulo: 'Nº 02 de novo' });
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('Valor repetido no eixo Tamanho: n-02');
  });

  it('acusa combinação indisponível que não aponta para valores existentes', () => {
    const grade = { ...gradeTamanhoCor(), indisponiveis: ['n-99|preto', 'n-02'] };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Combinação indisponível inválida: n-99|preto');
    expect(mensagens).toContain('Combinação indisponível inválida: n-02');
  });

  it('acusa combinação indisponível em grade de um eixo só', () => {
    const grade = { ...gradeTamanhoCor(), secundario: null };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('Combinações indisponíveis só existem com dois eixos');
  });

  it('acusa produto em destaque inativo', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { ativo: false });
    expect(erros(c)).toContainEqual(
      expect.objectContaining({ caminho: 'config.json', mensagem: 'Produto em destaque inexistente ou inativo: cinto-teste' }),
    );
  });

  it('acusa categoria apontando para linha inexistente e foto de abertura ausente', () => {
    const c = conteudoExemplo();
    c.categorias.push({ id: 'remos', linha: 'nautica', nome: 'Remos', ordem: 9 });
    c.linhas[0] = { ...c.linhas[0], fotoAbertura: 'abertura-00000000.jpg' };
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Categoria "Remos" aponta para linha inexistente: nautica');
    expect(mensagens).toContain('Foto de abertura não encontrada: abertura-00000000.jpg');
  });

  it('só avisa (sem erro) sobre referência repetida e marcadores de revisão', () => {
    let c = trocarProduto(conteudoExemplo(), 'bainha-teste', { ref: '1727', revisar: ['referencia'] });
    c = trocarProduto(c, 'coleira-teste', { ref: '1593' });
    const problemas = validarConteudo(c, FOTOS_EXEMPLO);
    expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
    expect(problemas).toContainEqual({
      nivel: 'aviso',
      caminho: 'produtos',
      mensagem: 'Referência 1727 usada mais de uma vez: bainha-teste, cinto-teste',
    });
    expect(problemas).toContainEqual({ nivel: 'aviso', caminho: 'produtos/bainha-teste.json', mensagem: 'A revisar: referencia' });
    expect(problemas.some((p) => p.mensagem.startsWith('Referência 1593'))).toBe(false);
  });
});
```

O último teste confirma que um produto cuja `ref` geral repete a `ref` de uma das suas próprias variações (`coleira-teste` com `ref: '1593'`) **não** gera aviso.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/validar.test.ts`
Expected: FAIL (`./validar` não existe).

- [ ] **Step 3: Implementar a validação**

`src/lib/conteudo/validar.ts`:
```ts
import type { Categoria, Conteudo, Eixo, Linha, Produto } from './esquemas';

export type Problema = { nivel: 'erro' | 'aviso'; caminho: string; mensagem: string };

const erro = (caminho: string, mensagem: string): Problema => ({ nivel: 'erro', caminho, mensagem });
const aviso = (caminho: string, mensagem: string): Problema => ({ nivel: 'aviso', caminho, mensagem });

function duplicados(ids: string[]): string[] {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const id of ids) (vistos.has(id) ? repetidos : vistos).add(id);
  return [...repetidos];
}

type Contexto = {
  linhas: Map<string, Linha>;
  categorias: Map<string, Categoria>;
  cores: Set<string>;
  fotosExistentes: ReadonlySet<string>;
};

function validarEixo(eixo: Eixo, papel: 'principal' | 'secundario', cores: Set<string>, caminho: string): Problema[] {
  const problemas: Problema[] = [];
  for (const id of duplicados(eixo.valores.map((v) => v.id))) {
    problemas.push(erro(caminho, `Valor repetido no eixo ${eixo.nome}: ${id}`));
  }
  for (const valor of eixo.valores) {
    if (eixo.tipo === 'texto' && !valor.rotulo) problemas.push(erro(caminho, `Valor ${valor.id} do eixo ${eixo.nome} sem rótulo`));
    if (eixo.tipo === 'cor' && !cores.has(valor.id)) problemas.push(erro(caminho, `Cor inexistente na paleta: ${valor.id}`));
    if (papel === 'secundario' && (valor.medida || valor.ref)) {
      problemas.push(erro(caminho, `Medida e referência só podem ficar no eixo principal (valor ${valor.id})`));
    }
  }
  return problemas;
}

function validarGrade(produto: Produto, cores: Set<string>, caminho: string): Problema[] {
  const { principal, secundario, indisponiveis } = produto.grade;
  if (secundario && !principal) return [erro(caminho, 'A grade tem eixo secundário sem eixo principal')];
  const problemas: Problema[] = [];
  if (principal) problemas.push(...validarEixo(principal, 'principal', cores, caminho));
  if (secundario) problemas.push(...validarEixo(secundario, 'secundario', cores, caminho));
  if (indisponiveis.length > 0 && !secundario) {
    problemas.push(erro(caminho, 'Combinações indisponíveis só existem com dois eixos'));
  }
  if (principal && secundario) {
    const idsPrincipal = new Set(principal.valores.map((v) => v.id));
    const idsSecundario = new Set(secundario.valores.map((v) => v.id));
    for (const chave of indisponiveis) {
      const partes = chave.split('|');
      const valida = partes.length === 2 && idsPrincipal.has(partes[0]) && idsSecundario.has(partes[1]);
      if (!valida) problemas.push(erro(caminho, `Combinação indisponível inválida: ${chave}`));
    }
  }
  return problemas;
}

function validarProduto(produto: Produto, ctx: Contexto): Problema[] {
  const caminho = `produtos/${produto.id}.json`;
  const problemas: Problema[] = [];
  if (!ctx.linhas.has(produto.linha)) problemas.push(erro(caminho, `Linha inexistente: ${produto.linha}`));
  const categoria = ctx.categorias.get(produto.categoria);
  if (!categoria) {
    problemas.push(erro(caminho, `Categoria inexistente: ${produto.categoria}`));
  } else if (categoria.linha !== produto.linha) {
    problemas.push(erro(caminho, `A categoria ${categoria.nome} não pertence à linha ${produto.linha}`));
  }
  for (const foto of produto.fotos) {
    if (!ctx.fotosExistentes.has(foto.arquivo)) problemas.push(erro(caminho, `Foto não encontrada: ${foto.arquivo}`));
  }
  problemas.push(...validarGrade(produto, ctx.cores, caminho));
  return problemas;
}

/** Referências distintas de um produto: a geral e as das variações do eixo principal. */
export function referenciasDoProduto(produto: Produto): string[] {
  const refs = new Set<string>();
  if (produto.ref) refs.add(produto.ref);
  for (const valor of produto.grade.principal?.valores ?? []) if (valor.ref) refs.add(valor.ref);
  return [...refs];
}

export function validarConteudo(conteudo: Conteudo, fotosExistentes: ReadonlySet<string>): Problema[] {
  const problemas: Problema[] = [];
  const ctx: Contexto = {
    linhas: new Map(conteudo.linhas.map((l) => [l.id, l])),
    categorias: new Map(conteudo.categorias.map((c) => [c.id, c])),
    cores: new Set(conteudo.cores.map((c) => c.id)),
    fotosExistentes,
  };

  for (const id of duplicados(conteudo.linhas.map((l) => l.id))) problemas.push(erro('linhas.json', `Linha repetida: ${id}`));
  for (const id of duplicados(conteudo.categorias.map((c) => c.id))) problemas.push(erro('categorias.json', `Categoria repetida: ${id}`));
  for (const id of duplicados(conteudo.cores.map((c) => c.id))) problemas.push(erro('cores.json', `Cor repetida: ${id}`));
  for (const id of duplicados(conteudo.produtos.map((p) => p.id))) {
    problemas.push(erro(`produtos/${id}.json`, `Id de produto repetido: ${id}`));
  }

  for (const linha of conteudo.linhas) {
    if (linha.fotoAbertura && !fotosExistentes.has(linha.fotoAbertura)) {
      problemas.push(erro('linhas.json', `Foto de abertura não encontrada: ${linha.fotoAbertura}`));
    }
  }
  for (const categoria of conteudo.categorias) {
    if (!ctx.linhas.has(categoria.linha)) {
      problemas.push(erro('categorias.json', `Categoria "${categoria.nome}" aponta para linha inexistente: ${categoria.linha}`));
    }
  }

  for (const produto of conteudo.produtos) problemas.push(...validarProduto(produto, ctx));

  const destaque = conteudo.produtos.find((p) => p.id === conteudo.config.catalogo.destaqueInicio);
  if (!destaque || !destaque.ativo) {
    problemas.push(erro('config.json', `Produto em destaque inexistente ou inativo: ${conteudo.config.catalogo.destaqueInicio}`));
  }

  const usos = new Map<string, string[]>();
  for (const produto of conteudo.produtos) {
    for (const ref of referenciasDoProduto(produto)) usos.set(ref, [...(usos.get(ref) ?? []), produto.id]);
  }
  for (const [ref, ids] of usos) {
    if (ids.length > 1) problemas.push(aviso('produtos', `Referência ${ref} usada mais de uma vez: ${[...ids].sort().join(', ')}`));
  }
  for (const produto of conteudo.produtos) {
    if (produto.revisar.length > 0) problemas.push(aviso(`produtos/${produto.id}.json`, `A revisar: ${produto.revisar.join(', ')}`));
  }
  return problemas;
}
```

- [ ] **Step 4: Rodar os testes de validação**

Run: `npm test -- src/lib/conteudo/validar.test.ts`
Expected: PASS (13 testes).

- [ ] **Step 5: Escrever os testes de leitura/gravação (falhando)**

`src/lib/conteudo/carregar.test.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ErroConteudo, lerConteudo, obterConteudo } from './carregar';
import { serializarJson } from './escrever';
import { conteudoExemplo, produtoExemplo } from './exemplo';
import { criarDiretorioTemporario, escreverConteudoComFotos } from './teste-disco';

function diretorioValido(): string {
  const dir = criarDiretorioTemporario();
  escreverConteudoComFotos(dir, conteudoExemplo());
  return dir;
}

describe('lerConteudo', () => {
  it('lê de volta exatamente o que foi gravado, sem erros', () => {
    const dir = diretorioValido();
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toEqual([]);
    const esperado = conteudoExemplo();
    expect(conteudo?.config).toEqual(esperado.config);
    expect(conteudo?.produtos).toEqual([...esperado.produtos].sort((a, b) => a.id.localeCompare(b.id)));
  });

  it('aponta JSON malformado sem derrubar os outros produtos', () => {
    const dir = diretorioValido();
    fs.writeFileSync(path.join(dir, 'produtos', 'quebrado.json'), '{ "id": ');
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual(expect.objectContaining({ nivel: 'erro', caminho: 'produtos/quebrado.json' }));
    expect(conteudo?.produtos).toHaveLength(3);
  });

  it('exige que o id do produto seja igual ao nome do arquivo', () => {
    const dir = diretorioValido();
    fs.renameSync(path.join(dir, 'produtos', 'bainha-teste.json'), path.join(dir, 'produtos', 'outro-nome.json'));
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual({
      nivel: 'erro',
      caminho: 'produtos/outro-nome.json',
      mensagem: 'O id do produto (bainha-teste) deve ser igual ao nome do arquivo',
    });
    expect(conteudo?.produtos.map((p) => p.id)).not.toContain('bainha-teste');
  });

  it('traduz erros de esquema com o caminho do campo', () => {
    const dir = diretorioValido();
    const invalido = produtoExemplo({ id: 'bainha-teste', resumo: 'x'.repeat(200) });
    fs.writeFileSync(path.join(dir, 'produtos', 'bainha-teste.json'), serializarJson(invalido));
    const { problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual({
      nivel: 'erro',
      caminho: 'produtos/bainha-teste.json → resumo',
      mensagem: 'O resumo pode ter no máximo 180 caracteres',
    });
  });

  it('devolve conteúdo nulo quando falta um arquivo global', () => {
    const dir = diretorioValido();
    fs.rmSync(path.join(dir, 'config.json'));
    const { conteudo, problemas } = lerConteudo(dir);
    expect(conteudo).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'config.json', mensagem: 'Arquivo não encontrado' });
  });
});

describe('obterConteudo', () => {
  it('devolve o conteúdo quando não há erros', () => {
    expect(obterConteudo(diretorioValido()).produtos).toHaveLength(3);
  });

  it('lança ErroConteudo listando os erros', () => {
    const dir = diretorioValido();
    fs.rmSync(path.join(dir, 'fotos', 'cinto-teste-11111111.jpg'));
    expect(() => obterConteudo(dir)).toThrow(ErroConteudo);
    expect(() => obterConteudo(dir)).toThrow(/Foto não encontrada: cinto-teste-11111111\.jpg/);
  });
});

describe('serializarJson', () => {
  it('usa 2 espaços de indentação e termina com quebra de linha', () => {
    expect(serializarJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/carregar.test.ts`
Expected: FAIL (`./carregar`, `./escrever` e `./teste-disco` não existem).

- [ ] **Step 7: Implementar gravação, leitura e helpers de teste**

`src/lib/conteudo/escrever.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from './esquemas';

export function serializarJson(valor: unknown): string {
  return `${JSON.stringify(valor, null, 2)}\n`;
}

/** Grava os JSON de `content/` (não mexe nas fotos). */
export function escreverConteudo(dir: string, conteudo: Conteudo): void {
  fs.mkdirSync(path.join(dir, 'produtos'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'config.json'), serializarJson(conteudo.config));
  fs.writeFileSync(path.join(dir, 'linhas.json'), serializarJson(conteudo.linhas));
  fs.writeFileSync(path.join(dir, 'categorias.json'), serializarJson(conteudo.categorias));
  fs.writeFileSync(path.join(dir, 'cores.json'), serializarJson(conteudo.cores));
  for (const produto of conteudo.produtos) {
    fs.writeFileSync(path.join(dir, 'produtos', `${produto.id}.json`), serializarJson(produto));
  }
}
```

`src/lib/conteudo/carregar.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  esquemaCategoria,
  esquemaConfig,
  esquemaCor,
  esquemaLinha,
  esquemaProduto,
  type Conteudo,
  type Produto,
} from './esquemas';
import { validarConteudo, type Problema } from './validar';

export function formatarProblemas(problemas: Problema[]): string {
  return problemas.map((p) => `${p.nivel === 'erro' ? 'ERRO ' : 'AVISO'} ${p.caminho}: ${p.mensagem}`).join('\n');
}

export class ErroConteudo extends Error {
  constructor(readonly problemas: Problema[]) {
    super(`Conteúdo inválido:\n${formatarProblemas(problemas)}`);
    this.name = 'ErroConteudo';
  }
}

function lerArquivo<T>(arquivo: string, caminho: string, esquema: z.ZodType<T>, problemas: Problema[]): T | null {
  if (!fs.existsSync(arquivo)) {
    problemas.push({ nivel: 'erro', caminho, mensagem: 'Arquivo não encontrado' });
    return null;
  }
  let dado: unknown;
  try {
    dado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch (e) {
    problemas.push({ nivel: 'erro', caminho, mensagem: `JSON malformado: ${(e as Error).message}` });
    return null;
  }
  const resultado = esquema.safeParse(dado);
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = issue.path.join('.');
      problemas.push({ nivel: 'erro', caminho: campo ? `${caminho} → ${campo}` : caminho, mensagem: issue.message });
    }
    return null;
  }
  return resultado.data;
}

export function lerConteudo(dir: string): { conteudo: Conteudo | null; problemas: Problema[] } {
  const problemas: Problema[] = [];
  const config = lerArquivo(path.join(dir, 'config.json'), 'config.json', esquemaConfig, problemas);
  const linhas = lerArquivo(path.join(dir, 'linhas.json'), 'linhas.json', z.array(esquemaLinha), problemas);
  const categorias = lerArquivo(path.join(dir, 'categorias.json'), 'categorias.json', z.array(esquemaCategoria), problemas);
  const cores = lerArquivo(path.join(dir, 'cores.json'), 'cores.json', z.array(esquemaCor), problemas);

  const produtos: Produto[] = [];
  const dirProdutos = path.join(dir, 'produtos');
  const arquivos = fs.existsSync(dirProdutos) ? fs.readdirSync(dirProdutos).filter((f) => f.endsWith('.json')).sort() : [];
  for (const nome of arquivos) {
    const caminho = `produtos/${nome}`;
    const produto = lerArquivo(path.join(dirProdutos, nome), caminho, esquemaProduto, problemas);
    if (!produto) continue;
    if (`${produto.id}.json` !== nome) {
      problemas.push({ nivel: 'erro', caminho, mensagem: `O id do produto (${produto.id}) deve ser igual ao nome do arquivo` });
      continue;
    }
    produtos.push(produto);
  }

  if (!config || !linhas || !categorias || !cores) return { conteudo: null, problemas };

  const dirFotos = path.join(dir, 'fotos');
  const fotos = new Set(fs.existsSync(dirFotos) ? fs.readdirSync(dirFotos).filter((f) => f.endsWith('.jpg')) : []);
  const conteudo: Conteudo = { config, linhas, categorias, cores, produtos };
  problemas.push(...validarConteudo(conteudo, fotos));
  return { conteudo, problemas };
}

export function diretorioConteudo(): string {
  return path.join(process.cwd(), 'content');
}

const cache = new Map<string, Conteudo>();

/** Conteúdo validado. Lança `ErroConteudo` se houver qualquer erro. Em produção, lê uma vez só. */
export function obterConteudo(dir: string = diretorioConteudo()): Conteudo {
  const emCache = cache.get(dir);
  if (emCache) return emCache;
  const { conteudo, problemas } = lerConteudo(dir);
  const erros = problemas.filter((p) => p.nivel === 'erro');
  if (!conteudo || erros.length > 0) throw new ErroConteudo(erros);
  if (process.env.NODE_ENV === 'production') cache.set(dir, conteudo);
  return conteudo;
}
```

`src/lib/conteudo/teste-disco.ts`:
```ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { escreverConteudo } from './escrever';
import type { Conteudo } from './esquemas';

export function criarDiretorioTemporario(prefixo = 'catalogo-'): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefixo));
}

/** Grava o conteúdo e cria arquivos vazios para cada foto referenciada. */
export function escreverConteudoComFotos(dir: string, conteudo: Conteudo): void {
  escreverConteudo(dir, conteudo);
  fs.mkdirSync(path.join(dir, 'fotos'), { recursive: true });
  for (const produto of conteudo.produtos) {
    for (const foto of produto.fotos) fs.writeFileSync(path.join(dir, 'fotos', foto.arquivo), '');
  }
}
```

- [ ] **Step 8: Rodar os testes de leitura/gravação**

Run: `npm test -- src/lib/conteudo/carregar.test.ts`
Expected: PASS (8 testes).

- [ ] **Step 9: Criar o script de validação**

`scripts/validar-conteudo.ts`:
```ts
import path from 'node:path';
import { formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';

const dir = path.resolve(process.argv[2] ?? 'content');
const { conteudo, problemas } = lerConteudo(dir);
if (problemas.length > 0) console.log(formatarProblemas(problemas));
const erros = problemas.filter((p) => p.nivel === 'erro').length;
if (!conteudo || erros > 0) {
  console.error(`\n${erros} erro(s) no conteúdo. Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`Conteúdo válido: ${conteudo.produtos.length} produtos, ${problemas.length} aviso(s).`);
```

Acrescentar em `scripts` no `package.json`:
```json
"validar": "tsx scripts/validar-conteudo.ts"
```

Run: `npm run validar`
Expected: falha com `ERRO config.json: Arquivo não encontrado` (o conteúdo real só chega na Tarefa 6). Isso confirma que o script falha com código 1 quando há erro.

- [ ] **Step 10: Checar tipos e commitar**

Run: `npm run typecheck`
Expected: sem erros.

```bash
git add src/lib/conteudo/ scripts/validar-conteudo.ts package.json
git commit -m "feat: validação cruzada, leitura e gravação do conteúdo"
```

### Task 4: Consultas ao conteúdo e resumo da grade

**Files:**
- Create: `src/lib/conteudo/consultas.ts`
- Create: `src/lib/grade/resumo.ts`
- Test: `src/lib/conteudo/consultas.test.ts`, `src/lib/grade/resumo.test.ts`

**Interfaces:**
- Consumes: os tipos da Tarefa 2 e `conteudoExemplo` / `produtoExemplo` / `gradeTamanhoCor`.
- Produces (`consultas.ts`):
  - `type LinhaVisivel = { linha: Linha; numero: string; emBreve: boolean; quantidade: number }`;
  - `obterLinha(c, id)`, `obterCategoria(c, id)` e `obterProduto(c, id)` (cada um devolve o item ou `undefined`);
  - `produtosDaLinha(c, linhaId): Produto[]` (só ativos, por ordem da categoria, depois do produto, depois do nome);
  - `linhasVisiveis(c): LinhaVisivel[]` (numeradas "01", "02"… na ordem; incluem linhas sem produtos só se `emBreve`);
  - `categoriasDaLinha(c, linhaId): Categoria[]` (só as que têm produto ativo);
  - `resumoTexto(p: Produto, limite?: number): string`.
- Produces (`grade/resumo.ts`):
  - `rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string`;
  - `faixaReferencias(p: Produto): string | null`;
  - `type ResumoGrade = { nomePrincipal: string | null; principal: string | null; cores: Cor[]; secundarioTexto: string | null }`;
  - `resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade`.

**Regra da faixa de referências** (spec §6.3): as refs por variação têm prioridade sobre a ref geral.
- Com uma única ref distinta nas variações: `REF. x`.
- Com várias: `REFS. primeira–última`, na ordem dos valores e com travessão (–).
- Sem refs nas variações: `REF. <ref geral>`.
- Sem nenhuma ref: `null`.

- [ ] **Step 1: Escrever os testes das consultas (falhando)**

`src/lib/conteudo/consultas.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { categoriasDaLinha, linhasVisiveis, obterProduto, produtosDaLinha, resumoTexto } from './consultas';
import { conteudoExemplo, produtoExemplo } from './exemplo';

describe('linhasVisiveis', () => {
  it('numera as linhas na ordem e marca a linha sem produtos como "em breve"', () => {
    const visiveis = linhasVisiveis(conteudoExemplo());
    expect(visiveis.map((l) => [l.numero, l.linha.id, l.quantidade, l.emBreve])).toEqual([
      ['01', 'profissional', 2, false],
      ['02', 'pet', 1, false],
      ['03', 'pecuaria', 0, true],
    ]);
  });

  it('esconde linha sem produtos ativos que não está marcada como "em breve"', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.map((p) => (p.linha === 'pet' ? { ...p, ativo: false } : p));
    const visiveis = linhasVisiveis(c);
    expect(visiveis.map((l) => l.linha.id)).toEqual(['profissional', 'pecuaria']);
    expect(visiveis.map((l) => l.numero)).toEqual(['01', '02']);
  });

  it('mostra normalmente uma linha "em breve" que já tem produtos', () => {
    const c = conteudoExemplo();
    c.categorias.push({ id: 'bucais', linha: 'pecuaria', nome: 'Buçais', ordem: 1 });
    c.produtos.push(produtoExemplo({ id: 'bucal-teste', linha: 'pecuaria', categoria: 'bucais' }));
    expect(linhasVisiveis(c).find((l) => l.linha.id === 'pecuaria')).toMatchObject({ emBreve: false, quantidade: 1 });
  });
});

describe('produtosDaLinha', () => {
  it('ordena por categoria, depois pela ordem do produto, e ignora inativos', () => {
    const c = conteudoExemplo();
    c.produtos.push(
      produtoExemplo({ id: 'cinto-b', nome: 'Cinto B', linha: 'profissional', categoria: 'cintos-carpinteiro', ordem: 5 }),
      produtoExemplo({ id: 'cinto-inativo', linha: 'profissional', categoria: 'cintos-carpinteiro', ativo: false }),
    );
    expect(produtosDaLinha(c, 'profissional').map((p) => p.id)).toEqual(['cinto-b', 'cinto-teste', 'bainha-teste']);
  });
});

describe('categoriasDaLinha', () => {
  it('lista só as categorias da linha que têm produto ativo', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.map((p) => (p.id === 'bainha-teste' ? { ...p, ativo: false } : p));
    expect(categoriasDaLinha(c, 'profissional').map((cat) => cat.id)).toEqual(['cintos-carpinteiro']);
  });
});

describe('obterProduto', () => {
  it('encontra por id ou devolve undefined', () => {
    const c = conteudoExemplo();
    expect(obterProduto(c, 'cinto-teste')?.nome).toBe('Cinto Teste');
    expect(obterProduto(c, 'nao-existe')).toBeUndefined();
  });
});

describe('resumoTexto', () => {
  it('usa o resumo quando existe', () => {
    expect(resumoTexto(produtoExemplo({ resumo: 'Resumo curto.' }))).toBe('Resumo curto.');
  });

  it('usa o primeiro parágrafo da descrição quando o resumo está vazio', () => {
    const p = produtoExemplo({ resumo: '', descricao: 'Primeiro parágrafo.\n\nSegundo parágrafo.' });
    expect(resumoTexto(p)).toBe('Primeiro parágrafo.');
  });

  it('corta parágrafo longo no limite de uma palavra e acrescenta reticências', () => {
    const p = produtoExemplo({ resumo: '', descricao: 'palavra '.repeat(40).trim() });
    const resumo = resumoTexto(p, 30);
    expect(resumo).toBe('palavra palavra palavra…');
    expect(resumo.length).toBeLessThanOrEqual(30);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/conteudo/consultas.test.ts`
Expected: FAIL (`./consultas` não existe).

- [ ] **Step 3: Implementar as consultas**

`src/lib/conteudo/consultas.ts`:
```ts
import type { Categoria, Conteudo, Linha, Produto } from './esquemas';

export type LinhaVisivel = { linha: Linha; numero: string; emBreve: boolean; quantidade: number };

const porOrdem = <T extends { ordem: number }>(a: T, b: T) => a.ordem - b.ordem;

export function obterLinha(c: Conteudo, id: string): Linha | undefined {
  return c.linhas.find((l) => l.id === id);
}

export function obterCategoria(c: Conteudo, id: string): Categoria | undefined {
  return c.categorias.find((cat) => cat.id === id);
}

export function obterProduto(c: Conteudo, id: string): Produto | undefined {
  return c.produtos.find((p) => p.id === id);
}

export function produtosDaLinha(c: Conteudo, linhaId: string): Produto[] {
  const ordemCategoria = new Map(c.categorias.map((cat) => [cat.id, cat.ordem]));
  return c.produtos
    .filter((p) => p.ativo && p.linha === linhaId)
    .sort(
      (a, b) =>
        (ordemCategoria.get(a.categoria) ?? 0) - (ordemCategoria.get(b.categoria) ?? 0) ||
        a.ordem - b.ordem ||
        a.nome.localeCompare(b.nome, 'pt-BR'),
    );
}

export function linhasVisiveis(c: Conteudo): LinhaVisivel[] {
  return [...c.linhas]
    .sort(porOrdem)
    .map((linha) => ({ linha, quantidade: produtosDaLinha(c, linha.id).length }))
    .filter(({ linha, quantidade }) => quantidade > 0 || linha.emBreve)
    .map(({ linha, quantidade }, i) => ({
      linha,
      quantidade,
      emBreve: quantidade === 0,
      numero: String(i + 1).padStart(2, '0'),
    }));
}

export function categoriasDaLinha(c: Conteudo, linhaId: string): Categoria[] {
  const usadas = new Set(produtosDaLinha(c, linhaId).map((p) => p.categoria));
  return c.categorias.filter((cat) => cat.linha === linhaId && usadas.has(cat.id)).sort(porOrdem);
}

/** Resumo do produto (spec §6.2): o campo `resumo` ou o primeiro parágrafo truncado. */
export function resumoTexto(p: Produto, limite = 180): string {
  if (p.resumo.trim()) return p.resumo.trim();
  const primeiro = p.descricao.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
  if (primeiro.length <= limite) return primeiro;
  const corte = primeiro.slice(0, limite - 1);
  const ultimoEspaco = corte.lastIndexOf(' ');
  const base = ultimoEspaco > 0 ? corte.slice(0, ultimoEspaco) : corte;
  return `${base.replace(/[\s,.;:]+$/, '')}…`;
}
```

- [ ] **Step 4: Rodar os testes das consultas**

Run: `npm test -- src/lib/conteudo/consultas.test.ts`
Expected: PASS (9 testes).

- [ ] **Step 5: Escrever os testes do resumo da grade (falhando)**

`src/lib/grade/resumo.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { faixaReferencias, resumoGrade, rotuloValor } from './resumo';

const cores = conteudoExemplo().cores;
const semGrade: Grade = { principal: null, secundario: null, indisponiveis: [] };

describe('faixaReferencias', () => {
  it('mostra a faixa das refs das variações, na ordem dos valores', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
  });

  it('dá prioridade às refs das variações sobre a ref geral', () => {
    expect(faixaReferencias(produtoExemplo({ ref: '9999', grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
  });

  it('mostra REF. única quando só uma variação tem ref', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores = [{ id: 'n-02', rotulo: 'Nº 02', ref: '1593' }, { id: 'n-03', rotulo: 'Nº 03' }];
    grade.indisponiveis = [];
    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REF. 1593');
  });

  it('usa a ref geral quando as variações não têm ref', () => {
    expect(faixaReferencias(produtoExemplo({ ref: '1690', grade: semGrade }))).toBe('REF. 1690');
  });

  it('devolve null quando não há nenhuma ref', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: semGrade }))).toBeNull();
  });
});

describe('rotuloValor', () => {
  it('usa o nome da paleta para cores e o rótulo para textos', () => {
    const grade = gradeTamanhoCor();
    expect(rotuloValor(grade.secundario!, { id: 'azul' }, cores)).toBe('Azul');
    expect(rotuloValor(grade.principal!, grade.principal!.valores[0], cores)).toBe('Nº 02');
  });
});

describe('resumoGrade', () => {
  it('resume tamanho × cor como faixa de tamanhos + amostras', () => {
    expect(resumoGrade(gradeTamanhoCor(), cores)).toEqual({
      nomePrincipal: 'Tamanho',
      principal: 'Nº 02 a Nº 04',
      cores,
      secundarioTexto: null,
    });
  });

  it('mantém caracteres especiais dos rótulos (polegadas)', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Tamanho do facão', principal: '10" a 20"' });
  });

  it('lista o eixo secundário de texto separado por ponto médio', () => {
    const grade: Grade = {
      principal: { nome: 'Lado', tipo: 'texto', valores: [{ id: 'direita', rotulo: 'Direita' }] },
      secundario: { nome: 'Modelo', tipo: 'texto', valores: [{ id: 'tradicional', rotulo: 'Tradicional' }, { id: 'matao', rotulo: 'Matão' }] },
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toEqual({
      nomePrincipal: 'Lado',
      principal: 'Direita',
      cores: [],
      secundarioTexto: 'Tradicional · Matão',
    });
  });

  it('mostra só amostras quando o eixo principal é de cor', () => {
    const grade: Grade = {
      principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toEqual({ nomePrincipal: 'Cor', principal: null, cores: [cores[0]], secundarioTexto: null });
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test -- src/lib/grade/resumo.test.ts`
Expected: FAIL (`./resumo` não existe).

- [ ] **Step 7: Implementar o resumo da grade**

`src/lib/grade/resumo.ts`:
```ts
import type { Cor, Eixo, Grade, Produto, ValorEixo } from '../conteudo/esquemas';

export function rotuloValor(eixo: Eixo, valor: ValorEixo, cores: readonly Cor[]): string {
  if (eixo.tipo === 'cor') return cores.find((c) => c.id === valor.id)?.nome ?? valor.id;
  return valor.rotulo ?? valor.id;
}

export function faixaReferencias(p: Produto): string | null {
  const refs = (p.grade.principal?.valores ?? []).map((v) => v.ref).filter((r): r is string => Boolean(r));
  const distintas = new Set(refs);
  if (distintas.size === 1) return `REF. ${refs[0]}`;
  if (distintas.size > 1) return `REFS. ${refs[0]}–${refs[refs.length - 1]}`;
  return p.ref ? `REF. ${p.ref}` : null;
}

export type ResumoGrade = {
  nomePrincipal: string | null;
  principal: string | null;
  cores: Cor[];
  secundarioTexto: string | null;
};

function coresDoEixo(eixo: Eixo, cores: readonly Cor[]): Cor[] {
  return eixo.valores.map((v) => cores.find((c) => c.id === v.id)).filter((c): c is Cor => Boolean(c));
}

export function resumoGrade(grade: Grade, cores: readonly Cor[]): ResumoGrade {
  const resumo: ResumoGrade = { nomePrincipal: null, principal: null, cores: [], secundarioTexto: null };
  const { principal, secundario } = grade;
  if (principal) {
    resumo.nomePrincipal = principal.nome;
    if (principal.tipo === 'cor') {
      resumo.cores = coresDoEixo(principal, cores);
    } else {
      const rotulos = principal.valores.map((v) => rotuloValor(principal, v, cores));
      resumo.principal = rotulos.length > 1 ? `${rotulos[0]} a ${rotulos[rotulos.length - 1]}` : rotulos[0];
    }
  }
  if (secundario) {
    if (secundario.tipo === 'cor') resumo.cores = coresDoEixo(secundario, cores);
    else resumo.secundarioTexto = secundario.valores.map((v) => rotuloValor(secundario, v, cores)).join(' · ');
  }
  return resumo;
}
```

- [ ] **Step 8: Rodar os testes e commitar**

Run: `npm test -- src/lib/grade/resumo.test.ts`
Expected: PASS (10 testes).

```bash
git add src/lib/conteudo/consultas.ts src/lib/conteudo/consultas.test.ts src/lib/grade/
git commit -m "feat: consultas ao conteúdo e resumo da grade"
```

### Task 5: Pipeline de imagens

**Files:**
- Create: `src/lib/imagens/variantes.ts`
- Create: `src/lib/imagens/dimensoes.ts`
- Create: `scripts/imagens/variantes-sharp.ts`
- Create: `scripts/gerar-imagens.ts`
- Test: `src/lib/imagens/variantes.test.ts`, `src/lib/imagens/dimensoes.test.ts`, `scripts/imagens/variantes-sharp.test.ts`
- Modify: `package.json` (dependência `sharp` e script `imagens`)

**Interfaces:**
- Consumes: nada das tarefas anteriores.
- Produces (`src/lib/imagens/variantes.ts`):
  - `LARGURAS = [400, 800, 1200] as const` e `type Largura`;
  - `type Dimensoes = Record<string, { largura: number; altura: number }>`;
  - `baseFoto(arquivo)` (tira o `.jpg`);
  - `urlWebp(arquivo, largura)` → `/img/<base>-<largura>.webp`;
  - `srcSetWebp(arquivo)` → `"/img/<base>-400.webp 400w, …"`;
  - `urlOg(arquivo)` → `/img/<base>-og.jpg`.
- Produces (`src/lib/imagens/dimensoes.ts`):
  - `lerDimensoes(arquivo?: string): Dimensoes` (padrão `<cwd>/public/img/dimensoes.json`; devolve `{}` se o arquivo não existir);
  - `dimensoesDe(arquivo: string, dims?: Dimensoes): { largura; altura }` (padrão 1000 × 1000 quando não houver registro).
- Produces (`scripts/imagens/variantes-sharp.ts`):
  - `gerarVariantes(origem, destinoDir): Promise<{ largura; altura; gerados: string[] }>`;
  - `gerarTodas(fotosDir, destinoDir): Promise<Dimensoes>` (grava `dimensoes.json` e pula fotos cujas variantes já estão em dia).

A variante pré-tratada para o PDF (spec §5.4) fica para a fase 4.

- [ ] **Step 1: Instalar o sharp**

Run: `npm install -D sharp@0.35.5`
Expected: instalado sem erro, com binário pré-compilado para a plataforma.

- [ ] **Step 2: Escrever os testes das URLs e dimensões (falhando)**

`src/lib/imagens/variantes.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { baseFoto, srcSetWebp, urlOg, urlWebp } from './variantes';

describe('variantes de foto', () => {
  it('monta as URLs a partir do nome do arquivo', () => {
    expect(baseFoto('coleira-1a2b3c4d.jpg')).toBe('coleira-1a2b3c4d');
    expect(urlWebp('coleira-1a2b3c4d.jpg', 800)).toBe('/img/coleira-1a2b3c4d-800.webp');
    expect(urlOg('coleira-1a2b3c4d.jpg')).toBe('/img/coleira-1a2b3c4d-og.jpg');
  });

  it('monta o srcset com as três larguras', () => {
    expect(srcSetWebp('coleira-1a2b3c4d.jpg')).toBe(
      '/img/coleira-1a2b3c4d-400.webp 400w, /img/coleira-1a2b3c4d-800.webp 800w, /img/coleira-1a2b3c4d-1200.webp 1200w',
    );
  });
});
```

`src/lib/imagens/dimensoes.test.ts`:
```ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { dimensoesDe, lerDimensoes } from './dimensoes';

describe('dimensões das fotos', () => {
  it('lê o arquivo gerado pelo pipeline', () => {
    const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dims-')), 'dimensoes.json');
    fs.writeFileSync(arquivo, JSON.stringify({ 'a-00000001.jpg': { largura: 800, altura: 600 } }));
    expect(lerDimensoes(arquivo)).toEqual({ 'a-00000001.jpg': { largura: 800, altura: 600 } });
  });

  it('devolve objeto vazio quando o arquivo não existe', () => {
    expect(lerDimensoes(path.join(os.tmpdir(), 'nao-existe', 'dimensoes.json'))).toEqual({});
  });

  it('usa 1000 × 1000 quando a foto não está registrada', () => {
    expect(dimensoesDe('x.jpg', {})).toEqual({ largura: 1000, altura: 1000 });
    expect(dimensoesDe('a.jpg', { 'a.jpg': { largura: 300, altura: 500 } })).toEqual({ largura: 300, altura: 500 });
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/lib/imagens`
Expected: FAIL (módulos não existem).

- [ ] **Step 4: Implementar URLs e dimensões**

`src/lib/imagens/variantes.ts`:
```ts
export const LARGURAS = [400, 800, 1200] as const;
export type Largura = (typeof LARGURAS)[number];
export type Dimensoes = Record<string, { largura: number; altura: number }>;

export function baseFoto(arquivo: string): string {
  return arquivo.replace(/\.jpg$/i, '');
}

export function urlWebp(arquivo: string, largura: Largura): string {
  return `/img/${baseFoto(arquivo)}-${largura}.webp`;
}

export function srcSetWebp(arquivo: string): string {
  return LARGURAS.map((l) => `${urlWebp(arquivo, l)} ${l}w`).join(', ');
}

export function urlOg(arquivo: string): string {
  return `/img/${baseFoto(arquivo)}-og.jpg`;
}
```

`src/lib/imagens/dimensoes.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import type { Dimensoes } from './variantes';

const PADRAO = { largura: 1000, altura: 1000 };

export function lerDimensoes(arquivo = path.join(process.cwd(), 'public', 'img', 'dimensoes.json')): Dimensoes {
  if (!fs.existsSync(arquivo)) return {};
  return JSON.parse(fs.readFileSync(arquivo, 'utf8')) as Dimensoes;
}

export function dimensoesDe(arquivo: string, dims: Dimensoes = lerDimensoes()): { largura: number; altura: number } {
  return dims[arquivo] ?? PADRAO;
}
```

- [ ] **Step 5: Rodar os testes de URLs e dimensões**

Run: `npm test -- src/lib/imagens`
Expected: PASS (5 testes).

- [ ] **Step 6: Escrever os testes da geração com sharp (falhando)**

`scripts/imagens/variantes-sharp.test.ts`:
```ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { gerarTodas, gerarVariantes } from './variantes-sharp';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'imagens-'));

async function criarJpg(arquivo: string, largura: number, altura: number) {
  await sharp({ create: { width: largura, height: altura, channels: 3, background: { r: 200, g: 120, b: 60 } } })
    .jpeg()
    .toFile(arquivo);
}

async function tamanho(arquivo: string): Promise<[number | undefined, number | undefined]> {
  const meta = await sharp(arquivo).metadata();
  return [meta.width, meta.height];
}

describe('gerarVariantes', () => {
  it('gera WebP em 400, 800 e 1200 px e um JPG de compartilhamento', async () => {
    const dir = tmp();
    const origem = path.join(dir, 'cinto-0a1b2c3d.jpg');
    await criarJpg(origem, 1600, 1200);
    const saida = path.join(dir, 'img');

    const resultado = await gerarVariantes(origem, saida);

    expect(resultado).toMatchObject({ largura: 1600, altura: 1200 });
    expect(resultado.gerados).toHaveLength(4);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-400.webp'))).toEqual([400, 300]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-800.webp'))).toEqual([800, 600]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-1200.webp'))).toEqual([1200, 900]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-og.jpg'))).toEqual([1200, 900]);
  });

  it('não amplia foto pequena nem distorce foto em pé', async () => {
    const dir = tmp();
    const origem = path.join(dir, 'retrato-0a1b2c3d.jpg');
    await criarJpg(origem, 300, 500);

    const resultado = await gerarVariantes(origem, path.join(dir, 'img'));

    expect(resultado).toMatchObject({ largura: 300, altura: 500 });
    for (const sufixo of ['400.webp', '800.webp', '1200.webp', 'og.jpg']) {
      expect(await tamanho(path.join(dir, 'img', `retrato-0a1b2c3d-${sufixo}`))).toEqual([300, 500]);
    }
  });
});

describe('gerarTodas', () => {
  it('processa a pasta, grava dimensoes.json e não refaz fotos já processadas', async () => {
    const dir = tmp();
    const fotos = path.join(dir, 'fotos');
    fs.mkdirSync(fotos);
    await criarJpg(path.join(fotos, 'a-00000001.jpg'), 800, 600);
    const saida = path.join(dir, 'img');

    const dims = await gerarTodas(fotos, saida);

    expect(dims).toEqual({ 'a-00000001.jpg': { largura: 800, altura: 600 } });
    expect(JSON.parse(fs.readFileSync(path.join(saida, 'dimensoes.json'), 'utf8'))).toEqual(dims);
    const antes = fs.statSync(path.join(saida, 'a-00000001-400.webp')).mtimeMs;
    await gerarTodas(fotos, saida);
    expect(fs.statSync(path.join(saida, 'a-00000001-400.webp')).mtimeMs).toBe(antes);
  });

  it('funciona com a pasta de fotos vazia ou ausente', async () => {
    const dir = tmp();
    expect(await gerarTodas(path.join(dir, 'nao-existe'), path.join(dir, 'img'))).toEqual({});
    expect(fs.existsSync(path.join(dir, 'img', 'dimensoes.json'))).toBe(true);
  });
});
```

- [ ] **Step 7: Rodar e ver falhar**

Run: `npm test -- scripts/imagens`
Expected: FAIL (`./variantes-sharp` não existe).

- [ ] **Step 8: Implementar a geração**

`scripts/imagens/variantes-sharp.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { baseFoto, LARGURAS, type Dimensoes } from '../../src/lib/imagens/variantes';

export type ResultadoVariantes = { largura: number; altura: number; gerados: string[] };

async function dimensoesDaOrigem(origem: string): Promise<{ largura: number; altura: number }> {
  const meta = await sharp(origem).metadata();
  if (!meta.width || !meta.height) throw new Error(`Não foi possível ler as dimensões de ${origem}`);
  return { largura: meta.width, altura: meta.height };
}

export async function gerarVariantes(origem: string, destinoDir: string): Promise<ResultadoVariantes> {
  fs.mkdirSync(destinoDir, { recursive: true });
  const base = baseFoto(path.basename(origem));
  const gerados: string[] = [];
  for (const largura of LARGURAS) {
    const saida = path.join(destinoDir, `${base}-${largura}.webp`);
    await sharp(origem).rotate().resize({ width: largura, withoutEnlargement: true }).webp({ quality: 80 }).toFile(saida);
    gerados.push(saida);
  }
  const og = path.join(destinoDir, `${base}-og.jpg`);
  await sharp(origem).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(og);
  gerados.push(og);
  return { ...(await dimensoesDaOrigem(origem)), gerados };
}

export async function gerarTodas(fotosDir: string, destinoDir: string): Promise<Dimensoes> {
  fs.mkdirSync(destinoDir, { recursive: true });
  const arquivos = fs.existsSync(fotosDir) ? fs.readdirSync(fotosDir).filter((f) => f.endsWith('.jpg')).sort() : [];
  const dimensoes: Dimensoes = {};
  for (const arquivo of arquivos) {
    const origem = path.join(fotosDir, arquivo);
    const ultimaVariante = path.join(destinoDir, `${baseFoto(arquivo)}-og.jpg`);
    const emDia = fs.existsSync(ultimaVariante) && fs.statSync(ultimaVariante).mtimeMs >= fs.statSync(origem).mtimeMs;
    if (emDia) {
      dimensoes[arquivo] = await dimensoesDaOrigem(origem);
      continue;
    }
    const { largura, altura } = await gerarVariantes(origem, destinoDir);
    dimensoes[arquivo] = { largura, altura };
  }
  fs.writeFileSync(path.join(destinoDir, 'dimensoes.json'), `${JSON.stringify(dimensoes, null, 2)}\n`);
  return dimensoes;
}
```

`scripts/gerar-imagens.ts`:
```ts
import path from 'node:path';
import { gerarTodas } from './imagens/variantes-sharp';

const dimensoes = await gerarTodas(path.resolve('content/fotos'), path.resolve('public/img'));
console.log(`Imagens prontas: ${Object.keys(dimensoes).length} foto(s).`);
```

Acrescentar em `scripts` no `package.json`:
```json
"imagens": "tsx scripts/gerar-imagens.ts"
```

- [ ] **Step 9: Rodar os testes, checar tipos e commitar**

Run: `npm test -- scripts/imagens src/lib/imagens`
Expected: PASS (9 testes).

Run: `npm run typecheck`
Expected: sem erros.

```bash
git add src/lib/imagens/ scripts/imagens/ scripts/gerar-imagens.ts package.json package-lock.json
git commit -m "feat: pipeline de variantes das fotos com dimensões"
```

### Task 6: Importação do protótipo com curadoria

**Files:**
- Create: `scripts/importar/tipos.ts`
- Create: `scripts/importar/transformar.ts`
- Create: `scripts/importar/__fixtures__/raspado-mini.json`
- Create: `scripts/importar/curadoria.ts`
- Create: `scripts/importar/fotos.ts`
- Create: `scripts/importar-prototipo.ts`
- Create (gerado pelo script): `content/config.json`, `content/linhas.json`, `content/categorias.json`, `content/cores.json`, `content/produtos/*.json` (16) e `content/fotos/*.jpg` (16)
- Test: `scripts/importar/transformar.test.ts`, `scripts/importar/curadoria.test.ts`, `scripts/importar/fotos.test.ts`
- Modify: `package.json` (script `importar`)

**Interfaces:**
- Consumes:
  - `slugify` (Tarefa 1);
  - os tipos e esquemas (Tarefa 2);
  - `validarConteudo` e `escreverConteudo` (Tarefa 3);
  - `conteudoExemplo` e `gradeTamanhoCor` (nos testes).
- Produces:
  - **tipos:** `ProdutoRaspado`, `DadosRaspados`, `CuradoriaProduto`, `Agrupamento`, `Curadoria`, `FotoAImportar` e `PlanoImportacao`;
  - `refDoSku(sku): string`;
  - `limparDescricao(texto): string`;
  - `planejarImportacao(dados, curadoria, gerarSufixo: () => string): PlanoImportacao`;
  - `curadoria: Curadoria` e `IDS_ESPERADOS: readonly string[]`;
  - `converterFoto(origem, destino): Promise<void>`;
  - o diretório `content/` com os dados reais.

**Regras** (spec §6.5, já com a emenda dos guias de tamanho):
- id = `slug` do protótipo;
- ref geral = SKU sem `PAI`;
- as 13 coleiras de polipropileno viram o produto `coleira-dupla-de-polipropileno`, com ref geral `null` e a foto do nº 02;
- o guia de tamanhos sai da descrição;
- `conforoto` vira `conforto`;
- um `;` ou `:` colado em letra maiúscula ganha quebra de linha.

**Origem dos dados da curadoria:** os nomes, resumos, fichas, grades, pontos de anatomia e marcadores `revisar` vêm das descrições lidas no `scraped-data.json` durante a escrita deste plano. Não acrescentar nada que não esteja lá.

- [ ] **Step 1: Criar os tipos**

`scripts/importar/tipos.ts`:
```ts
import type {
  Categoria,
  Config,
  Conteudo,
  Cor,
  Grade,
  ItemFicha,
  Linha,
  MarcadorRevisar,
  Ponto,
} from '../../src/lib/conteudo/esquemas';

export type ProdutoRaspado = { slug: string; nome: string; sku: string; descricao: string; imagens: string[] };
export type DadosRaspados = { produtos: ProdutoRaspado[] };

export type CuradoriaProduto = {
  nome: string;
  categoria: string;
  ordem: number;
  resumo: string;
  ficha: ItemFicha[];
  grade?: Grade;
  revisar: MarcadorRevisar[];
  pontos?: Ponto[];
};

/** Produtos do protótipo cujo slug começa com `prefixoSlug` viram um só produto `id`. */
export type Agrupamento = { id: string; prefixoSlug: string; fotoDe: string };

export type Curadoria = {
  config: Config;
  linhas: Linha[];
  categorias: Categoria[];
  cores: Cor[];
  agrupamentos: Agrupamento[];
  produtos: Record<string, CuradoriaProduto>;
};

/** `origem` é o caminho da imagem dentro de `public/` do protótipo (ex.: `/produtos/x.png`). */
export type FotoAImportar = { origem: string; destino: string };
export type PlanoImportacao = { conteudo: Conteudo; fotos: FotoAImportar[] };
```

- [ ] **Step 2: Criar o fixture e escrever os testes da transformação (falhando)**

`scripts/importar/__fixtures__/raspado-mini.json`:
```json
{
  "produtos": [
    {
      "slug": "cinto-para-carpinteiro-couro-cromo-e-polipropileno",
      "nome": "Cinto Para Carpinteiro Em Couro Curtido Cromo Com Cinta de Polipropileno",
      "sku": "1727",
      "imagens": ["/produtos/cinto-para-carpinteiro-couro-cromo-e-polipropileno-1.jpg"],
      "descricao": "Cinto para uso profissional.\n\nCuidados com o produto:A limpeza deve ser feita com pano levemente umedecido."
    },
    {
      "slug": "coleira-de-couro-cromo-sem-destorcedor",
      "nome": "Coleira de Couro Curtido em Cromo Sem Destorcedor",
      "sku": "1656PAI",
      "imagens": ["/produtos/coleira-de-couro-cromo-sem-destorcedor-1.jpg"],
      "descricao": "Coleira resistente, oferecendo durabilidade e conforoto para o seu cão.\nCaracterísticas:\n\nDesign clássico;\n\nGuia de tamanhos.\nTam. 2: 29cm de comprimento;\nTam. 3: 31cm comprimento."
    },
    {
      "slug": "coleira-dupla-de-polipropileno-no-03",
      "nome": "Coleira Dupla de Polipropileno nº 03 para Cachorros",
      "sku": "1594",
      "imagens": ["/produtos/coleira-dupla-de-polipropileno-no-03-1.png"],
      "descricao": "Coleira Dupla de Polipropileno é a escolha ideal!\nGuia de tamanhos\nTam. 03: 1,5cm (largura) x 36cm (comprimento)"
    },
    {
      "slug": "coleira-dupla-de-polipropileno-no-02",
      "nome": "Coleira Dupla de Polipropileno nº 02 para Cachorros",
      "sku": "1593",
      "imagens": ["/produtos/coleira-dupla-de-polipropileno-no-02-1.png"],
      "descricao": "Coleira Dupla de Polipropileno é a escolha ideal!\nGuia de tamanhos\nTam. 02: 1,5cm (largura) x 33cm (comprimento)"
    }
  ]
}
```

`scripts/importar/transformar.test.ts`:
```ts
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor } from '../../src/lib/conteudo/exemplo';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import type { Curadoria, DadosRaspados } from './tipos';
import { limparDescricao, planejarImportacao, refDoSku } from './transformar';

const dados = JSON.parse(
  fs.readFileSync(new URL('./__fixtures__/raspado-mini.json', import.meta.url), 'utf8'),
) as DadosRaspados;

function curadoriaMini(): Curadoria {
  const base = conteudoExemplo();
  return {
    config: {
      ...base.config,
      catalogo: { ...base.config.catalogo, destaqueInicio: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno' },
    },
    linhas: base.linhas,
    categorias: base.categorias,
    cores: base.cores,
    agrupamentos: [
      {
        id: 'coleira-dupla-de-polipropileno',
        prefixoSlug: 'coleira-dupla-de-polipropileno-no-',
        fotoDe: 'coleira-dupla-de-polipropileno-no-02',
      },
    ],
    produtos: {
      'cinto-para-carpinteiro-couro-cromo-e-polipropileno': {
        nome: 'Cinto Teste',
        categoria: 'cintos-carpinteiro',
        ordem: 10,
        resumo: 'Resumo.',
        ficha: [],
        revisar: [],
        pontos: [{ x: 72, y: 54, texto: 'Porta-pregos' }],
      },
      'coleira-de-couro-cromo-sem-destorcedor': {
        nome: 'Coleira Cromo',
        categoria: 'coleiras',
        ordem: 20,
        resumo: 'Resumo.',
        ficha: [],
        revisar: ['referencia'],
      },
      'coleira-dupla-de-polipropileno': {
        nome: 'Coleira PP',
        categoria: 'coleiras',
        ordem: 30,
        resumo: 'Resumo.',
        ficha: [],
        revisar: ['cores'],
        grade: gradeTamanhoCor(),
      },
    },
  };
}

const plano = () => planejarImportacao(dados, curadoriaMini(), () => 'abcd1234');

describe('refDoSku', () => {
  it('tira o sufixo PAI', () => {
    expect(refDoSku('1656PAI')).toBe('1656');
    expect(refDoSku('1727')).toBe('1727');
  });
});

describe('limparDescricao', () => {
  it('remove o guia de tamanhos e corrige "conforoto"', () => {
    const texto = limparDescricao(dados.produtos[1].descricao);
    expect(texto).toBe('Coleira resistente, oferecendo durabilidade e conforto para o seu cão.\nCaracterísticas:\n\nDesign clássico;');
  });

  it('quebra a linha quando ";" ou ":" está colado em letra maiúscula', () => {
    expect(limparDescricao('Cuidados:Limpe;Guarde')).toBe('Cuidados:\nLimpe;\nGuarde');
  });

  it('corta o guia que começa direto em "Tam."', () => {
    expect(limparDescricao('Texto.\n\nTam. 8: 51cm comprimento;')).toBe('Texto.');
  });
});

describe('planejarImportacao', () => {
  it('gera um produto por slug e agrupa as coleiras de polipropileno', () => {
    expect(plano().conteudo.produtos.map((p) => p.id)).toEqual([
      'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
      'coleira-de-couro-cromo-sem-destorcedor',
      'coleira-dupla-de-polipropileno',
    ]);
  });

  it('usa a curadoria, a ref sem PAI e a categoria certa', () => {
    const coleira = plano().conteudo.produtos.find((p) => p.id === 'coleira-de-couro-cromo-sem-destorcedor')!;
    expect(coleira).toMatchObject({
      nome: 'Coleira Cromo',
      linha: 'pet',
      categoria: 'coleiras',
      ref: '1656',
      revisar: ['referencia'],
      ativo: true,
      pdfPaginaInteira: false,
    });
    expect(coleira.descricao).not.toMatch(/Tam\./);
  });

  it('o produto agrupado não tem ref geral e usa a foto do nº 02', () => {
    const p = plano();
    const pp = p.conteudo.produtos.find((x) => x.id === 'coleira-dupla-de-polipropileno')!;
    expect(pp.ref).toBeNull();
    expect(pp.descricao).toBe('Coleira Dupla de Polipropileno é a escolha ideal!');
    expect(p.fotos).toContainEqual({
      origem: '/produtos/coleira-dupla-de-polipropileno-no-02-1.png',
      destino: 'coleira-dupla-de-polipropileno-abcd1234.jpg',
    });
  });

  it('nomeia as fotos como <id>-<sufixo>.jpg, com alt = nome e pontos da curadoria', () => {
    const cinto = plano().conteudo.produtos.find((p) => p.id === 'cinto-para-carpinteiro-couro-cromo-e-polipropileno')!;
    expect(cinto.fotos).toEqual([
      {
        arquivo: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno-abcd1234.jpg',
        alt: 'Cinto Teste',
        pontos: [{ x: 72, y: 54, texto: 'Porta-pregos' }],
      },
    ]);
  });

  it('gera conteúdo sem erros de validação', () => {
    const p = plano();
    const erros = validarConteudo(p.conteudo, new Set(p.fotos.map((f) => f.destino))).filter((x) => x.nivel === 'erro');
    expect(erros).toEqual([]);
  });

  it('falha com mensagem clara quando falta curadoria', () => {
    const curadoria = curadoriaMini();
    delete curadoria.produtos['coleira-de-couro-cromo-sem-destorcedor'];
    expect(() => planejarImportacao(dados, curadoria, () => 'abcd1234')).toThrow(
      'Produto sem curadoria: coleira-de-couro-cromo-sem-destorcedor',
    );
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- scripts/importar/transformar.test.ts`
Expected: FAIL (`./transformar` não existe).

- [ ] **Step 4: Implementar a transformação**

`scripts/importar/transformar.ts`:
```ts
import type { Produto } from '../../src/lib/conteudo/esquemas';
import type { Curadoria, DadosRaspados, FotoAImportar, PlanoImportacao, ProdutoRaspado } from './tipos';

export function refDoSku(sku: string): string {
  return sku.replace(/PAI$/i, '');
}

export function limparDescricao(texto: string): string {
  let t = texto.replace(/\r\n?/g, '\n');
  const inicioGuia = t.search(/^[ \t]*(?:Guia de tamanhos|Tam\.\s*\d+\s*:)/im);
  if (inicioGuia >= 0) t = t.slice(0, inicioGuia);
  return t
    .replace(/conforoto/g, 'conforto')
    .replace(/([;:])(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g, '$1\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function montarProduto(
  id: string,
  bruto: ProdutoRaspado,
  ref: string | null,
  curadoria: Curadoria,
  gerarSufixo: () => string,
  fotos: FotoAImportar[],
): Produto {
  const cur = curadoria.produtos[id];
  if (!cur) throw new Error(`Produto sem curadoria: ${id}`);
  const categoria = curadoria.categorias.find((c) => c.id === cur.categoria);
  if (!categoria) throw new Error(`Categoria desconhecida na curadoria de ${id}: ${cur.categoria}`);
  const origem = bruto.imagens[0];
  if (!origem) throw new Error(`Produto sem foto no protótipo: ${id}`);
  const arquivo = `${id}-${gerarSufixo()}.jpg`;
  fotos.push({ origem, destino: arquivo });
  return {
    id,
    nome: cur.nome,
    linha: categoria.linha,
    categoria: categoria.id,
    ordem: cur.ordem,
    ativo: true,
    ref,
    resumo: cur.resumo,
    descricao: limparDescricao(bruto.descricao),
    ficha: cur.ficha,
    fotos: [{ arquivo, alt: cur.nome, pontos: cur.pontos ?? [] }],
    grade: cur.grade ?? { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: cur.revisar,
  };
}

export function planejarImportacao(
  dados: DadosRaspados,
  curadoria: Curadoria,
  gerarSufixo: () => string,
): PlanoImportacao {
  const fotos: FotoAImportar[] = [];
  const produtos: Produto[] = [];
  const grupos = new Map<string, ProdutoRaspado[]>();

  for (const bruto of dados.produtos) {
    const grupo = curadoria.agrupamentos.find((g) => bruto.slug.startsWith(g.prefixoSlug));
    if (grupo) {
      grupos.set(grupo.id, [...(grupos.get(grupo.id) ?? []), bruto]);
      continue;
    }
    produtos.push(montarProduto(bruto.slug, bruto, refDoSku(bruto.sku), curadoria, gerarSufixo, fotos));
  }

  for (const grupo of curadoria.agrupamentos) {
    const membros = grupos.get(grupo.id);
    if (!membros?.length) continue;
    const base = membros.find((m) => m.slug === grupo.fotoDe) ?? membros[0];
    produtos.push(montarProduto(grupo.id, base, null, curadoria, gerarSufixo, fotos));
  }

  produtos.sort((a, b) => a.id.localeCompare(b.id));
  const { config, linhas, categorias, cores } = curadoria;
  return { conteudo: { config, linhas, categorias, cores, produtos }, fotos };
}
```

- [ ] **Step 5: Rodar os testes da transformação**

Run: `npm test -- scripts/importar/transformar.test.ts`
Expected: PASS (10 testes).

- [ ] **Step 6: Escrever os testes da curadoria real (falhando)**

`scripts/importar/curadoria.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { esquemaProduto, type Conteudo, type Produto } from '../../src/lib/conteudo/esquemas';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import { curadoria, IDS_ESPERADOS } from './curadoria';

function produtosDaCuradoria(): Produto[] {
  return Object.entries(curadoria.produtos).map(([id, c]) => ({
    id,
    nome: c.nome,
    linha: curadoria.categorias.find((cat) => cat.id === c.categoria)?.linha ?? 'inexistente',
    categoria: c.categoria,
    ordem: c.ordem,
    ativo: true,
    ref: null,
    resumo: c.resumo,
    descricao: 'Descrição.',
    ficha: c.ficha,
    fotos: [{ arquivo: `${id}-00000000.jpg`, alt: c.nome, pontos: c.pontos ?? [] }],
    grade: c.grade ?? { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: c.revisar,
  }));
}

describe('curadoria', () => {
  it('cobre exatamente os 16 produtos do protótipo', () => {
    expect(Object.keys(curadoria.produtos).sort()).toEqual([...IDS_ESPERADOS].sort());
  });

  it('gera produtos válidos e conteúdo sem erros', () => {
    const produtos = produtosDaCuradoria();
    for (const p of produtos) expect(esquemaProduto.safeParse(p).success, p.id).toBe(true);
    const conteudo: Conteudo = {
      config: curadoria.config,
      linhas: curadoria.linhas,
      categorias: curadoria.categorias,
      cores: curadoria.cores,
      produtos,
    };
    const fotos = new Set(produtos.map((p) => p.fotos[0].arquivo));
    expect(validarConteudo(conteudo, fotos).filter((p) => p.nivel === 'erro')).toEqual([]);
  });

  it('usa as medidas do guia de cada coleira de polipropileno', () => {
    const grade = curadoria.produtos['coleira-dupla-de-polipropileno'].grade!;
    expect(grade.principal!.valores).toHaveLength(13);
    expect(grade.principal!.valores[0]).toEqual({ id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' });
    expect(grade.principal!.valores[12]).toEqual({ id: 'n-14', rotulo: 'Nº 14', medida: '4 × 81 cm', ref: '1782' });
    expect(grade.secundario!.valores).toHaveLength(8);
  });

  it('usa o guia de tamanhos das coleiras de couro', () => {
    const semDestorcedor = curadoria.produtos['coleira-de-couro-cromo-sem-destorcedor'].grade!.principal!.valores;
    expect(semDestorcedor.map((v) => v.rotulo)).toEqual(
      ['Nº 02', 'Nº 03', 'Nº 04', 'Nº 05', 'Nº 06', 'Nº 07', 'Nº 08', 'Nº 09', 'Nº 10', 'Nº 11', 'Nº 12', 'Nº 13'],
    );
    expect(semDestorcedor[0].medida).toBe('29 cm');
    const dupla = curadoria.produtos['coleira-de-couro-dupla-com-destorcedor'].grade!.principal!.valores;
    expect(dupla.map((v) => v.medida)).toEqual(['51 cm', '56 cm', '62 cm', '65 cm', '77 cm', '83 cm']);
  });

  it('marca para revisão as divergências da fonte, sem incluir o item duvidoso na ficha', () => {
    for (const id of ['cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno', 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro']) {
      expect(curadoria.produtos[id].revisar).toContain('ficha');
      expect(curadoria.produtos[id].ficha.map((i) => i.rotulo)).not.toContain('Cinta');
    }
    const cromo = curadoria.produtos['coleira-de-couro-cromo-com-destorcedor'];
    expect(cromo.revisar).toContain('ficha');
    expect(cromo.ficha.map((i) => i.rotulo)).not.toContain('Couro');
  });

  it('mantém fichas com até 6 itens e põe 3 pontos de anatomia no produto em destaque', () => {
    for (const [id, c] of Object.entries(curadoria.produtos)) expect(c.ficha.length, id).toBeLessThanOrEqual(6);
    expect(curadoria.produtos[curadoria.config.catalogo.destaqueInicio].pontos).toHaveLength(3);
  });
});
```

- [ ] **Step 7: Rodar e ver falhar**

Run: `npm test -- scripts/importar/curadoria.test.ts`
Expected: FAIL (`./curadoria` não existe).

- [ ] **Step 8: Escrever a curadoria**

`scripts/importar/curadoria.ts`:
```ts
import type { Grade, ItemFicha, Ponto, ValorEixo } from '../../src/lib/conteudo/esquemas';
import { slugify } from '../../src/lib/texto/slug';
import type { Curadoria } from './tipos';

export const IDS_ESPERADOS = [
  'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
  'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno',
  'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro',
  'cinto-para-carpinteiro-couro-e-polipropileno',
  'cinto-para-eletricista-rebitado-couro-natural',
  'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
  'cinto-para-eletricista-em-couro-cromo',
  'cinto-para-eletricista-rebitado',
  'bainha-couro-para-facao',
  'bainha-de-facao-esquerda',
  'coleira-de-couro-dupla-com-destorcedor',
  'coleira-de-couro-cromo-com-destorcedor',
  'coleira-de-couro-natural-atanado-com-destorcedor',
  'coleira-de-couro-cromo-sem-destorcedor',
  'coleira-de-couro-natural-sem-destorcedor',
  'coleira-dupla-de-polipropileno',
] as const;

// ---- Grades montadas a partir dos guias de tamanho das descrições ----

function rotuloTamanho(n: number): string {
  return `Nº ${String(n).padStart(2, '0')}`;
}

/** Comprimento de cada tamanho das coleiras de couro (guia das refs. 1656, 12, 1672, 1667 e 1563). */
const COMPRIMENTO_COURO: Record<number, string> = {
  2: '29 cm', 3: '31 cm', 4: '34 cm', 5: '39 cm', 6: '43 cm', 7: '46 cm',
  8: '51 cm', 9: '56 cm', 10: '62 cm', 11: '65 cm', 12: '77 cm', 13: '83 cm',
};

function gradeCouro(de: number, ate: number): Grade {
  const valores: ValorEixo[] = [];
  for (let n = de; n <= ate; n += 1) {
    valores.push({ id: slugify(rotuloTamanho(n)), rotulo: rotuloTamanho(n), medida: COMPRIMENTO_COURO[n] });
  }
  return { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] };
}

/** Facões compatíveis listados nas descrições das bainhas (e estampados na foto). */
const GRADE_BAINHA: Grade = {
  principal: {
    nome: 'Tamanho do facão',
    tipo: 'texto',
    valores: [10, 12, 14, 16, 18, 20].map((pol) => ({ id: String(pol), rotulo: `${pol}"` })),
  },
  secundario: null,
  indisponiveis: [],
};

/** [tamanho, ref do SKU, largura × comprimento do guia de cada SKU]. */
const POLIPROPILENO: [number, string, string][] = [
  [2, '1593', '1,5 × 33 cm'], [3, '1594', '1,5 × 36 cm'], [4, '1595', '2 × 40 cm'], [5, '1596', '2 × 47 cm'],
  [6, '1597', '2,5 × 47 cm'], [7, '1598', '2,5 × 50 cm'], [8, '1599', '3 × 55 cm'], [9, '1600', '3 × 60 cm'],
  [10, '1601', '4 × 65 cm'], [11, '1602', '4 × 68 cm'], [12, '1603', '4 × 73 cm'], [13, '1784', '4 × 77 cm'],
  [14, '1782', '4 × 81 cm'],
];

const GRADE_POLIPROPILENO: Grade = {
  principal: {
    nome: 'Tamanho',
    tipo: 'texto',
    valores: POLIPROPILENO.map(([n, ref, medida]) => ({ id: slugify(rotuloTamanho(n)), rotulo: rotuloTamanho(n), medida, ref })),
  },
  secundario: {
    nome: 'Cor',
    tipo: 'cor',
    valores: ['preto', 'amarelo', 'verde-musgo', 'azul', 'vermelho', 'lilas', 'rosa', 'verde'].map((id) => ({ id })),
  },
  indisponiveis: [],
};

// ---- Fichas (só fatos presentes nas descrições) ----

const COMPARTIMENTOS_CARPINTEIRO: ItemFicha[] = [
  { rotulo: 'Compartimentos', valor: '3, reforçados' },
  { rotulo: 'Porta-pregos', valor: 'Suporta mais de 1 kg' },
];

const CINTA_POLIPROPILENO_FIVELA: ItemFicha[] = [
  { rotulo: 'Cinta', valor: 'Polipropileno com fivela de metal' },
  { rotulo: 'Medidas da cinta', valor: '~2 mm × 40 mm × 1,2 m (espessura × largura × comprimento)' },
];

const DIVISORIAS_ELETRICISTA: ItemFicha[] = [
  { rotulo: 'Divisórias', valor: 'Diversas, externas' },
  { rotulo: 'Compartimento', valor: '1, com profundidade' },
];

const FICHA_BAINHA: ItemFicha[] = [
  { rotulo: 'Couro', valor: 'Atanado natural (curtido em tanino, sem tingimento)' },
  { rotulo: 'Espessura', valor: '~2,5 mm' },
  { rotulo: 'Costura', valor: 'Lateral, com linha sintética resistente à umidade' },
  { rotulo: 'Fixação', valor: 'Suporte móvel, removível sem desafivelar a cinta' },
  { rotulo: 'Compatibilidade', valor: 'Facão para mato Tramontina de 10" a 20"' },
];

/** Pontos de anatomia sobre a foto vestida da ref. 1727 (coordenadas em % da imagem). */
const PONTOS_1727: Ponto[] = [
  { x: 72, y: 54, texto: 'Porta-pregos · suporta mais de 1 kg' },
  { x: 42, y: 51, texto: '3 compartimentos em couro cromo' },
  { x: 55, y: 38, texto: 'Cinta de polipropileno · 40 mm × 1,2 m' },
];

export const curadoria: Curadoria = {
  config: {
    loja: {
      nome: 'Real Acessórios',
      fundacao: 1988,
      whatsapp: '554935552636',
      telefone: '(49) 3555-2636',
      email: 'atendimento@realacessoriosloja.com.br',
      endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
      instagram: 'https://www.instagram.com/realacessorios.sc/',
      facebook: 'https://www.facebook.com/realacessorios.sc',
    },
    catalogo: {
      edicao: '2026',
      titulo: 'Feito para o trabalho.',
      subtitulo: 'Equipamentos em couro para quem constrói, cuida e produz. Fabricação própria em Capinzal/SC desde 1988.',
      destaqueInicio: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
    },
  },
  linhas: [
    {
      id: 'profissional',
      nome: 'Linha Profissional',
      ordem: 1,
      abertura: 'Cintos para carpinteiro e eletricista e bainhas para facão em couro atanado e cromo, feitos para o dia a dia do canteiro de obras e do campo.',
      fotoAbertura: null,
      emBreve: false,
    },
    {
      id: 'pet',
      nome: 'Linha Pet',
      ordem: 2,
      abertura: 'Coleiras em couro atanado e cromo, com e sem destorcedor, e coleiras de polipropileno em 13 tamanhos e 8 cores.',
      fotoAbertura: null,
      emBreve: false,
    },
    {
      id: 'pecuaria',
      nome: 'Linha Pecuária',
      ordem: 3,
      abertura: 'Buçais em couro para terneiro, novilho, vaca, touro e cavalo.',
      fotoAbertura: null,
      emBreve: true,
    },
  ],
  categorias: [
    { id: 'cintos-carpinteiro', linha: 'profissional', nome: 'Cintos para Carpinteiro', ordem: 1 },
    { id: 'cintos-eletricista', linha: 'profissional', nome: 'Cintos para Eletricista', ordem: 2 },
    { id: 'bainhas', linha: 'profissional', nome: 'Bainhas para Facão', ordem: 3 },
    { id: 'coleiras', linha: 'pet', nome: 'Coleiras', ordem: 1 },
  ],
  cores: [
    { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
    { id: 'amarelo', nome: 'Amarelo', hex: '#F2B705' },
    { id: 'verde-musgo', nome: 'Verde-musgo', hex: '#2F3A26' },
    { id: 'azul', nome: 'Azul', hex: '#1447C4' },
    { id: 'vermelho', nome: 'Vermelho', hex: '#D62828' },
    { id: 'lilas', nome: 'Lilás', hex: '#9B7BD8' },
    { id: 'rosa', nome: 'Rosa', hex: '#EF6FA8' },
    { id: 'verde', nome: 'Verde', hex: '#15803D' },
  ],
  agrupamentos: [
    {
      id: 'coleira-dupla-de-polipropileno',
      prefixoSlug: 'coleira-dupla-de-polipropileno-no-',
      fotoDe: 'coleira-dupla-de-polipropileno-no-02',
    },
  ],
  produtos: {
    // ---------- Cintos para carpinteiro ----------
    'cinto-para-carpinteiro-couro-cromo-e-polipropileno': {
      nome: 'Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      resumo: 'Cinto profissional com 3 compartimentos reforçados em couro cromo e cinta de polipropileno com fivela de metal.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, ...COMPARTIMENTOS_CARPINTEIRO, ...CINTA_POLIPROPILENO_FIVELA],
      revisar: [],
      pontos: PONTOS_1727,
    },
    'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno': {
      nome: 'Cinto para Carpinteiro Rebitado em Couro Cromo',
      categoria: 'cintos-carpinteiro',
      ordem: 20,
      resumo: 'Cinto profissional rebitado com 3 compartimentos reforçados em couro cromo.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, { rotulo: 'Acabamento', valor: 'Rebitado' }, ...COMPARTIMENTOS_CARPINTEIRO],
      revisar: ['ficha'],
    },
    'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro': {
      nome: 'Cinto para Carpinteiro Rebitado em Couro Vermelho',
      categoria: 'cintos-carpinteiro',
      ordem: 30,
      resumo: 'Cinto profissional rebitado com 3 compartimentos reforçados em couro vermelho.',
      ficha: [{ rotulo: 'Couro', valor: 'Vermelho' }, { rotulo: 'Acabamento', valor: 'Rebitado' }, ...COMPARTIMENTOS_CARPINTEIRO],
      revisar: ['ficha'],
    },
    'cinto-para-carpinteiro-couro-e-polipropileno': {
      nome: 'Cinto para Carpinteiro com Cinta de Polipropileno Reforçado',
      categoria: 'cintos-carpinteiro',
      ordem: 40,
      resumo: 'Cinto profissional com 3 compartimentos reforçados em couro atanado e cinta de polipropileno com fivela de metal.',
      ficha: [{ rotulo: 'Couro', valor: 'Atanado' }, ...COMPARTIMENTOS_CARPINTEIRO, ...CINTA_POLIPROPILENO_FIVELA],
      revisar: [],
    },
    // ---------- Cintos para eletricista ----------
    'cinto-para-eletricista-rebitado-couro-natural': {
      nome: 'Cinto para Eletricista com Cinta de Couro Atanado Natural',
      categoria: 'cintos-eletricista',
      ordem: 10,
      resumo: 'Cinto profissional em couro atanado com 10 divisórias externas e bolso traseiro para alicate amperímetro.',
      ficha: [
        { rotulo: 'Couro', valor: 'Atanado' },
        { rotulo: 'Divisórias externas', valor: '10' },
        { rotulo: 'Bolso traseiro', valor: 'Com profundidade, para alicate amperímetro ou ferramentas maiores' },
        { rotulo: 'Cinta', valor: 'Couro' },
      ],
      revisar: [],
    },
    'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno': {
      nome: 'Cinto para Eletricista em Couro Atanado Cor Pinhão',
      categoria: 'cintos-eletricista',
      ordem: 20,
      resumo: 'Cinto profissional em couro atanado cor pinhão, com divisórias externas e cinta de polipropileno.',
      ficha: [{ rotulo: 'Couro', valor: 'Atanado, cor pinhão' }, ...DIVISORIAS_ELETRICISTA, { rotulo: 'Cinta', valor: 'Polipropileno' }],
      revisar: [],
    },
    'cinto-para-eletricista-em-couro-cromo': {
      nome: 'Cinto para Eletricista em Couro Cromo',
      categoria: 'cintos-eletricista',
      ordem: 30,
      resumo: 'Cinto profissional em couro cromo, com divisórias externas e cinta de polipropileno.',
      ficha: [{ rotulo: 'Couro', valor: 'Cromo' }, ...DIVISORIAS_ELETRICISTA, { rotulo: 'Cinta', valor: 'Polipropileno' }],
      revisar: ['referencia', 'grade'],
    },
    'cinto-para-eletricista-rebitado': {
      nome: 'Cinto para Eletricista Rebitado',
      categoria: 'cintos-eletricista',
      ordem: 40,
      resumo: 'Cinto profissional rebitado em couro atanado natural, com divisórias externas e cinta de polipropileno.',
      ficha: [
        { rotulo: 'Couro', valor: 'Atanado natural' },
        { rotulo: 'Acabamento', valor: 'Rebitado' },
        ...DIVISORIAS_ELETRICISTA,
        { rotulo: 'Cinta', valor: 'Polipropileno' },
      ],
      revisar: ['referencia', 'grade'],
    },
    // ---------- Bainhas ----------
    'bainha-couro-para-facao': {
      nome: 'Bainha para Facão em Couro',
      categoria: 'bainhas',
      ordem: 10,
      resumo: 'Bainha em couro atanado natural para facão para mato, com suporte móvel para a cinta.',
      ficha: FICHA_BAINHA,
      grade: GRADE_BAINHA,
      revisar: ['referencia'],
    },
    'bainha-de-facao-esquerda': {
      nome: 'Bainha para Facão em Couro · Esquerda',
      categoria: 'bainhas',
      ordem: 20,
      resumo: 'Bainha do lado esquerdo em couro atanado natural para facão para mato, com suporte móvel para a cinta.',
      ficha: [...FICHA_BAINHA, { rotulo: 'Lado', valor: 'Esquerdo' }],
      grade: GRADE_BAINHA,
      revisar: ['referencia'],
    },
    // ---------- Coleiras ----------
    'coleira-de-couro-dupla-com-destorcedor': {
      nome: 'Coleira de Couro Dupla com Destorcedor',
      categoria: 'coleiras',
      ordem: 10,
      resumo: 'Coleira em duas camadas de couro cromo, colada e costurada, com destorcedor.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo, dupla camada' },
        { rotulo: 'Construção', valor: 'Colada e costurada' },
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-cromo-com-destorcedor': {
      nome: 'Coleira de Couro Cromo com Destorcedor',
      categoria: 'coleiras',
      ordem: 20,
      resumo: 'Coleira em couro com destorcedor, que evita que a coleira enrole ou deslize durante a caminhada.',
      ficha: [
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia', 'ficha'],
    },
    'coleira-de-couro-natural-atanado-com-destorcedor': {
      nome: 'Coleira de Couro Natural Atanado com Destorcedor',
      categoria: 'coleiras',
      ordem: 30,
      resumo: 'Coleira em couro natural atanado com destorcedor, que evita que a coleira enrole ou deslize.',
      ficha: [
        { rotulo: 'Couro', valor: 'Natural atanado' },
        { rotulo: 'Destorcedor', valor: 'Sim' },
        { rotulo: 'Ajuste', valor: 'Ajustável' },
      ],
      grade: gradeCouro(8, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-cromo-sem-destorcedor': {
      nome: 'Coleira de Couro Cromo sem Destorcedor',
      categoria: 'coleiras',
      ordem: 40,
      resumo: 'Coleira clássica em couro cromo, resistente à água, à sujeira e ao desgaste.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo' },
        { rotulo: 'Destorcedor', valor: 'Não' },
        { rotulo: 'Resistência', valor: 'Água, sujeira e desgaste' },
      ],
      grade: gradeCouro(2, 13),
      revisar: ['referencia'],
    },
    'coleira-de-couro-natural-sem-destorcedor': {
      nome: 'Coleira de Couro Natural Atanado sem Destorcedor',
      categoria: 'coleiras',
      ordem: 50,
      resumo: 'Coleira clássica em couro natural atanado, resistente e flexível.',
      ficha: [
        { rotulo: 'Couro', valor: 'Natural atanado' },
        { rotulo: 'Destorcedor', valor: 'Não' },
      ],
      grade: gradeCouro(2, 13),
      revisar: ['referencia'],
    },
    'coleira-dupla-de-polipropileno': {
      nome: 'Coleira Dupla de Polipropileno',
      categoria: 'coleiras',
      ordem: 60,
      resumo: 'Coleira em polipropileno de camada dupla, leve e fácil de limpar, em 13 tamanhos e 8 cores.',
      ficha: [
        { rotulo: 'Material', valor: 'Polipropileno, camada dupla' },
        { rotulo: 'Limpeza', valor: 'Pano úmido' },
        { rotulo: 'Medidas', valor: 'Largura × comprimento, por tamanho' },
      ],
      grade: GRADE_POLIPROPILENO,
      revisar: ['cores'],
    },
  },
};
```

Notas sobre as escolhas, para quem revisar:
- **Cintos refs. 1547 e 1690:** ficam sem o item "Cinta", porque o nome diz polipropileno e a descrição diz couro.
- **Coleira ref. 1667:** fica sem o item "Couro", porque o nome diz cromo e as características dizem atanado.
- **"Rebitado":** aparece no `slug` da loja original e nas fotos, por isso entra como acabamento.

- [ ] **Step 9: Rodar os testes da curadoria**

Run: `npm test -- scripts/importar/curadoria.test.ts`
Expected: PASS (6 testes).

- [ ] **Step 10: Escrever o teste da conversão de fotos (falhando)**

`scripts/importar/fotos.test.ts`:
```ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { converterFoto } from './fotos';

describe('converterFoto', () => {
  it('converte PNG transparente em JPG com fundo branco, sem ampliar', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
    const origem = path.join(dir, 'coleira.png');
    await sharp({ create: { width: 40, height: 30, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .png()
      .toFile(origem);
    const destino = path.join(dir, 'coleira-0a1b2c3d.jpg');

    await converterFoto(origem, destino);

    const { data, info } = await sharp(destino).raw().toBuffer({ resolveWithObject: true });
    expect(info.format).toBe('raw');
    expect([info.width, info.height]).toEqual([40, 30]);
    expect([data[0], data[1], data[2]].every((canal) => canal > 245)).toBe(true);
    expect((await sharp(destino).metadata()).format).toBe('jpeg');
  });

  it('reduz fotos maiores que 2000 px no lado maior', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
    const origem = path.join(dir, 'grande.jpg');
    await sharp({ create: { width: 3000, height: 1500, channels: 3, background: { r: 10, g: 20, b: 30 } } }).jpeg().toFile(origem);
    const destino = path.join(dir, 'grande-0a1b2c3d.jpg');

    await converterFoto(origem, destino);

    const meta = await sharp(destino).metadata();
    expect([meta.width, meta.height]).toEqual([2000, 1000]);
  });
});
```

- [ ] **Step 11: Rodar e ver falhar**

Run: `npm test -- scripts/importar/fotos.test.ts`
Expected: FAIL (`./fotos` não existe).

- [ ] **Step 12: Implementar a conversão e o script de importação**

`scripts/importar/fotos.ts`:
```ts
import sharp from 'sharp';

/** Converte qualquer imagem para JPG (fundo branco, lado maior ≤ 2000 px, orientação corrigida). */
export async function converterFoto(origem: string, destino: string): Promise<void> {
  await sharp(origem)
    .rotate()
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(destino);
}
```

`scripts/importar-prototipo.ts`:
```ts
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { escreverConteudo } from '../src/lib/conteudo/escrever';
import { curadoria } from './importar/curadoria';
import { converterFoto } from './importar/fotos';
import type { DadosRaspados } from './importar/tipos';
import { planejarImportacao } from './importar/transformar';

const argumentos = process.argv.slice(2);
const forcar = argumentos.includes('--forcar');
const origem = path.resolve(argumentos.find((a) => !a.startsWith('--')) ?? '../loja_real_acessorios');
const destino = path.resolve('content');
const dirProdutos = path.join(destino, 'produtos');
const dirFotos = path.join(destino, 'fotos');

if (fs.existsSync(dirProdutos) && fs.readdirSync(dirProdutos).length > 0 && !forcar) {
  console.error('content/produtos já tem arquivos. Rode de novo com --forcar para sobrescrever tudo.');
  process.exit(1);
}

const dados = JSON.parse(fs.readFileSync(path.join(origem, 'scraped-data.json'), 'utf8')) as DadosRaspados;
const plano = planejarImportacao(dados, curadoria, () => crypto.randomBytes(4).toString('hex'));

fs.rmSync(dirProdutos, { recursive: true, force: true });
fs.rmSync(dirFotos, { recursive: true, force: true });
escreverConteudo(destino, plano.conteudo);
fs.mkdirSync(dirFotos, { recursive: true });
for (const foto of plano.fotos) {
  await converterFoto(path.join(origem, 'public', foto.origem), path.join(dirFotos, foto.destino));
}
console.log(`Importados ${plano.conteudo.produtos.length} produtos e ${plano.fotos.length} fotos para ${destino}.`);
```

Acrescentar em `scripts` no `package.json`:
```json
"importar": "tsx scripts/importar-prototipo.ts"
```

- [ ] **Step 13: Rodar todos os testes da importação**

Run: `npm test -- scripts/importar`
Expected: PASS (18 testes).

- [ ] **Step 14: Importar os dados reais e validar**

Run: `npm run importar -- ../loja_real_acessorios`
Expected: `Importados 16 produtos e 16 fotos para …\content.`

Run: `npm run validar`
Expected: 12 linhas `AVISO produtos/<id>.json: A revisar: …` e, no final, `Conteúdo válido: 16 produtos, 12 aviso(s).` Nenhuma linha `ERRO`.

Run: `npm run imagens`
Expected: `Imagens prontas: 16 foto(s).`, com `public/img/` contendo 64 arquivos de imagem e o `dimensoes.json`.

Conferir à mão, abrindo os arquivos:
- `content/produtos/coleira-dupla-de-polipropileno.json` tem 13 tamanhos com medida e ref, e 8 cores;
- `content/produtos/bainha-de-facao-esquerda.json` tem a grade `10"` a `20"`;
- nenhuma descrição contém "Tam." nem "Guia de tamanhos";
- `content/fotos/` tem 16 JPGs.

- [ ] **Step 15: Checar tipos e commitar**

Run: `npm run typecheck`
Expected: sem erros.

```bash
git add scripts/importar/ scripts/importar-prototipo.ts package.json content/
git commit -m "feat: importa os 16 produtos do protótipo com curadoria e guias de tamanho"
```

### Task 7: Identidade visual (tokens, fontes e logos)

**Files:**
- Create: `assets/marca/logo-original.svg` (cópia do protótipo)
- Create: `scripts/marca/cores-svg.ts`
- Create: `scripts/gerar-logos.ts`
- Create (gerado): `public/marca/logo.svg`, `public/marca/logo-clara.svg`
- Create: `src/componentes/marca/Logo.tsx`
- Modify: `src/app/globals.css`, `src/app/layout.tsx`, `package.json` (dependência `svgo` e script `logos`)
- Test: `scripts/marca/cores-svg.test.ts`, `src/componentes/marca/Logo.test.tsx`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `trocarCores(svg: string, mapa: Record<string, string>): string` (troca todas as cores de uma vez, sem encadear, ignorando maiúsculas);
  - componente `Logo({ variante: 'azul' | 'clara'; className?: string })`;
  - **classes de cor do Tailwind:** `marinho`, `caramelo`, `caramelo-acao`, `caramelo-claro`, `caramelo-luz`, `concreto`, `tinta`, `cinza`, `borda`, `fundo-foto`, `cartao` e `papel`;
  - **utilitários CSS:** `fundo-tecnico`, `fundo-tecnico-escuro`, `texto-display`, `texto-secao`, `texto-cartao`, `regua-horizontal`, `regua-vertical` e a animação `animate-pulso`;
  - **variáveis de fonte:** `--font-archivo` e `--font-jetbrains`, com `font-sans` e `font-mono` já apontando para elas.

- [ ] **Step 1: Copiar o logo e instalar o svgo**

Run:
```bash
mkdir -p assets/marca
cp ../loja_real_acessorios/public/logo.svg assets/marca/logo-original.svg
npm install -D svgo@4.1.0
```
Expected: `assets/marca/logo-original.svg` com ~150 KB, contendo `#133163` e `#FEFEFE`.

- [ ] **Step 2: Escrever o teste da troca de cores (falhando)**

`scripts/marca/cores-svg.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { trocarCores } from './cores-svg';

describe('trocarCores', () => {
  it('troca as cores ao mesmo tempo, sem encadear substituições', () => {
    const svg = '<path fill="#133163"/><path fill="#FEFEFE"/>';
    expect(trocarCores(svg, { '#133163': '#F4F1EA', '#FEFEFE': '#133163' })).toBe(
      '<path fill="#F4F1EA"/><path fill="#133163"/>',
    );
  });

  it('ignora diferença entre maiúsculas e minúsculas', () => {
    expect(trocarCores('<path fill="#fefefe"/>', { '#FEFEFE': '#133163' })).toBe('<path fill="#133163"/>');
  });

  it('devolve o SVG intacto com mapa vazio', () => {
    expect(trocarCores('<svg/>', {})).toBe('<svg/>');
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- scripts/marca`
Expected: FAIL (`./cores-svg` não existe).

- [ ] **Step 4: Implementar a troca de cores e o gerador de logos**

`scripts/marca/cores-svg.ts`:
```ts
const escaparRegex = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Troca cores num SVG em uma única passada (a troca de A→B e B→A não se anula). */
export function trocarCores(svg: string, mapa: Record<string, string>): string {
  const chaves = Object.keys(mapa);
  if (chaves.length === 0) return svg;
  const destino = new Map(chaves.map((k) => [k.toLowerCase(), mapa[k]]));
  const padrao = new RegExp(chaves.map(escaparRegex).join('|'), 'gi');
  return svg.replace(padrao, (achado) => destino.get(achado.toLowerCase()) ?? achado);
}
```

`scripts/gerar-logos.ts`:
```ts
import fs from 'node:fs';
import path from 'node:path';
import { optimize } from 'svgo';
import { trocarCores } from './marca/cores-svg';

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
```

Acrescentar em `scripts` no `package.json`:
```json
"logos": "tsx scripts/gerar-logos.ts"
```

- [ ] **Step 5: Rodar os testes e gerar os logos**

Run: `npm test -- scripts/marca`
Expected: PASS (3 testes).

Run: `npm run logos`
Expected: `Logos gerados: …`.

Run: `grep -o 'viewBox="[^"]*"' public/marca/logo.svg public/marca/logo-clara.svg`
Expected: as duas linhas com `viewBox="0 0 130 120"`.

Se o `viewBox` não aparecer (algumas versões do preset do svgo o removem), troque a função `otimizar` por esta e rode `npm run logos` de novo:
```ts
const otimizar = (svg: string) =>
  optimize(svg, {
    multipass: true,
    floatPrecision: 2,
    plugins: [{ name: 'preset-default', params: { overrides: { removeViewBox: false } } }],
  }).data;
```

Run: `grep -ci 'f4f1ea' public/marca/logo-clara.svg`
Expected: `1` ou mais. O arquivo claro não deve conter `fefefe` (`grep -ci fefefe public/marca/logo-clara.svg` → `0`).

- [ ] **Step 6: Escrever o teste do componente Logo (falhando)**

`src/componentes/marca/Logo.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('usa o arquivo azul ou o claro conforme a variante', () => {
    const { rerender } = render(<Logo variante="azul" />);
    expect(screen.getByAltText('Real Acessórios')).toHaveAttribute('src', '/marca/logo.svg');
    rerender(<Logo variante="clara" className="h-12" />);
    const img = screen.getByAltText('Real Acessórios');
    expect(img).toHaveAttribute('src', '/marca/logo-clara.svg');
    expect(img).toHaveClass('h-12');
    expect(img).toHaveAttribute('width', '130');
    expect(img).toHaveAttribute('height', '120');
  });
});
```

- [ ] **Step 7: Rodar e ver falhar; implementar**

Run: `npm test -- src/componentes/marca`
Expected: FAIL (`./Logo` não existe).

`src/componentes/marca/Logo.tsx`:
```tsx
type Props = { variante: 'azul' | 'clara'; className?: string };

export function Logo({ variante, className = '' }: Props) {
  return (
    <img
      src={variante === 'azul' ? '/marca/logo.svg' : '/marca/logo-clara.svg'}
      alt="Real Acessórios"
      width={130}
      height={120}
      className={className}
    />
  );
}
```

Run: `npm test -- src/componentes/marca`
Expected: PASS (1 teste).

- [ ] **Step 8: Escrever os tokens e utilitários**

Substituir todo o `src/app/globals.css` por:
```css
@import "tailwindcss";

@theme {
  --color-marinho: #133163;
  --color-caramelo: #bf6429;
  --color-caramelo-acao: #a3521e;
  --color-caramelo-claro: #fbebdd;
  --color-caramelo-luz: #e89a62;
  --color-concreto: #eeece6;
  --color-tinta: #15171c;
  --color-cinza: #5a5f6a;
  --color-borda: rgb(19 49 99 / 0.2);
  --color-fundo-foto: #e3e1db;
  --color-cartao: rgb(255 255 255 / 0.6);
  --color-papel: #f4f1ea;

  --font-sans: var(--font-archivo), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, monospace;

  --animate-pulso: pulso 1.4s ease-out 1;

  @keyframes pulso {
    0% {
      box-shadow: 0 0 0 0 rgb(191 100 41 / 0.55);
    }
    100% {
      box-shadow: 0 0 0 16px rgb(191 100 41 / 0);
    }
  }
}

@utility fundo-tecnico {
  background-color: var(--color-concreto);
  background-image:
    linear-gradient(rgb(19 49 99 / 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgb(19 49 99 / 0.055) 1px, transparent 1px);
  background-size: 32px 32px;
}

@utility fundo-tecnico-escuro {
  background-color: var(--color-marinho);
  background-image:
    linear-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 0.06) 1px, transparent 1px);
  background-size: 32px 32px;
}

@utility texto-display {
  font-weight: 800;
  font-stretch: 62%;
  text-transform: uppercase;
  line-height: 0.86;
}

@utility texto-secao {
  font-weight: 800;
  font-stretch: 70%;
  text-transform: uppercase;
  line-height: 0.95;
}

@utility texto-cartao {
  font-weight: 700;
  font-stretch: 85%;
}

@utility regua-horizontal {
  background:
    repeating-linear-gradient(90deg, var(--color-marinho) 0 1px, transparent 1px 10px) left bottom / 100% 6px no-repeat,
    repeating-linear-gradient(90deg, var(--color-marinho) 0 1px, transparent 1px 50px) left bottom / 100% 12px no-repeat;
  opacity: 0.55;
}

@utility regua-vertical {
  background:
    repeating-linear-gradient(180deg, var(--color-marinho) 0 1px, transparent 1px 10px) right top / 6px 100% no-repeat,
    repeating-linear-gradient(180deg, var(--color-marinho) 0 1px, transparent 1px 50px) right top / 12px 100% no-repeat;
  opacity: 0.55;
}

@layer base {
  :focus-visible {
    outline: 2px solid var(--color-marinho);
    outline-offset: 2px;
  }

  /* Sobre fundo marinho, o contorno de foco fica creme para continuar visível. */
  .bg-marinho :focus-visible,
  .fundo-tecnico-escuro :focus-visible {
    outline-color: var(--color-papel);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

- [ ] **Step 9: Ligar as fontes no layout**

Substituir todo o `src/app/layout.tsx` por:
```tsx
import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Real Acessórios | Catálogo de atacado', template: '%s | Real Acessórios' },
  description:
    'Catálogo de atacado da Real Acessórios: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde 1988.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 10: Verificar o build e commitar**

Run: `npm run typecheck && npm run build`
Expected: build concluído. O Tailwind só emite utilitários usados, e nesta tarefa só o `body` usa algum. Para confirmar que o tema e a fonte entraram no CSS, rode:

```bash
grep -rl "fundo-tecnico" out/_next/static
grep -rl "font-archivo" out/_next/static
```

Cada comando deve listar ao menos um arquivo `.css`.

```bash
git add assets/ public/marca/ scripts/marca/ scripts/gerar-logos.ts src/componentes/marca/ src/app/globals.css src/app/layout.tsx package.json package-lock.json
git commit -m "feat: tokens visuais Oficina, fontes e logos azul e claro"
```

### Task 8: Componentes base, cabeçalho e rodapé

**Files:**
- Create: `src/componentes/vitrine/Foto.tsx`, `src/componentes/vitrine/EtiquetaRef.tsx`, `src/componentes/vitrine/AmostrasCor.tsx`, `src/componentes/vitrine/classes.ts`
- Create: `src/componentes/layout/Cabecalho.tsx`, `src/componentes/layout/Rodape.tsx`
- Modify: `src/app/layout.tsx`
- Test: `src/componentes/vitrine/Foto.test.tsx`, `src/componentes/vitrine/AmostrasCor.test.tsx`, `src/componentes/layout/Cabecalho.test.tsx`, `src/componentes/layout/Rodape.test.tsx`

**Interfaces:**
- Consumes:
  - `urlWebp` e `srcSetWebp` (Tarefa 5);
  - os tipos `Cor`, `Config` e `LinhaVisivel` / `linhasVisiveis` (Tarefas 2 e 4);
  - `obterConteudo` (Tarefa 3);
  - `Logo` (Tarefa 7);
  - `conteudoExemplo` (testes).
- Produces:
  - `Foto({ arquivo, alt, sizes, proporcao?: '4/3' | '1/1', prioridade?: boolean, className? })`;
  - `EtiquetaRef({ children })`;
  - `AmostrasCor({ cores: Cor[]; tamanho?: 'pequeno' | 'medio' })` (lista com `aria-label="Cores: A, B"`);
  - `CLASSE_GRADE_CARTOES` e `CLASSE_CELULA_CARTAO` (strings de classe compartilhadas pela grade de cartões);
  - `Cabecalho({ linhas: LinhaVisivel[] })`, com nav `aria-label="Linhas de produtos"` no desktop e `"Linhas de produtos (menu)"` no menu do celular;
  - `nomeCurto(nome)` ("Linha Pet" → "Pet");
  - `Rodape({ config: Config })`.

- [ ] **Step 1: Escrever os testes dos componentes de vitrine (falhando)**

`src/componentes/vitrine/Foto.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Foto } from './Foto';

describe('Foto', () => {
  it('usa as variantes WebP com srcset e carrega sob demanda', () => {
    render(<Foto arquivo="coleira-1a2b3c4d.jpg" alt="Coleira" sizes="50vw" />);
    const img = screen.getByAltText('Coleira');
    expect(img).toHaveAttribute('src', '/img/coleira-1a2b3c4d-800.webp');
    expect(img).toHaveAttribute(
      'srcset',
      '/img/coleira-1a2b3c4d-400.webp 400w, /img/coleira-1a2b3c4d-800.webp 800w, /img/coleira-1a2b3c4d-1200.webp 1200w',
    );
    expect(img).toHaveAttribute('sizes', '50vw');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveClass('mix-blend-multiply');
    expect(img.parentElement).toHaveClass('aspect-[4/3]', 'bg-fundo-foto');
  });

  it('carrega na hora quando é prioridade e aceita proporção quadrada', () => {
    render(<Foto arquivo="cinto-1a2b3c4d.jpg" alt="Cinto" sizes="100vw" proporcao="1/1" prioridade />);
    const img = screen.getByAltText('Cinto');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img.parentElement).toHaveClass('aspect-square');
  });
});
```

`src/componentes/vitrine/AmostrasCor.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AmostrasCor } from './AmostrasCor';

describe('AmostrasCor', () => {
  it('mostra uma amostra por cor, com nome acessível', () => {
    render(
      <AmostrasCor
        cores={[
          { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
          { id: 'azul', nome: 'Azul', hex: '#1447C4' },
        ]}
      />,
    );
    const lista = screen.getByRole('list', { name: 'Cores: Preto, Azul' });
    const itens = screen.getAllByRole('listitem');
    expect(lista).toBeInTheDocument();
    expect(itens).toHaveLength(2);
    expect(itens[1]).toHaveAttribute('title', 'Azul');
    expect(itens[1]).toHaveStyle({ backgroundColor: '#1447C4' });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/vitrine`
Expected: FAIL (módulos não existem).

- [ ] **Step 3: Implementar Foto, EtiquetaRef, AmostrasCor e classes**

`src/componentes/vitrine/Foto.tsx`:
```tsx
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Props = {
  arquivo: string;
  alt: string;
  sizes: string;
  proporcao?: '4/3' | '1/1';
  prioridade?: boolean;
  className?: string;
};

/** Foto de produto: o fundo branco das fotos "some" no tom do contêiner (multiply), spec §7.4. */
export function Foto({ arquivo, alt, sizes, proporcao = '4/3', prioridade = false, className = '' }: Props) {
  const aspecto = proporcao === '1/1' ? 'aspect-square' : 'aspect-[4/3]';
  return (
    <div className={`relative overflow-hidden bg-fundo-foto ${aspecto} ${className}`}>
      <img
        src={urlWebp(arquivo, 800)}
        srcSet={srcSetWebp(arquivo)}
        sizes={sizes}
        alt={alt}
        loading={prioridade ? 'eager' : 'lazy'}
        fetchPriority={prioridade ? 'high' : 'auto'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover mix-blend-multiply"
      />
    </div>
  );
}
```

`src/componentes/vitrine/EtiquetaRef.tsx`:
```tsx
import type { ReactNode } from 'react';

export function EtiquetaRef({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block bg-marinho px-2 py-1 font-mono text-[11px] font-semibold leading-none tracking-wide text-white">
      {children}
    </span>
  );
}
```

`src/componentes/vitrine/AmostrasCor.tsx`:
```tsx
import type { Cor } from '@/lib/conteudo/esquemas';

type Props = { cores: Cor[]; tamanho?: 'pequeno' | 'medio' };

export function AmostrasCor({ cores, tamanho = 'pequeno' }: Props) {
  const medida = tamanho === 'medio' ? 'size-5' : 'size-3.5';
  return (
    <ul className="flex flex-wrap gap-1" aria-label={`Cores: ${cores.map((c) => c.nome).join(', ')}`}>
      {cores.map((cor) => (
        <li key={cor.id} title={cor.nome} className={`${medida} ring-1 ring-black/15`} style={{ backgroundColor: cor.hex }} />
      ))}
    </ul>
  );
}
```

`src/componentes/vitrine/classes.ts`:
```ts
/** Grade de cartões com bordas compartilhadas (fichas técnicas lado a lado). */
export const CLASSE_GRADE_CARTOES = 'grid grid-cols-2 border-l border-t-2 border-l-borda border-t-marinho lg:grid-cols-4';
export const CLASSE_CELULA_CARTAO = 'border-b border-r border-borda';
```

- [ ] **Step 4: Rodar os testes dos componentes de vitrine**

Run: `npm test -- src/componentes/vitrine`
Expected: PASS (3 testes).

- [ ] **Step 5: Escrever os testes do cabeçalho e do rodapé (falhando)**

`src/componentes/layout/Cabecalho.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { Cabecalho, nomeCurto } from './Cabecalho';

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
});

describe('nomeCurto', () => {
  it('tira o prefixo "Linha"', () => {
    expect(nomeCurto('Linha Pet')).toBe('Pet');
    expect(nomeCurto('Acessórios')).toBe('Acessórios');
  });
});
```

`src/componentes/layout/Rodape.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Rodape } from './Rodape';

describe('Rodape', () => {
  it('explica como pedir e mostra os contatos da loja', () => {
    render(<Rodape config={conteudoExemplo().config} />);
    expect(screen.getByRole('heading', { name: 'Como fazer seu pedido' })).toBeInTheDocument();
    expect(screen.getByText('Envie o pedido pelo WhatsApp. A loja responde com preços e condições.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WhatsApp (49) 3555-2636' })).toHaveAttribute('href', 'https://wa.me/554935552636');
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/realacessorios.sc/');
    expect(screen.getByText('Fabricação própria em couro desde 1988.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test -- src/componentes/layout`
Expected: FAIL (módulos não existem).

- [ ] **Step 7: Implementar cabeçalho e rodapé**

`src/componentes/layout/Cabecalho.tsx`:
```tsx
import Link from 'next/link';
import { Logo } from '@/componentes/marca/Logo';
import type { LinhaVisivel } from '@/lib/conteudo/consultas';

export function nomeCurto(nome: string): string {
  return nome.replace(/^Linha\s+/i, '');
}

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
            <Link href={`/linha/${linha.id}`} className={`${item} hover:text-white`}>
              <span className="font-mono text-[10px] font-normal opacity-70">{numero}</span> {nomeCurto(linha.nome)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Cabecalho({ linhas }: { linhas: LinhaVisivel[] }) {
  return (
    <header className="sticky top-0 z-40 bg-marinho text-papel">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-4 py-2 sm:px-6">
        <Link href="/" aria-label="Real Acessórios, página inicial" className="shrink-0">
          <Logo variante="clara" className="h-11 w-auto sm:h-12" />
        </Link>
        <nav aria-label="Linhas de produtos" className="hidden md:block">
          <ItensLinhas linhas={linhas} />
        </nav>
        <details className="relative ml-auto md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center border border-papel/40 px-4 font-mono text-xs uppercase">
            Linhas
          </summary>
          <nav aria-label="Linhas de produtos (menu)" className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
            <ItensLinhas linhas={linhas} vertical />
          </nav>
        </details>
      </div>
    </header>
  );
}
```

`src/componentes/layout/Rodape.tsx`:
```tsx
import type { Config } from '@/lib/conteudo/esquemas';

const PASSOS = [
  'Escolha os produtos do catálogo.',
  'Monte a grade de tamanhos e cores de cada produto.',
  'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
];

export function Rodape({ config }: { config: Config }) {
  const { loja } = config;
  return (
    <footer className="fundo-tecnico-escuro mt-16 text-papel">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <section aria-labelledby="rodape-como-pedir">
          <h2 id="rodape-como-pedir" className="texto-secao text-3xl">
            Como fazer seu <span className="text-caramelo-luz">pedido</span>
          </h2>
          <ol className="mt-5 space-y-3 text-sm">
            {PASSOS.map((passo, i) => (
              <li key={passo} className="flex gap-3">
                <span className="font-mono text-caramelo-luz">{String(i + 1).padStart(2, '0')}</span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="rodape-contato">
          <h2 id="rodape-contato" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            Contato
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a className="hover:underline" href={`https://wa.me/${loja.whatsapp}`}>
                WhatsApp {loja.telefone}
              </a>
            </li>
            <li>
              <a className="hover:underline" href={`mailto:${loja.email}`}>
                {loja.email}
              </a>
            </li>
            <li className="text-papel/80">{loja.endereco}</li>
          </ul>
        </section>
        <section aria-labelledby="rodape-marca">
          <h2 id="rodape-marca" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            {loja.nome}
          </h2>
          <p className="mt-3 text-sm text-papel/80">Fabricação própria em couro desde {loja.fundacao}.</p>
          <ul className="mt-3 flex gap-4 text-sm">
            <li>
              <a className="hover:underline" href={loja.instagram}>
                Instagram
              </a>
            </li>
            <li>
              <a className="hover:underline" href={loja.facebook}>
                Facebook
              </a>
            </li>
          </ul>
        </section>
      </div>
    </footer>
  );
}
```

- [ ] **Step 8: Rodar os testes do layout**

Run: `npm test -- src/componentes/layout`
Expected: PASS (4 testes).

- [ ] **Step 9: Ligar cabeçalho e rodapé no layout**

Em `src/app/layout.tsx`, acrescentar os imports:
```tsx
import { Cabecalho } from '@/componentes/layout/Cabecalho';
import { Rodape } from '@/componentes/layout/Rodape';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
```

E trocar a função `RootLayout` por:
```tsx
export default function RootLayout({ children }: { children: ReactNode }) {
  const conteudo = obterConteudo();
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
        >
          Pular para o conteúdo
        </a>
        <Cabecalho linhas={linhasVisiveis(conteudo)} />
        <main id="conteudo">{children}</main>
        <Rodape config={conteudo.config} />
      </body>
    </html>
  );
}
```

Em `src/app/page.tsx`, trocar o `<main>` por um fragmento, já que o layout agora fornece o `<main>`:
```tsx
export default function Inicio() {
  return <h1>Real Acessórios</h1>;
}
```

- [ ] **Step 10: Verificar e commitar**

Run: `npm test && npm run typecheck && npm run build`
Expected:
- todos os testes passando;
- o build lê `content/` (importado na Tarefa 6) e termina;
- `out/index.html` contém `Linhas de produtos` e `Como fazer seu`.

```bash
git add src/
git commit -m "feat: componentes base, cabeçalho e rodapé Oficina"
```

### Task 9: Página inicial (abertura, destaque e seções por linha)

**Files:**
- Create: `src/componentes/vitrine/CartaoProduto.tsx`, `src/componentes/vitrine/SecaoLinha.tsx`
- Create: `src/componentes/inicio/Abertura.tsx`, `src/componentes/inicio/Destaque.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/componentes/vitrine/CartaoProduto.test.tsx`, `src/componentes/vitrine/SecaoLinha.test.tsx`, `src/componentes/inicio/Abertura.test.tsx`, `src/componentes/inicio/Destaque.test.tsx`

**Interfaces:**
- Consumes:
  - `Foto`, `EtiquetaRef`, `AmostrasCor`, `CLASSE_GRADE_CARTOES` e `CLASSE_CELULA_CARTAO` (Tarefa 8);
  - `faixaReferencias` e `resumoGrade` (Tarefa 4);
  - `linhasVisiveis`, `produtosDaLinha` e `obterProduto` (Tarefa 4);
  - `obterConteudo` (Tarefa 3);
  - `dimensoesDe` e `urlWebp` / `srcSetWebp` (Tarefa 5).
- Produces:
  - `CartaoProduto({ produto: Produto; categoriaNome: string; cores: Cor[] })`;
  - `SecaoLinha({ linhaVisivel: LinhaVisivel; produtos: Produto[]; categorias: Categoria[]; cores: Cor[] })`;
  - `Abertura({ config: Config; totalLinhas: number; totalProdutos: number; hrefPedido: string; destaque: ReactNode })`;
  - `Destaque({ produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null })`;
  - `letraPonto(i: number): string` (0 → "A").

**Regras do cartão** (spec §8.3):
- O topo traz a REF (faixa) à esquerda e a categoria à direita.
- Com eixo principal, mostra o resumo da grade (nome do eixo + faixa de valores, eixo secundário em texto, amostras de cor) e o botão "+ Montar grade".
- Sem grade, mostra até 2 itens da ficha e o botão "+ Adicionar".
- Sem nada para mostrar, não renderiza a lista.
- O link vai sempre para `/p/<id>#grade`.

- [ ] **Step 1: Escrever os testes do cartão e da seção (falhando)**

`src/componentes/vitrine/CartaoProduto.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Grade } from '@/lib/conteudo/esquemas';
import { CartaoProduto } from './CartaoProduto';

const { cores, produtos } = conteudoExemplo();
const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;

describe('CartaoProduto', () => {
  it('produto com grade mostra a faixa de refs, o resumo da grade e "+ Montar grade"', () => {
    render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
    expect(screen.getByText('REFS. 1593–1595')).toBeInTheDocument();
    expect(screen.getByText('Coleiras')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
    expect(screen.getByText('Tamanho')).toBeInTheDocument();
    expect(screen.getByText('Nº 02 a Nº 04')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute('href', '/p/coleira-teste#grade');
  });

  it('produto sem grade mostra só os 2 primeiros itens da ficha e "+ Adicionar"', () => {
    render(<CartaoProduto produto={cinto} categoriaNome="Cintos para Carpinteiro" cores={cores} />);
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
    expect(screen.getByText('Material')).toBeInTheDocument();
    expect(screen.getByText('Destorcedor')).toBeInTheDocument();
    expect(screen.queryByText('Natural')).toBeNull();
    expect(screen.getByRole('link', { name: '+ Adicionar' })).toHaveAttribute('href', '/p/cinto-teste#grade');
  });

  it('mantém as aspas de polegada no resumo da grade da bainha', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
      secundario: null,
      indisponiveis: [],
    };
    render(<CartaoProduto produto={produtoExemplo({ grade, ref: '23' })} categoriaNome="Bainhas" cores={cores} />);
    expect(screen.getByText('Tamanho do facão')).toBeInTheDocument();
    expect(screen.getByText('10" a 20"')).toBeInTheDocument();
  });

  it('produto sem ficha e sem grade não renderiza lista vazia e ainda tem o botão', () => {
    const { container } = render(
      <CartaoProduto produto={produtoExemplo({ ficha: [], ref: null })} categoriaNome="Coleiras" cores={cores} />,
    );
    expect(container.querySelector('dl')).toBeNull();
    expect(screen.getByRole('link', { name: '+ Adicionar' })).toBeInTheDocument();
  });
});
```

`src/componentes/vitrine/SecaoLinha.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { linhasVisiveis, produtosDaLinha } from '@/lib/conteudo/consultas';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { SecaoLinha } from './SecaoLinha';

describe('SecaoLinha', () => {
  it('mostra o número, o nome, o link "ver todos" e um cartão por produto', () => {
    const c = conteudoExemplo();
    const profissional = linhasVisiveis(c)[0];
    render(
      <SecaoLinha
        linhaVisivel={profissional}
        produtos={produtosDaLinha(c, 'profissional')}
        categorias={c.categorias}
        cores={c.cores}
      />,
    );
    expect(screen.getByRole('region', { name: '01 Linha Profissional' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '02 produtos — ver todos →' })).toHaveAttribute('href', '/linha/profissional');
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Bainhas para Facão')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/vitrine/CartaoProduto src/componentes/vitrine/SecaoLinha`
Expected: FAIL (módulos não existem).

- [ ] **Step 3: Implementar o cartão e a seção**

`src/componentes/vitrine/CartaoProduto.tsx`:
```tsx
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
import { AmostrasCor } from './AmostrasCor';
import { Foto } from './Foto';

type Props = { produto: Produto; categoriaNome: string; cores: Cor[] };
type Informacao = { rotulo: string; valor: ReactNode };

function informacoes(produto: Produto, cores: Cor[]): Informacao[] {
  if (!produto.grade.principal) {
    return produto.ficha.slice(0, 2).map((item) => ({ rotulo: item.rotulo, valor: item.valor }));
  }
  const resumo = resumoGrade(produto.grade, cores);
  const lista: Informacao[] = [];
  if (resumo.principal) lista.push({ rotulo: resumo.nomePrincipal ?? '', valor: resumo.principal });
  if (resumo.secundarioTexto) lista.push({ rotulo: produto.grade.secundario?.nome ?? '', valor: resumo.secundarioTexto });
  if (resumo.cores.length > 0) lista.push({ rotulo: 'Cores', valor: <AmostrasCor cores={resumo.cores} /> });
  return lista;
}

export function CartaoProduto({ produto, categoriaNome, cores }: Props) {
  const foto = produto.fotos[0];
  const lista = informacoes(produto, cores);
  const temGrade = produto.grade.principal !== null;
  return (
    <article className="flex h-full flex-col bg-cartao p-3 sm:p-4">
      <div className="mb-3 flex min-h-4 items-start justify-between gap-2 font-mono text-[10px] uppercase leading-tight">
        <span className="font-semibold text-marinho">{faixaReferencias(produto)}</span>
        <span className="text-right text-cinza">{categoriaNome}</span>
      </div>
      <Foto arquivo={foto.arquivo} alt={foto.alt} sizes="(min-width: 1024px) 22vw, 46vw" />
      <h3 className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">{produto.nome}</h3>
      {lista.length > 0 && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 font-mono text-[11px]">
          {lista.map((info, i) => (
            <div key={`${info.rotulo}-${i}`} className="contents">
              <dt className="uppercase text-cinza">{info.rotulo}</dt>
              <dd>{info.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto pt-4">
        <Link
          href={`/p/${produto.id}#grade`}
          className="block min-h-11 border-[1.5px] border-marinho px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-white"
        >
          {temGrade ? '+ Montar grade' : '+ Adicionar'}
        </Link>
      </div>
    </article>
  );
}
```

`src/componentes/vitrine/SecaoLinha.tsx`:
```tsx
import Link from 'next/link';
import type { LinhaVisivel } from '@/lib/conteudo/consultas';
import type { Categoria, Cor, Produto } from '@/lib/conteudo/esquemas';
import { CartaoProduto } from './CartaoProduto';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from './classes';

type Props = { linhaVisivel: LinhaVisivel; produtos: Produto[]; categorias: Categoria[]; cores: Cor[] };

export function SecaoLinha({ linhaVisivel, produtos, categorias, cores }: Props) {
  const { linha, numero, quantidade } = linhaVisivel;
  const nomeCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
  return (
    <section aria-labelledby={`linha-${linha.id}`} className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`linha-${linha.id}`} className="texto-secao text-3xl text-marinho">
          <span className="mr-2 font-mono text-sm font-normal text-cinza">{numero}</span> {linha.nome}
        </h2>
        <Link href={`/linha/${linha.id}`} className="font-mono text-xs uppercase text-marinho hover:underline">
          {String(quantidade).padStart(2, '0')} produtos — ver todos →
        </Link>
      </div>
      <ul className={`mt-4 ${CLASSE_GRADE_CARTOES}`}>
        {produtos.map((produto) => (
          <li key={produto.id} className={CLASSE_CELULA_CARTAO}>
            <CartaoProduto produto={produto} categoriaNome={nomeCategoria.get(produto.categoria) ?? ''} cores={cores} />
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- [ ] **Step 4: Rodar os testes do cartão e da seção**

Run: `npm test -- src/componentes/vitrine/CartaoProduto src/componentes/vitrine/SecaoLinha`
Expected: PASS (5 testes).

- [ ] **Step 5: Escrever os testes da abertura e do destaque (falhando)**

`src/componentes/inicio/Abertura.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Abertura } from './Abertura';

describe('Abertura', () => {
  it('mostra os metadados, o título com a última palavra em destaque, o botão e os números', () => {
    render(
      <Abertura
        config={conteudoExemplo().config}
        totalLinhas={2}
        totalProdutos={16}
        hrefPedido="/linha/profissional"
        destaque={<div>destaque</div>}
      />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 16 produtos — 2 linhas')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feito para o trabalho.');
    expect(screen.getByText('trabalho.')).toHaveClass('text-caramelo');
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(screen.getByText('1988')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('destaque')).toBeInTheDocument();
  });
});
```

`src/componentes/inicio/Destaque.test.tsx`:
```tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Destaque, letraPonto } from './Destaque';

const { produtos } = conteudoExemplo();
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
const bainha = produtos.find((p) => p.id === 'bainha-teste')!;

describe('Destaque', () => {
  it('mostra a foto no tamanho real, os pontos de anatomia com legenda e a REF', () => {
    render(<Destaque produto={cinto} dimensoes={{ largura: 1000, altura: 800 }} rotuloRef="REF. 1727" />);
    const img = screen.getByAltText('Cinto de teste');
    expect(img).toHaveAttribute('width', '1000');
    expect(img).toHaveAttribute('height', '800');
    expect(img).toHaveAttribute('src', '/img/cinto-teste-11111111-1200.webp');
    expect(screen.getByRole('link', { name: 'Ver Cinto Teste' })).toHaveAttribute('href', '/p/cinto-teste');
    const ponto = screen.getByTestId('ponto-0');
    expect(ponto).toHaveTextContent('A');
    expect(ponto).toHaveStyle({ left: '50%', top: '50%' });
    expect(screen.getByRole('listitem')).toHaveTextContent('Porta-pregos');
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
  });

  it('não mostra legenda quando a foto não tem pontos', () => {
    render(<Destaque produto={bainha} dimensoes={{ largura: 1000, altura: 1000 }} rotuloRef={null} />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByTestId('ponto-0')).toBeNull();
  });
});

describe('letraPonto', () => {
  it('converte índice em letra', () => {
    expect([0, 1, 2].map(letraPonto)).toEqual(['A', 'B', 'C']);
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test -- src/componentes/inicio`
Expected: FAIL (módulos não existem).

- [ ] **Step 7: Implementar a abertura e o destaque**

`src/componentes/inicio/Abertura.tsx`:
```tsx
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';

type Props = { config: Config; totalLinhas: number; totalProdutos: number; hrefPedido: string; destaque: ReactNode };

export function Abertura({ config, totalLinhas, totalProdutos, hrefPedido, destaque }: Props) {
  const palavras = config.catalogo.titulo.trim().split(/\s+/);
  const ultima = palavras.pop() ?? '';
  const meta = ['Catálogo atacado', `Ed. ${config.catalogo.edicao}`, `${totalProdutos} produtos`, `${totalLinhas} linhas`].join(' — ');
  const numeros: [string, string][] = [
    [String(config.loja.fundacao), 'fundação'],
    [String(totalLinhas).padStart(2, '0'), 'linhas'],
    [String(totalProdutos).padStart(2, '0'), 'produtos'],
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

`src/componentes/inicio/Destaque.tsx`:
```tsx
import Link from 'next/link';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Produto } from '@/lib/conteudo/esquemas';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Props = { produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null };

export function letraPonto(i: number): string {
  return String.fromCharCode(65 + i);
}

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
            key={`${ponto.x}-${ponto.y}`}
            data-testid={`ponto-${i}`}
            aria-hidden="true"
            className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-caramelo-acao font-mono text-xs font-bold text-white animate-pulso"
            style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
          >
            {letraPonto(i)}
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
          <ol className="grid gap-1.5 font-mono text-xs uppercase">
            {foto.pontos.map((ponto, i) => (
              <li key={`${ponto.x}-${ponto.y}`} className="flex items-center gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-caramelo-acao text-[10px] font-bold text-white">
                  {letraPonto(i)}
                </span>
                {ponto.texto}
              </li>
            ))}
          </ol>
        </figcaption>
      )}
    </figure>
  );
}
```

- [ ] **Step 8: Rodar os testes da página inicial**

Run: `npm test -- src/componentes/inicio`
Expected: PASS (4 testes).

- [ ] **Step 9: Montar a página inicial**

Substituir todo o `src/app/page.tsx` por:
```tsx
import { Abertura } from '@/componentes/inicio/Abertura';
import { Destaque } from '@/componentes/inicio/Destaque';
import { SecaoLinha } from '@/componentes/vitrine/SecaoLinha';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis, obterProduto, produtosDaLinha } from '@/lib/conteudo/consultas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { dimensoesDe } from '@/lib/imagens/dimensoes';

export default function Inicio() {
  const conteudo = obterConteudo();
  const linhas = linhasVisiveis(conteudo).filter((l) => !l.emBreve);
  const totalProdutos = linhas.reduce((total, l) => total + l.quantidade, 0);
  const destaque = obterProduto(conteudo, conteudo.config.catalogo.destaqueInicio);
  if (!destaque) throw new Error('Produto em destaque não encontrado (config.catalogo.destaqueInicio).');
  const primeiraLinha = linhas[0]?.linha.id;

  return (
    <>
      <Abertura
        config={conteudo.config}
        totalLinhas={linhas.length}
        totalProdutos={totalProdutos}
        hrefPedido={primeiraLinha ? `/linha/${primeiraLinha}` : '/'}
        destaque={
          <Destaque
            produto={destaque}
            dimensoes={dimensoesDe(destaque.fotos[0].arquivo)}
            rotuloRef={faixaReferencias(destaque)}
          />
        }
      />
      {linhas.map((linhaVisivel) => (
        <SecaoLinha
          key={linhaVisivel.linha.id}
          linhaVisivel={linhaVisivel}
          produtos={produtosDaLinha(conteudo, linhaVisivel.linha.id).slice(0, 4)}
          categorias={conteudo.categorias}
          cores={conteudo.cores}
        />
      ))}
    </>
  );
}
```

- [ ] **Step 10: Verificar e commitar**

Run: `npm run imagens && npm test && npm run typecheck && npm run build`
Expected: tudo passa, e `out/index.html` contém `REF. 1727`, `01` / `Linha Profissional` e `02` / `Linha Pet`.

```bash
git add src/
git commit -m "feat: página inicial com abertura, destaque com anatomia e seções por linha"
```

### Task 10: Página de linha com filtro por categoria, e página 404

**Files:**
- Create: `src/componentes/vitrine/GradeFiltravel.tsx`
- Create: `src/app/linha/[linha]/page.tsx`
- Create: `src/app/not-found.tsx`
- Test: `src/componentes/vitrine/GradeFiltravel.test.tsx`

**Interfaces:**
- Consumes:
  - `CartaoProduto`, `CLASSE_GRADE_CARTOES` e `CLASSE_CELULA_CARTAO` (Tarefas 8 e 9);
  - `linhasVisiveis`, `produtosDaLinha`, `categoriasDaLinha` e `obterLinha` (Tarefa 4);
  - `obterConteudo` (Tarefa 3).
- Produces:
  - componente cliente `GradeFiltravel({ categorias: { id: string; nome: string }[]; itens: { id: string; categoria: string; no: ReactNode }[] })`;
  - rotas estáticas `/linha/<id>` para cada linha visível que não está "em breve";
  - página 404 com links para as linhas.

**Regras** (spec §8.3):
- Os chips só aparecem com 2 ou mais categorias.
- A categoria escolhida vai para `?categoria=` via `history.replaceState`.
- Uma categoria inexistente na URL é ignorada, e todos os produtos continuam aparecendo.

- [ ] **Step 1: Escrever os testes do filtro (falhando)**

`src/componentes/vitrine/GradeFiltravel.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { GradeFiltravel } from './GradeFiltravel';

const categorias = [
  { id: 'cintos', nome: 'Cintos' },
  { id: 'bainhas', nome: 'Bainhas' },
];
const itens = [
  { id: 'a', categoria: 'cintos', no: <article>Cinto A</article> },
  { id: 'b', categoria: 'bainhas', no: <article>Bainha B</article> },
  { id: 'c', categoria: 'cintos', no: <article>Cinto C</article> },
];

describe('GradeFiltravel', () => {
  beforeEach(() => window.history.replaceState(null, '', '/linha/profissional'));

  it('mostra todos os itens e os chips quando há mais de uma categoria', () => {
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Bainhas' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('filtra ao escolher uma categoria e grava a escolha na URL', () => {
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bainhas' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(window.location.search).toBe('?categoria=bainhas');
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(window.location.search).toBe('');
  });

  it('aplica a categoria que veio na URL', () => {
    window.history.replaceState(null, '', '/linha/profissional?categoria=bainhas');
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Bainhas' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignora categoria inexistente na URL e mostra todos os itens', () => {
    window.history.replaceState(null, '', '/linha/profissional?categoria=remos');
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('não mostra chips quando há uma categoria só', () => {
    render(<GradeFiltravel categorias={[categorias[0]]} itens={itens.filter((i) => i.categoria === 'cintos')} />);
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/vitrine/GradeFiltravel`
Expected: FAIL (`./GradeFiltravel` não existe).

- [ ] **Step 3: Implementar o filtro**

`src/componentes/vitrine/GradeFiltravel.tsx`:
```tsx
'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from './classes';

type Item = { id: string; categoria: string; no: ReactNode };
type Props = { categorias: { id: string; nome: string }[]; itens: Item[] };

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`min-h-11 border-[1.5px] border-marinho px-4 font-mono text-xs uppercase ${
        ativo ? 'bg-marinho text-white' : 'bg-white/70 text-marinho hover:bg-white'
      }`}
    >
      {children}
    </button>
  );
}

export function GradeFiltravel({ categorias, itens }: Props) {
  const [ativa, setAtiva] = useState<string | null>(null);

  useEffect(() => {
    const daUrl = new URLSearchParams(window.location.search).get('categoria');
    if (daUrl && categorias.some((c) => c.id === daUrl)) setAtiva(daUrl);
  }, [categorias]);

  function escolher(id: string | null) {
    setAtiva(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('categoria', id);
    else url.searchParams.delete('categoria');
    window.history.replaceState(null, '', url);
  }

  const visiveis = ativa ? itens.filter((item) => item.categoria === ativa) : itens;

  return (
    <div>
      {categorias.length > 1 && (
        <div role="group" aria-label="Filtrar por categoria" className="mb-5 flex flex-wrap gap-2">
          <Chip ativo={ativa === null} onClick={() => escolher(null)}>
            Todas
          </Chip>
          {categorias.map((categoria) => (
            <Chip key={categoria.id} ativo={ativa === categoria.id} onClick={() => escolher(categoria.id)}>
              {categoria.nome}
            </Chip>
          ))}
        </div>
      )}
      <ul className={CLASSE_GRADE_CARTOES}>
        {visiveis.map((item) => (
          <li key={item.id} className={CLASSE_CELULA_CARTAO}>
            {item.no}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Rodar os testes do filtro**

Run: `npm test -- src/componentes/vitrine/GradeFiltravel`
Expected: PASS (5 testes).

- [ ] **Step 5: Criar a página de linha e a página 404**

`src/app/linha/[linha]/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CartaoProduto } from '@/componentes/vitrine/CartaoProduto';
import { GradeFiltravel } from '@/componentes/vitrine/GradeFiltravel';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { categoriasDaLinha, linhasVisiveis, obterLinha, produtosDaLinha } from '@/lib/conteudo/consultas';

type Props = { params: Promise<{ linha: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return linhasVisiveis(obterConteudo())
    .filter((l) => !l.emBreve)
    .map((l) => ({ linha: l.linha.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { linha } = await params;
  const encontrada = obterLinha(obterConteudo(), linha);
  return encontrada ? { title: encontrada.nome, description: encontrada.abertura } : {};
}

export default async function PaginaLinha({ params }: Props) {
  const { linha: id } = await params;
  const conteudo = obterConteudo();
  const visivel = linhasVisiveis(conteudo).find((l) => l.linha.id === id && !l.emBreve);
  if (!visivel) notFound();

  const produtos = produtosDaLinha(conteudo, id);
  const nomeCategoria = new Map(conteudo.categorias.map((c) => [c.id, c.nome]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
        <span aria-hidden="true" className="size-2.5 shrink-0 bg-caramelo" />
        {visivel.numero} — {String(produtos.length).padStart(2, '0')} produtos
      </p>
      <h1 className="texto-display mt-3 text-[clamp(2.75rem,7vw,5rem)] text-marinho">{visivel.linha.nome}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tinta/85">{visivel.linha.abertura}</p>
      <div className="mt-8">
        <GradeFiltravel
          categorias={categoriasDaLinha(conteudo, id).map((c) => ({ id: c.id, nome: c.nome }))}
          itens={produtos.map((produto) => ({
            id: produto.id,
            categoria: produto.categoria,
            no: (
              <CartaoProduto
                produto={produto}
                categoriaNome={nomeCategoria.get(produto.categoria) ?? ''}
                cores={conteudo.cores}
              />
            ),
          }))}
        />
      </div>
    </div>
  );
}
```

`src/app/not-found.tsx`:
```tsx
import Link from 'next/link';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';

export default function NaoEncontrado() {
  const linhas = linhasVisiveis(obterConteudo()).filter((l) => !l.emBreve);
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <p className="font-mono text-xs uppercase text-cinza">Erro 404</p>
      <h1 className="texto-display mt-3 text-6xl text-marinho">Página não encontrada</h1>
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

- [ ] **Step 6: Verificar e commitar**

Run: `npm test && npm run typecheck && npm run build`
Expected:
- tudo passa;
- `out/linha/profissional.html`, `out/linha/pet.html` e `out/404.html` existem;
- não existe `out/linha/pecuaria.html`.

```bash
git add src/
git commit -m "feat: página de linha com filtro por categoria e página 404"
```

### Task 11: Build integrado e testes ponta a ponta

**Files:**
- Create: `scripts/servir-estatico.ts`
- Create: `playwright.config.ts`
- Create: `e2e/vitrine.spec.ts`
- Modify: `package.json` (scripts `preparar`, `dev`, `build`, `servir` e `test:e2e`; dependências do Playwright e do axe)

**Interfaces:**
- Consumes: todas as tarefas anteriores.
- Produces:
  - `npm run build` = validar conteúdo → gerar imagens → `next build`, que sai em `out/`;
  - `npm run servir`: servidor estático de `out/` em `http://localhost:4173`, com URLs sem `.html` e 404 próprio;
  - `npm run test:e2e`: Playwright em desktop e celular, com axe.

- [ ] **Step 1: Ligar o pipeline aos scripts e instalar o Playwright**

No `package.json`, substituir `dev` e `build` e acrescentar os novos scripts, deixando o bloco `scripts` assim:
```json
"scripts": {
  "preparar": "tsx scripts/validar-conteudo.ts && tsx scripts/gerar-imagens.ts",
  "dev": "npm run preparar && next dev",
  "build": "npm run preparar && next build",
  "servir": "tsx scripts/servir-estatico.ts out 4173",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "typecheck": "tsc --noEmit",
  "validar": "tsx scripts/validar-conteudo.ts",
  "imagens": "tsx scripts/gerar-imagens.ts",
  "importar": "tsx scripts/importar-prototipo.ts",
  "logos": "tsx scripts/gerar-logos.ts"
}
```

Run:
```bash
npm install -D @playwright/test@1.63.0 @axe-core/playwright@4.13.0
npx playwright install chromium
```
Expected: instalação concluída e Chromium baixado.

- [ ] **Step 2: Criar o servidor estático**

`scripts/servir-estatico.ts`:
```ts
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const raiz = path.resolve(process.argv[2] ?? 'out');
const porta = Number(process.argv[3] ?? 4173);

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

/** Resolve `/linha/pet` → `out/linha/pet.html`, `/` → `out/index.html`, como o Cloudflare Pages faz. */
function resolver(url: string): string | null {
  const caminho = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  for (const candidato of [caminho, `${caminho}.html`, path.join(caminho, 'index.html')]) {
    const arquivo = path.join(raiz, candidato);
    if (arquivo.startsWith(raiz) && fs.existsSync(arquivo) && fs.statSync(arquivo).isFile()) return arquivo;
  }
  return null;
}

http
  .createServer((req, res) => {
    const arquivo = resolver(req.url ?? '/');
    if (!arquivo) {
      const pagina404 = path.join(raiz, '404.html');
      res.writeHead(404, { 'content-type': TIPOS['.html'] });
      res.end(fs.existsSync(pagina404) ? fs.readFileSync(pagina404) : 'Não encontrado');
      return;
    }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' });
    fs.createReadStream(arquivo).pipe(res);
  })
  .listen(porta, () => console.log(`Servindo ${raiz} em http://localhost:${porta}`));
```

- [ ] **Step 3: Configurar o Playwright**

`playwright.config.ts`:
```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run servir',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
});
```

- [ ] **Step 4: Escrever os testes ponta a ponta**

`e2e/vitrine.spec.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test.describe('início', () => {
  test('mostra a abertura, o destaque e as duas linhas com 4 cartões cada', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/feito para o/i);
    await expect(page.getByText('REF. 1727').first()).toBeVisible();
    await expect(page.getByRole('region', { name: /linha profissional/i }).getByRole('article')).toHaveCount(4);
    await expect(page.getByRole('region', { name: /linha pet/i }).getByRole('article')).toHaveCount(4);
    await semViolacoesGraves(page);
  });

  test('no desktop, o menu numera as linhas e marca Pecuária como "em breve"', async ({ page, isMobile }) => {
    test.skip(isMobile, 'menu de desktop');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Linhas de produtos', exact: true });
    await expect(nav.getByText('em breve')).toBeVisible();
    await nav.getByRole('link', { name: '02 Pet' }).click();
    await expect(page).toHaveURL(/\/linha\/pet$/);
  });

  test('no celular, o menu "Linhas" abre e leva para a linha', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'menu do celular');
    await page.goto('/');
    await page.getByText('Linhas', { exact: true }).click();
    await page.getByRole('navigation', { name: 'Linhas de produtos (menu)' }).getByRole('link', { name: '01 Profissional' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional$/);
  });
});

test.describe('linha', () => {
  test('Linha Profissional filtra por categoria e mantém o filtro ao recarregar', async ({ page }) => {
    await page.goto('/linha/profissional');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/linha profissional/i);
    await expect(page.getByRole('article')).toHaveCount(10);
    await page.getByRole('button', { name: 'Bainhas para Facão' }).click();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page).toHaveURL(/\?categoria=bainhas$/);
    await page.reload();
    await expect(page.getByRole('article')).toHaveCount(2);
  });

  test('Linha Pet não tem chips e mostra a coleira de polipropileno com a grade', async ({ page }) => {
    await page.goto('/linha/pet');
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByRole('group', { name: 'Filtrar por categoria' })).toHaveCount(0);
    const cartao = page.getByRole('article').filter({ hasText: 'Coleira Dupla de Polipropileno' });
    await expect(cartao.getByText('REFS. 1593–1782')).toBeVisible();
    await expect(cartao.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute(
      'href',
      '/p/coleira-dupla-de-polipropileno#grade',
    );
    await semViolacoesGraves(page);
  });

  test('linha "em breve" não tem página', async ({ page }) => {
    const resposta = await page.goto('/linha/pecuaria');
    expect(resposta?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  });
});
```

- [ ] **Step 5: Rodar o build e os testes ponta a ponta**

Run: `npm run build`
Expected: a validação mostra `Conteúdo válido: 16 produtos, 12 aviso(s).`, depois `Imagens prontas: 16 foto(s).`, e o `next build` termina.

Run: `npm run test:e2e`
Expected: PASS em `desktop` e `celular`. Os dois testes de menu são pulados no aparelho que não corresponde, e os demais passam nos dois.

Se o axe acusar `color-contrast`, conferir se algum texto pequeno branco está sobre `caramelo` (deve ser `caramelo-acao`) ou se algum texto caramelo está sobre marinho (deve ser `caramelo-luz`), e corrigir a classe no componente apontado.

- [ ] **Step 6: Conferência visual com a referência**

Run: `npm run servir` e abrir `http://localhost:4173` no navegador, em largura de desktop e com a emulação de celular do DevTools.

Comparar com `docs/superpowers/specs/referencias/oficina-direcao-visual.png`:
- cabeçalho marinho com logo claro e linhas numeradas;
- fundo concreto com a grade técnica;
- título condensado com "trabalho." em caramelo;
- foto da ref. 1727 com réguas e pontos A, B e C;
- cartões com a borda superior marinho.

Os pontos A, B e C devem cair sobre o porta-pregos, o compartimento do meio e a cinta preta. Se algum estiver fora, ajuste `x` / `y` em `content/produtos/cinto-para-carpinteiro-couro-cromo-e-polipropileno.json` e em `PONTOS_1727` de `scripts/importar/curadoria.ts` (mantendo os dois iguais), rode `npm run build` e confira de novo.

- [ ] **Step 7: Verificação final da fase e commit**

Run: `npm test && npm run typecheck`
Expected: todos os testes unitários e de componentes passando, sem erros de tipo.

```bash
git add scripts/servir-estatico.ts playwright.config.ts e2e/ package.json package-lock.json content/
git commit -m "test: build integrado e testes ponta a ponta da vitrine"
```

---

## Ao final da fase

- `npm run build` gera o site estático com início, as duas linhas e a página 404, usando os dados reais.
- Testes unitários, de componentes e ponta a ponta (desktop e celular, com axe) passando.
- **Próximo plano (fase 2):** página de produto com galeria, anatomia, ficha e medidas; busca; `catalogo.json`, `versao.json` e `sitemap.xml`.

