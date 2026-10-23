import { describe, expect, it } from 'vitest';
import { lerColagem } from './colagem';

describe('lerColagem', () => {
  it('uma coluna do Excel (com a quebra de linha que ele põe no fim) vira um valor por linha', () => {
    expect(lerColagem('7,80\r\n8,40\r\nR$ 9,10\r\n')).toEqual({ tipo: 'varias', valores: [780, 840, 910] });
  });

  it('linha vazia no meio limpa o campo correspondente', () => {
    expect(lerColagem('7,80\n\n9,10')).toEqual({ tipo: 'varias', valores: [780, null, 910] });
  });

  it('uma linha só cola como sempre', () => {
    expect(lerColagem('7,80')).toEqual({ tipo: 'uma' });
    expect(lerColagem('7,80\n')).toEqual({ tipo: 'uma' });
  });

  it('a primeira linha que não é preço recusa a colagem toda', () => {
    expect(lerColagem('7,80\nNº 03\n9,10')).toEqual({ tipo: 'invalida', linha: 2 });
  });

  it('uma linha só com mais de uma coluna também recusa a colagem (o campo não pode juntar as duas células num preço)', () => {
    expect(lerColagem('89\t79')).toEqual({ tipo: 'invalida', linha: 1 });
    expect(lerColagem('89\t79\n')).toEqual({ tipo: 'invalida', linha: 1 });
  });

  it('mais de uma coluna (Excel separa com tabulação) recusa a colagem', () => {
    expect(lerColagem('7,80\t6,90\n8,40\t7,30')).toEqual({ tipo: 'invalida', linha: 1 });
  });
});
