import { CHAVE_SEM_EIXOS, chaveCelula } from './celulas';
import { ID_SORTIDAS } from './sortidas';
import type { VisaoGrade } from './visao';

/** Quantidade por chave de célula; só entram células com quantidade maior que 0. */
export type Quantidades = Readonly<Record<string, number>>;

/** Spec §6.3: inteiros de 0 a 9999 por célula. */
export const QUANTIDADE_MAXIMA = 9999;

function limitar(n: number): number {
  return Math.max(0, Math.min(QUANTIDADE_MAXIMA, Math.trunc(n)));
}

/** Texto digitado ou colado → quantidade: ignora o que não é dígito ("1.000" → 1000) e limita a 9999. */
export function lerQuantidade(texto: string): number {
  const digitos = texto.replace(/\D/g, '');
  return digitos ? limitar(Number(digitos)) : 0;
}

export function definirQuantidade(q: Quantidades, chave: string, n: number): Quantidades {
  const proximas: Record<string, number> = { ...q };
  const valor = limitar(n);
  if (valor > 0) proximas[chave] = valor;
  else delete proximas[chave];
  return proximas;
}

export function totalDe(q: Quantidades): number {
  return Object.values(q).reduce((soma, n) => soma + n, 0);
}

/** Total de uma linha da matriz (um valor principal), em todas as colunas. */
export function totalDaLinha(visao: VisaoGrade, q: Quantidades, principalId: string): number {
  if (!visao.secundario) return q[chaveCelula(principalId, null)] ?? 0;
  return visao.secundario.valores.reduce((soma, s) => soma + (q[chaveCelula(principalId, s.id)] ?? 0), 0);
}

/** Total de uma coluna da matriz (um valor secundário), em todas as linhas. */
export function totalDaColuna(visao: VisaoGrade, q: Quantidades, secundarioId: string): number {
  return (visao.principal?.valores ?? []).reduce((soma, p) => soma + (q[chaveCelula(p.id, secundarioId)] ?? 0), 0);
}

/**
 * "Preencher linha" (spec §8.5): a mesma quantidade em todas as células disponíveis da linha. As Sortidas ficam de fora: elas
 * são a alternativa às cores, não mais uma cor (spec da 7b, §3.2).
 */
export function preencherLinha(visao: VisaoGrade, q: Quantidades, principalId: string, n: number): Quantidades {
  const validas = new Set(visao.celulas);
  let proximas = q;
  for (const s of visao.secundario?.valores ?? []) {
    if (s.id === ID_SORTIDAS) continue;
    const chave = chaveCelula(principalId, s.id);
    if (validas.has(chave)) proximas = definirQuantidade(proximas, chave, n);
  }
  return proximas;
}

export function apenasValidas(q: Quantidades, celulas: readonly string[]): Quantidades {
  const validas = new Set(celulas);
  return Object.fromEntries(Object.entries(q).filter(([chave]) => validas.has(chave)));
}

/**
 * O valor principal da linha que mudou entre `antes` e `depois` (spec da 7b, §3.1: a galeria vai para a foto dessa variante).
 * Null se nada mudou, se mudou mais de uma linha (o "Limpar") ou se o produto não tem eixos.
 */
export function linhaQueMudou(antes: Quantidades, depois: Quantidades): string | null {
  const chaves = new Set([...Object.keys(antes), ...Object.keys(depois)]);
  const mudaram = [...chaves].filter((chave) => (antes[chave] ?? 0) !== (depois[chave] ?? 0));
  const linhas = new Set(mudaram.map((chave) => chave.split('|')[0]));
  if (linhas.size !== 1) return null;
  const [linha] = linhas;
  return linha === CHAVE_SEM_EIXOS ? null : linha;
}

export function mesmasQuantidades(a: Quantidades, b: Quantidades): boolean {
  const chaves = Object.keys(a);
  return chaves.length === Object.keys(b).length && chaves.every((chave) => a[chave] === b[chave]);
}
