import type { Metadata } from 'next';
import { TelaDeLinhas } from '@/componentes/painel/TelaDeLinhas';

export const metadata: Metadata = { title: 'Linhas e categorias' };

export default function PaginaDeLinhas() {
  return <TelaDeLinhas />;
}
