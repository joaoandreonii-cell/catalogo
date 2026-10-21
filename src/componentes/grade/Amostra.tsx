import { ID_SORTIDAS, listrasDeCores } from '@/lib/grade/sortidas';
import type { EixoVisao, ValorVisao } from '@/lib/grade/visao';

type Props = { valor: ValorVisao; eixo: EixoVisao; className: string };

/** A amostra de um valor de cor na grade de pedido; a das Sortidas é listrada com as cores do produto (spec da 7b, §3.2). */
export function Amostra({ valor, eixo, className }: Props) {
  if (valor.id === ID_SORTIDAS) {
    const hexes = eixo.valores.flatMap((v) => (v.hex ? [v.hex] : []));
    return <span aria-hidden="true" className={`${className} ring-1 ring-black/15`} style={{ backgroundImage: listrasDeCores(hexes) }} />;
  }
  if (!valor.hex) return null;
  return <span aria-hidden="true" className={`${className} ring-1 ring-black/15`} style={{ backgroundColor: valor.hex }} />;
}
