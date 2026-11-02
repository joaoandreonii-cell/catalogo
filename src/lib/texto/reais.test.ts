import { describe, expect, it } from 'vitest';
import { formatarReais } from '../precos/dinheiro';
import { reaisComSimbolo } from './reais';

describe('reaisComSimbolo', () => {
  it('escreve os centavos em reais, com ponto nos milhares e vírgula nos centavos', () => {
    expect(
      [1, 5, 99, 100, 780, 960, 14400, 123456, 99999999].map(reaisComSimbolo),
    ).toEqual(['R$ 0,01', 'R$ 0,05', 'R$ 0,99', 'R$ 1,00', 'R$ 7,80', 'R$ 9,60', 'R$ 144,00', 'R$ 1.234,56', 'R$ 999.999,99']);
  });

  it('é a mesma conta do painel (formatarReais), só com o R$ na frente', () => {
    for (const centavos of [1, 9, 10, 99, 100, 101, 999, 1000, 12345, 100000, 987654, 4567890, 99999999]) {
      expect(reaisComSimbolo(centavos)).toBe(`R$ ${formatarReais(centavos)}`);
    }
  });
});
