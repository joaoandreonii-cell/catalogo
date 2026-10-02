'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { plural } from '@/lib/texto/plural';
import { usePedido } from './usePedido';

function Prancheta() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 4H5v17h14V4h-3" />
      <path d="M8 2.5h8V6H8zM8.5 11h7M8.5 15h7M8.5 19h4" />
    </svg>
  );
}

/** Botão "Pedido" do cabeçalho (spec §8.1), com o número de produtos no pedido. */
export function BotaoPedido() {
  const quantidade = usePedido().itens.length;
  const atual = usePathname() === '/pedido';
  const nome = quantidade > 0 ? `Pedido, ${quantidade} ${plural(quantidade, 'produto', 'produtos')}` : 'Pedido, vazio';
  return (
    <Link
      href="/pedido"
      aria-label={nome}
      aria-current={atual ? 'page' : undefined}
      className="flex min-h-11 min-w-11 items-center justify-center gap-2 border border-papel/40 px-3 text-papel hover:bg-white/10 aria-[current=page]:bg-white/10"
    >
      <Prancheta />
      <span aria-hidden="true" className="hidden font-mono text-xs uppercase sm:inline">
        Pedido
      </span>
      {quantidade > 0 && (
        <span aria-hidden="true" className="min-w-5 bg-caramelo-acao px-1 text-center font-mono text-[11px] font-semibold leading-5 text-white">
          {quantidade}
        </span>
      )}
    </Link>
  );
}
