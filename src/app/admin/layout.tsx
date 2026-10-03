import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProvedorDoPainel } from '@/componentes/painel/ProvedorDoPainel';

export const metadata: Metadata = { title: 'Painel', robots: { index: false, follow: false } };

/** O painel tem layout próprio: sem o cabeçalho, o aviso do pedido nem o rodapé (que lista os PDFs) do site. */
export default function LayoutDoPainel({ children }: { children: ReactNode }) {
  return <ProvedorDoPainel>{children}</ProvedorDoPainel>;
}
