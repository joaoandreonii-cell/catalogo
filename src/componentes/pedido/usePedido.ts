import { useSyncExternalStore } from 'react';
import { armazemPedido } from '@/lib/pedido/armazem';
import type { Pedido } from '@/lib/pedido/pedido';

/** O pedido do localStorage. No HTML estático e na hidratação é vazio; logo depois, o do navegador. */
export function usePedido(): Pedido {
  return useSyncExternalStore(armazemPedido.assinar, armazemPedido.obter, armazemPedido.obterServidor);
}

/** false quando o localStorage não funciona (modo privado, cota cheia): o pedido some ao fechar a página. */
export function usePedidoPersistente(): boolean {
  return useSyncExternalStore(armazemPedido.assinar, armazemPedido.persistente, () => true);
}

const semAssinatura = () => () => {};

/** true só no navegador, depois da hidratação. */
export function useHidratado(): boolean {
  return useSyncExternalStore(semAssinatura, () => true, () => false);
}
