import { Suspense } from 'react';
import { FormularioDeEntrada } from '@/componentes/painel/FormularioDeEntrada';

export default function PaginaDeEntrada() {
  return (
    <Suspense>
      <FormularioDeEntrada />
    </Suspense>
  );
}
