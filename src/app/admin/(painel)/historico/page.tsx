import type { Metadata } from 'next';
import { TelaDeHistorico } from '@/componentes/painel/TelaDeHistorico';

export const metadata: Metadata = { title: 'Histórico' };

export default function PaginaDoHistorico() {
  return <TelaDeHistorico />;
}
