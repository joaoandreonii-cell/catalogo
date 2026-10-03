import type { ReactNode } from 'react';
import { MoldeDoSite } from '@/componentes/layout/MoldeDoSite';

export default function LayoutDoSite({ children }: { children: ReactNode }) {
  return <MoldeDoSite>{children}</MoldeDoSite>;
}
