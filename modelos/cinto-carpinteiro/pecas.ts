import { quadroNa, type Superficie } from '../comum/folha';
import type { Peca } from '../comum/malha';
import { torneado } from '../comum/metal';
import { suavizar, type V2 } from '../comum/vetor';
import { CINTA, COURO, FENDA, REBITE, type MedidasDaAlca } from './medidas';

/** Os materiais do cinto. */
export type Material = 'flor' | 'dentro' | 'fosco' | 'carnal' | 'borda' | 'trama' | 'niquel' | 'rebite';
export type PecaDoCinto = Peca<Material>;

/** Couro com o lado liso para a frente; `fosco` é o lado que fica por fora na frente das bolsas. */
export const LISO = { frente: 'flor', verso: 'carnal', borda: 'borda' } as const;
export const DA_BOLSA = { frente: 'flor', verso: 'fosco', borda: 'borda' } as const;
/** Abaixo da boca, o lado liso fica dentro da bolsa: mesmo couro, sem brilho, porque ali não chega reflexo. */
export const DENTRO_DA_BOLSA = { ...DA_BOLSA, frente: 'dentro' } as const;

/** Um rebite que atravessa as camadas: a cabeça preta de um lado e o anel do outro. */
export function rebite(peca: PecaDoCinto, superficie: Superficie, x: number, y: number, meia: number): void {
  const { raio: r, altura: h } = REBITE;
  const perfil: V2[] = [[r, -0.6], [r, 0.3], [r * 0.93, h * 0.52], [r * 0.72, h * 0.8], [r * 0.38, h * 0.97], [0, h]];
  torneado(peca, 'rebite', quadroNa(superficie, x, y, meia), perfil, 18);
}

export function versoDoRebite(peca: PecaDoCinto, superficie: Superficie, x: number, y: number, meia: number, lado: 1 | -1): void {
  const q = quadroNa(superficie, x, y, lado * meia);
  const quadro = lado === 1 ? q : { origem: q.origem, ex: q.ex, ey: [-q.ey[0], -q.ey[1], -q.ey[2]] as const, ez: [-q.ez[0], -q.ez[1], -q.ez[2]] as const };
  torneado(peca, 'rebite', quadro, [[4.2, -0.4], [4.2, 0.45], [3.8, 0.8], [2.7, 0.85], [2, 0.4], [1.6, -0.2], [0, -0.3]], 16);
}

/** Afundamento do couro em volta de cada rebite. */
export function marcaDosRebites(centros: V2[]): (x: number, y: number) => number {
  return (x, y) => centros.reduce((s, [cx, cy]) => s + 0.55 * Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / 34)), 0);
}

/**
 * 0 nas pontas da fenda, onde a tira e as laterais se juntam, e 1 atrás da cinta. A folga de 0,1 mm deixa as duas com a mesma
 * inclinação na ponta: sem ela, a emenda abre uma fresta.
 */
const janela = (y: number, rampa: number) => suavizar(FENDA.topo - 0.1, FENDA.topo - rampa, y) * suavizar(FENDA.fundo + 0.1, FENDA.fundo + rampa + 2, y);

/** Na alça, a tira do meio passa na frente da cinta e as laterais passam atrás. */
export function relevoDaAlca({ voltas }: MedidasDaAlca): { tira: (y: number) => number; lateral: (y: number) => number } {
  const meia = CINTA.espessura / 2 + COURO.espessura / 2;
  const frente = meia + 0.25 + (voltas - 1) * (CINTA.espessura + 0.05);
  const rampa = 5 + voltas;
  return { tira: (y) => frente * janela(y, rampa), lateral: (y) => -(meia + 0.1) * janela(y, rampa) };
}

const RAIO_DO_TOPO = 13;

/** Metade da largura da peça na altura `y`: topo de cantos redondos, alça, pescoço côncavo e, do ombro para baixo, `corpo`. */
export function meiaLarguraDaAlca({ topo, largura, pescoco, ombro }: MedidasDaAlca, corpo: number): (y: number) => number {
  const alca = largura / 2;
  const cintura = alca - 1.8;
  return (y) => {
    if (y > topo - RAIO_DO_TOPO) return alca - RAIO_DO_TOPO + Math.sqrt(Math.max(0, RAIO_DO_TOPO ** 2 - (y - topo + RAIO_DO_TOPO) ** 2));
    if (y >= pescoco) return alca - 1.8 * suavizar(topo - 30, pescoco, y);
    if (y <= ombro) return corpo;
    const q = (pescoco - y) / (pescoco - ombro);
    return cintura + (corpo - cintura) * (1 - Math.sqrt(1 - q * q));
  };
}

/** Alturas das linhas da grade do topo ao ombro, mais juntas onde o contorno dobra. */
export function alturasDaAlca({ topo, pescoco, ombro }: MedidasDaAlca, chanfro: number): number[] {
  const arco = Array.from({ length: 6 }, (_, i) => topo - RAIO_DO_TOPO * (1 - Math.cos((Math.PI / 2) * (i / 5))));
  const flare = Array.from({ length: 10 }, (_, i) => pescoco - (pescoco - ombro) * Math.sin((Math.PI / 2) * (i / 9)));
  const reto: number[] = [];
  for (let y = topo - RAIO_DO_TOPO - 2.5; y > pescoco + 1; y -= 3.6) reto.push(y);
  const daFenda = [FENDA.topo, FENDA.topo - 1, FENDA.topo - 3, FENDA.fundo, FENDA.fundo + 1, FENDA.fundo + 3];
  // As alturas da fenda valem mais que as vizinhas: o corte precisa cair exatamente numa linha.
  const outras = [topo - chanfro * 0.3, topo - chanfro, ...arco, ...reto, ...flare].filter((y) => daFenda.every((f) => Math.abs(f - y) > 0.6));
  return [...outras, ...daFenda].sort((a, b) => b - a);
}
