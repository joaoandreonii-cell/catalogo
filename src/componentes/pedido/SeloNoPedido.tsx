'use client';

import { itemDoPedido, totalDoItem } from '@/lib/pedido/pedido';
import { usePedido } from './usePedido';

/** Selo "No pedido · 35 un." do cartão (spec §8.3). Fora do pedido, não mostra nada. */
export function SeloNoPedido({ produtoId }: { produtoId: string }) {
  const item = itemDoPedido(usePedido(), produtoId);
  if (!item) return null;
  return (
    <p className="mb-2 inline-block bg-caramelo-claro px-2 py-1 font-mono text-[11px] font-semibold uppercase text-caramelo-acao">
      No pedido · {totalDoItem(item)} un.
    </p>
  );
}
