import type { Metadata } from 'next';
import { ListaDeProdutos } from '@/componentes/painel/ListaDeProdutos';

export const metadata: Metadata = { title: 'Produtos' };

export default function PaginaDeProdutos() {
  return <ListaDeProdutos />;
}
