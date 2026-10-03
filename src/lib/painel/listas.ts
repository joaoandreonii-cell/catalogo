/** Troca um item com o vizinho de cima (`-1`) ou de baixo (`+1`). Na ponta, devolve a lista como está. Nunca altera a original. */
export function trocar<T>(itens: readonly T[], indice: number, direcao: -1 | 1): T[] {
  const destino = indice + direcao;
  if (indice < 0 || indice >= itens.length || destino < 0 || destino >= itens.length) return [...itens];
  const copia = [...itens];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

/** A lista sem o item da posição dada. */
export function semItem<T>(itens: readonly T[], indice: number): T[] {
  return itens.filter((_, i) => i !== indice);
}

/** A lista com o item da posição dada trocado. */
export function comItem<T>(itens: readonly T[], indice: number, novo: T): T[] {
  return itens.map((item, i) => (i === indice ? novo : item));
}
