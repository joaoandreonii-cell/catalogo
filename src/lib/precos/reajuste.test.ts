import { describe, expect, it } from 'vitest';
import { ITEM_UNICO, MAXIMO_EM_CENTAVOS, type Precos } from './esquema';
import { formatarPercentual, lerPercentual, reajustar, reajustarCentavos } from './reajuste';

describe('lerPercentual', () => {
  it.each([
    ['8', 8],
    ['7,5', 7.5],
    ['7.5', 7.5],
    ['-5', -5],
    ['−5', -5],
    ['+3%', 3],
    [' 10 % ', 10],
    ['0,25', 0.25],
  ])('"%s" é %d%%', (texto, percentual) => {
    expect(lerPercentual(texto)).toBe(percentual);
  });

  it.each(['', '0', '0,00', 'abc', '7,555', '-100', '-150', '1000,01', '5 e meio'])('"%s" não serve', (texto) => {
    expect(lerPercentual(texto)).toBeNull();
  });
});

describe('reajustarCentavos', () => {
  it.each([
    [780, 8, 842],
    [690, 8, 745],
    [820, 8, 886],
    [1850, 8, 1998],
    [1640, 8, 1771],
    [8900, 8, 9612],
    [125, 10, 138],
    [780, -5, 741],
    [780, 7.5, 839],
  ])('%i centavos com %d%% = %i (metade para cima, no centavo)', (centavos, percentual, esperado) => {
    expect(reajustarCentavos(centavos, percentual)).toBe(esperado);
  });

  it('nunca abaixo de R$ 0,01 nem acima do máximo', () => {
    expect(reajustarCentavos(1, -99.99)).toBe(1);
    expect(reajustarCentavos(MAXIMO_EM_CENTAVOS, 10)).toBe(MAXIMO_EM_CENTAVOS);
  });
});

describe('reajustar', () => {
  const precos: Precos = {
    precos: {
      'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840 } },
      'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } },
    },
  };

  it('muda todos os preços das categorias marcadas e conta só os que mudaram de valor', () => {
    const { precos: novos, mudados } = reajustar(precos, -10, ['lojista', 'atacado']);
    expect(novos).toEqual({
      precos: {
        'coleira-teste': { 'n-02': { lojista: 702, atacado: 621 }, 'n-03': { lojista: 756 } },
        'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } },
      },
    });
    expect(mudados).toBe(3);
  });

  it('a categoria desmarcada fica como está, e item sem preço continua sem preço', () => {
    const { precos: novos, mudados } = reajustar(precos, 8, ['atacado']);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 745 }, 'n-03': { lojista: 840 } });
    expect(mudados).toBe(1);
  });

  it('conta os preços que o reajuste levou ao teto de R$ 999.999,99, para a tela avisar', () => {
    const grande: Precos = { precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 95_000_000, atacado: 780 } } } };
    const { precos: novos, mudados, limitados } = reajustar(grande, 10, ['lojista', 'atacado']);
    expect(novos.precos['cinto-teste'][ITEM_UNICO]).toEqual({ lojista: MAXIMO_EM_CENTAVOS, atacado: 858 });
    expect(mudados).toBe(2);
    expect(limitados).toBe(1);
    expect(reajustar(precos, 8, ['lojista']).limitados).toBe(0);
  });

  it('não mexe nos preços originais', () => {
    reajustar(precos, 8, ['lojista', 'atacado']);
    expect(precos.precos['coleira-teste']['n-02']).toEqual({ lojista: 780, atacado: 690 });
  });
});

describe('formatarPercentual', () => {
  it.each([
    [8, '+8%'],
    [-5, '−5%'],
    [7.5, '+7,5%'],
    [-0.25, '−0,25%'],
  ])('%d é "%s"', (percentual, texto) => {
    expect(formatarPercentual(percentual)).toBe(texto);
  });
});
