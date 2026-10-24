import { normalizar } from '../busca/normalizar';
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

/**
 * O XML 1.0 não aceita os caracteres de controle (o Excel recusa o arquivo inteiro): o tabulador vertical e o avanço de
 * página, que vêm de quebra de linha colada do Word ou de um PDF, viram espaço, e os outros somem.
 */
const escapar = (texto: string) =>
  texto
    .replace(/[\u000b\u000c]/g, ' ')
    .replace(/[\u0000-\u0008\u000e-\u001f￾￿]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Os maiores números de linha (bem acima da planilha de preços) e de coluna (a XFD do Excel, índice 16383) que a leitura aceita. */
const MAXIMO_DE_LINHAS = 100000;
const MAXIMO_DE_COLUNAS = 16384;
const GRANDE_DEMAIS = 'A planilha tem linhas ou colunas demais para ser a de preços.';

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

/**
 * O caminho da aba de preços, pela relação que o `workbook.xml` aponta (relativo a `xl/` ou absoluto): a aba "Preços" (a
 * que o painel baixa), senão a primeira que não esteja oculta, senão a primeira.
 */
function caminhoDaAba(arquivos: Map<string, Uint8Array>): string {
  const livro = xml(arquivos, 'xl/workbook.xml');
  const abas = livro ? elementos(livro, 'sheet') : [];
  const aba =
    abas.find((a) => normalizar(a.getAttribute('name') ?? '') === 'precos') ??
    abas.find((a) => !['hidden', 'veryHidden'].includes(a.getAttribute('state') ?? '')) ??
    abas[0];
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
    // Só as partes em XML: imagens e outros anexos de uma planilha de outro programa nem são abertos.
    arquivos = await lerZip(bytes, (nome) => /\.(xml|rels)$/i.test(nome));
  } catch (e) {
    throw new ErroDePlanilha(e instanceof ErroDeZip ? e.message : NAO_E_PLANILHA);
  }
  const folha = xml(arquivos, caminhoDaAba(arquivos));
  if (!folha) throw new ErroDePlanilha(NAO_E_PLANILHA);
  const compartilhados = xml(arquivos, 'xl/sharedStrings.xml');
  const textos = compartilhados ? elementos(compartilhados, 'si').map(textoDe) : [];

  const linhas: Celula[][] = [];
  for (const [posicao, linha] of elementos(folha, 'row').entries()) {
    const numero = Number(linha.getAttribute('r')) || posicao + 1;
    if (numero > MAXIMO_DE_LINHAS) throw new ErroDePlanilha(GRANDE_DEMAIS);
    const celulas: Celula[] = [];
    for (const [i, celula] of filhos(linha, 'c').entries()) {
      const referencia = celula.getAttribute('r');
      const coluna = referencia ? indiceDaColuna(referencia) : i;
      if (coluna >= MAXIMO_DE_COLUNAS) throw new ErroDePlanilha(GRANDE_DEMAIS);
      const valor = filhos(celula, 'v')[0]?.textContent ?? null;
      const tipo = celula.getAttribute('t');
      let lido: Celula = null;
      if (tipo === 'inlineStr') lido = textoDe(celula);
      else if (tipo === 's') lido = valor === null ? null : (textos[Number(valor)] ?? null);
      else if (tipo === 'str' || tipo === 'e' || tipo === 'd') lido = valor;
      // Verdadeiro e falso ficam como o Excel os mostra: o 1 de "VERDADEIRO" não pode virar o preço R$ 1,00.
      else if (tipo === 'b') lido = valor === null ? null : valor === '1' ? 'VERDADEIRO' : 'FALSO';
      else if (valor !== null && valor !== '') lido = Number.isNaN(Number(valor)) ? valor : Number(valor);
      while (celulas.length < coluna) celulas.push(null);
      celulas[coluna] = lido;
    }
    while (linhas.length < numero - 1) linhas.push([]);
    linhas[numero - 1] = celulas;
  }
  return linhas;
}
