import type { Peca } from './malha';
import { doQuadro } from './folha';
import { escalar, produtoEscalar, produtoVetorial, somar, subtrair, tamanho, unitario, type V2, type V3 } from './vetor';

/** Um arame redondo ao longo de um caminho. Fechado, dá a volta; aberto, termina em pontas arredondadas. `engrossa` multiplica o raio em cada ponto do caminho. */
export function arame<M extends string>(peca: Peca<M>, material: M, caminho: V3[], raio: number, { fechado = false, lados = 10, engrossa = () => 1 }: { fechado?: boolean; lados?: number; engrossa?: (i: number) => number } = {}): void {
  const m = peca.malha(material);
  const n = caminho.length;
  const tangente = (i: number): V3 => {
    const antes = caminho[fechado ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const depois = caminho[fechado ? (i + 1) % n : Math.min(n - 1, i + 1)];
    return unitario(subtrair(depois, antes));
  };
  const t0 = tangente(0);
  let u = unitario(produtoVetorial(t0, Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const quadros: { u: V3; v: V3 }[] = [];
  for (let i = 0; i < n; i++) {
    const t = tangente(i);
    u = unitario(subtrair(u, escalar(t, produtoEscalar(u, t))));
    quadros.push({ u, v: produtoVetorial(t, u) });
  }
  // Num arame fechado o quadro volta girado: a diferença é diluída ao longo da volta.
  let torcao = 0;
  if (fechado) {
    const t = tangente(0);
    const fim = unitario(subtrair(u, escalar(t, produtoEscalar(u, t))));
    torcao = Math.atan2(produtoEscalar(fim, quadros[0].v), produtoEscalar(fim, quadros[0].u));
  }
  let andado = 0;
  const aneis: number[][] = [];
  const anel = (c: V3, q: { u: V3; v: V3 }, r: number, giro: number) =>
    Array.from({ length: lados + 1 }, (_, k) => {
      const a = (2 * Math.PI * k) / lados + giro;
      return m.vertice(somar(c, somar(escalar(q.u, r * Math.cos(a)), escalar(q.v, r * Math.sin(a)))), [andado, (k / lados) * 2 * Math.PI * raio]);
    });
  for (let i = 0; i < n; i++) {
    if (i > 0) andado += tamanho(subtrair(caminho[i], caminho[i - 1]));
    aneis.push(anel(caminho[i], quadros[i], raio * engrossa(i), (-torcao * i) / n));
  }
  if (fechado) {
    // A volta fecha nos mesmos pontos em que começou: qualquer diferença abriria uma fresta no arame.
    andado += tamanho(subtrair(caminho[0], caminho[n - 1]));
    aneis.push(aneis[0].map((v) => m.vertice(m.posicoes[v], [andado, m.uvs[v][1]])));
  }
  if (!fechado) {
    const ponta = (i: number, sentido: 1 | -1) => {
      const t = escalar(tangente(i), sentido);
      return [0.5, 0.87].map((s) => anel(somar(caminho[i], escalar(t, raio * s)), quadros[i], raio * Math.sqrt(1 - s * s), 0)).concat([Array(lados + 1).fill(m.vertice(somar(caminho[i], escalar(t, raio)), [andado, 0]))]);
    };
    aneis.unshift(...ponta(0, -1).reverse());
    aneis.push(...ponta(n - 1, 1));
  }
  for (let i = 0; i + 1 < aneis.length; i++) for (let k = 0; k < lados; k++) m.quadrado(aneis[i][k], aneis[i][k + 1], aneis[i + 1][k + 1], aneis[i + 1][k]);
}

/** Uma peça torneada: o perfil (raio, altura) girado em volta do eixo z do quadro. O perfil sobe por fora e desce por dentro. */
export function torneado<M extends string>(peca: Peca<M>, material: M, quadro: Parameters<typeof doQuadro>[0], perfil: V2[], lados = 20): void {
  const m = peca.malha(material);
  const aneis = perfil.map(([r, h]) => Array.from({ length: lados + 1 }, (_, k) => {
    const a = (2 * Math.PI * k) / lados;
    return m.vertice(doQuadro(quadro, r * Math.cos(a), r * Math.sin(a), h), [k, h]);
  }));
  for (let i = 0; i + 1 < aneis.length; i++) for (let k = 0; k < lados; k++) m.quadrado(aneis[i][k], aneis[i][k + 1], aneis[i + 1][k + 1], aneis[i + 1][k]);
}

/** Retângulo de cantos redondos no plano, em sentido anti-horário, começando no meio do lado direito. */
export function retanguloRedondo(largura: number, altura: number, raio: number, porCanto = 5): V2[] {
  const [x, y] = [largura / 2 - raio, altura / 2 - raio];
  const canto = (cx: number, cy: number, inicio: number): V2[] =>
    Array.from({ length: porCanto + 1 }, (_, i) => {
      const a = inicio + ((Math.PI / 2) * i) / porCanto;
      return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)];
    });
  return [[largura / 2, 0], ...canto(x, y, 0), [0, altura / 2], ...canto(-x, y, Math.PI / 2), [-largura / 2, 0], ...canto(-x, -y, Math.PI), [0, -altura / 2], ...canto(x, -y, (3 * Math.PI) / 2)];
}
