import { quadroNa } from '../comum/folha';
import type { Peca } from '../comum/malha';
import { arame, retanguloRedondo, torneado } from '../comum/metal';
import { escalar, passos, produtoVetorial, somar, type V2, type V3 } from '../comum/vetor';
import type { Caminho, EixoDaPeca } from './caminho';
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

/** O ilhós de um furo: a aba redonda dos dois lados da fita e o tubo que a atravessa. */
export function ilhos(peca: PecaDaColeira, m: MedidasDaColeira, { superficie }: Caminho, q: number): void {
  const [r, aba] = [m.furos.raio, m.ilhos!];
  const meia = m.tira.espessura / 2;
  const atras = m.tira.espessura + (m.forro ?? 0);
  const volta: V2[] = [[aba, -0.4], [aba, 0.2], [aba - 0.35, 0.45], [(aba + r) / 2, 0.52], [r + 0.35, 0.36], [r, -0.2]];
  torneado(peca, 'niquel', quadroNa(superficie, 0, -q, meia), [...volta, ...volta.map(([x, h]): V2 => [x, -atras - h]).reverse(), volta[0]], 24);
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

/**
 * As partes do destorcedor medidas na foto de detalhe, em raios do arame do quadro. O olho é o meio do quadro, batido mais grosso, que o
 * pino atravessa: meia largura, meia altura e meia grossura. O anel começa a `ateOAnel` do meio do olho.
 */
export const OLHO = { largo: 2.1, alto: 4.5, meia: 1.55 };
const PINO = { raio: 0.68, cabeca: 1.72, ateACabeca: 1.3, ateOAnel: 3.4, bola: 1.75 };

/** O pino do olhal: a origem no meio do olho do quadro, `ez` ao longo do pino, para fora, e `ey` no plano do anel. */
export function eixoDoOlhal({ argola: a, destorcedor: d }: MedidasDaColeira, { origem, fora }: EixoDaPeca) {
  const { giro, cai } = d!;
  const [g, c] = [giro, cai].map((graus) => (graus * Math.PI) / 180);
  const ez = somar(escalar(fora, Math.cos(c)), [0, -Math.sin(c), 0]);
  const emPe = somar(escalar(fora, Math.sin(c)), [0, Math.cos(c), 0]);
  const deLado = produtoVetorial(emPe, ez);
  const ey = somar(escalar(emPe, Math.cos(g)), escalar(deLado, Math.sin(g)));
  return { origem: noEixo(origem, fora, a.fundo, 0), ex: produtoVetorial(ey, ez), ey, ez };
}

/** Do olho do quadro ao meio do anel. */
export const ateOAnel = ({ argola: a, destorcedor: d }: MedidasDaColeira) => a.arame * PINO.ateOAnel + d!.anel.raio;

/** Perto do olho o arame engrossa, como na peça forjada: a que altura do meio do quadro e quanto, em raios do arame. */
const PESCOCO: V2[] = [[0, 1.3], [3, 1.3], [4.2, 1.18], [5.2, 1.06], [6.2, 1]];

/** O quadro do destorcedor, com a barra presa entre as duas camadas de couro e o olho no meio do lado de fora. */
export function quadroDoDestorcedor(peca: PecaDaColeira, { argola: a, destorcedor: d }: MedidasDaColeira, { argola: { origem, fora } }: Caminho): void {
  const [meio, ...volta] = retanguloRedondo(a.fundo, a.altura, d!.canto, 8);
  const subindo = PESCOCO.slice(1).map(([y, grosso]) => ({ ponto: [meio[0], y * a.arame] as V2, grosso }));
  const descendo = subindo.map(({ ponto: [u, y], grosso }) => ({ ponto: [u, -y] as V2, grosso })).reverse();
  const caminho = [{ ponto: meio, grosso: PESCOCO[0][1] }, ...subindo, ...volta.map((ponto) => ({ ponto, grosso: 1 })), ...descendo];
  arame(peca, 'zinco', caminho.map(({ ponto: [u, y] }) => noEixo(origem, fora, a.fundo / 2 + u, y)), a.arame, { fechado: true, lados: 16, engrossa: (i) => caminho[i].grosso });
}

/** O olho do quadro: um barrilete oval, em pé, que o pino atravessa. */
export function olhoDoDestorcedor(peca: PecaDaColeira, { argola: a }: MedidasDaColeira, { argola: { origem, fora } }: Caminho): void {
  const [r, h] = [a.arame * OLHO.largo, a.arame * OLHO.meia];
  const cima: V3 = [0, 1, 0];
  const quadro = { origem: noEixo(origem, fora, a.fundo, 0), ex: produtoVetorial(cima, fora), ey: escalar(cima, OLHO.alto / OLHO.largo), ez: fora };
  const meio: V2[] = [[0, h], [r * 0.5, h], [r * 0.72, h * 0.93], [r * 0.89, h * 0.72], [r * 0.98, h * 0.38], [r, 0]];
  torneado(peca, 'zinco', quadro, [...meio.slice(0, -1).map(([x, z]): V2 => [x, -z]), ...meio.reverse()], 32);
}

/** O pino do olhal: a cabeça dele, um disco, fica solta por dentro do quadro, e por fora ele termina na bola do anel. */
export function pinoDoDestorcedor(peca: PecaDaColeira, m: MedidasDaColeira, { argola }: Caminho): void {
  const r = m.argola.arame;
  const aCabeca = -(OLHO.meia + PINO.ateACabeca);
  const perfil: V2[] = [
    [0, aCabeca - 1.3], [PINO.cabeca * 0.55, aCabeca - 1.25], [PINO.cabeca * 0.92, aCabeca - 0.95], [PINO.cabeca, aCabeca - 0.6], [PINO.cabeca * 0.92, aCabeca - 0.25], [PINO.cabeca * 0.7, aCabeca - 0.05],
    [PINO.raio, aCabeca], [PINO.raio, OLHO.meia + 0.2],
    ...passos(-65, 90, 9).map((g): V2 => [PINO.bola * Math.cos((g * Math.PI) / 180), PINO.ateOAnel + PINO.bola * 0.95 * Math.sin((g * Math.PI) / 180)]),
  ];
  torneado(peca, 'zinco', eixoDoOlhal(m, argola), perfil.map(([x, z]): V2 => [Math.max(0, x) * r, z * r]), 24);
}

/** O anel onde se prende a guia ou a corrente. */
export function anelDoDestorcedor(peca: PecaDaColeira, m: MedidasDaColeira, { argola }: Caminho): void {
  const { origem, ey, ez } = eixoDoOlhal(m, argola);
  const { raio, arame: grosso } = m.destorcedor!.anel;
  const centro = somar(origem, escalar(ez, ateOAnel(m)));
  const volta = passos(0, 2 * Math.PI, 44).slice(0, -1).map((a) => somar(centro, somar(escalar(ez, -raio * Math.cos(a)), escalar(ey, raio * Math.sin(a)))));
  arame(peca, 'zinco', volta, grosso, { fechado: true, lados: 16 });
}
