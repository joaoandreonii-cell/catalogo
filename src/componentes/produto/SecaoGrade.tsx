import { Suspense } from 'react';
import { GradePedido } from '@/componentes/grade/GradePedido';
import { GradePedidoComRef } from '@/componentes/grade/GradePedidoComRef';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { visaoDaGrade } from '@/lib/grade/visao';

type Props = { produto: Produto; cores: Cor[] };

/** Grade de pedido do produto (spec §8.5). É a âncora #grade dos cartões. */
export function SecaoGrade({ produto, cores }: Props) {
  const visao = visaoDaGrade(produto, cores);
  return (
    <section id="grade" aria-labelledby="grade-titulo" className="scroll-mt-20 border-t-2 border-marinho bg-cartao p-4 sm:p-6">
      <h2 id="grade-titulo" className="texto-secao text-2xl text-marinho">
        Grade de pedido
      </h2>
      <div className="mt-4">
        <Suspense fallback={<GradePedido visao={visao} refDestacada={null} />}>
          <GradePedidoComRef visao={visao} />
        </Suspense>
      </div>
    </section>
  );
}
