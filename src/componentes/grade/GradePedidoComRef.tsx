'use client';

import { useSearchParams } from 'next/navigation';
import type { VisaoGrade } from '@/lib/grade/visao';
import { GradePedido } from './GradePedido';

/**
 * Lê `?ref=` (vindo da busca) e destaca a linha da grade (spec §8.4). Fica dentro de um <Suspense> cujo fallback é
 * a própria grade sem destaque: assim ela continua no HTML estático. Não rola a página: a tabela de medidas já rola.
 */
export function GradePedidoComRef({ visao }: { visao: VisaoGrade }) {
  const ref = useSearchParams().get('ref');
  const existe = ref !== null && (visao.principal?.valores.some((v) => v.ref === ref) ?? false);
  return <GradePedido visao={visao} refDestacada={existe ? ref : null} />;
}
