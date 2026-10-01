import { describe, expect, it } from 'vitest';
import { caixaNoQuadrado } from './enquadramento';

describe('caixaNoQuadrado', () => {
  it('foto quadrada ocupa o quadro todo', () => {
    expect(caixaNoQuadrado({ largura: 1000, altura: 1000 })).toEqual({ esquerda: 0, topo: 0, largura: 100, altura: 100 });
  });

  it('foto deitada ocupa a largura e fica centralizada na vertical', () => {
    expect(caixaNoQuadrado({ largura: 1500, altura: 1000 })).toEqual({ esquerda: 0, topo: 16.667, largura: 100, altura: 66.667 });
  });

  it('foto em pé ocupa a altura e fica centralizada na horizontal', () => {
    expect(caixaNoQuadrado({ largura: 800, altura: 1200 })).toEqual({ esquerda: 16.667, topo: 0, largura: 66.667, altura: 100 });
  });

  it('dimensões inválidas ocupam o quadro todo', () => {
    expect(caixaNoQuadrado({ largura: 0, altura: 0 })).toEqual({ esquerda: 0, topo: 0, largura: 100, altura: 100 });
  });
});
