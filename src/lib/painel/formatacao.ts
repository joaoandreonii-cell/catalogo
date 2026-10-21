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

/** O miolo de um pedaço tem marcas desta espécie (a seleção atravessa trechos já formatados: "**a** b **c**" de "a" a "c")? */
function atravessaMarcas(miolo: string, marca: Marca): boolean {
  return marca === '**' ? miolo.includes('**') : /(?<!\*)\*(?!\*)/.test(miolo);
}

/** O miolo sem as marcas desta espécie (o `**` do negrito, ou o `*` solto do itálico, que não é parte de um `**`). */
function semMarcas(miolo: string, marca: Marca): string {
  return marca === '**' ? miolo.split('**').join('') : miolo.replace(/(?<!\*)\*(?!\*)/g, '');
}

/**
 * B (`**`) e I (`*`): envolve cada pedaço da seleção com a marca; se todos já a têm, tira. Um pedaço que atravessa trechos
 * já formatados fica todo com a marca (as marcas do meio saem), como num editor de texto. A seleção fica no texto.
 */
export function alternarMarca(texto: string, selecao: Selecao, marca: Marca): Edicao {
  const trechos = trechosDaSelecao(texto, ordenada(selecao));
  if (trechos.length === 0) return { texto, selecao };
  const presente = (t: Trecho) => temMarca(asteriscosAntes(texto, t.a), asteriscosDepois(texto, t.b), marca);
  const atravessa = (t: Trecho) => atravessaMarcas(texto.slice(t.a, t.b), marca);
  const tirar = trechos.every((t) => presente(t) && !atravessa(t));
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
    saida += atravessa(t) ? semMarcas(texto.slice(t.a, t.b), marca) : texto.slice(t.a, t.b);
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
