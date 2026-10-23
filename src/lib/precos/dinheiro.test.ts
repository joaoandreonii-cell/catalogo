import { describe, expect, it } from 'vitest';
import { formatarReais, lerReais } from './dinheiro';

describe('lerReais', () => {
  it.each([
    ['7,80', 780],
    ['7,8', 780],
    ['7.80', 780],
    ['7', 700],
    ['R$ 7,80', 780],
    ['R$ 7,80', 780],
    ['  12,5 ', 1250],
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['1.234', 123400],
    ['0,01', 1],
    ['999.999,99', 99_999_999],
  ])('"%s" é %i centavos', (texto, centavos) => {
    expect(lerReais(texto)).toEqual({ tipo: 'valor', centavos });
  });

  it.each(['', '   ', 'R$ '])('"%s" é vazio (tira o preço)', (texto) => {
    expect(lerReais(texto)).toEqual({ tipo: 'vazio' });
  });

  it.each(['0', '0,00', '-5', '7,805', '7,80,1', '1.23.4', 'abc', '7 reais', '1.000.000,00'])('"%s" não é um preço', (texto) => {
    expect(lerReais(texto)).toEqual({ tipo: 'invalido' });
  });
});

describe('lerReais: espaço no meio do número não vira dígito', () => {
  it.each([
    ['duas células do Excel lado a lado (Lojista e Atacado)', '89\t79'],
    ['REF e preço na mesma linha', '1593\t7,80'],
    ['espaço digitado no meio', '7 80'],
  ])('recusa %s', (_caso, texto) => {
    expect(lerReais(texto)).toEqual({ tipo: 'invalido' });
  });

  it('continua aceitando o espaço sem quebra do Excel depois do R$ e os espaços das pontas', () => {
    expect(lerReais('R$ 7,80')).toEqual({ tipo: 'valor', centavos: 780 });
    expect(lerReais('  7,80  ')).toEqual({ tipo: 'valor', centavos: 780 });
  });
});

describe('formatarReais', () => {
  it.each([
    [1, '0,01'],
    [780, '7,80'],
    [8900, '89,00'],
    [123456, '1.234,56'],
    [99_999_999, '999.999,99'],
  ])('%i centavos é "%s"', (centavos, texto) => {
    expect(formatarReais(centavos)).toBe(texto);
  });
});
