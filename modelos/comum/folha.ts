import type { Peca } from './malha';
import { escalar, limitar, noQuadro, produtoVetorial, somar, subtrair, unitario, type V2, type V3 } from './vetor';

/** Leva um ponto da peça plana (x para a direita, y para cima, em mm) ao meio da espessura da peça já dobrada. */
export type Superficie = (x: number, y: number) => V3;

/**
 * Um pedaço da peça plana, em grade: as linhas descem e as colunas vão para a direita. Uma fenda separa dois blocos vizinhos nas
 * linhas em que `esquerda`/`direita` dizem que ali há corte; nas outras linhas os dois se emendam.
 */
export type Bloco = {
  grade: V2[][];
  superficie: Superficie;
  esquerda: (linha: number) => boolean;
  direita: (linha: number) => boolean;
  /** Quadros da grade que ficam abertos (os furos dos ilhoses preenchem o vão). */
  aberto?: (linha: number, coluna: number) => boolean;
};

export type Materiais<M> = { frente: M; verso: M; borda: M };
export type OpcoesDaFolha<M> = {
  blocos: Bloco[];
  espessura: number;
  chanfro: number;
  materiais: Materiais<M>;
  /** Outros materiais em algumas linhas da grade (o couro de dentro da bolsa não brilha). */
  naLinha?: (linha: number) => Materiais<M> | null;
};

const PASSO_DA_NORMAL = 0.05;

/** A normal do lado da frente: aponta para quem vê a peça plana de frente. */
export function normalDe(superficie: Superficie, x: number, y: number): V3 {
  const e = PASSO_DA_NORMAL;
  const dx = subtrair(superficie(x + e, y), superficie(x - e, y));
  const dy = subtrair(superficie(x, y + e), superficie(x, y - e));
  return unitario(produtoVetorial(dx, dy));
}

/** Um quadro sobre a superfície, para assentar rebites e ilhoses: a origem no lado da frente e os três eixos. */
export function quadroNa(superficie: Superficie, x: number, y: number, altura: number): { origem: V3; ex: V3; ey: V3; ez: V3 } {
  const ez = normalDe(superficie, x, y);
  const ex = unitario(subtrair(superficie(x + PASSO_DA_NORMAL, y), superficie(x - PASSO_DA_NORMAL, y)));
  const ey = produtoVetorial(ez, ex);
  return { origem: somar(superficie(x, y), escalar(ez, altura)), ex, ey, ez };
}

export function distanciaAoSegmento(p: V2, a: V2, b: V2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const c = dx * dx + dy * dy;
  const t = c < 1e-12 ? 0 : limitar(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / c, 0, 1);
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}

/** Quanto a face abaixa perto do corte: um quarto de volta de raio `r`. */
const queda = (d: number, r: number) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)));

/** Monta uma peça de couro (ou de cinta): frente, verso e aresta cortada arredondada, tudo fechado. */
export function folha<M extends string>(peca: Peca<M>, { blocos, espessura, chanfro, materiais, naLinha }: OpcoesDaFolha<M>): void {
  const cortes: [V2, V2][] = [];
  for (const { grade, esquerda, direita } of blocos) {
    const n = grade[0].length - 1;
    for (let j = 0; j + 1 < grade.length; j++) {
      if (esquerda(j)) cortes.push([grade[j][0], grade[j + 1][0]]);
      if (direita(j)) cortes.push([grade[j][n], grade[j + 1][n]]);
    }
    for (const linha of [grade[0], grade[grade.length - 1]]) for (let i = 0; i < n; i++) cortes.push([linha[i], linha[i + 1]]);
  }
  const meia = espessura / 2;
  for (const { grade, superficie, esquerda, direita, aberto } of blocos) {
    const borda: number[][] = grade.map((linha) => linha.map((p) => cortes.reduce((m, [a, b]) => Math.min(m, distanciaAoSegmento(p, a, b)), Infinity)));
    const lados = grade.map((linha, j) =>
      linha.map(([x, y], i) => {
        const centro = superficie(x, y);
        const n = escalar(normalDe(superficie, x, y), meia - queda(borda[j][i], chanfro));
        return { frente: somar(centro, n), verso: subtrair(centro, n) };
      }),
    );
    const indices = new Map<string, number>();
    const vertice = (material: M, lado: 'frente' | 'verso', j: number, i: number) => {
      const chave = `${material}|${lado}|${j}|${i}`;
      let v = indices.get(chave);
      if (v === undefined) indices.set(chave, (v = peca.malha(material).vertice(lados[j][i][lado], grade[j][i])));
      return v;
    };
    const parede = (a: [number, number], b: [number, number], lado: 'esquerda' | 'direita' | 'topo' | 'fundo') => {
      const m = peca.malha(materiais.borda);
      const [pa, pb] = [grade[a[0]][a[1]], grade[b[0]][b[1]]];
      const aoLongo = lado === 'topo' || lado === 'fundo' ? 0 : 1;
      const f = (k: [number, number], p: V2, face: 'frente' | 'verso') => m.vertice(lados[k[0]][k[1]][face], [p[aoLongo], face === 'frente' ? meia : -meia]);
      const [fa, fb, va, vb] = [f(a, pa, 'frente'), f(b, pb, 'frente'), f(a, pa, 'verso'), f(b, pb, 'verso')];
      if (lado === 'esquerda') m.quadrado(vb, fb, fa, va);
      else if (lado === 'direita') m.quadrado(fb, vb, va, fa);
      else if (lado === 'topo') m.quadrado(fa, fb, vb, va);
      else m.quadrado(va, vb, fb, fa);
    };
    const n = grade[0].length - 1;
    for (let j = 0; j + 1 < grade.length; j++) {
      const dela = naLinha?.(j) ?? materiais;
      for (let i = 0; i < n; i++) {
        if (aberto?.(j, i)) continue;
        const naBorda = Math.max(borda[j][i], borda[j][i + 1], borda[j + 1][i], borda[j + 1][i + 1]) <= chanfro * 1.02;
        for (const lado of ['frente', 'verso'] as const) {
          const material = naBorda ? dela.borda : dela[lado];
          const [a, b, c, d] = [vertice(material, lado, j + 1, i), vertice(material, lado, j + 1, i + 1), vertice(material, lado, j, i + 1), vertice(material, lado, j, i)];
          peca.malha(material).quadrado(a, b, c, d, lado === 'verso');
        }
      }
      if (esquerda(j)) parede([j, 0], [j + 1, 0], 'esquerda');
      if (direita(j)) parede([j, n], [j + 1, n], 'direita');
    }
    for (let i = 0; i < n; i++) {
      parede([0, i], [0, i + 1], 'topo');
      parede([grade.length - 1, i], [grade.length - 1, i + 1], 'fundo');
    }
  }
}

/** Colunas de `x0` a `x1`: `n` partes iguais no meio e, do lado em que há corte, duas linhas a mais para o chanfro. */
export function colunas(x0: number, x1: number, n: number, chanfro: number, corteAEsquerda = true, corteADireita = true): number[] {
  const a = corteAEsquerda ? x0 + chanfro : x0;
  const b = corteADireita ? x1 - chanfro : x1;
  const meio = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  return [...(corteAEsquerda ? [x0, x0 + chanfro * 0.3] : []), ...meio, ...(corteADireita ? [x1 - chanfro * 0.3, x1] : [])];
}

/**
 * Preenche com um anel o vão quadrado deixado em volta de um furo redondo. `volta` são os pontos planos do contorno do vão, em
 * sentido anti-horário, começando no canto de baixo à esquerda.
 */
export function anelDoFuro<M extends string>(
  peca: Peca<M>,
  op: { centro: V2; raio: number; volta: V2[]; porLado: number; superficie: Superficie; espessura: number; materiais: Materiais<M> },
): void {
  const { centro, raio, volta, porLado, superficie, espessura, materiais } = op;
  const total = volta.length * porLado;
  const inicio = Math.atan2(volta[0][1] - centro[1], volta[0][0] - centro[0]);
  const circulo: V2[] = Array.from({ length: total }, (_, k) => {
    const a = inicio + (2 * Math.PI * k) / total;
    return [centro[0] + raio * Math.cos(a), centro[1] + raio * Math.sin(a)];
  });
  const ponto = (p: V2, lado: 1 | -1): V3 => somar(superficie(p[0], p[1]), escalar(normalDe(superficie, p[0], p[1]), (lado * espessura) / 2));
  for (const lado of [1, -1] as const) {
    const m = peca.malha(lado === 1 ? materiais.frente : materiais.verso);
    const fora = volta.map((p) => m.vertice(ponto(p, lado), p));
    const dentro = circulo.map((p) => m.vertice(ponto(p, lado), p));
    for (let q = 0; q < volta.length; q++) {
      const meio = Math.floor(porLado / 2);
      for (let k = 0; k < porLado; k++) {
        const i = q * porLado + k;
        m.triangulo(dentro[i], k < meio ? fora[q] : fora[(q + 1) % volta.length], dentro[(i + 1) % total], lado === -1);
      }
      m.triangulo(dentro[q * porLado + meio], fora[q], fora[(q + 1) % volta.length], lado === -1);
    }
  }
  const b = peca.malha(materiais.borda);
  for (let k = 0; k < total; k++) {
    const [p, q] = [circulo[k], circulo[(k + 1) % total]];
    b.quadrado(b.vertice(ponto(p, 1), [k, 0]), b.vertice(ponto(q, 1), [k + 1, 0]), b.vertice(ponto(q, -1), [k + 1, espessura]), b.vertice(ponto(p, -1), [k, espessura]));
  }
}

/** Ponto no espaço a partir de um quadro. */
export const doQuadro = (q: { origem: V3; ex: V3; ey: V3; ez: V3 }, x: number, y: number, z: number): V3 => noQuadro(q.origem, q.ex, q.ey, q.ez, x, y, z);

/** Quanto a beira do furo afunda, em mm. */
const BEIRA = 0.34;

/**
 * Como o `anelDoFuro`, para um furo batido no couro: a beira afunda para dentro do furo. `volta` são os pontos da grade em torno do vão,
 * em sentido anti-horário, e cada um vira um lado do furo: quanto mais pontos, mais redondo.
 */
export function anelAbaulado<M extends string>(
  peca: Peca<M>,
  op: { centro: V2; raio: number; volta: V2[]; superficie: Superficie; espessura: number; materiais: Materiais<M> },
): void {
  const { centro, raio, volta, superficie, espessura, materiais } = op;
  const noRaio = (r: number): V2[] =>
    volta.map(([x, y]) => {
      const d = Math.hypot(x - centro[0], y - centro[1]);
      return [centro[0] + ((x - centro[0]) * r) / d, centro[1] + ((y - centro[1]) * r) / d];
    });
  const ponto = (p: V2, h: number): V3 => somar(superficie(p[0], p[1]), escalar(normalDe(superficie, p[0], p[1]), h));
  const meia = espessura / 2;
  const aneis = {
    frente: [[volta, 0], [noRaio(raio * 1.32), 0], [noRaio(raio * 1.12), 0.08], [noRaio(raio), BEIRA]],
    verso: [[volta, 0], [noRaio(raio * 1.12), 0], [noRaio(raio), 0.08]],
  } as const;
  const n = volta.length;
  for (const lado of ['frente', 'verso'] as const) {
    const m = peca.malha(materiais[lado]);
    const filas = aneis[lado].map(([pontos, fundo]) => (pontos as V2[]).map((p) => m.vertice(ponto(p, (lado === 'frente' ? 1 : -1) * (meia - fundo)), p)));
    for (let f = 0; f + 1 < filas.length; f++) for (let k = 0; k < n; k++) m.quadrado(filas[f][k], filas[f][(k + 1) % n], filas[f + 1][(k + 1) % n], filas[f + 1][k], lado === 'verso');
  }
  const b = peca.malha(materiais.borda);
  const beira = noRaio(raio);
  for (let k = 0; k < n; k++) {
    const [p, q] = [beira[k], beira[(k + 1) % n]];
    b.quadrado(b.vertice(ponto(p, meia - BEIRA), p), b.vertice(ponto(q, meia - BEIRA), q), b.vertice(ponto(q, 0.08 - meia), q), b.vertice(ponto(p, 0.08 - meia), p));
  }
}
