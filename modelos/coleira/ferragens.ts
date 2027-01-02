import type { Peca } from '../comum/malha';
import { arame, retanguloRedondo } from '../comum/metal';
import { passos, type V2, type V3 } from '../comum/vetor';
import type { Caminho } from './caminho';
import type { MedidasDaColeira } from './medidas';
import { noEixo, type Material, type PecaDaColeira } from './pecas';

type Colocar = (u: number, y: number, w: number) => V3;

/** O quadro da fivela: a barra, onde o couro dobra, fica em u = 0, e o rolete no lado oposto. */
export function quadroDaFivela(peca: PecaDaColeira, { fivela: f }: MedidasDaColeira, { naFivela }: Caminho): void {
  const volta = retanguloRedondo(f.comprimento, f.altura, f.canto, 7).map(([u, y]) => naFivela(f.comprimento / 2 + u, y, 0));
  arame(peca, 'niquel', volta, f.arame, { fechado: true, lados: 14 });
}

/** O rolete: uma chapa dobrada em volta do arame, quase quadrada, aberta nas duas pontas. */
export function rolete(peca: PecaDaColeira, { fivela: f }: MedidasDaColeira, { naFivela }: Caminho): void {
  const { lado, comprimento } = f.rolete;
  const chanfro = 0.25;
  const fora = retanguloRedondo(lado, lado, 1, 4);
  const beira = retanguloRedondo(lado - 2 * chanfro, lado - 2 * chanfro, 1 - chanfro, 4);
  const dentro = retanguloRedondo(2 * f.arame + 0.5, 2 * f.arame + 0.5, 0.9, 4);
  const h = comprimento / 2;
  const aneis: [V2[], number][] = [[dentro, h], [beira, h], [fora, h - chanfro], [fora, chanfro - h], [beira, -h], [dentro, -h], [dentro, h]];
  tubo(peca, aneis, (u, y, w) => naFivela(f.comprimento + u, y, w));
}

/** Liga anéis de mesmo número de pontos, cada um numa altura. */
function tubo(peca: Peca<Material>, aneis: [V2[], number][], colocar: Colocar): void {
  const m = peca.malha('niquel');
  const filas = aneis.map(([anel, y]) => anel.map(([u, w]) => m.vertice(colocar(u, y, w), [u, y])));
  for (let i = 0; i + 1 < filas.length; i++) {
    const [cima, baixo] = [filas[i], filas[i + 1]];
    for (let k = 0; k < cima.length; k++) {
      const p = (k + 1) % cima.length;
      m.quadrado(cima[k], baixo[k], baixo[p], cima[p]);
    }
  }
}

/** O pino: um arame só, com a argola dele em volta da barra, dentro da fenda do couro, e a ponta apoiada no rolete. */
export function pino(peca: PecaDaColeira, { fivela: f }: MedidasDaColeira, caminho: Caminho): void {
  const r = f.arame + f.pino;
  const volta = passos(-35, -258, 18).map((g) => caminho.naFivela(r * Math.cos((g * Math.PI) / 180), 0, r * Math.sin((g * Math.PI) / 180)));
  const reto = passos(0.6, f.comprimento + f.rolete.lado / 2 + 1.6, 12).map((u) => caminho.pino(u));
  arame(peca, 'niquel', [...volta, ...reto], f.pino, { lados: 12 });
}

/** O passador: um retângulo de arame, com um lado entre as duas camadas de couro. */
export function passador(peca: PecaDaColeira, { passador: p }: MedidasDaColeira, { passador: { origem, fora } }: Caminho): void {
  const volta = retanguloRedondo(p.fundo, p.altura, 1.6, 5).map(([u, y]) => noEixo(origem, fora, p.fundo / 2 + u, y));
  arame(peca, 'niquel', volta, p.arame, { fechado: true, lados: 12 });
}

/** A volta da meia argola no plano dela: a barra reta em u = 0, dois braços curtos e uma curva um pouco mais cheia que a meia elipse. */
export function voltaDaArgola({ altura, fundo }: MedidasDaColeira['argola']): V2[] {
  const h = altura / 2;
  const canto = 2.8;
  const braco = fundo * 0.3;
  const arco = (cu: number, cy: number, ru: number, ry: number, de: number, ate: number, n: number, cheia = 2): V2[] =>
    passos(de, ate, n).map((g) => {
      const [c, s] = [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)];
      const k = (Math.abs(c) ** cheia + Math.abs(s) ** cheia) ** (-1 / cheia);
      return [cu + ru * c * k, cy + ry * s * k];
    });
  return [[0, 0], ...arco(canto, canto - h, canto, canto, 180, 270, 6), ...arco(braco, 0, fundo - braco, h, -90, 90, 32, 2.3), ...arco(canto, h - canto, canto, canto, 90, 180, 6)];
}

/** A meia argola da guia, com a barra presa entre as duas camadas de couro. */
export function argola(peca: PecaDaColeira, { argola: a }: MedidasDaColeira, { argola: { origem, fora } }: Caminho): void {
  arame(peca, 'niquel', voltaDaArgola(a).map(([u, y]) => noEixo(origem, fora, u, y)), a.arame, { fechado: true, lados: 14 });
}
