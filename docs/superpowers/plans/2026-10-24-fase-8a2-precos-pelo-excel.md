# Fase 8a2: preços pelo Excel (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** a tela "Preços" do painel ganha "Baixar planilha (Excel)", que baixa um `.xlsx` com todos os preços (um tamanho por linha, com um código por item), e "Importar planilha…", que lê a planilha mudada (`.xlsx` ou `.csv`), mostra um resumo do que muda e, ao aplicar, muda o rascunho dos preços, para a loja publicar como sempre.

**Arquitetura:** tudo roda no navegador, sem dependência nova e sem servidor. Um `.xlsx` é um zip com XML: `zip.ts` grava o zip sem compressão e lê o guardado e o comprimido (com o `DecompressionStream('deflate-raw')` do navegador); `xlsx.ts` monta o XML de uma aba à mão e lê a primeira aba com o `DOMParser`; `csv.ts` lê o CSV do Excel em português. `planilha.ts` monta as linhas a partir dos preços e, na volta, compara a planilha com os preços pelo código do item (`<produto>/<chave>`), com erros que impedem e avisos que não impedem. A tela usa `editarPrecos` e o rascunho da 8a: importar é como reajustar.

**Tecnologias:** Next.js 16 (export estático), React 19, Tailwind 4, Vitest 5 com Testing Library (jsdom nos testes que usam `DOMParser`), Playwright 1.63 com axe. Todos já estão no projeto.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md), §14 (a fase 8a2), com os detalhes decididos neste plano na §14.6. O João aprovou a §14 em 24/10/2026 ("aprovo") e pediu o mínimo de intervenção.

## Restrições globais

- Textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam. O zip e o `.xlsx` são feitos à mão (Tasks 1 e 2).
- `content/` não muda nesta fase, e a planilha nunca vai para servidor nenhum: é lida e gravada no navegador.
- **A guarda `src/lib/precos/isolamento.test.ts` continua valendo:** o código novo fica em `src/lib/precos/` e na tela do painel. O roteiro das capturas do guia, que monta uma planilha de exemplo, entra na lista da guarda (Task 6).
- No jsdom dos testes, o `Blob` não tem `.stream()`: o zip monta o `ReadableStream` à mão, e a tela lê o arquivo com `FileReader`. Os testes que usam `DOMParser` começam com `// @vitest-environment jsdom`.
- Arquivo com barra invertida (regex, `\n`): edite com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Os blocos `diff` deste plano entram com `git apply`. Depois de editar um e2e, rode `npx tsc --noEmit`: o `next build` confere os tipos de `e2e/`.
- Rode `npx tsc --noEmit` ao fim de toda tarefa: o vitest não confere tipos (na 8a, um erro de tipo só apareceu no build).
- Não rode duas suítes ao mesmo tempo, e rode os e2e sempre com `--workers=4`. Se os testes de tela do painel falharem com `net::ERR_NETWORK_IO_SUSPENDED`, `ERR_ABORTED` ou por tempo, é a máquina: rode o que falhou de novo, sozinho.
- O `npm run conferir` continua com 13 conferências.
- Merge na `main` e `git push` só com o OK do João: o push publica o site.

## Foco da revisão

1. **A planilha salva de novo pelo Excel.** O Excel regrava o arquivo comprimido, com textos compartilhados (às vezes com partes formatadas), números com casa decimal longa (`7.8000000000000007`) e fórmulas. A importação tem de ler isso e arredondar para o centavo. São os testes "lê o que o Excel grava…" (Task 2) e "lê o arquivo comprimido…" (Task 1).
2. **O CSV do Excel em português**, gravado em Windows-1252 com ponto e vírgula. Os acentos do título "Código" não podem quebrar a coluna. É o teste "o CSV do Excel em português…" (Task 3).
3. **Célula vazia tira o preço.** O resumo mostra "→ sem preço" antes de aplicar, e um item que não está na planilha fica como está (com aviso). São os testes "lê número…" e "acha as colunas pelo título…" (Task 4).
4. **Erro em qualquer linha impede tudo.** Nada é aplicado, e a janela diz a linha (a do Excel, contando as linhas vazias) e a coluna. São os testes de erros (Task 4) e "com erro na planilha…" (Task 5).
5. **Baixar exporta o que a tela mostra**, com o rascunho, e não só o publicado. É o teste "baixa o .xlsx…" (Task 5).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline 0caa2a6..HEAD
git switch -c fase-8a2-precos-pelo-excel
```

Esperado: depois de `0caa2a6` (o plano foi conferido sobre ele), só o commit deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  162 passed (162)` e `Tests  1550 passed (1550)`.

---

### Task 1: o zip mínimo

Um `.xlsx` é um zip. Gravar não comprime nada (o arquivo é pequeno, e todo programa lê) e sai sempre igual para o mesmo conteúdo (a data do zip é fixa em 1º/1/1980). Ler acha o fim do diretório central (também com comentário no fim), percorre as entradas e aceita o método 0 (guardado) e o 8 (comprimido, aberto com `DecompressionStream('deflate-raw')`). Outro método, ou um zip cortado, é recusado com a mensagem para a pessoa.

**Arquivos:**
- Criar: `src/lib/precos/zip.ts`
- Testes: `src/lib/precos/zip.test.ts`

**Interfaces:**
- Produz: `class ErroDeZip`, `crc32(bytes): number`, `criarZip(arquivos: { nome; dados: Uint8Array }[]): Uint8Array`, `lerZip(bytes): Promise<Map<string, Uint8Array>>`. As mensagens: "O arquivo não é uma planilha do Excel (.xlsx).", "O arquivo está corrompido.", "Uma parte do arquivo está corrompida." e "A planilha usa um tipo de compressão que o painel não lê. Salve de novo no Excel como .xlsx.".

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/zip.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { criarZip, crc32, ErroDeZip, lerZip } from './zip';

const texto = (s: string) => new TextEncoder().encode(s);
const lerTexto = (b: Uint8Array | undefined) => new TextDecoder().decode(b);

async function comprimir(bytes: Uint8Array): Promise<Uint8Array> {
  const fluxo = new ReadableStream<BufferSource>({
    start(c) {
      c.enqueue(new Uint8Array(bytes));
      c.close();
    },
  });
  return new Uint8Array(await new Response(fluxo.pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
}

/** Um zip de um arquivo só gravado com outro método (8 = comprimido, como o Excel grava), trocando os campos do zip guardado. */
async function zipCom(metodo: number, nome: string, conteudo: string): Promise<Uint8Array> {
  const original = texto(conteudo);
  const dados = metodo === 8 ? await comprimir(original) : original;
  const guardado = criarZip([{ nome, dados }]);
  const nomeBytes = texto(nome).length;
  const v = new DataView(guardado.buffer);
  const centralAntes = 30 + nomeBytes + dados.length;
  const crc = crc32(original);
  v.setUint16(8, metodo, true);
  v.setUint32(14, crc, true);
  v.setUint32(22, original.length, true);
  v.setUint16(centralAntes + 10, metodo, true);
  v.setUint32(centralAntes + 16, crc, true);
  v.setUint32(centralAntes + 24, original.length, true);
  return guardado;
}

describe('crc32', () => {
  it('dá o valor de referência do padrão', () => {
    expect(crc32(texto('123456789'))).toBe(0xcbf43926);
  });
});

describe('criarZip e lerZip', () => {
  it('ida e volta: os mesmos arquivos, inclusive com acento no nome', async () => {
    const zip = criarZip([
      { nome: '[Content_Types].xml', dados: texto('<Types/>') },
      { nome: 'xl/Preços.xml', dados: texto('<c>7,80 → 8,42</c>') },
    ]);
    const lido = await lerZip(zip);
    expect([...lido.keys()]).toEqual(['[Content_Types].xml', 'xl/Preços.xml']);
    expect(lerTexto(lido.get('xl/Preços.xml'))).toBe('<c>7,80 → 8,42</c>');
  });

  it('o mesmo conteúdo dá sempre os mesmos bytes (sem data no arquivo)', () => {
    const arquivos = [{ nome: 'a.xml', dados: texto('a') }];
    expect(criarZip(arquivos)).toEqual(criarZip(arquivos));
  });

  it('lê o arquivo comprimido, como o Excel grava', async () => {
    const zip = await zipCom(8, 'xl/worksheets/sheet1.xml', '<sheetData>'.repeat(50));
    expect(lerTexto((await lerZip(zip)).get('xl/worksheets/sheet1.xml'))).toBe('<sheetData>'.repeat(50));
  });

  it('lê o zip com comentário no fim', async () => {
    const zip = criarZip([{ nome: 'a.xml', dados: texto('a') }]);
    const comComentario = new Uint8Array(zip.length + 5);
    comComentario.set(zip);
    comComentario.set(texto('oi!!!'), zip.length);
    new DataView(comComentario.buffer).setUint16(zip.length - 2, 5, true);
    expect(lerTexto((await lerZip(comComentario)).get('a.xml'))).toBe('a');
  });

  it('o que não é zip é recusado com a mensagem para a pessoa', async () => {
    await expect(lerZip(texto('Código;Lojista\n'))).rejects.toThrow(new ErroDeZip('O arquivo não é uma planilha do Excel (.xlsx).'));
  });

  it('um zip cortado no meio é recusado', async () => {
    const zip = criarZip([{ nome: 'a.xml', dados: texto('a'.repeat(100)) }]);
    const cortado = new Uint8Array([...zip.subarray(0, 60), ...zip.subarray(zip.length - 22)]);
    await expect(lerZip(cortado)).rejects.toThrow('O arquivo está corrompido.');
  });

  it('um método de compressão que o navegador não abre é recusado com o que fazer', async () => {
    await expect(lerZip(await zipCom(12, 'a.xml', 'a'))).rejects.toThrow('A planilha usa um tipo de compressão que o painel não lê. Salve de novo no Excel como .xlsx.');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/zip.test.ts
```

Esperado: `Test Files  1 failed (1)`, com `Error: Cannot find module './zip'`.

- [ ] **Passo 3: implemente**

`src/lib/precos/zip.ts` (o `ReadableStream<BufferSource>` com uma cópia `new Uint8Array(bytes)` é o que o `tsc` aceita no `pipeThrough`):

````ts
/**
 * O mínimo de zip para a planilha de preços (spec da fase 8, §14.4): um `.xlsx` é um zip com XML dentro. Gravar não
 * comprime nada (o arquivo é pequeno e todo programa lê); ler aceita os dois jeitos que Excel, LibreOffice e Google
 * Planilhas gravam: guardado (método 0) e comprimido (método 8, que o `DecompressionStream` do navegador abre).
 */

export class ErroDeZip extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeZip';
  }
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = TABELA_CRC[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** 1º de janeiro de 1980, a data mais antiga do zip: o arquivo sai igual a cada exportação do mesmo conteúdo. */
const DATA_DOS = (0 << 9) | (1 << 5) | 1;
/** Bit 11: os nomes estão em UTF-8. */
const NOMES_EM_UTF8 = 0x0800;

/** Um zip sem compressão com os arquivos dados, na ordem dada. */
export function criarZip(arquivos: { nome: string; dados: Uint8Array }[]): Uint8Array {
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let posicao = 0;
  for (const { nome, dados } of arquivos) {
    const nomeBytes = new TextEncoder().encode(nome);
    const crc = crc32(dados);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, NOMES_EM_UTF8, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, 0, true);
    local.setUint16(12, DATA_DOS, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dados.length, true);
    local.setUint32(22, dados.length, true);
    local.setUint16(26, nomeBytes.length, true);
    local.setUint16(28, 0, true);
    const entrada = new DataView(new ArrayBuffer(46));
    entrada.setUint32(0, 0x02014b50, true);
    entrada.setUint16(4, 20, true);
    entrada.setUint16(6, 20, true);
    entrada.setUint16(8, NOMES_EM_UTF8, true);
    entrada.setUint16(10, 0, true);
    entrada.setUint16(12, 0, true);
    entrada.setUint16(14, DATA_DOS, true);
    entrada.setUint32(16, crc, true);
    entrada.setUint32(20, dados.length, true);
    entrada.setUint32(24, dados.length, true);
    entrada.setUint16(28, nomeBytes.length, true);
    entrada.setUint32(42, posicao, true);
    partes.push(new Uint8Array(local.buffer), nomeBytes, dados);
    central.push(new Uint8Array(entrada.buffer), nomeBytes);
    posicao += 30 + nomeBytes.length + dados.length;
  }
  const tamanhoCentral = central.reduce((soma, p) => soma + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamanhoCentral, true);
  fim.setUint32(16, posicao, true);
  return juntar([...partes, ...central, new Uint8Array(fim.buffer)]);
}

function juntar(partes: Uint8Array[]): Uint8Array {
  const tudo = new Uint8Array(partes.reduce((soma, p) => soma + p.length, 0));
  let i = 0;
  for (const p of partes) {
    tudo.set(p, i);
    i += p.length;
  }
  return tudo;
}

async function descomprimir(bytes: Uint8Array): Promise<Uint8Array> {
  // Um ReadableStream feito à mão: o Blob do jsdom (nos testes) não tem `.stream()`.
  const fluxo = new ReadableStream<BufferSource>({
    start(controle) {
      controle.enqueue(new Uint8Array(bytes));
      controle.close();
    },
  });
  try {
    return new Uint8Array(await new Response(fluxo.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  } catch {
    throw new ErroDeZip('Uma parte do arquivo está corrompida.');
  }
}

/** Os arquivos de um zip, pelo nome. Lança `ErroDeZip` se os bytes não forem um zip que dê para ler. */
export async function lerZip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const visao = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // O fim do diretório central fica nos últimos 22 bytes, ou antes deles se o zip tiver um comentário (até 65.535 bytes).
  let fim = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i -= 1) {
    if (visao.getUint32(i, true) === 0x06054b50) {
      fim = i;
      break;
    }
  }
  if (fim < 0) throw new ErroDeZip('O arquivo não é uma planilha do Excel (.xlsx).');
  const quantos = visao.getUint16(fim + 10, true);
  let i = visao.getUint32(fim + 16, true);
  const arquivos = new Map<string, Uint8Array>();
  for (let n = 0; n < quantos; n += 1) {
    if (i + 46 > bytes.length || visao.getUint32(i, true) !== 0x02014b50) throw new ErroDeZip('O arquivo está corrompido.');
    const metodo = visao.getUint16(i + 10, true);
    const tamanho = visao.getUint32(i + 20, true);
    const tamanhoNome = visao.getUint16(i + 28, true);
    const tamanhoExtra = visao.getUint16(i + 30, true);
    const tamanhoComentario = visao.getUint16(i + 32, true);
    const local = visao.getUint32(i + 42, true);
    const nome = new TextDecoder().decode(bytes.subarray(i + 46, i + 46 + tamanhoNome));
    if (local + 30 > bytes.length || visao.getUint32(local, true) !== 0x04034b50) throw new ErroDeZip('O arquivo está corrompido.');
    const inicio = local + 30 + visao.getUint16(local + 26, true) + visao.getUint16(local + 28, true);
    const dados = bytes.subarray(inicio, inicio + tamanho);
    if (dados.length !== tamanho) throw new ErroDeZip('O arquivo está corrompido.');
    if (metodo === 0) arquivos.set(nome, dados);
    else if (metodo === 8) arquivos.set(nome, await descomprimir(dados));
    else throw new ErroDeZip('A planilha usa um tipo de compressão que o painel não lê. Salve de novo no Excel como .xlsx.');
    i += 46 + tamanhoNome + tamanhoExtra + tamanhoComentario;
  }
  return arquivos;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/zip.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  8 passed (8)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/zip.ts src/lib/precos/zip.test.ts
git commit -m "feat: zip mínimo para a planilha de preços (grava sem compressão, lê guardado e comprimido)"
```

---

### Task 2: escrever e ler o `.xlsx`

Gravar monta à mão as 6 partes de um `.xlsx` de uma aba (sem `DOMParser`, para o e2e e o roteiro das capturas usarem fora do navegador): os textos vão na própria célula (`inlineStr`), o título fica em negrito (estilo 1) e congelado, as colunas de dinheiro usam o formato 4 do Excel, `#,##0.00` (estilo 2), e cada coluna tem a sua largura. Ler acha a primeira aba pela relação do `workbook.xml` (caminho relativo a `xl/` ou absoluto), junta os textos compartilhados (os `<t>` de cada `<si>`, menos a pronúncia `<rPh>`), e devolve as células por linha do Excel: `linhas[0]` é a linha 1, e uma linha que o arquivo pula vira `[]`. Os elementos são achados pelo nome local, com ou sem prefixo de namespace.

**Arquivos:**
- Criar: `src/lib/precos/xlsx.ts`
- Testes: `src/lib/precos/xlsx.test.ts`

**Interfaces:**
- Consome: `criarZip`, `lerZip`, `ErroDeZip` (Task 1).
- Produz: `type Celula = string | number | null`, `type Coluna = { titulo; largura; dinheiro? }`, `type PlanilhaParaGravar = { aba; colunas; linhas: Celula[][] }`, `class ErroDePlanilha`, `letraDaColuna(indice): string`, `escreverXlsx(planilha): Uint8Array`, `lerXlsx(bytes): Promise<Celula[][]>`.

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/xlsx.test.ts`:

````ts
// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ErroDePlanilha, escreverXlsx, letraDaColuna, lerXlsx } from './xlsx';
import { criarZip, lerZip } from './zip';

const texto = (s: string) => new TextEncoder().encode(s);
const PRINCIPAL = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELACOES = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

describe('letraDaColuna', () => {
  it.each([
    [0, 'A'],
    [7, 'H'],
    [25, 'Z'],
    [26, 'AA'],
    [51, 'AZ'],
  ])('%i é %s', (indice, letra) => {
    expect(letraDaColuna(indice)).toBe(letra);
  });
});

describe('escreverXlsx e lerXlsx', () => {
  const planilha = {
    aba: 'Preços',
    colunas: [
      { titulo: 'Produto', largura: 40 },
      { titulo: 'Lojista', largura: 12, dinheiro: true },
      { titulo: 'Código (não altere)', largura: 30 },
    ],
    linhas: [
      ['Cinto & Bainha <couro> "cromo"', 7.8, 'cinto-teste/_'],
      ['Coleira Teste', null, 'coleira-teste/n-02'],
    ],
  };

  it('ida e volta: o título, os textos (com acento e símbolos), os números e as células vazias', async () => {
    expect(await lerXlsx(escreverXlsx(planilha))).toEqual([
      ['Produto', 'Lojista', 'Código (não altere)'],
      ['Cinto & Bainha <couro> "cromo"', 7.8, 'cinto-teste/_'],
      ['Coleira Teste', null, 'coleira-teste/n-02'],
    ]);
  });

  it('o título em negrito e congelado, as larguras e o dinheiro com duas casas (estilo 2, formato "#,##0.00")', async () => {
    const arquivos = await lerZip(escreverXlsx(planilha));
    const folha = new TextDecoder().decode(arquivos.get('xl/worksheets/sheet1.xml'));
    expect(folha).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>');
    expect(folha).toContain('<col min="1" max="1" width="40" customWidth="1"/>');
    expect(folha).toContain('<c r="A1" s="1" t="inlineStr">');
    expect(folha).toContain('<c r="B2" s="2"><v>7.8</v></c>');
    expect(new TextDecoder().decode(arquivos.get('xl/styles.xml'))).toContain('<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>');
    expect(new TextDecoder().decode(arquivos.get('xl/workbook.xml'))).toContain('<sheet name="Preços" sheetId="1" r:id="rId1"/>');
  });

  it('lê o que o Excel grava: textos compartilhados (com partes formatadas), linha pulada, número com casa longa e fórmulas', async () => {
    const zip = criarZip([
      {
        nome: 'xl/workbook.xml',
        dados: texto(`<workbook xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}"><sheets><sheet name="Preços" sheetId="1" r:id="rId3"/></sheets></workbook>`),
      },
      {
        nome: 'xl/_rels/workbook.xml.rels',
        dados: texto(
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            '<Relationship Id="rId3" Type="x" Target="/xl/worksheets/sheet1.xml"/></Relationships>',
        ),
      },
      {
        nome: 'xl/sharedStrings.xml',
        dados: texto(
          `<sst xmlns="${PRINCIPAL}" count="2" uniqueCount="2"><si><t>Lojista</t></si>` +
            '<si><r><rPr><b/></rPr><t>Cód</t></r><r><t>igo</t></r><rPh sb="0" eb="1"><t>X</t></rPh></si></sst>',
        ),
      },
      {
        nome: 'xl/worksheets/sheet1.xml',
        dados: texto(
          `<worksheet xmlns="${PRINCIPAL}"><sheetData>` +
            '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>' +
            '<row r="3"><c r="A3"><v>7.8000000000000007</v></c><c r="B3"><f>A3*2</f><v>15.6</v></c><c r="C3" t="str"><f>"x"</f><v>texto da fórmula</v></c></row>' +
            '</sheetData></worksheet>',
        ),
      },
    ]);
    expect(await lerXlsx(zip)).toEqual([['Lojista', null, 'Código'], [], [7.8000000000000007, 15.6, 'texto da fórmula']]);
  });

  it('lê também com o prefixo de namespace nos elementos (x:row, x:c)', async () => {
    const zip = criarZip([
      { nome: 'xl/workbook.xml', dados: texto(`<x:workbook xmlns:x="${PRINCIPAL}" xmlns:r="${RELACOES}"><x:sheets><x:sheet name="A" sheetId="1" r:id="rId1"/></x:sheets></x:workbook>`) },
      { nome: 'xl/_rels/workbook.xml.rels', dados: texto('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="x" Target="worksheets/sheet1.xml"/></Relationships>') },
      { nome: 'xl/worksheets/sheet1.xml', dados: texto(`<x:worksheet xmlns:x="${PRINCIPAL}"><x:sheetData><x:row r="1"><x:c r="B1"><x:v>3</x:v></x:c></x:row></x:sheetData></x:worksheet>`) },
    ]);
    expect(await lerXlsx(zip)).toEqual([[null, 3]]);
  });

  it('o que não é planilha é recusado: um CSV, um zip sem livro e um XML quebrado', async () => {
    await expect(lerXlsx(texto('Código;Lojista'))).rejects.toThrow(new ErroDePlanilha('O arquivo não é uma planilha do Excel (.xlsx).'));
    await expect(lerXlsx(criarZip([{ nome: 'word/document.xml', dados: texto('<w/>') }]))).rejects.toThrow('O arquivo não é uma planilha do Excel (.xlsx).');
    await expect(lerXlsx(criarZip([{ nome: 'xl/workbook.xml', dados: texto('<workbook><sheets>') }]))).rejects.toThrow('O arquivo está corrompido.');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/xlsx.test.ts
```

Esperado: `Test Files  1 failed (1)`: o arquivo de teste não carrega, porque `./xlsx` ainda não existe.

- [ ] **Passo 3: implemente**

`src/lib/precos/xlsx.ts`:

````ts
import { criarZip, ErroDeZip, lerZip } from './zip';

/**
 * O mínimo de `.xlsx` para a planilha de preços (spec da fase 8, §14.4): uma aba, textos e números. Gravar monta o XML à
 * mão (roda também fora do navegador, no e2e); ler usa o `DOMParser` do navegador e aceita o que Excel, LibreOffice e
 * Google Planilhas gravam: textos compartilhados, textos na célula, e o resultado guardado das fórmulas.
 */

export type Celula = string | number | null;
export type Coluna = { titulo: string; largura: number; dinheiro?: boolean };
export type PlanilhaParaGravar = { aba: string; colunas: Coluna[]; linhas: Celula[][] };

export class ErroDePlanilha extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDePlanilha';
  }
}

const NAO_E_PLANILHA = 'O arquivo não é uma planilha do Excel (.xlsx).';
const PRINCIPAL = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELACOES = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const CABECALHO_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const escapar = (texto: string) =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 0 → "A", 25 → "Z", 26 → "AA". */
export function letraDaColuna(indice: number): string {
  let n = indice + 1;
  let letras = '';
  while (n > 0) {
    const resto = (n - 1) % 26;
    letras = String.fromCharCode(65 + resto) + letras;
    n = Math.floor((n - 1) / 26);
  }
  return letras;
}

/** "A" → 0, "AA" → 26 (a parte das letras de "AA12"). */
function indiceDaColuna(referencia: string): number {
  const letras = /^[A-Z]+/.exec(referencia)?.[0] ?? '';
  return [...letras].reduce((n, letra) => n * 26 + letra.charCodeAt(0) - 64, 0) - 1;
}

/** Estilos: 0 normal, 1 negrito (o título das colunas), 2 dinheiro com duas casas (o formato 4 do Excel, "#,##0.00"). */
const ESTILOS =
  `${CABECALHO_XML}<styleSheet xmlns="${PRINCIPAL}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>' +
  '</styleSheet>';

function celulaXml(valor: Celula, referencia: string, estilo: number): string {
  const s = estilo > 0 ? ` s="${estilo}"` : '';
  if (valor === null || valor === '') return '';
  if (typeof valor === 'number') return `<c r="${referencia}"${s}><v>${valor}</v></c>`;
  return `<c r="${referencia}"${s} t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
}

/** O `.xlsx` de uma aba, com o título das colunas em negrito e congelado, as larguras dadas e as colunas de dinheiro com duas casas. */
export function escreverXlsx({ aba, colunas, linhas }: PlanilhaParaGravar): Uint8Array {
  const titulo = `<row r="1">${colunas.map((c, i) => celulaXml(c.titulo, `${letraDaColuna(i)}1`, 1)).join('')}</row>`;
  const corpo = linhas
    .map((linha, l) => {
      const r = l + 2;
      return `<row r="${r}">${linha.map((valor, i) => celulaXml(valor, `${letraDaColuna(i)}${r}`, colunas[i]?.dinheiro ? 2 : 0)).join('')}</row>`;
    })
    .join('');
  const larguras = colunas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.largura}" customWidth="1"/>`).join('');
  const folha =
    `${CABECALHO_XML}<worksheet xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}">` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    `<cols>${larguras}</cols><sheetData>${titulo}${corpo}</sheetData></worksheet>`;
  const arquivos: Record<string, string> = {
    '[Content_Types].xml':
      `${CABECALHO_XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>',
    '_rels/.rels':
      `${CABECALHO_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>',
    'xl/workbook.xml': `${CABECALHO_XML}<workbook xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}"><sheets><sheet name="${escapar(aba)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      `${CABECALHO_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>',
    'xl/styles.xml': ESTILOS,
    'xl/worksheets/sheet1.xml': folha,
  };
  return criarZip(Object.entries(arquivos).map(([nome, texto]) => ({ nome, dados: new TextEncoder().encode(texto) })));
}

function xml(arquivos: Map<string, Uint8Array>, nome: string): Document | null {
  const bytes = arquivos.get(nome);
  if (!bytes) return null;
  const documento = new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml');
  if (documento.getElementsByTagName('parsererror').length > 0) throw new ErroDePlanilha('O arquivo está corrompido.');
  return documento;
}

/** Os elementos com esse nome local, com ou sem prefixo de namespace (`c` ou `x:c`). */
const elementos = (raiz: Document | Element, nome: string) => [...raiz.getElementsByTagNameNS('*', nome)];
const filhos = (raiz: Element, nome: string) => [...raiz.children].filter((e) => e.localName === nome);
/** O texto de uma célula ou de um texto compartilhado: os `<t>`, inclusive os de texto com partes formatadas, menos a pronúncia (`<rPh>`). */
const textoDe = (raiz: Element) =>
  elementos(raiz, 't')
    .filter((t) => t.parentElement?.localName !== 'rPh')
    .map((t) => t.textContent ?? '')
    .join('');

/** O caminho da primeira aba, pela relação que o `workbook.xml` aponta (relativo a `xl/` ou absoluto). */
function caminhoDaPrimeiraAba(arquivos: Map<string, Uint8Array>): string {
  const livro = xml(arquivos, 'xl/workbook.xml');
  const aba = livro ? elementos(livro, 'sheet')[0] : undefined;
  if (!aba) throw new ErroDePlanilha(NAO_E_PLANILHA);
  const id = aba.getAttributeNS(RELACOES, 'id') ?? aba.getAttribute('r:id');
  const relacoes = xml(arquivos, 'xl/_rels/workbook.xml.rels');
  const alvo = relacoes ? elementos(relacoes, 'Relationship').find((r) => r.getAttribute('Id') === id)?.getAttribute('Target') : null;
  if (!alvo) throw new ErroDePlanilha(NAO_E_PLANILHA);
  return alvo.startsWith('/') ? alvo.slice(1) : `xl/${alvo}`;
}

/**
 * As células da primeira aba de um `.xlsx`, linha por linha: `linhas[0]` é a linha 1 do Excel, e uma linha que o arquivo
 * pula vira `[]` (o número da linha nas mensagens de erro continua o que a pessoa vê no Excel).
 */
export async function lerXlsx(bytes: Uint8Array): Promise<Celula[][]> {
  let arquivos: Map<string, Uint8Array>;
  try {
    arquivos = await lerZip(bytes);
  } catch (e) {
    throw new ErroDePlanilha(e instanceof ErroDeZip ? e.message : NAO_E_PLANILHA);
  }
  const folha = xml(arquivos, caminhoDaPrimeiraAba(arquivos));
  if (!folha) throw new ErroDePlanilha(NAO_E_PLANILHA);
  const compartilhados = xml(arquivos, 'xl/sharedStrings.xml');
  const textos = compartilhados ? elementos(compartilhados, 'si').map(textoDe) : [];

  const linhas: Celula[][] = [];
  for (const [posicao, linha] of elementos(folha, 'row').entries()) {
    const numero = Number(linha.getAttribute('r')) || posicao + 1;
    const celulas: Celula[] = [];
    for (const [i, celula] of filhos(linha, 'c').entries()) {
      const referencia = celula.getAttribute('r');
      const coluna = referencia ? indiceDaColuna(referencia) : i;
      const valor = filhos(celula, 'v')[0]?.textContent ?? null;
      const tipo = celula.getAttribute('t');
      let lido: Celula = null;
      if (tipo === 'inlineStr') lido = textoDe(celula);
      else if (tipo === 's') lido = valor === null ? null : (textos[Number(valor)] ?? null);
      else if (tipo === 'str' || tipo === 'e') lido = valor;
      else if (valor !== null && valor !== '') lido = Number(valor);
      while (celulas.length < coluna) celulas.push(null);
      celulas[coluna] = lido;
    }
    while (linhas.length < numero - 1) linhas.push([]);
    linhas[numero - 1] = celulas;
  }
  return linhas;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/xlsx.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  10 passed (10)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/xlsx.ts src/lib/precos/xlsx.test.ts
git commit -m "feat: escrever e ler a planilha .xlsx de preços sem dependência nova (uma aba, textos e números)"
```

---

### Task 3: ler o CSV

O "CSV (separado por vírgulas)" do Excel em português grava em Windows-1252, com ponto e vírgula e CRLF; o "CSV UTF-8" grava com a marca do começo (BOM). O texto é lido em UTF-8 e, se não for UTF-8 válido, em Windows-1252. O separador é o mais frequente na primeira linha, fora das aspas (`;`, `,` ou tabulação). Aspas, aspas dobradas e quebra de linha dentro das aspas seguem o padrão do CSV. Célula vazia vira `null`, e o resto fica texto (os preços em texto são lidos depois por `lerReais`).

**Arquivos:**
- Criar: `src/lib/precos/csv.ts`
- Testes: `src/lib/precos/csv.test.ts`

**Interfaces:**
- Consome: `Celula` (Task 2).
- Produz: `lerCsv(bytes: Uint8Array): Celula[][]` (mesma forma de `lerXlsx`: `linhas[0]` é a linha 1, e linha em branco vira `[]`).

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/csv.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { lerCsv } from './csv';

const utf8 = (s: string) => new TextEncoder().encode(s);
/** Como o Excel em português grava o "CSV (separado por vírgulas)": Windows-1252, ponto e vírgula e CRLF. */
const windows1252 = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));

describe('lerCsv', () => {
  it('o CSV do Excel em português: ponto e vírgula, acentos em Windows-1252 e CRLF', () => {
    expect(lerCsv(windows1252('Produto;Lojista;Atacado;Código (não altere)\r\nCinto;89,00;;cinto-teste/_\r\n'))).toEqual([
      ['Produto', 'Lojista', 'Atacado', 'Código (não altere)'],
      ['Cinto', '89,00', null, 'cinto-teste/_'],
    ]);
  });

  it('o "CSV UTF-8" do Excel, com a marca do começo (BOM)', () => {
    expect(lerCsv(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('Código;Lojista\nx/_;7,80')]))).toEqual([
      ['Código', 'Lojista'],
      ['x/_', '7,80'],
    ]);
  });

  it('vírgula como separador (planilha em inglês), com aspas, aspas dobradas e quebra de linha dentro das aspas', () => {
    expect(lerCsv(utf8('Produto,Lojista,Código\n"Cinto ""Pro"", couro",7.80,a/_\n"duas\nlinhas",,b/_'))).toEqual([
      ['Produto', 'Lojista', 'Código'],
      ['Cinto "Pro", couro', '7.80', 'a/_'],
      ['duas\nlinhas', null, 'b/_'],
    ]);
  });

  it('uma linha em branco no meio continua contando: a linha 3 do arquivo é linhas[2]', () => {
    const linhas = lerCsv(utf8('Código;Lojista\n;\nx/_;7,80'));
    expect(linhas[1]).toEqual([]);
    expect(linhas[2]).toEqual(['x/_', '7,80']);
  });

  it('tabulação como separador', () => {
    expect(lerCsv(utf8('Código\tLojista\nx/_\t7,80'))).toEqual([
      ['Código', 'Lojista'],
      ['x/_', '7,80'],
    ]);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/csv.test.ts
```

Esperado: `Test Files  1 failed (1)`, com `Error: Cannot find module './csv'`.

- [ ] **Passo 3: implemente**

`src/lib/precos/csv.ts`:

````ts
import type { Celula } from './xlsx';

/**
 * O texto de um CSV: em UTF-8 (com ou sem a marca do começo, o BOM) ou, se não for UTF-8 válido, em Windows-1252, que é
 * como o "CSV (separado por vírgulas)" do Excel em português grava os acentos.
 */
function decodificar(bytes: Uint8Array): string {
  const semBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(semBom);
  } catch {
    return new TextDecoder('windows-1252').decode(semBom);
  }
}

/** O separador mais frequente na primeira linha, fora das aspas: ";" (Excel em português), "," ou tabulação. */
function separadorDe(texto: string): string {
  const primeira = texto.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
  const contagens = [';', ',', '\t'].map((s) => [s, primeira.split(s).length - 1] as const);
  const [maior] = [...contagens].sort((a, b) => b[1] - a[1]);
  return maior[1] > 0 ? maior[0] : ';';
}

/** As células de um CSV, linha por linha (`linhas[0]` é a linha 1). Célula vazia vira `null`; o resto fica texto. */
export function lerCsv(bytes: Uint8Array): Celula[][] {
  const texto = decodificar(bytes);
  const separador = separadorDe(texto);
  const linhas: Celula[][] = [];
  let linha: Celula[] = [];
  let campo = '';
  let entreAspas = false;
  const fecharCampo = () => {
    linha.push(campo === '' ? null : campo);
    campo = '';
  };
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') entreAspas = false;
      else campo += c;
    } else if (c === '"') entreAspas = true;
    else if (c === separador) fecharCampo();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i += 1;
      fecharCampo();
      linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo !== '' || linha.length > 0) {
    fecharCampo();
    linhas.push(linha);
  }
  return linhas.map((l) => (l.every((c) => c === null) ? [] : l));
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/csv.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  5 passed (5)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/csv.ts src/lib/precos/csv.test.ts
git commit -m "feat: ler a planilha de preços salva como CSV (ponto e vírgula, Windows-1252 ou UTF-8)"
```

---

### Task 4: a planilha exportada e a importação comparada com os preços

A planilha (spec §14.2) tem as colunas Linha · Produto · Tamanho ou variante · Medida · REF · Lojista · Atacado · Código (não altere), um item por linha na ordem da tela (`itensDePreco`), o preço em reais (centavos / 100; vazio sem preço) e "(inativo)" depois do nome do produto inativo. Na volta (spec §14.3), `importarPlanilha` acha as colunas Lojista, Atacado e Código pelo título normalizado (sem acento nem maiúscula, pelo começo: "ATACADO (R$)" vale), em qualquer ordem, e compara cada linha com os preços de agora:

- **Erros (nada é aplicado):** coluna faltando ("Falta a coluna Atacado…" / "Faltam as colunas Lojista, Atacado e Código…"), valor que não é preço (texto que `lerReais` não lê, zero, negativo, acima de R$ 999.999,99), o mesmo código em duas linhas e preço numa linha sem código.
- **Avisos (não impedem):** código que não existe mais (a linha é ignorada, sem olhar os valores) e itens do catálogo que não estão na planilha (ficam como estão).
- Número é lido em reais e arredondado para o centavo (`Math.round(valor × 100)`); célula vazia tira o preço; linha toda vazia é pulada. Os números de linha das mensagens são os do Excel.

`aplicarMudancas` aplica as mudanças com `comPreco`, e `descreverMudanca` escreve a linha do resumo ("Coleira Teste, Nº 02, Lojista: 7,80 → 8,40").

**Arquivos:**
- Criar: `src/lib/precos/planilha.ts`
- Testes: `src/lib/precos/planilha.test.ts`

**Interfaces:**
- Consome: `itensDePreco`, `ItemDePreco` (8a); `precoDe`, `comPreco` (8a); `lerReais`, `formatarReais` (8a); `CATEGORIAS_DE_PRECO`, `NOME_DA_CATEGORIA`, `MAXIMO_EM_CENTAVOS`, `Precos` (8a); `normalizar` de `src/lib/busca/normalizar.ts`; `Celula`, `Coluna`, `PlanilhaParaGravar` (Task 2).
- Produz: `COLUNAS_DA_PLANILHA`, `codigoDoItem(item): string`, `planilhaDePrecos(conteudo, precos): PlanilhaParaGravar`, `nomeDaPlanilha(data): string` ("precos-pacce-2026-10-24.xlsx"), `type Mudanca = { item; categoria; antes: number | undefined; depois: number | undefined }`, `type Importacao = { tipo: 'erros'; erros: string[] } | { tipo: 'pronta'; mudancas: Mudanca[]; iguais: number; avisos: string[] }`, `importarPlanilha(linhas, conteudo, precos): Importacao`, `aplicarMudancas(precos, mudancas): Precos`, `descreverMudanca(m): string`.

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/planilha.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, type Precos } from './esquema';
import { aplicarMudancas, codigoDoItem, descreverMudanca, importarPlanilha, nomeDaPlanilha, planilhaDePrecos, type Importacao } from './planilha';
import type { Celula } from './xlsx';

const PRECOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
  },
};
const TITULOS = ['Linha', 'Produto', 'Tamanho ou variante', 'Medida', 'REF', 'Lojista', 'Atacado', 'Código (não altere)'];

/** A planilha como o painel exporta (título + linhas), para os testes mexerem nela antes de importar. */
function exportada(): Celula[][] {
  const p = planilhaDePrecos(conteudoExemplo(), PRECOS);
  return [p.colunas.map((c) => c.titulo), ...p.linhas.map((l) => [...l])];
}
const pronta = (r: Importacao) => {
  if (r.tipo !== 'pronta') throw new Error(`esperava pronta: ${JSON.stringify(r)}`);
  return r;
};
const linhaDo = (planilha: Celula[][], codigo: string) => planilha.find((l) => l[7] === codigo)!;

describe('planilhaDePrecos', () => {
  it('as colunas, um item por linha na ordem da tela, e o preço em reais (vazio sem preço)', () => {
    const p = planilhaDePrecos(conteudoExemplo(), PRECOS);
    expect(p.aba).toBe('Preços');
    expect(p.colunas.map((c) => c.titulo)).toEqual(TITULOS);
    expect(p.colunas.filter((c) => c.dinheiro).map((c) => c.titulo)).toEqual(['Lojista', 'Atacado']);
    expect(p.linhas).toEqual([
      ['Linha Profissional', 'Cinto Teste', null, null, '1727', 89, 79, 'cinto-teste/_'],
      ['Linha Profissional', 'Bainha Teste', null, null, '23', null, null, 'bainha-teste/_'],
      ['Linha Pet', 'Coleira Teste', 'Nº 02', '1,5 × 33 cm', '1593', 7.8, 6.9, 'coleira-teste/n-02'],
      ['Linha Pet', 'Coleira Teste', 'Nº 03', '1,5 × 36 cm', '1594', 8.2, null, 'coleira-teste/n-03'],
      ['Linha Pet', 'Coleira Teste', 'Nº 04', '2 × 40 cm', '1595', null, null, 'coleira-teste/n-04'],
    ]);
  });

  it('o produto inativo leva "(inativo)" no nome', () => {
    const c = conteudoExemplo();
    c.produtos.find((p) => p.id === 'bainha-teste')!.ativo = false;
    expect(planilhaDePrecos(c, PRECOS).linhas.at(-1)?.[1]).toBe('Bainha Teste (inativo)');
  });
});

describe('nomeDaPlanilha e codigoDoItem', () => {
  it('o nome do arquivo leva a data do dia', () => {
    expect(nomeDaPlanilha(new Date(2026, 9, 4, 23, 59))).toBe('precos-pacce-2026-10-04.xlsx');
  });

  it('o código junta o produto e a chave do item', () => {
    expect(codigoDoItem({ produtoId: 'coleira-teste', chave: 'n-02' })).toBe('coleira-teste/n-02');
  });
});

describe('importarPlanilha', () => {
  it('ida e volta sem mexer: nenhuma mudança, e os iguais contados por item e categoria', () => {
    expect(importarPlanilha(exportada(), conteudoExemplo(), PRECOS)).toEqual({ tipo: 'pronta', mudancas: [], iguais: 10, avisos: [] });
  });

  it('lê número (inclusive com casa decimal longa), texto em reais e célula vazia (tira o preço)', () => {
    const planilha = exportada();
    linhaDo(planilha, 'coleira-teste/n-02')[5] = 8.4;
    linhaDo(planilha, 'coleira-teste/n-02')[6] = 7.8000000000000007;
    linhaDo(planilha, 'coleira-teste/n-03')[6] = 'R$ 7,90';
    linhaDo(planilha, 'cinto-teste/_')[6] = null;
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas.map(descreverMudanca)).toEqual([
      'Cinto Teste, Atacado: 79,00 → sem preço',
      'Coleira Teste, Nº 02, Lojista: 7,80 → 8,40',
      'Coleira Teste, Nº 02, Atacado: 6,90 → 7,80',
      'Coleira Teste, Nº 03, Atacado: sem preço → 7,90',
    ]);
    expect(r.iguais).toBe(6);
    expect(aplicarMudancas(PRECOS, r.mudancas)).toEqual({
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } },
        'coleira-teste': { 'n-02': { lojista: 840, atacado: 780 }, 'n-03': { lojista: 820, atacado: 790 } },
      },
    });
  });

  it('acha as colunas pelo título, em qualquer ordem, e ignora as outras', () => {
    const planilha: Celula[][] = [
      ['codigo', 'Observação', 'ATACADO (R$)', 'Lojista'],
      ['coleira-teste/n-04', 'novo', '5,00', 6],
    ];
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas.map(descreverMudanca)).toEqual(['Coleira Teste, Nº 04, Lojista: sem preço → 6,00', 'Coleira Teste, Nº 04, Atacado: sem preço → 5,00']);
    expect(r.avisos).toEqual(['4 itens do catálogo não estão na planilha e ficam como estão.']);
  });

  it('linha com código que não existe mais é ignorada com aviso; linha toda vazia é pulada', () => {
    const planilha = exportada();
    planilha.push([null, null, null, null, null, null, null, null], ['', 'Guia', null, null, null, 9, null, 'guia-teste/_']);
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas).toEqual([]);
    expect(r.avisos).toEqual(['Linha 8: o código guia-teste/_ não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.']);
  });

  it('faltando colunas: erro dizendo quais, e que planilha usar', () => {
    expect(importarPlanilha([['Produto', 'Preço']], conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: ['Faltam as colunas Lojista, Atacado e Código na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.'],
    });
    expect(importarPlanilha([['Lojista', 'Código']], conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: ['Falta a coluna Atacado na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.'],
    });
  });

  it('valor que não é preço, zero, código repetido e preço sem código: erros com a linha e a coluna, e nada é aplicado', () => {
    const planilha = exportada();
    linhaDo(planilha, 'coleira-teste/n-02')[5] = 'oito';
    linhaDo(planilha, 'coleira-teste/n-03')[6] = 0;
    planilha.push(['', '', null, null, null, 1, 1, 'cinto-teste/_'], ['', 'sem código', null, null, null, 7, null, null]);
    expect(importarPlanilha(planilha, conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: [
        'Linha 4, coluna Lojista: “oito” não é um preço.',
        'Linha 5, coluna Atacado: “0” não é um preço.',
        'Linha 7: o código cinto-teste/_ já apareceu na linha 2.',
        'Linha 8: falta o código do item (coluna Código).',
      ],
    });
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/planilha.test.ts
```

Esperado: `Test Files  1 failed (1)`, com `Error: Cannot find module './planilha'`.

- [ ] **Passo 3: implemente**

`src/lib/precos/planilha.ts`:

````ts
import { normalizar } from '../busca/normalizar';
import type { Conteudo } from '../conteudo/esquemas';
import { formatarReais, lerReais } from './dinheiro';
import { CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, NOME_DA_CATEGORIA, type CategoriaDePreco, type Precos } from './esquema';
import { itensDePreco, type ItemDePreco } from './itens';
import { comPreco, precoDe } from './operacoes';
import type { Celula, Coluna, PlanilhaParaGravar } from './xlsx';

/** As colunas da planilha de preços (spec da fase 8, §14.2), na ordem. Só Lojista, Atacado e Código são lidas na volta. */
export const COLUNAS_DA_PLANILHA: Coluna[] = [
  { titulo: 'Linha', largura: 20 },
  { titulo: 'Produto', largura: 46 },
  { titulo: 'Tamanho ou variante', largura: 26 },
  { titulo: 'Medida', largura: 16 },
  { titulo: 'REF', largura: 10 },
  { titulo: 'Lojista', largura: 12, dinheiro: true },
  { titulo: 'Atacado', largura: 12, dinheiro: true },
  { titulo: 'Código (não altere)', largura: 50 },
];

/** O código de um item na planilha: "coleira-dupla-de-polipropileno/n-02", "cinto-para-eletricista-em-couro-cromo/_". */
export const codigoDoItem = (item: { produtoId: string; chave: string }) => `${item.produtoId}/${item.chave}`;

/** A planilha com os preços dados (os da tela, com o rascunho), um item por linha, na ordem da tela. */
export function planilhaDePrecos(c: Conteudo, precos: Precos): PlanilhaParaGravar {
  const nomeDaLinha = new Map(c.linhas.map((l) => [l.id, l.nome]));
  const linhaDoProduto = new Map(c.produtos.map((p) => [p.id, p.linha]));
  const linhas = itensDePreco(c).map((item): Celula[] => {
    const reais = (categoria: CategoriaDePreco) => {
      const centavos = precoDe(precos, item.produtoId, item.chave, categoria);
      return centavos === undefined ? null : centavos / 100;
    };
    return [
      nomeDaLinha.get(linhaDoProduto.get(item.produtoId) ?? '') ?? null,
      item.ativo ? item.produto : `${item.produto} (inativo)`,
      item.rotulo,
      item.medida,
      item.ref,
      reais('lojista'),
      reais('atacado'),
      codigoDoItem(item),
    ];
  });
  return { aba: 'Preços', colunas: COLUNAS_DA_PLANILHA, linhas };
}

/** "precos-pacce-2026-10-24.xlsx", com a data do computador de quem baixa. */
export function nomeDaPlanilha(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `precos-pacce-${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}.xlsx`;
}

export type Mudanca = { item: ItemDePreco; categoria: CategoriaDePreco; antes: number | undefined; depois: number | undefined };

export type Importacao =
  /** Nada é aplicado: cada erro diz a linha e a coluna, para corrigir no Excel e importar de novo. */
  | { tipo: 'erros'; erros: string[] }
  | { tipo: 'pronta'; mudancas: Mudanca[]; iguais: number; avisos: string[] };

const comoTexto = (valor: Celula) => (typeof valor === 'number' ? String(valor).replace('.', ',') : (valor ?? '').trim());

/** O valor de uma célula de preço: `null` é sem preço; `'invalido'` não é um preço. Número vem em reais (7,8 ou 7,8000000000000007). */
function centavosDe(valor: Celula): number | null | 'invalido' {
  if (typeof valor === 'number') {
    const centavos = Math.round(valor * 100);
    return Number.isFinite(valor) && centavos >= 1 && centavos <= MAXIMO_EM_CENTAVOS ? centavos : 'invalido';
  }
  const lido = lerReais(valor ?? '');
  if (lido.tipo === 'vazio') return null;
  return lido.tipo === 'valor' ? lido.centavos : 'invalido';
}

/**
 * A planilha que voltou (spec da fase 8, §14.3), comparada com os preços de agora. Acha as colunas Lojista, Atacado e
 * Código pelo título, em qualquer ordem; as outras são ignoradas. A linha 1 é a dos títulos, e os números de linha das
 * mensagens são os do Excel.
 */
export function importarPlanilha(linhas: Celula[][], c: Conteudo, precos: Precos): Importacao {
  const titulos = (linhas[0] ?? []).map((t) => normalizar(comoTexto(t)));
  const colunaDe = (inicio: string) => titulos.findIndex((t) => t.startsWith(inicio));
  const colunas = { lojista: colunaDe('lojista'), atacado: colunaDe('atacado'), codigo: colunaDe('codigo') };
  const faltando = (['lojista', 'atacado', 'codigo'] as const).filter((k) => colunas[k] < 0).map((k) => (k === 'codigo' ? 'Código' : NOME_DA_CATEGORIA[k]));
  if (faltando.length > 0) {
    const lista = faltando.length === 1 ? `Falta a coluna ${faltando[0]}` : `Faltam as colunas ${faltando.slice(0, -1).join(', ')} e ${faltando.at(-1)}`;
    return { tipo: 'erros', erros: [`${lista} na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.`] };
  }

  const itens = itensDePreco(c);
  const porCodigo = new Map(itens.map((item) => [codigoDoItem(item), item]));
  const lidos = new Map<string, { linha: number; valores: Record<CategoriaDePreco, number | null> }>();
  const erros: string[] = [];
  const avisos: string[] = [];
  for (const [i, celulas] of linhas.entries()) {
    if (i === 0 || celulas.every((v) => comoTexto(v) === '')) continue;
    const numero = i + 1;
    const codigo = comoTexto(celulas[colunas.codigo] ?? null);
    const temPreco = CATEGORIAS_DE_PRECO.some((cat) => comoTexto(celulas[colunas[cat]] ?? null) !== '');
    if (codigo === '') {
      if (temPreco) erros.push(`Linha ${numero}: falta o código do item (coluna Código).`);
      continue;
    }
    const anterior = lidos.get(codigo);
    if (anterior) {
      erros.push(`Linha ${numero}: o código ${codigo} já apareceu na linha ${anterior.linha}.`);
      continue;
    }
    if (!porCodigo.has(codigo)) {
      avisos.push(`Linha ${numero}: o código ${codigo} não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.`);
      continue;
    }
    const valores = { lojista: null, atacado: null } as Record<CategoriaDePreco, number | null>;
    for (const categoria of CATEGORIAS_DE_PRECO) {
      const celula = celulas[colunas[categoria]] ?? null;
      const centavos = centavosDe(celula);
      if (centavos === 'invalido') erros.push(`Linha ${numero}, coluna ${NOME_DA_CATEGORIA[categoria]}: “${comoTexto(celula)}” não é um preço.`);
      else valores[categoria] = centavos;
    }
    lidos.set(codigo, { linha: numero, valores });
  }
  if (erros.length > 0) return { tipo: 'erros', erros };

  const mudancas: Mudanca[] = [];
  let iguais = 0;
  let foraDaPlanilha = 0;
  for (const item of itens) {
    const lido = lidos.get(codigoDoItem(item));
    if (!lido) {
      foraDaPlanilha += 1;
      continue;
    }
    for (const categoria of CATEGORIAS_DE_PRECO) {
      const antes = precoDe(precos, item.produtoId, item.chave, categoria);
      const depois = lido.valores[categoria] ?? undefined;
      if (antes === depois) iguais += 1;
      else mudancas.push({ item, categoria, antes, depois });
    }
  }
  if (foraDaPlanilha > 0) {
    avisos.push(`${foraDaPlanilha} ${foraDaPlanilha === 1 ? 'item do catálogo não está' : 'itens do catálogo não estão'} na planilha e ${foraDaPlanilha === 1 ? 'fica' : 'ficam'} como ${foraDaPlanilha === 1 ? 'está' : 'estão'}.`);
  }
  return { tipo: 'pronta', mudancas, iguais, avisos };
}

/** Os preços com as mudanças da importação aplicadas (para `editarPrecos`). */
export function aplicarMudancas(precos: Precos, mudancas: readonly Mudanca[]): Precos {
  return mudancas.reduce((p, m) => comPreco(p, m.item.produtoId, m.item.chave, m.categoria, m.depois ?? null), precos);
}

/** "Coleira Teste, Nº 02, Lojista: 7,80 → 8,40" (uma linha do resumo da importação). */
export function descreverMudanca(m: Mudanca): string {
  const valor = (centavos: number | undefined) => (centavos === undefined ? 'sem preço' : formatarReais(centavos));
  const onde = m.item.rotulo ? `${m.item.produto}, ${m.item.rotulo}` : m.item.produto;
  return `${onde}, ${NOME_DA_CATEGORIA[m.categoria]}: ${valor(m.antes)} → ${valor(m.depois)}`;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos/planilha.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  10 passed (10)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/planilha.ts src/lib/precos/planilha.test.ts
git commit -m "feat: a planilha de preços exportada e a importação comparada com os preços, com erros e avisos por linha"
```

---

### Task 5: os botões e a janela de resumo na tela "Preços"

A barra da tela ganha "Baixar planilha (Excel)" e "Importar planilha…" (depois de "Reajustar preços…"), e o texto do alto ganha "Para mudar muitos preços de uma vez, baixe a planilha, mude no Excel e importe de volta.".

- **Baixar** grava `escreverXlsx(planilhaDePrecos(conteudo, precos de trabalho))` e entrega ao navegador com um link `download` sobre `URL.createObjectURL` (o endereço é liberado 10 s depois).
- **Importar** abre um `<input type="file">` escondido (nome acessível "Planilha de preços para importar"), lê os bytes com `FileReader` e passa por `lerPlanilha`: o `.xlsx` é reconhecido pelo começo do zip ("PK"), qualquer que seja o nome; senão, `.csv` pelo nome; senão, recusa. Acima de 2 MB, recusa antes de ler.
- **A janela "Importar planilha"** (`DialogoDeImportacao`) mostra o nome do arquivo e: "Lendo…"; ou a mensagem do arquivo que não deu para ler; ou "Nada foi importado." com a lista de erros; ou "N preços mudam:" com as mudanças, os iguais, os avisos e o botão "Aplicar N mudanças". As listas mostram 20 linhas e "e mais N".
- **Aplicar** muda só o rascunho (`editarPrecos(p => aplicarMudancas(p, mudancas))`), fecha a janela e avisa "Planilha importada: N preços mudaram. Confira e clique em Publicar, ou descarte as alterações.". Os preços mudados ficam realçados com o publicado riscado (8a).

**Arquivos:**
- Criar: `src/lib/precos/ler-planilha.ts`, `src/componentes/painel/DialogoDeImportacao.tsx`
- Modificar: `src/componentes/painel/TelaDePrecos.tsx`
- Testes: `src/lib/precos/ler-planilha.test.ts`, `src/componentes/painel/PlanilhaDePrecos.test.tsx`

**Interfaces:**
- Consome: `lerXlsx`, `lerCsv`, `escreverXlsx`, `ErroDePlanilha` (Tasks 2 e 3); `planilhaDePrecos`, `nomeDaPlanilha`, `importarPlanilha`, `aplicarMudancas`, `descreverMudanca`, `COLUNAS_DA_PLANILHA` (Task 4); `editarPrecos`, `precosDeTrabalho` (8a); `Dialogo` de `src/componentes/comum/Dialogo.tsx`.
- Produz: `LIMITE_DA_PLANILHA`, `lerPlanilha(nome, bytes): Promise<Celula[][]>`; `type EstadoDaImportacao`; `DialogoDeImportacao({ estado, aoAplicar, aoFechar })`; na tela, os botões "Baixar planilha (Excel)" e "Importar planilha…" e o campo "Planilha de preços para importar" (o e2e e as capturas usam esses nomes).

- [ ] **Passo 1: escreva os testes**

`src/lib/precos/ler-planilha.test.ts`:

````ts
// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { lerPlanilha } from './ler-planilha';
import { escreverXlsx } from './xlsx';

const xlsx = escreverXlsx({ aba: 'Preços', colunas: [{ titulo: 'Código', largura: 10 }], linhas: [['a/_']] });

describe('lerPlanilha', () => {
  it('reconhece o .xlsx pelo conteúdo, mesmo com outro nome', async () => {
    expect(await lerPlanilha('precos (1).XLSX', xlsx)).toEqual([['Código'], ['a/_']]);
    expect(await lerPlanilha('sem-extensao', xlsx)).toEqual([['Código'], ['a/_']]);
  });

  it('lê o .csv', async () => {
    expect(await lerPlanilha('precos.csv', new TextEncoder().encode('Código;Lojista\na/_;7,80'))).toEqual([
      ['Código', 'Lojista'],
      ['a/_', '7,80'],
    ]);
  });

  it('outro tipo de arquivo é recusado com o que escolher', async () => {
    await expect(lerPlanilha('precos.pdf', new TextEncoder().encode('%PDF-1.7'))).rejects.toThrow('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.');
  });

  it('arquivo grande demais é recusado antes de ler', async () => {
    await expect(lerPlanilha('precos.csv', new Uint8Array(2 * 1024 * 1024 + 1))).rejects.toThrow(
      'O arquivo passa de 2 MB. A planilha de preços é bem menor: confira se escolheu o arquivo certo.',
    );
  });
});
````

`src/componentes/painel/PlanilhaDePrecos.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { serializarJson } from '@/lib/conteudo/serializar';
import { precosDeTrabalho } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ITEM_UNICO, type Precos } from '@/lib/precos/esquema';
import { escreverXlsx, lerXlsx, type Celula } from '@/lib/precos/xlsx';
import { COLUNAS_DA_PLANILHA } from '@/lib/precos/planilha';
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
  return { ...painel, precos };
}

/** Escolhe o arquivo no campo escondido, como o "Importar planilha…" faz. */
function escolher(nome: string, bytes: Uint8Array) {
  fireEvent.click(screen.getByRole('button', { name: 'Importar planilha…' }));
  fireEvent.change(screen.getByLabelText('Planilha de preços para importar'), { target: { files: [new File([new Uint8Array(bytes)], nome)] } });
}

/** Uma planilha no formato da exportada, só com as linhas dadas (as colunas de guia vazias). */
function planilhaCom(linhas: [codigo: string, lojista: Celula, atacado: Celula][]): Uint8Array {
  return escreverXlsx({ aba: 'Preços', colunas: COLUNAS_DA_PLANILHA, linhas: linhas.map(([codigo, l, a]) => [null, null, null, null, null, l, a, codigo]) });
}

const lerBlob = (blob: Blob) =>
  new Promise<Uint8Array>((resolver) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(new Uint8Array(leitor.result as ArrayBuffer));
    leitor.readAsArrayBuffer(blob);
  });

describe('Baixar planilha (Excel) (spec da fase 8, §14.2)', () => {
  let baixados: { blob: Blob; nome: string }[];
  beforeEach(() => {
    baixados = [];
    let ultimo: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      ultimo = blob;
      return 'blob:planilha';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      baixados.push({ blob: ultimo!, nome: this.download });
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('baixa o .xlsx com os preços como a tela mostra agora (com o rascunho), com a data no nome', async () => {
    await abrir();
    const campo = screen.getByLabelText('Coleira Teste, Nº 03, preço Lojista');
    fireEvent.change(campo, { target: { value: '8,20' } });
    fireEvent.blur(campo);
    fireEvent.click(screen.getByRole('button', { name: 'Baixar planilha (Excel)' }));
    expect(baixados).toHaveLength(1);
    expect(baixados[0].nome).toMatch(/^precos-pacce-\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(baixados[0].blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const linhas = await lerXlsx(await lerBlob(baixados[0].blob));
    expect(linhas[0]).toEqual(['Linha', 'Produto', 'Tamanho ou variante', 'Medida', 'REF', 'Lojista', 'Atacado', 'Código (não altere)']);
    expect(linhas.find((l) => l[7] === 'coleira-teste/n-03')).toEqual(['Linha Pet', 'Coleira Teste', 'Nº 03', '1,5 × 36 cm', '1594', 8.2, null, 'coleira-teste/n-03']);
  });
});

describe('Importar planilha… (spec da fase 8, §14.3)', () => {
  it('mostra o resumo e, ao aplicar, muda só o rascunho e avisa', async () => {
    const { precos, central } = await abrir();
    escolher('precos.xlsx', planilhaCom([['coleira-teste/n-02', 8.4, 6.9], ['coleira-teste/n-03', '9,10', null], ['guia-teste/_', 1, 1]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('2 preços mudam:')).toBeInTheDocument();
    expect(within(dialogo.getByRole('list', { name: 'Preços que mudam' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Coleira Teste, Nº 02, Lojista: 7,80 → 8,40',
      'Coleira Teste, Nº 03, Lojista: sem preço → 9,10',
    ]);
    expect(dialogo.getByText('2 preços ficam iguais. Nada é publicado até você clicar em Publicar.')).toBeInTheDocument();
    expect(dialogo.getByText('Linha 4: o código guia-teste/_ não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.')).toBeInTheDocument();
    expect(dialogo.getByText('3 itens do catálogo não estão na planilha e ficam como estão.')).toBeInTheDocument();
    expect(central.obter().alteracoes).toBe(0);

    fireEvent.click(dialogo.getByRole('button', { name: 'Aplicar 2 mudanças' }));
    expect(precos().precos['coleira-teste']).toEqual({ 'n-02': { lojista: 840, atacado: 690 }, 'n-03': { lojista: 910 } });
    expect(screen.getByRole('status')).toHaveTextContent('Planilha importada: 2 preços mudaram. Confira e clique em Publicar, ou descarte as alterações.');
    expect(screen.getByLabelText('Coleira Teste, Nº 02, preço Lojista')).toHaveAccessibleDescription('Publicado: 7,80');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('com erro na planilha, nada é importado e a janela lista o que corrigir', async () => {
    const { precos } = await abrir();
    escolher('precos.xlsx', planilhaCom([['coleira-teste/n-02', 'oito', 6.9]]));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('Nada foi importado.')).toBeInTheDocument();
    expect(within(dialogo.getByRole('list', { name: 'Erros da planilha' })).getByText('Linha 2, coluna Lojista: “oito” não é um preço.')).toBeInTheDocument();
    expect(dialogo.queryByRole('button', { name: /^Aplicar/ })).not.toBeInTheDocument();
    fireEvent.click(dialogo.getByRole('button', { name: 'Fechar' }));
    expect(precos()).toEqual(PUBLICADOS);
  });

  it('um arquivo que não é planilha é recusado com o que escolher', async () => {
    await abrir();
    escolher('catalogo.pdf', new TextEncoder().encode('%PDF-1.7'));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    expect(await dialogo.findByText('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.')).toBeInTheDocument();
  });

  it('o CSV também importa, e Cancelar fecha sem mudar nada', async () => {
    const { precos } = await abrir();
    escolher('precos.csv', new TextEncoder().encode('Lojista;Atacado;Código (não altere)\r\n95,00;79,00;cinto-teste/_\r\n'));
    const dialogo = within(await screen.findByRole('dialog', { name: 'Importar planilha' }));
    await waitFor(() => expect(dialogo.getByRole('list', { name: 'Preços que mudam' })).toHaveTextContent('Cinto Teste, Lojista: 89,00 → 95,00'));
    fireEvent.click(dialogo.getByRole('button', { name: 'Cancelar' }));
    expect(precos()).toEqual(PUBLICADOS);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/precos/ler-planilha.test.ts src/componentes/painel/PlanilhaDePrecos.test.tsx
```

Esperado: `Test Files  2 failed (2)`: o `ler-planilha.test.ts` não carrega (`./ler-planilha` ainda não existe), e os 5 testes da tela falham, porque os botões ainda não existem.

- [ ] **Passo 3: implemente**

`src/lib/precos/ler-planilha.ts`:

````ts
import { lerCsv } from './csv';
import { ErroDePlanilha, lerXlsx, type Celula } from './xlsx';

/** O maior arquivo aceito na importação: a planilha de hoje tem uns 15 KB. */
export const LIMITE_DA_PLANILHA = 2 * 1024 * 1024;

/**
 * As células do arquivo que a pessoa escolheu: `.xlsx` (reconhecido pelo começo do zip, "PK", qualquer que seja o nome)
 * ou `.csv`. Lança `ErroDePlanilha` com a mensagem para a pessoa.
 */
export async function lerPlanilha(nome: string, bytes: Uint8Array): Promise<Celula[][]> {
  if (bytes.length > LIMITE_DA_PLANILHA) throw new ErroDePlanilha('O arquivo passa de 2 MB. A planilha de preços é bem menor: confira se escolheu o arquivo certo.');
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return lerXlsx(bytes);
  if (/\.csv$/i.test(nome)) return lerCsv(bytes);
  throw new ErroDePlanilha('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.');
}
````

`src/componentes/painel/DialogoDeImportacao.tsx`:

````tsx
'use client';

import { Dialogo } from '@/componentes/comum/Dialogo';
import { descreverMudanca, type Importacao } from '@/lib/precos/planilha';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';

/** O que a janela mostra: lendo o arquivo, o arquivo que nem deu para ler, ou a comparação com os preços. */
export type EstadoDaImportacao = { arquivo: string } & ({ tipo: 'lendo' } | { tipo: 'falhou'; mensagem: string } | Importacao);

type Props = {
  estado: EstadoDaImportacao | null;
  aoAplicar: () => void;
  aoFechar: () => void;
};

/** Quantas linhas a janela lista de uma vez (mudanças ou erros); o resto vira "e mais N". */
const MAXIMO_NA_LISTA = 20;

function Lista({ itens, rotulo }: { itens: string[]; rotulo: string }) {
  const resto = itens.length - MAXIMO_NA_LISTA;
  return (
    <ul aria-label={rotulo} className="grid gap-1 font-mono text-xs">
      {itens.slice(0, MAXIMO_NA_LISTA).map((texto, i) => (
        <li key={i}>{texto}</li>
      ))}
      {resto > 0 && <li className="text-cinza">e mais {resto}</li>}
    </ul>
  );
}

/** O resumo da planilha importada (spec da fase 8, §14.3): nada muda no rascunho até a pessoa clicar em "Aplicar". */
export function DialogoDeImportacao({ estado, aoAplicar, aoFechar }: Props) {
  const fechar = (
    <button type="button" onClick={aoFechar} className={BOTAO_SECUNDARIO}>
      {estado?.tipo === 'pronta' ? 'Cancelar' : 'Fechar'}
    </button>
  );
  let corpo = null;
  if (estado?.tipo === 'lendo') corpo = <p role="status">Lendo {estado.arquivo}…</p>;
  else if (estado?.tipo === 'falhou') {
    corpo = (
      <p role="alert" className={ERRO}>
        {estado.mensagem}
      </p>
    );
  } else if (estado?.tipo === 'erros') {
    corpo = (
      <div role="alert" className={`${ERRO} grid gap-2`}>
        <p>
          <strong>Nada foi importado.</strong> Corrija {plural(estado.erros.length, 'este ponto', 'estes pontos')} na planilha e importe de novo:
        </p>
        <Lista itens={estado.erros} rotulo="Erros da planilha" />
      </div>
    );
  } else if (estado?.tipo === 'pronta') {
    const n = estado.mudancas.length;
    corpo = (
      <>
        <p className="text-base font-semibold text-marinho">
          {n === 0 ? 'Nenhum preço muda.' : `${n} ${plural(n, 'preço muda', 'preços mudam')}:`}
        </p>
        {n > 0 && <Lista itens={estado.mudancas.map(descreverMudanca)} rotulo="Preços que mudam" />}
        <p className="text-cinza">
          {estado.iguais} {plural(estado.iguais, 'preço fica igual', 'preços ficam iguais')}. Nada é publicado até você clicar em Publicar.
        </p>
        {estado.avisos.length > 0 && (
          <div className={`${AVISO} grid gap-1`}>
            {estado.avisos.map((aviso) => (
              <p key={aviso}>{aviso}</p>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <Dialogo aberto={estado !== null} titulo="Importar planilha" aoFechar={aoFechar} bloqueado={estado?.tipo === 'lendo'}>
      {estado && <p className="font-mono text-xs text-cinza [overflow-wrap:anywhere]">{estado.arquivo}</p>}
      {corpo}
      <div className="flex flex-wrap justify-end gap-2">
        {estado?.tipo !== 'lendo' && fechar}
        {estado?.tipo === 'pronta' && estado.mudancas.length > 0 && (
          <button type="button" onClick={aoAplicar} className={BOTAO_PRIMARIO}>
            Aplicar {estado.mudancas.length} {plural(estado.mudancas.length, 'mudança', 'mudanças')}
          </button>
        )}
      </div>
    </Dialogo>
  );
}
````

````diff
diff --git a/src/componentes/painel/TelaDePrecos.tsx b/src/componentes/painel/TelaDePrecos.tsx
index 3bee460..52b04cd 100644
--- a/src/componentes/painel/TelaDePrecos.tsx
+++ b/src/componentes/painel/TelaDePrecos.tsx
@@ -1,17 +1,21 @@
 'use client';
 
-import { useState } from 'react';
+import { useRef, useState, type ChangeEvent } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import { editarPrecos } from '@/lib/painel/globais';
 import { descartarItem, precosDeTrabalho } from '@/lib/painel/rascunho';
 import { formatarReais } from '@/lib/precos/dinheiro';
 import { CAMINHO_DOS_PRECOS, CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/esquema';
 import { itensDePreco, type ItemDePreco } from '@/lib/precos/itens';
+import { lerPlanilha } from '@/lib/precos/ler-planilha';
 import { colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe } from '@/lib/precos/operacoes';
+import { aplicarMudancas, importarPlanilha, nomeDaPlanilha, planilhaDePrecos } from '@/lib/precos/planilha';
 import { formatarPercentual, reajustar } from '@/lib/precos/reajuste';
+import { ErroDePlanilha, escreverXlsx } from '@/lib/precos/xlsx';
 import { plural } from '@/lib/texto/plural';
 import { AVISO, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
 import { CampoDePreco } from './CampoDePreco';
+import { DialogoDeImportacao, type EstadoDaImportacao } from './DialogoDeImportacao';
 import { DialogoDeReajuste } from './DialogoDeReajuste';
 import { useCentral, usePainel } from './ProvedorDoPainel';
 
@@ -28,6 +32,28 @@ function agrupar(itens: ItemDePreco[]): Grupo[] {
   return grupos;
 }
 
+const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
+
+/** Entrega o arquivo para o navegador salvar (a pasta Downloads, em geral). */
+function baixar(bytes: Uint8Array, nome: string) {
+  const endereco = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: TIPO_XLSX }));
+  const link = document.createElement('a');
+  link.href = endereco;
+  link.download = nome;
+  link.click();
+  setTimeout(() => URL.revokeObjectURL(endereco), 10_000);
+}
+
+/** Os bytes do arquivo escolhido (o FileReader, que também existe no jsdom dos testes). */
+function bytesDo(arquivo: File): Promise<Uint8Array> {
+  return new Promise((resolver, rejeitar) => {
+    const leitor = new FileReader();
+    leitor.onload = () => resolver(new Uint8Array(leitor.result as ArrayBuffer));
+    leitor.onerror = () => rejeitar(new ErroDePlanilha('Não foi possível ler o arquivo. Tente de novo.'));
+    leitor.readAsArrayBuffer(arquivo);
+  });
+}
+
 /** No celular, o nome do tamanho em cima e os dois campos lado a lado embaixo; a partir de 640 px, tudo numa linha. */
 const COLUNAS = 'grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]';
 
@@ -42,6 +68,8 @@ export function TelaDePrecos() {
   const [aviso, setAviso] = useState<string | null>(null);
   const [confirmarDescarte, setConfirmarDescarte] = useState(false);
   const [reajustando, setReajustando] = useState(false);
+  const [importacao, setImportacao] = useState<EstadoDaImportacao | null>(null);
+  const escolherArquivo = useRef<HTMLInputElement>(null);
   const { base, rascunho, conteudo } = painel;
   if (!base || !rascunho || !conteudo || !central) return null;
 
@@ -76,13 +104,39 @@ export function TelaDePrecos() {
     );
   };
 
+  const baixarPlanilha = () => baixar(escreverXlsx(planilhaDePrecos(conteudo, precos)), nomeDaPlanilha(new Date()));
+
+  const importar = async (e: ChangeEvent<HTMLInputElement>) => {
+    const arquivo = e.target.files?.[0];
+    e.target.value = '';
+    if (!arquivo) return;
+    setImportacao({ arquivo: arquivo.name, tipo: 'lendo' });
+    try {
+      const linhas = await lerPlanilha(arquivo.name, await bytesDo(arquivo));
+      setImportacao({ arquivo: arquivo.name, ...importarPlanilha(linhas, conteudo, precos) });
+    } catch (erro) {
+      const mensagem = erro instanceof ErroDePlanilha ? erro.message : 'Não foi possível ler a planilha.';
+      setImportacao({ arquivo: arquivo.name, tipo: 'falhou', mensagem });
+    }
+  };
+
+  const aplicarImportacao = () => {
+    if (importacao?.tipo !== 'pronta') return;
+    const { mudancas } = importacao;
+    central.editar(editarPrecos((p) => aplicarMudancas(p, mudancas)));
+    setImportacao(null);
+    setAviso(
+      `Planilha importada: ${mudancas.length} ${plural(mudancas.length, 'preço mudou', 'preços mudaram')}. Confira e clique em Publicar, ou descarte as alterações.`,
+    );
+  };
+
   return (
     <div>
       <h1 className="texto-secao text-3xl text-marinho">Preços</h1>
       <p className="mt-1 max-w-prose text-sm text-cinza">
         Um preço por tamanho ou variante, em cada categoria. Os preços nunca aparecem no site público: quando a área do cliente entrar no
         ar, cada cliente vai ver só os da categoria dele. Para colar uma coluna do Excel, cole no primeiro campo: os de baixo são preenchidos
-        na ordem da lista.
+        na ordem da lista. Para mudar muitos preços de uma vez, baixe a planilha, mude no Excel e importe de volta.
       </p>
 
       <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-wrap items-end gap-3">
@@ -106,6 +160,20 @@ export function TelaDePrecos() {
         <button type="button" onClick={() => setReajustando(true)} className={BOTAO_SECUNDARIO}>
           Reajustar preços…
         </button>
+        <button type="button" onClick={baixarPlanilha} className={BOTAO_SECUNDARIO}>
+          Baixar planilha (Excel)
+        </button>
+        <button type="button" onClick={() => escolherArquivo.current?.click()} className={BOTAO_SECUNDARIO}>
+          Importar planilha…
+        </button>
+        <input
+          ref={escolherArquivo}
+          type="file"
+          accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
+          aria-label="Planilha de preços para importar"
+          onChange={(e) => void importar(e)}
+          className="hidden"
+        />
         {rascunho.globais.precos !== undefined && (
           <button type="button" onClick={() => setConfirmarDescarte(true)} className={BOTAO_PERIGO}>
             Descartar alterações dos preços
@@ -164,6 +232,7 @@ export function TelaDePrecos() {
         ))}
       </div>
 
+      <DialogoDeImportacao estado={importacao} aoAplicar={aplicarImportacao} aoFechar={() => setImportacao(null)} />
       <DialogoDeReajuste aberto={reajustando} precos={precos} itens={todos} aoAplicar={aplicarReajuste} aoFechar={() => setReajustando(false)} />
       <DialogoConfirmacao
         aberto={confirmarDescarte}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/precos src/componentes/painel
npx tsc --noEmit
```

Esperado: `Test Files  37 passed (37)` e `Tests  396 passed (396)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/ler-planilha.ts src/lib/precos/ler-planilha.test.ts src/componentes/painel/DialogoDeImportacao.tsx src/componentes/painel/TelaDePrecos.tsx src/componentes/painel/PlanilhaDePrecos.test.tsx
git commit -m "feat: Baixar planilha (Excel) e Importar planilha na tela Preços, com o resumo antes de aplicar"
```

---

### Task 6: de ponta a ponta, o guia e a operação

O e2e de fluxo ganha, no fim (o arquivo roda em série, porque os testes publicam no mesmo GitHub de mentira), um teste que baixa a planilha de verdade no Chromium, confere que ela traz os códigos, importa uma planilha mudada (feita com o mesmo `escreverXlsx`), aplica, publica e confere o `content/precos.json` gravado. O guia do painel ganha, na seção 15, os dois botões e a captura da janela de resumo (`17-importar.png`); a `15-precos.png` muda (os botões novos e o texto do alto). O roteiro das capturas monta a planilha de exemplo com o código do painel, por isso entra na lista da guarda de isolamento. A operação diz que a planilha é lida e gravada no navegador.

**Arquivos:**
- Modificar: `e2e/painel/telas/fluxo.spec.ts`, `scripts/guia/capturar.ts`, `docs/guia-do-painel.md`, `docs/operacao.md`
- Capturas: `docs/guia-do-painel/17-importar.png` (nova) e `15-precos.png`
- Testes: `src/lib/precos/isolamento.test.ts`

- [ ] **Passo 1: a guarda aceita o roteiro das capturas**

````diff
diff --git a/src/lib/precos/isolamento.test.ts b/src/lib/precos/isolamento.test.ts
index 0bc9ad4..d0cd4cb 100644
--- a/src/lib/precos/isolamento.test.ts
+++ b/src/lib/precos/isolamento.test.ts
@@ -15,6 +15,8 @@ const PODEM_LER = [
   'scripts/validar-conteudo.ts',
   // Cita o arquivo só para conferir, de fora, que o site publicado NÃO o serve.
   'scripts/conferir/conferir.ts',
+  // Monta uma planilha de exemplo para a captura do guia do painel (fora do build do site).
+  'scripts/guia/capturar.ts',
 ];
 
 function codigo(pasta: string): string[] {
````

- [ ] **Passo 2: o e2e**

````diff
diff --git a/e2e/painel/telas/fluxo.spec.ts b/e2e/painel/telas/fluxo.spec.ts
index 91128b6..c24d051 100644
--- a/e2e/painel/telas/fluxo.spec.ts
+++ b/e2e/painel/telas/fluxo.spec.ts
@@ -1,8 +1,12 @@
+import fs from 'node:fs';
 import AxeBuilder from '@axe-core/playwright';
 import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
 import sharp from 'sharp';
 import { commitExterno, repositorio } from '../apoio';
 import { entrarNoPainel, ipDeTeste, jpegDeTeste } from './apoio-telas';
+import { COLUNAS_DA_PLANILHA } from '../../../src/lib/precos/planilha';
+import { escreverXlsx } from '../../../src/lib/precos/xlsx';
+import { lerZip } from '../../../src/lib/precos/zip';
 
 // Estes testes publicam no mesmo repositório de mentira, e o "No ar" de uma publicação só vale se nenhuma outra vier depois dela:
 // por isso rodam um de cada vez, na ordem.
@@ -216,3 +220,30 @@ test('digita, cola uma coluna do Excel, reajusta só o Atacado e publica os pre
   expect(publicados.precos['cinto-para-carpinteiro-couro-cromo']).toEqual({ polipropileno: { lojista: 7900, atacado: 7700 }, couro: { lojista: 8900, atacado: 8690 } });
   expect(historico[0].mensagem).toBe('Painel: altera Preços');
 });
+
+test('baixa a planilha de preços, importa uma versão mudada e publica', async ({ page, request }) => {
+  await entrarNoPainel(page, '/admin/precos');
+  await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
+  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar planilha (Excel)' }).click()]);
+  expect(download.suggestedFilename()).toMatch(/^precos-pacce-\d{4}-\d{2}-\d{2}\.xlsx$/);
+  const baixada = await lerZip(new Uint8Array(fs.readFileSync(await download.path())));
+  expect(new TextDecoder().decode(baixada.get('xl/worksheets/sheet1.xml'))).toContain('coleira-dupla-de-polipropileno/n-02');
+
+  // A planilha que volta, feita pelo mesmo gravador do painel: o Nº 02 da coleira com os dois preços novos.
+  const mudada = escreverXlsx({
+    aba: 'Preços',
+    colunas: COLUNAS_DA_PLANILHA,
+    linhas: [[null, null, null, null, null, 8.5, 7.5, 'coleira-dupla-de-polipropileno/n-02']],
+  });
+  await page.getByLabel('Planilha de preços para importar').setInputFiles({ name: 'precos.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(mudada) });
+  const dialogo = page.getByRole('dialog', { name: 'Importar planilha' });
+  await expect(dialogo.getByText('2 preços mudam:')).toBeVisible();
+  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
+  await dialogo.getByRole('button', { name: 'Aplicar 2 mudanças' }).click();
+  await expect(page.getByText(/^Planilha importada: 2 preços mudaram\./)).toBeVisible();
+  await publicar(page);
+
+  const { arquivos } = await repositorio(request);
+  const publicados = JSON.parse(arquivos['content/precos.json']) as { precos: Record<string, Record<string, { lojista?: number; atacado?: number }>> };
+  expect(publicados.precos['coleira-dupla-de-polipropileno']['n-02']).toEqual({ lojista: 850, atacado: 750 });
+});
````

```bash
npx tsc --noEmit
npm run build:teste
npx playwright test e2e/painel/telas/fluxo.spec.ts --project=telas
```

Esperado: `tsc` sem saída; `5 passed` (os 4 de antes e "baixa a planilha de preços, importa uma versão mudada e publica").

- [ ] **Passo 3: o guia, a operação e as capturas**

````diff
diff --git a/scripts/guia/capturar.ts b/scripts/guia/capturar.ts
index 53a7ddd..271b09a 100644
--- a/scripts/guia/capturar.ts
+++ b/scripts/guia/capturar.ts
@@ -3,6 +3,8 @@ import path from 'node:path';
 import { chromium, type Locator, type Page } from '@playwright/test';
 import sharp from 'sharp';
 import { arquivosDoDisco } from '../../src/lib/api/teste-github';
+import { COLUNAS_DA_PLANILHA } from '../../src/lib/precos/planilha';
+import { escreverXlsx } from '../../src/lib/precos/xlsx';
 import { iniciarServidorDoPainel } from '../painel/servidor';
 import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from '../teste/build-de-teste';
 
@@ -172,6 +174,24 @@ try {
   await salvar('16-reajuste', reajuste);
   await reajuste.getByRole('button', { name: 'Cancelar' }).click();
 
+  // Importar planilha: a janela de resumo, com três preços que mudam e um código que não existe mais. Nada é aplicado.
+  const planilha = escreverXlsx({
+    aba: 'Preços',
+    colunas: COLUNAS_DA_PLANILHA,
+    linhas: [
+      [null, null, null, null, null, 8.2, 6.9, 'coleira-dupla-de-polipropileno/n-02'],
+      [null, null, null, null, null, 9.3, 7.3, 'coleira-dupla-de-polipropileno/n-03'],
+      [null, null, null, null, null, 9.1, 8.4, 'coleira-dupla-de-polipropileno/n-04'],
+      [null, null, null, null, null, 9.6, 8.5, 'coleira-dupla-de-polipropileno/n-05'],
+      [null, null, null, null, null, 12, null, 'coleira-dupla-de-polipropileno/n-15'],
+    ],
+  });
+  await pagina.getByLabel('Planilha de preços para importar').setInputFiles({ name: 'precos-pacce.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(planilha) });
+  const importacao = pagina.getByRole('dialog', { name: 'Importar planilha' });
+  await importacao.getByText('3 preços mudam:').waitFor();
+  await salvar('17-importar', importacao);
+  await importacao.getByRole('button', { name: 'Cancelar' }).click();
+
   // O editor no celular
   await entrar(celular, '/admin/produto?id=guia-de-exemplo');
   await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index 5d6bc6d..0808d5e 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -171,5 +171,10 @@ Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacad
 
 ![A janela Reajustar preços, com as duas categorias marcadas, 8% e o exemplo de um preço antes e depois](guia-do-painel/16-reajuste.png)
 
+- **Baixar planilha (Excel):** baixa um arquivo com todos os preços, um tamanho por linha. Abra no Excel e mude os preços nas colunas Lojista e Atacado: à mão, com fórmulas ou colando de outra planilha. Não mexa na coluna **Código**: é ela que diz de qual tamanho é cada preço.
+- **Importar planilha…:** escolha a planilha mudada (.xlsx, ou .csv se você salvou assim). Antes de mudar qualquer coisa, a janela mostra quais preços mudam (antes → depois) e quantos ficam iguais. Se algum valor não for um preço, nada é importado, e a janela diz a linha e a coluna para corrigir no Excel. Célula vazia tira o preço; um tamanho que não está na planilha fica como está. Clique em **Aplicar** e depois em **Publicar**.
+
+![A janela Importar planilha, com três preços que mudam, os que ficam iguais e o aviso de uma linha ignorada](guia-do-painel/17-importar.png)
+
 - **Descartar alterações dos preços:** volta todos os preços aos publicados.
 - Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index cc8adae..9d5addd 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -25,7 +25,7 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 - **Cloudflare Pages:** a cada commit na `main`, roda `npm run build` (valida o conteúdo, reduz as fotos, gera os 3 PDFs e o site) e publica a pasta `out/`. Se o build falhar, a versão anterior continua no ar.
 - **Pages Functions:** a API do painel (`functions/api/`, só em `/api/*`). É ela que guarda o token do GitHub e grava os commits.
 - **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
-- **Preços (fase 8a).** Os preços por categoria (Lojista e Atacado) ficam em `content/precos.json`, gravado pela tela **Preços** do painel, em centavos. O build só confere esse arquivo (preço de produto ou tamanho que não existe derruba o build) e **nunca o publica**: nenhuma página, índice ou PDF tem preço, e o `npm run conferir` confirma que `/precos.json` e `/content/precos.json` dão 404. Os preços só vão aparecer para os clientes com a área do cliente (fase 8b).
+- **Preços (fase 8a).** Os preços por categoria (Lojista e Atacado) ficam em `content/precos.json`, gravado pela tela **Preços** do painel, em centavos. O build só confere esse arquivo (preço de produto ou tamanho que não existe derruba o build) e **nunca o publica**: nenhuma página, índice ou PDF tem preço, e o `npm run conferir` confirma que `/precos.json` e `/content/precos.json` dão 404. A tela também baixa e importa uma planilha do Excel (fase 8a2), lida e gravada no próprio navegador: a planilha não passa por servidor nenhum. Os preços só vão aparecer para os clientes com a área do cliente (fase 8b).
 - **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).
 - **Dois tipos de endereço.** O endereço principal, `https://<projeto>.pages.dev`, é o site de verdade e sempre mostra a publicação mais recente. Cada build também ganha um link com um número na frente (`https://<número>.<projeto>.pages.dev`): é um retrato daquela versão e nunca se atualiza. Use e divulgue só o endereço principal. O `/versao.json` de cada endereço diz de qual commit ele é.
 - **A marca.** O nome da loja (nos títulos das páginas, no rodapé, na mensagem do WhatsApp e nos PDFs), o e-mail, o telefone, o endereço, as redes sociais e o slogan vêm de **Configurações** no painel. Instagram, Facebook e slogan podem ficar vazios, e o que estiver vazio não aparece. O logo e os ícones do site saem do PDF do logo da loja, `assets/marca/logo-pacce.pdf`, pelo `npm run logos`. Esse passo conhece este PDF (as cores e a posição de cada parte do logo): trocar o arquivo por um logo de outro desenho **não é só substituir**, pede ajuste no programa que lê o PDF (`scripts/marca/logo-do-pdf.ts`) e nos testes dele, então peça a quem programa. Trocar nome, e-mail, redes e slogan não pede isso: é só em **Configurações**.
````

```bash
cp -r docs/guia-do-painel ../guia-antes-8a2
npm run guia:capturas
for f in 01-entrar 02-produtos 03-novo-produto 04-dados-basicos 05-fotos 06-pontos 07-ficha 08-grade 09-previa 10-publicar 11-no-ar 12-historico 13-conflito 14-celular 16-reajuste; do cp "../guia-antes-8a2/$f.png" "docs/guia-do-painel/$f.png"; done
rm -r ../guia-antes-8a2
git status --short docs/guia-do-painel
```

O roteiro regrava todas as capturas, mas só duas mudam de verdade (as outras mudam alguns bytes a cada rodada, pelos horários). Esperado: `M docs/guia-do-painel/15-precos.png` e `?? docs/guia-do-painel/17-importar.png`. Abra a `17-importar.png`: a janela com "3 preços mudam:", três linhas da Coleira Dupla de Polipropileno, "5 preços ficam iguais" e o aviso da linha 6.

- [ ] **Passo 4: rode tudo**

```bash
npx tsc --noEmit
npx vitest run
npx playwright test --workers=4
```

Esperado: `tsc` sem saída; `Test Files  168 passed (168)` e `Tests  1592 passed (1592)`; `135 passed` e `41 skipped` (sem a 8a2: 134 e 41).

- [ ] **Passo 5: commit**

```bash
git add src/lib/precos/isolamento.test.ts e2e/painel/telas/fluxo.spec.ts scripts/guia/capturar.ts docs/guia-do-painel.md docs/operacao.md docs/guia-do-painel
git commit -m "feat: baixar e importar a planilha de preços de ponta a ponta no e2e, guia e operação"
```

---

### Task 7: revisão, merge e conferência no ar

- [ ] **Passo 1: revisão independente da branch inteira** (superpowers:requesting-code-review), com este plano e a spec §14. Corrija o que ela achar, os menores inclusive, cada correção com um teste que falha antes e passa depois, e rode a suíte e os e2e de novo.

- [ ] **Passo 2: o OK do João.** Mostre o que muda (os dois botões e a janela de resumo, só no painel) e peça o OK explícito para o merge e o push, numa mensagem só.

- [ ] **Passo 3: merge e push**, só com o OK:

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-8a2-precos-pelo-excel
git push
```

- [ ] **Passo 4: conferência no ar.** Espere o build da Cloudflare (de 1,5 a 3 minutos; até 30 minutos não é integração quebrada) e confira:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o commit do merge no `versao.json` e "13 de 13 conferências passaram.".

- [ ] **Passo 5: a primeira planilha de verdade.** Guie o João: **Preços** → **Baixar planilha (Excel)** → abrir no Excel, mudar alguns preços, salvar → **Importar planilha…** → conferir o resumo → **Aplicar** → **Publicar**. Confira por fora o commit "Painel: altera Preços" e que o site público não mudou.
