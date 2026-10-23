import type { Metadata } from 'next';
import { TelaDePrecos } from '@/componentes/painel/TelaDePrecos';

export const metadata: Metadata = { title: 'Preços' };

export default function PaginaDePrecos() {
  return <TelaDePrecos />;
}
