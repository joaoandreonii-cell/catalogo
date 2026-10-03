'use client';

import { useRef, useState } from 'react';

/**
 * Chaves de React que acompanham os itens de uma lista editável quando eles sobem, descem, entram e saem. Com o índice
 * como chave, o foco ficaria no mesmo lugar enquanto o item muda de posição; com estas, ele vai junto com o item.
 */
export function useChavesEstaveis(tamanho: number) {
  const contador = useRef(0);
  const nova = () => `k${(contador.current += 1)}`;
  const [guardadas, setGuardadas] = useState<string[]>(() => Array.from({ length: tamanho }, nova));
  let chaves = guardadas;
  if (guardadas.length !== tamanho) {
    // A lista mudou por fora (um conflito resolvido, outro produto aberto): recomeça.
    chaves = Array.from({ length: tamanho }, nova);
    setGuardadas(chaves);
  }
  return {
    chaves,
    aoAdicionar: () => setGuardadas([...chaves, nova()]),
    aoRemover: (indice: number) => setGuardadas(chaves.filter((_, i) => i !== indice)),
    aoMover: (indice: number, direcao: -1 | 1) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= chaves.length) return;
      const trocadas = [...chaves];
      [trocadas[indice], trocadas[destino]] = [trocadas[destino], trocadas[indice]];
      setGuardadas(trocadas);
    },
  };
}
