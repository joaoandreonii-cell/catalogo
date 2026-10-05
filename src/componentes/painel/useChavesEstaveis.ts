'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Chaves de React que acompanham os itens de uma lista editável quando eles sobem, descem, entram e saem. Com o índice
 * como chave, o foco ficaria no mesmo lugar enquanto o item muda de posição; com estas, ele vai junto com o item.
 *
 * Remover um item tira da tela o botão que tinha o foco, e o navegador o jogaria para o começo da página. Por isso, depois
 * de "Remover", o foco vai para o "Remover" do item que ocupou o lugar (ou do anterior, se era o último) e, com a lista
 * vazia, para o elemento marcado com `refSeVazia` (o botão ou o campo de adicionar).
 */
export function useChavesEstaveis(tamanho: number) {
  const contador = useRef(0);
  const nova = () => `k${(contador.current += 1)}`;
  const [guardadas, setGuardadas] = useState<string[]>(() => Array.from({ length: tamanho }, nova));
  const removedores = useRef(new Map<string, HTMLElement>());
  const seVazia = useRef<HTMLElement | null>(null);
  /** A chave do item que recebe o foco depois de uma remoção; `null` quando a lista ficou vazia; `undefined` sem nada pendente. */
  const [focarDepois, setFocarDepois] = useState<string | null | undefined>(undefined);

  let chaves = guardadas;
  if (guardadas.length !== tamanho) {
    // A lista mudou por fora (um conflito resolvido, outro produto aberto): recomeça.
    chaves = Array.from({ length: tamanho }, nova);
    setGuardadas(chaves);
  }

  useEffect(() => {
    if (focarDepois === undefined) return;
    (focarDepois === null ? seVazia.current : removedores.current.get(focarDepois))?.focus();
    setFocarDepois(undefined);
  }, [focarDepois]);

  return {
    chaves,
    aoAdicionar: () => setGuardadas([...chaves, nova()]),
    /** Tira a chave do item. `moverFoco: false` quando quem removeu continua na tela (desmarcar a caixa de uma cor). */
    aoRemover: (indice: number, moverFoco = true) => {
      setGuardadas(chaves.filter((_, i) => i !== indice));
      if (moverFoco) setFocarDepois(chaves[indice + 1] ?? chaves[indice - 1] ?? null);
    },
    aoMover: (indice: number, direcao: -1 | 1) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= chaves.length) return;
      const trocadas = [...chaves];
      [trocadas[indice], trocadas[destino]] = [trocadas[destino], trocadas[indice]];
      setGuardadas(trocadas);
    },
    /** Liga o botão "Remover" do item desta chave: é para ele que o foco vai quando um vizinho sai. */
    refDoRemover: (chave: string) => (elemento: HTMLElement | null) => {
      if (elemento) removedores.current.set(chave, elemento);
      else removedores.current.delete(chave);
    },
    /** Onde o foco cai quando a lista fica vazia. */
    refSeVazia: (elemento: HTMLElement | null) => {
      seVazia.current = elemento;
    },
  };
}
