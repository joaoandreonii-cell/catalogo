import { describe, expect, it } from 'vitest';
import { subtrair, tamanho, type V3 } from '../comum/vetor';
import { DESTAQUES } from './destaques';
import { pecasDoCinto } from './modelo';

/** Os títulos aprovados na spec da fase 9 (§4), na ordem das letras. */
const TITULOS = ['Porta-martelo e esquadro', 'Porta-trena e lápis', 'Cinta de polipropileno', 'Porta-pregos', 'Fivela e passador', 'Rebites'];
/** De que peça cada destaque fala. */
const PECAS = [/^porta-martelo/, /^porta-trena/, /^cinta$/, /^porta-pregos/, /^(fivela|cinta|ilhoses)/, /^porta-pregos/];

describe('destaques do cinto', () => {
  it('são os seis da spec, na ordem', () => {
    expect(DESTAQUES.map((d) => d.titulo)).toEqual(TITULOS);
  });

  it.each(TITULOS.map((titulo, i) => [titulo, i] as const))('%s: o marcador fica encostado na peça dele', (_titulo, i) => {
    const marcador = DESTAQUES[i].posicao.map((v) => v * 1000) as unknown as V3;
    const pontos = pecasDoCinto().filter((p) => PECAS[i].test(p.nome)).flatMap((p) => [...p.malhas.values()].flatMap((m) => m.posicoes));
    expect(pontos.length).toBeGreaterThan(0);
    expect(Math.min(...pontos.map((p) => tamanho(subtrair(p, marcador))))).toBeLessThan(12);
  });
});
