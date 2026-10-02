import { describe, expect, it } from 'vitest';
import { lojistaVazio, UFS, validarLojista, type DadosLojista } from './lojista';

const completo: DadosLojista = {
  loja: 'Pet Shop Exemplo Ltda',
  cnpj: '',
  cidade: 'Chapecó',
  uf: 'SC',
  comprador: 'Maria',
  observacoes: '',
};

describe('validarLojista', () => {
  it('sem erros quando os obrigatórios estão preenchidos e CNPJ e observações ficam vazios', () => {
    expect(validarLojista(completo)).toEqual({});
  });

  it('aponta cada obrigatório vazio ou só com espaços', () => {
    expect(validarLojista({ ...lojistaVazio(), loja: '   ' })).toEqual({
      loja: 'Informe o nome da loja ou a razão social.',
      cidade: 'Informe a cidade.',
      uf: 'Escolha a UF.',
      comprador: 'Informe o nome de quem está comprando.',
    });
  });

  it('valida o CNPJ só quando preenchido', () => {
    expect(validarLojista({ ...completo, cnpj: '11.222.333/0001-81' })).toEqual({});
    expect(validarLojista({ ...completo, cnpj: '12.ABC.345/01DE-35' })).toEqual({});
    expect(validarLojista({ ...completo, cnpj: '11.222.333/0001-82' })).toEqual({
      cnpj: 'CNPJ inválido. Confira os números e as letras.',
    });
  });

  it('aceita só UF da lista e observações de até 500 caracteres', () => {
    expect(UFS).toHaveLength(27);
    expect(validarLojista({ ...completo, uf: 'XX' })).toEqual({ uf: 'Escolha a UF.' });
    expect(validarLojista({ ...completo, observacoes: 'a'.repeat(500) })).toEqual({});
    expect(validarLojista({ ...completo, observacoes: 'a'.repeat(501) })).toEqual({
      observacoes: 'Use no máximo 500 caracteres.',
    });
  });
});
