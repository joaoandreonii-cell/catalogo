import { describe, expect, it } from 'vitest';
import { subtrair, tamanho, type V3 } from '../comum/vetor';
import { coleiraDeCouroCromo } from './index';
import { COLEIRA_04 } from './medidas';
import { pecasDaColeira } from './modelo';

const { camera, destaques } = coleiraDeCouroCromo;
/** De que peça cada destaque fala. */
const PECAS = [/^tira$/, /^rolete$/, /^argola$/, /^passador$/, /^tira$/, /^tira$/];

describe('destaques da coleira', () => {
  it('são seis, na ordem das letras', () => {
    expect(destaques.map((d) => d.titulo)).toEqual(['Couro cromo', 'Fivela', 'Meia argola', 'Passador', 'Furos de ajuste', 'Número do tamanho']);
  });

  it.each(destaques.map((d, i) => [d.titulo, i] as const))('%s: o marcador fica encostado na peça dele', (_titulo, i) => {
    const marcador = destaques[i].posicao.map((v) => v * 1000) as unknown as V3;
    const pontos = pecasDaColeira(COLEIRA_04).filter((p) => PECAS[i].test(p.nome)).flatMap((p) => [...p.malhas.values()].flatMap((m) => m.posicoes));
    expect(Math.min(...pontos.map((p) => tamanho(subtrair(p, marcador))))).toBeLessThan(3);
  });

  it('cada vista cabe nos limites de zoom da página (Quadro3D): o visualizador não corta a câmera do destaque', () => {
    for (const d of destaques) {
      expect(d.camera.distancia, d.titulo).toBeGreaterThanOrEqual(camera.distancia * 0.38);
      expect(d.camera.distancia, d.titulo).toBeLessThanOrEqual(camera.distancia * 1.2);
      expect(d.camera.campo, d.titulo).toBeGreaterThanOrEqual(camera.campo * 0.3);
      expect(d.camera.campo, d.titulo).toBeLessThanOrEqual(camera.campo);
    }
  });
});
