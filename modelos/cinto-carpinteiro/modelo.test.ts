import { describe, expect, it } from 'vitest';
import type { V3 } from '../comum/vetor';
import { CINTA, MARTELO, PREGO, TRENA } from './medidas';
import { pecasDoCinto } from './modelo';
import type { Material, PecaDoCinto } from './pecas';

const pecas = pecasDoCinto();
const chave = (p: V3) => p.map((v) => Math.round(v * 2000)).join(',');
const DE_COURO: Material[] = ['flor', 'dentro', 'fosco', 'carnal', 'borda'];

/** Triângulos de uma peça com os vértices trocados pela posição: as malhas dos materiais se juntam. */
function triangulos(peca: PecaDoCinto, materiais: Material[]): string[][] {
  return [...peca.malhas].filter(([m]) => materiais.includes(m)).flatMap(([, malha]) => malha.triangulos.map((t) => t.map((i) => chave(malha.posicoes[i]))));
}

/** Quantos pedaços soltos há na malha de um material (cada cabeça ou anel de rebite é um). */
function pedacos(peca: PecaDoCinto, material: Material): number {
  const pai = new Map<string, string>();
  const raiz = (k: string): string => {
    let r = k;
    while (pai.get(r) !== r) r = pai.get(r)!;
    pai.set(k, r);
    return r;
  };
  for (const t of triangulos(peca, [material])) {
    for (const k of t) if (!pai.has(k)) pai.set(k, k);
    pai.set(raiz(t[1]), raiz(t[0]));
    pai.set(raiz(t[2]), raiz(t[0]));
  }
  return new Set([...pai.keys()].map(raiz)).size;
}

function caixa(nomes: RegExp): { min: V3; max: V3 } {
  const pontos = pecas.filter((p) => nomes.test(p.nome)).flatMap((p) => [...p.malhas.values()].flatMap((m) => m.posicoes));
  const lado = (f: (...v: number[]) => number) => [0, 1, 2].map((i) => pontos.reduce((s, p) => f(s, p[i]), pontos[0][i])) as unknown as V3;
  return { min: lado(Math.min), max: lado(Math.max) };
}

describe('modelo do cinto de carpinteiro', () => {
  it('cada peça de couro e a cinta são fechadas: nenhuma aresta fica solta nem sobra triângulo', () => {
    for (const peca of pecas) {
      const faces = triangulos(peca, [...DE_COURO, 'trama']);
      const arestas = new Map<string, number>();
      for (const [a, b, c] of faces) {
        if (a === b || b === c || c === a) continue;
        for (const [p, q] of [[a, b], [b, c], [c, a]]) arestas.set(`${p}>${q}`, (arestas.get(`${p}>${q}`) ?? 0) + 1);
      }
      const soltas = [...arestas].filter(([k, n]) => {
        const [p, q] = k.split('>');
        return arestas.get(`${q}>${p}`) !== n;
      });
      expect(soltas, peca.nome).toEqual([]);
    }
  });

  it('tem os 34 rebites que as fotos mostram: 16 no porta-pregos, 12 no porta-trena e 6 no porta-martelo', () => {
    const rebites = (nomes: RegExp) => pecas.filter((p) => nomes.test(p.nome)).reduce((s, p) => s + pedacos(p, 'rebite'), 0) / 2;
    expect(rebites(/^porta-pregos/)).toBe(16);
    expect(rebites(/^porta-trena/)).toBe(12);
    expect(rebites(/^porta-martelo/)).toBe(6);
  });

  it('tem 11 ilhoses na cinta', () => {
    expect(pedacos(pecas.find((p) => p.nome === 'ilhoses')!, 'niquel')).toBe(11);
  });

  it('segue a tabela de medidas', () => {
    // A tabela dá o meio do couro; por fora entram a espessura, a inclinação da peça e a curva da cinta.
    const perto = (medido: number, tabela: number, folga: number) => expect(Math.abs(medido - tabela), `${medido.toFixed(1)} mm, na tabela ${tabela} mm`).toBeLessThan(folga);
    const cinto = caixa(/^cinta$/);
    perto(cinto.min[0], -CINTA.meiaLargura, 4);
    perto(caixa(/^porta-pregos/).min[1], PREGO.base, 6);
    perto(caixa(/^porta-trena/).min[1], TRENA.base, 6);
    perto(caixa(/^porta-martelo/).min[1], MARTELO.base, 6);
  });

  it('sai igual toda vez', () => {
    const outra = pecasDoCinto();
    expect(outra.map((p) => [p.nome, [...p.malhas].map(([m, malha]) => [m, malha.posicoes])])).toEqual(pecas.map((p) => [p.nome, [...p.malhas].map(([m, malha]) => [m, malha.posicoes])]));
  });
});
