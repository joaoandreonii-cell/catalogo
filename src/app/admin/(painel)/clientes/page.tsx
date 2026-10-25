import type { Metadata } from 'next';
import { TelaDeClientes } from '@/componentes/painel/TelaDeClientes';

export const metadata: Metadata = { title: 'Clientes' };

export default function PaginaDosClientes() {
  return <TelaDeClientes />;
}
