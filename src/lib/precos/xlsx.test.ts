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

  it('caractere de controle no texto (colado do Word ou de um PDF) não estraga o arquivo: o tabulador vertical vira espaço e os outros somem', async () => {
    const lido = await lerXlsx(escreverXlsx({ aba: 'Preços', colunas: [{ titulo: 'Produto', largura: 10 }], linhas: [['Coleira\u0001 A\u000bB\u001f']] }));
    expect(lido).toEqual([['Produto'], ['Coleira A B']]);
  });

  /** Uma planilha de várias abas (nome e estado de cada uma), com a folha de cada aba só com a célula A1 em texto. */
  const comAbas = (abas: { nome: string; estado?: string }[]) =>
    criarZip([
      {
        nome: 'xl/workbook.xml',
        dados: texto(
          `<workbook xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}"><sheets>` +
            abas.map((a, i) => `<sheet name="${a.nome}"${a.estado ? ` state="${a.estado}"` : ''} sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
            '</sheets></workbook>',
        ),
      },
      {
        nome: 'xl/_rels/workbook.xml.rels',
        dados: texto(
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="x" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
            '</Relationships>',
        ),
      },
      ...abas.map((a, i) => ({
        nome: `xl/worksheets/sheet${i + 1}.xml`,
        dados: texto(`<worksheet xmlns="${PRINCIPAL}"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${a.nome}</t></is></c></row></sheetData></worksheet>`),
      })),
    ]);

  it('com várias abas, lê a aba "Preços" (a que o painel baixa), mesmo que não seja a primeira', async () => {
    expect(await lerXlsx(comAbas([{ nome: 'Instruções' }, { nome: 'Preços' }]))).toEqual([['Preços']]);
  });

  it('sem a aba "Preços", pula as abas ocultas e lê a primeira à vista', async () => {
    expect(await lerXlsx(comAbas([{ nome: 'Antiga', estado: 'hidden' }, { nome: 'Nova' }]))).toEqual([['Nova']]);
    expect(await lerXlsx(comAbas([{ nome: 'Antiga', estado: 'hidden' }]))).toEqual([['Antiga']]);
  });

  /** Uma planilha de uma aba com o XML das linhas dado (para as células que o Excel grava e o painel escreve nunca). */
  const comLinhas = (linhas: string) =>
    criarZip([
      { nome: 'xl/workbook.xml', dados: texto(`<workbook xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}"><sheets><sheet name="Preços" sheetId="1" r:id="rId1"/></sheets></workbook>`) },
      { nome: 'xl/_rels/workbook.xml.rels', dados: texto('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="x" Target="worksheets/sheet1.xml"/></Relationships>') },
      { nome: 'xl/worksheets/sheet1.xml', dados: texto(`<worksheet xmlns="${PRINCIPAL}"><sheetData>${linhas}</sheetData></worksheet>`) },
    ]);

  it('booleano e data não viram número: ficam como texto, para a importação acusar "não é um preço"', async () => {
    const zip = comLinhas(
      '<row r="1"><c r="A1" t="b"><v>1</v></c><c r="B1" t="b"><v>0</v></c><c r="C1" t="d"><v>2026-10-24T00:00:00</v></c><c r="D1"><v>texto solto</v></c></row>',
    );
    expect(await lerXlsx(zip)).toEqual([['VERDADEIRO', 'FALSO', '2026-10-24T00:00:00', 'texto solto']]);
  });

  it('o número de linha ou de coluna absurdo é recusado, em vez de encher a memória', async () => {
    const grande = 'A planilha tem linhas ou colunas demais para ser a de preços.';
    await expect(lerXlsx(comLinhas('<row r="2000000"><c r="A2000000"><v>1</v></c></row>'))).rejects.toThrow(new ErroDePlanilha(grande));
    await expect(lerXlsx(comLinhas('<row r="1"><c r="ZZZZ1"><v>1</v></c></row>'))).rejects.toThrow(new ErroDePlanilha(grande));
  });

  it('o que não é planilha é recusado: um CSV, um zip sem livro e um XML quebrado', async () => {
    await expect(lerXlsx(texto('Código;Lojista'))).rejects.toThrow(new ErroDePlanilha('O arquivo não é uma planilha do Excel (.xlsx).'));
    await expect(lerXlsx(criarZip([{ nome: 'word/document.xml', dados: texto('<w/>') }]))).rejects.toThrow('O arquivo não é uma planilha do Excel (.xlsx).');
    await expect(lerXlsx(criarZip([{ nome: 'xl/workbook.xml', dados: texto('<workbook><sheets>') }]))).rejects.toThrow('O arquivo está corrompido.');
  });
});
