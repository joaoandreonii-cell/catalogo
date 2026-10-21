'use client';

import { useSearchParams } from 'next/navigation';
import { Galeria, type PropsDaGaleria } from './Galeria';

/**
 * Lê `?ref=` (vindo da busca) e abre a galeria na foto da variante dessa REF (spec da 7b, §3.1). Fica dentro de um <Suspense>
 * cujo fallback é a própria galeria na primeira foto: assim ela continua no HTML estático. Outra REF na mesma página
 * (uma busca nova) remonta a galeria na foto dela.
 */
export function GaleriaComRef(props: PropsDaGaleria) {
  const ref = useSearchParams().get('ref');
  const indice = ref === null ? -1 : (props.variantes ?? []).findIndex((v) => v?.ref === ref);
  return <Galeria key={ref ?? ''} {...props} inicial={Math.max(indice, 0)} />;
}
