import { limitar, suavizar, type V2 } from '../comum/vetor';
import type { MedidasDaColeira } from './medidas';

/** Um arco de elipse em `n` traços: o centro, os raios e os ângulos de começo e fim, em graus. */
const arco = ([cx, cy]: V2, [rx, ry]: V2, de: number, ate: number, n: number) => {
  const ponto = (i: number): V2 => {
    const g = ((de + ((ate - de) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(g), cy + ry * Math.sin(g)];
  };
  return Array.from({ length: n }, (_, i): [V2, V2] => [ponto(i), ponto(i + 1)]);
};

/** Os traços de cada algarismo, num quadro de 1 × 1 com a origem embaixo à esquerda. */
const TRACOS: Record<string, [V2, V2][]> = {
  '0': Array.from({ length: 28 }, (_, i) => [i, i + 1].map((k): V2 => [0.5 + 0.5 * Math.sin((k * Math.PI) / 14), 0.5 + 0.5 * Math.cos((k * Math.PI) / 14)]) as [V2, V2]),
  '1': [[[0.7, 0], [0.7, 1]], [[0.7, 1], [0.2, 0.8]]],
  '3': [...arco([0.46, 0.755], [0.4, 0.245], 150, -90, 12), ...arco([0.46, 0.255], [0.48, 0.255], 90, -150, 14)],
  '4': [[[0.64, 0], [0.64, 1]], [[0.64, 1], [0, 0.23]], [[0, 0.23], [1, 0.23]]],
};
/** Vão entre dois algarismos, em partes da largura de um. */
const VAO_ENTRE = 0.3;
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
export function numeroGravado(n: NonNullable<MedidasDaColeira['numero']>, fivelaADireita: boolean, fim: number): { ate: (x: number, y: number) => number; de: number; a: number } {
  const pe = -(fim - n.daPonta);
  // O alto do número aponta para a fivela. A peça é montada com a fivela à esquerda e vista no espelho quando ela fica à direita: ali o número nasce ao contrário.
  const lado = fivelaADireita ? 1 : -1;
  const ponto = ([u, v]: V2): V2 => [(0.5 - u) * n.largura * lado, pe + v * n.altura];
  const algarismos = [...n.texto];
  const passo = (1 + VAO_ENTRE) / (algarismos.length + (algarismos.length - 1) * VAO_ENTRE);
  const noNumero = ([u, v]: V2, i: number): V2 => ponto([i * passo + (u * passo) / (1 + VAO_ENTRE), v]);
  const tracos = algarismos.flatMap((letra, i) => TRACOS[letra].map(([a, b]) => [noNumero(a, i), noNumero(b, i)] as const));
  return { ate: (x, y) => Math.min(...tracos.map(([a, b]) => distancia([x, y], a, b))), de: fim - n.daPonta - n.altura, a: fim - n.daPonta };
}

/** Quanto o couro afunda a `d` mm do meio de um traço de meia largura `traco`. */
export const fundoDoTraco = (d: number, traco: number) => FUNDO * (1 - suavizar(traco * 0.4, traco * 2.4, d));
/** O couro batido escurece: no meio do traço sobra só `noFundo` da cor dele. */
export const tintaDoTraco = (d: number, traco: number, noFundo: number) => noFundo + (1 - noFundo) * suavizar(traco, traco * 2.3, d);
