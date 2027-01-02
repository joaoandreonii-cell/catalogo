import { distanciaAoSegmento, normalDe, type Superficie } from '../comum/folha';
import type { Malha } from '../comum/malha';
import { escalar, produtoVetorial, somar, subtrair, unitario, type V2, type V3 } from '../comum/vetor';
import type { Caminho } from './caminho';
import type { MedidasDaColeira } from './medidas';
import type { PecaDaColeira } from './pecas';
import { perfilDaPonta, superficieDoForro } from './tira';

/** Medidas da costura, em mm: da beira do couro à linha, de um ponto ao outro, o comprimento de cada ponto, meia largura dele e quanto ele sobe. */
const COSTURA = { daBeira: 3, passo: 5, ponto: 3.7, meia: 0.65, sobe: 0.24, afunda: 0.2 };

/** Onde a linha passa na peça plana: por um lado, em volta da ponta e de volta pelo outro lado. */
export function linhaDaCostura(m: MedidasDaColeira, inicio: number, fim: number): V2[] {
  const H = m.tira.largura / 2;
  const { comprimento } = m.ponta;
  const beira = [inicio, ...Array.from({ length: 81 }, (_, i) => fim - comprimento * (1 - i / 80) ** 2)].map((q): V2 => [H * perfilDaPonta(fim - q, m.ponta), q]);
  const lado = beira.flatMap(([x, q], i): V2[] => {
    const [a, b] = [beira[Math.max(0, i - 1)], beira[Math.min(beira.length - 1, i + 1)]];
    const c = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ponto: V2 = [x - ((b[1] - a[1]) / c) * COSTURA.daBeira, q + ((b[0] - a[0]) / c) * COSTURA.daBeira];
    // No ombro da ponta a linha cortaria a si mesma: fica só o que está à distância certa da beira inteira.
    const livre = beira.every((p, j) => j === 0 || distanciaAoSegmento(ponto, beira[j - 1], p) > COSTURA.daBeira - 0.02);
    return ponto[0] > 0.3 && livre ? [ponto] : [];
  });
  return [...lado, ...lado.map(([x, q]): V2 => [-x, q]).reverse()];
}

/** Um ponto de linha: uma gota comprida, com a base aberta dentro do couro, onde ninguém a vê. */
function pontoDeLinha(malha: Malha, a: V3, b: V3, fora: V3): void {
  const aoLongo = subtrair(b, a);
  const lado = unitario(produtoVetorial(aoLongo, fora));
  const { meia, sobe, afunda } = COSTURA;
  const em = (t: number, x: number, h: number) => malha.vertice(somar(somar(a, escalar(aoLongo, t)), somar(escalar(lado, x), escalar(fora, h))));
  const [p, q] = [em(0, 0, -afunda / 2), em(1, 0, -afunda / 2)];
  const [s, t] = [0.2, 0.8].map((k) => [em(k, meia, -afunda), em(k, 0, sobe), em(k, -meia, -afunda)]);
  for (const [i, j] of [[0, 1], [1, 2]]) {
    malha.triangulo(p, s[j], s[i], true);
    malha.quadrado(s[i], s[j], t[j], t[i], true);
    malha.triangulo(q, t[i], t[j], true);
  }
}

/** Da ponta da fita à costura que a fecha, e da beira da fita ao primeiro ponto. */
const DA_PONTA = 2.5;
const DO_LADO = 1.5;

/** As costuras da coleira de fita: atravessam a largura toda, de um lado e do outro da fita. */
function atravessadas(peca: PecaDaColeira, m: MedidasDaColeira, caminho: Caminho): void {
  const malha = peca.malha('linha');
  const [deFora, deDentro] = [caminho.superficie, superficieDoForro(m, caminho)];
  const meia = m.tira.espessura / 2;
  const linhas: [Superficie, number, 1 | -1, number][] = [
    ...m.costuras!.flatMap((s): [Superficie, number, 1 | -1, number][] => (['fora', 'dentro'] as const).map((c) => [deFora, meia, 1, caminho.qDe(s, c)])),
    [deFora, meia, 1, caminho.fim - DA_PONTA],
    [deDentro, m.forro! / 2, -1, caminho.fim - DA_PONTA],
  ];
  const passo = 2.6;
  const quantos = Math.floor((m.tira.largura - 2 * DO_LADO) / passo);
  for (const [superficie, daFace, lado, q] of linhas) {
    for (let k = 0; k < quantos; k++) {
      const x = (k - quantos / 2) * passo + 0.3;
      const fora = escalar(normalDe(superficie, x + 1, -q), lado);
      const em = (x: number) => somar(superficie(x, -q), escalar(fora, daFace));
      pontoDeLinha(malha, em(x), em(x + 2), fora);
    }
  }
}

/** A costura que prende o forro à tira, vista dos dois lados do couro. */
export function costura(peca: PecaDaColeira, m: MedidasDaColeira, caminho: Caminho): void {
  if (m.costuras) return atravessadas(peca, m, caminho);
  const malha = peca.malha('linha');
  const linha = linhaDaCostura(m, caminho.inicioDoForro + 3, caminho.fim);
  const ate = [0];
  for (let i = 1; i < linha.length; i++) ate.push(ate[i - 1] + Math.hypot(linha[i][0] - linha[i - 1][0], linha[i][1] - linha[i - 1][1]));
  let i = 0;
  const em = (d: number): V2 => {
    while (i > 0 && ate[i] > d) i--;
    while (i + 2 < ate.length && ate[i + 1] < d) i++;
    const t = (d - ate[i]) / (ate[i + 1] - ate[i]);
    return [linha[i][0] + (linha[i + 1][0] - linha[i][0]) * t, -(linha[i][1] + (linha[i + 1][1] - linha[i][1]) * t)];
  };
  const quantos = Math.floor((ate[ate.length - 1] - COSTURA.ponto) / COSTURA.passo) + 1;
  const faces: [Superficie, number, 1 | -1][] = [[caminho.superficie, m.tira.espessura / 2, 1], [superficieDoForro(m, caminho), m.forro! / 2, -1]];
  for (const [superficie, meia, lado] of faces) {
    for (let k = 0; k < quantos; k++) {
      const [a, b] = [em(k * COSTURA.passo), em(k * COSTURA.passo + COSTURA.ponto)];
      const fora = escalar(normalDe(superficie, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), lado);
      const noCouro = ([x, y]: V2) => somar(superficie(x, y), escalar(fora, meia));
      pontoDeLinha(malha, noCouro(a), noCouro(b), fora);
    }
  }
}
