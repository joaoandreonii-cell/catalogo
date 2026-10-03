import type { Metadata } from 'next';
import { EditorDeProduto } from '@/componentes/painel/EditorDeProduto';

export const metadata: Metadata = { title: 'Editar produto' };

export default function PaginaDoEditor() {
  return <EditorDeProduto />;
}
