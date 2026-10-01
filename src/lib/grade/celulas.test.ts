import { describe, expect, it } from 'vitest';
import { gradeTamanhoCor } from '../conteudo/exemplo';
import { CHAVE_SEM_EIXOS, chaveCelula, chavesValidas } from './celulas';

describe('chaveCelula', () => {
  it('segue o formato da spec §6.3', () => {
    expect(chaveCelula(null, null)).toBe('_');
    expect(chaveCelula('n-05', null)).toBe('n-05');
    expect(chaveCelula('n-05', 'preto')).toBe('n-05|preto');
  });
});

describe('chavesValidas', () => {
  it('sem eixos, a única célula é "_"', () => {
    expect(chavesValidas({ principal: null, secundario: null, indisponiveis: [] })).toEqual([CHAVE_SEM_EIXOS]);
  });

  it('com um eixo, uma célula por valor, na ordem do eixo', () => {
    expect(chavesValidas({ ...gradeTamanhoCor(), secundario: null, indisponiveis: [] })).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('com dois eixos, todas as combinações em ordem de leitura, menos as indisponíveis', () => {
    expect(chavesValidas(gradeTamanhoCor())).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });
});
