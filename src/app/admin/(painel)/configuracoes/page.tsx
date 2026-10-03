import type { Metadata } from 'next';
import { TelaDeConfiguracoes } from '@/componentes/painel/TelaDeConfiguracoes';

export const metadata: Metadata = { title: 'Configurações' };

export default function PaginaDeConfiguracoes() {
  return <TelaDeConfiguracoes />;
}
