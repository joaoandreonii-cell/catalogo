import type { ReactNode } from 'react';
import { MoldeDoPainel } from '@/componentes/painel/MoldeDoPainel';

export default function LayoutDasTelasDoPainel({ children }: { children: ReactNode }) {
  return <MoldeDoPainel>{children}</MoldeDoPainel>;
}
