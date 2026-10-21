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
