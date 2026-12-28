import { anelDoFuro, folha, quadroNa, type Superficie } from '../comum/folha';
import { Peca } from '../comum/malha';
import { arame, retanguloRedondo, torneado } from '../comum/metal';
import { aCada, passos, suavizar, type V2, type V3 } from '../comum/vetor';
import { naCinta, trilho, VOLTA } from './contorno';
import { CINTA } from './medidas';
import { rebite, type Material, type PecaDoCinto } from './pecas';

const E = CINTA.espessura;
const L = CINTA.largura;
/** O arame da barra em que a cinta dobra, e a dobra em volta dele. */
const BARRA = 1.25;
const DOBRA = BARRA + E / 2;
const CENTRO_DA_BARRA = -1;
const TRAMA = { frente: 'trama', verso: 'trama', borda: 'trama' } as const;

/** Interpola entre pares (posição, valor), sem quina. */
const entre = (pares: V2[]) => (s: number) => {
  if (s <= pares[0][0]) return pares[0][1];
  for (let i = 1; i < pares.length; i++) {
    const [[a, va], [b, vb]] = [pares[i - 1], pares[i]];
    if (s <= b) return va + (vb - va) * suavizar(a, b, s);
  }
  return pares[pares.length - 1][1];
};

const barra = CINTA.barraDaFivela;
const rolete = VOLTA + CINTA.rolete;
const deBaixo = -(E + 0.05);

/** Distância da cinta ao contorno. A volta de baixo vai da fivela até chegar nela de novo; dali em diante é a ponta, por cima. */
const afastamento = entre([
  [barra, CENTRO_DA_BARRA + DOBRA], [barra + 16, 0],
  [rolete - 22, 0], [rolete, 0.1],
  [VOLTA + barra, CENTRO_DA_BARRA + DOBRA + E + 0.05], [VOLTA + barra + 18, E + 0.05],
]);
/** Depois do porta-pregos a ponta se solta da volta de baixo. */
const solta = (s: number) => (s > VOLTA + 158 ? 0.0042 * (s - VOLTA - 158) ** 2 : 0);
const altura = entre([
  [barra, 3.2], [barra + 45, 3], [barra + 105, 0],
  [rolete - 70, 0], [rolete, -2], [VOLTA + barra + 40, -2.4], [VOLTA + 112, 0], [VOLTA + CINTA.ponta, 1.5],
]);

const comeco = CINTA.sobraDobrada;
const volta = Math.PI * DOBRA;
/** Do começo da cinta (`q`) à posição no contorno. */
const posicaoDe = (q: number) => barra + (q - comeco - volta);
const qDe = (s: number) => s - barra + comeco + volta;

/** A cinta inteira, da sobra dobrada atrás da fivela até a ponta. */
export const daCinta: Superficie = (q, y) => {
  if (q <= comeco) {
    const s = barra + (comeco - q);
    const w = CENTRO_DA_BARRA - DOBRA + (deBaixo - CENTRO_DA_BARRA + DOBRA) * suavizar(barra, barra + 14, s);
    return naCinta(s, y + 3.2, w);
  }
  if (q <= comeco + volta) {
    const a = (q - comeco) / DOBRA;
    return naCinta(barra - DOBRA * Math.sin(a), y + 3.2, CENTRO_DA_BARRA - DOBRA * Math.cos(a));
  }
  const s = posicaoDe(q);
  return naCinta(s, y + altura(s), afastamento(s) + solta(s));
};

/** A cinta de polipropileno, com os furos de verdade e os ilhoses. */
export function cinta(): PecaDoCinto[] {
  const peca = new Peca<Material>('cinta');
  const ilhoses = new Peca<Material>('ilhoses');
  const furos: number[] = [];
  for (let i = -CINTA.ilhosesAntes; i <= CINTA.ilhosesDepois; i++) furos.push(qDe(VOLTA + CINTA.primeiroIlhos + i * CINTA.passoDosIlhoses));
  const VAO = 5;
  const fim = qDe(VOLTA + CINTA.ponta);
  const ch = CINTA.chanfro;
  // Colunas: finas na dobra, nos furos e na ponta; o resto a cada 7 mm.
  const fixas = [0, ch * 0.3, ch, ...passos(comeco - 12, comeco, 3), ...passos(comeco, comeco + volta, 7), ...passos(comeco + volta, comeco + volta + 16, 4), ...furos.flatMap((q) => [q - VAO, q, q + VAO]), ...passos(fim - 17, fim - ch, 4), fim - ch * 0.3, fim].sort((a, b) => a - b);
  const qs = fixas.filter((q, i) => i === 0 || q - fixas[i - 1] > 1e-6).flatMap((q, i, t) => (i === 0 ? [q] : aCada(t[i - 1], q, 7).slice(1)));
  const ys = [L / 2, L / 2 - ch * 0.3, L / 2 - ch, 12.5, VAO, 0, -VAO, -12.5, -L / 2 + ch, -L / 2 + ch * 0.3, -L / 2];
  // A ponta foi cortada em diagonal.
  const corte = (q: number, y: number) => q - 0.24 * (y + L / 2) * suavizar(fim - 17, fim, q);
  const grade = ys.map((y) => qs.map((q): V2 => [corte(q, y), y]));
  const aberto = (j: number, i: number) => {
    const [y, q] = [(ys[j] + ys[j + 1]) / 2, (qs[i] + qs[i + 1]) / 2];
    return Math.abs(y) < VAO && furos.some((f) => Math.abs(q - f) < VAO);
  };
  folha(peca, { blocos: [{ grade, superficie: daCinta, esquerda: () => true, direita: () => true, aberto }], espessura: E, chanfro: ch, materiais: TRAMA });
  for (const q of furos) {
    const contorno: V2[] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, b]) => [q + a * VAO, b * VAO]);
    anelDoFuro(peca, { centro: [q, 0], raio: 2.7, volta: contorno, porLado: 3, superficie: daCinta, espessura: E, materiais: TRAMA });
    const aba: V2[] = [[4.15, 0], [4.15, 0.25], [3.85, 0.62], [3.3, 0.78], [2.65, 0.6], [2.3, 0.1]];
    const perfil: V2[] = [...aba, ...aba.map(([r, h]): V2 => [r, -E - h]).reverse()];
    torneado(ilhoses, 'niquel', quadroNa(daCinta, q, 0, E / 2), perfil, 24);
  }
  // A sobra dobrada atrás da fivela é presa por dois rebites.
  const presa = new Peca<Material>('rebites da dobra');
  for (const y of [-9, 9]) rebite(presa, daCinta, comeco - 27, y, E / 2);
  return [peca, ilhoses, presa];
}

/** A fivela de arame com o rolete e o pino, e o passador. */
export function ferragens(): PecaDoCinto[] {
  const fivela = new Peca<Material>('fivela');
  const RAIO_DO_ROLETE = 2.9;
  const s0 = barra;
  const s1 = CINTA.rolete;
  const w0 = CENTRO_DA_BARRA;
  const w1 = 0.1 + E / 2 + RAIO_DO_ROLETE + 0.1;
  const meio = (s0 + s1) / 2;
  const alto = 1;
  const alturaDoQuadro = 47 + 2 * BARRA;
  const larguraDoQuadro = s0 - s1;
  const noQuadro = (x: number, y: number): V3 => naCinta(meio + x, y + alto, w0 + ((w1 - w0) * (larguraDoQuadro / 2 - x)) / larguraDoQuadro);
  arame(fivela, 'niquel', retanguloRedondo(larguraDoQuadro, alturaDoQuadro, 5.5, 5).map(([x, y]) => noQuadro(x, y)), BARRA, { fechado: true, lados: 12 });
  // Rolete: um tubo solto na barra da esquerda.
  const centro = noQuadro(-larguraDoQuadro / 2, 0);
  const { t, n } = trilho(s1);
  const H = 19.5;
  const r = RAIO_DO_ROLETE;
  torneado(fivela, 'niquel', { origem: centro, ex: n, ey: t, ez: [0, 1, 0] }, [[BARRA + 0.2, -H], [r - 0.35, -H], [r, -H + 0.35], [r, H - 0.35], [r - 0.35, H], [BARRA + 0.2, H], [BARRA + 0.2, H - 1.5]], 20);
  // Pino: sai de trás da cinta pelo ilhós e deita no rolete.
  const y = altura(VOLTA + CINTA.primeiroIlhos);
  const haste: V3[] = ([[s0 - 7, -1.6], [s0 - 14, -1.7], [s0 - 21, -1.2], [s0 - 26, 0.4], [s0 - 30, 3.4], [s1 + 4.5, 6.4], [s1 + 1.5, w1 + r + 0.95], [s1 - 2, w1 + r + 1.15], [s1 - 5, w1 + r + 0.7]] as V2[]).map(([s, w]) => naCinta(s, y, w));
  arame(fivela, 'niquel', haste, 1.15, { lados: 10 });

  const passador = new Peca<Material>('passador');
  const p = CINTA.passador;
  const [frente, tras] = [E * 1.5 + 0.05 + 1.2, -(E * 1.5 + 0.05 + 1.2)];
  const contorno = retanguloRedondo(16, 45, 2.6, 4).map(([x, h]) => naCinta(p - 8 + x, h + 0.6, tras + ((frente - tras) * (x + 8)) / 16));
  arame(passador, 'niquel', contorno, 1, { fechado: true, lados: 10 });
  return [fivela, passador];
}
