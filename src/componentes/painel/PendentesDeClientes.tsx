'use client';

import { createContext, useContext } from 'react';

/** Quantos pedidos de cadastro esperam a loja (`null` enquanto não se sabe): o menu mostra, e a tela Clientes atualiza. */
export type PendentesDeClientes = { pendentes: number | null; definir: (n: number | null) => void };

export const ContextoDosPendentes = createContext<PendentesDeClientes>({ pendentes: null, definir: () => {} });

export function usePendentes(): PendentesDeClientes {
  return useContext(ContextoDosPendentes);
}
