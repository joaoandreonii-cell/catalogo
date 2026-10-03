import type { Metadata } from 'next';
import { TelaDeCores } from '@/componentes/painel/TelaDeCores';

export const metadata: Metadata = { title: 'Cores' };

export default function PaginaDeCores() {
  return <TelaDeCores />;
}
