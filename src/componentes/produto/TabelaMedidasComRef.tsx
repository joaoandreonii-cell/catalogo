'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { Medidas } from '@/lib/grade/medidas';
import { TabelaMedidas } from './TabelaMedidas';

/**
 * Lê `?ref=` (vindo da busca) e destaca a linha da tabela (spec §8.4). Fica dentro de um <Suspense>
 * cujo fallback é a própria TabelaMedidas sem destaque: assim a tabela continua no HTML estático.
 */
export function TabelaMedidasComRef({ medidas }: { medidas: Medidas }) {
  const ref = useSearchParams().get('ref');
  const destacada = ref !== null && medidas.linhas.some((l) => l.ref === ref) ? ref : null;
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (destacada) caixa.current?.querySelector('tr[aria-current="true"]')?.scrollIntoView({ block: 'center' });
  }, [destacada]);

  return (
    <div ref={caixa}>
      <TabelaMedidas medidas={medidas} refDestacada={destacada} />
    </div>
  );
}
