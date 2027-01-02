import { limitar, suavizar, type V2 } from '../comum/vetor';
import type { MedidasDaColeira } from './medidas';

/** Os traços de cada número, num quadro de 1 × 1 com a origem embaixo à esquerda. */
const TRACOS: Record<MedidasDaColeira['numero']['texto'], [V2, V2][]> = {
  '4': [[[0.64, 0], [0.64, 1]], [[0.64, 1], [0, 0.23]], [[0, 0.23], [1, 0.23]]],
};
const MEIO_TRACO = 0.36;
const FUNDO = 0.3;

function distancia([x, y]: V2, [ax, ay]: V2, [bx, by]: V2): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = limitar(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

/**
 * O número do tamanho, batido no couro com o pé virado para a ponta. `ate` dá a distância do ponto da peça plana ao meio do traço mais
 * próximo, em mm; `de` e `a` são o começo e o fim dele ao longo da tira.
 */
export function numeroGravado({ numero: n, fivelaADireita }: MedidasDaColeira, fim: number): { ate: (x: number, y: number) => number; de: number; a: number } {
  const pe = -(fim - n.daPonta);
  // O alto do número aponta para a fivela. A peça é montada com a fivela à esquerda e vista no espelho quando ela fica à direita: ali o número nasce ao contrário.
  const lado = fivelaADireita ? 1 : -1;
  const ponto = ([u, v]: V2): V2 => [(0.5 - u) * n.largura * lado, pe + v * n.altura];
  const tracos = TRACOS[n.texto].map(([a, b]) => [ponto(a), ponto(b)] as const);
  return { ate: (x, y) => Math.min(...tracos.map(([a, b]) => distancia([x, y], a, b))), de: fim - n.daPonta - n.altura, a: fim - n.daPonta };
}

/** Quanto o couro afunda a `d` mm do meio do traço. */
export const fundoDoTraco = (d: number) => FUNDO * (1 - suavizar(MEIO_TRACO * 0.4, MEIO_TRACO * 2.4, d));
/** O couro batido escurece. */
export const tintaDoTraco = (d: number) => 0.2 + 0.8 * suavizar(MEIO_TRACO, MEIO_TRACO * 2.3, d);
