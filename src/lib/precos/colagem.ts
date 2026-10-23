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
  if (linhas.length <= 1) return linhas[0].includes('\t') ? { tipo: 'invalida', linha: 1 } : { tipo: 'uma' };
  const valores: (number | null)[] = [];
  for (const [i, linha] of linhas.entries()) {
    const lido = linha.includes('\t') ? { tipo: 'invalido' as const } : lerReais(linha);
    if (lido.tipo === 'invalido') return { tipo: 'invalida', linha: i + 1 };
    valores.push(lido.tipo === 'valor' ? lido.centavos : null);
  }
  return { tipo: 'varias', valores };
}
