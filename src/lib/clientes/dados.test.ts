import { describe, expect, it } from 'vitest';
import {
  CAMPOS_DO_CLIENTE,
  clienteVazio,
  dadosParaMostrar,
  enderecoEmLinha,
  lerDadosDoCliente,
  nomeDeExibicao,
  normalizarDadosDoCliente,
  validarDadosDoCliente,
  type DadosDoCliente,
} from './dados';
import { CLIENTE_VALIDO } from './teste-clientes';

describe('dados do cliente', () => {
  it('os 12 campos, na ordem da tela; só nome fantasia e complemento são opcionais', () => {
    expect(CAMPOS_DO_CLIENTE.map((c) => c.campo)).toEqual(Object.keys(clienteVazio()));
    expect(CAMPOS_DO_CLIENTE.filter((c) => !c.obrigatorio).map((c) => c.campo)).toEqual(['nomeFantasia', 'complemento']);
  });

  it('um cadastro completo não tem erros; vazio, cada obrigatório diz o que falta', () => {
    expect(validarDadosDoCliente(CLIENTE_VALIDO)).toEqual({});
    expect(validarDadosDoCliente(clienteVazio())).toEqual({
      razaoSocial: 'Informe a razão social.',
      cnpj: 'Informe o CNPJ.',
      contato: 'Informe o nome do contato.',
      email: 'Informe o e-mail.',
      cep: 'Informe o CEP.',
      rua: 'Informe a rua.',
      numero: 'Informe o número (ou S/N).',
      bairro: 'Informe o bairro.',
      cidade: 'Informe a cidade.',
      uf: 'Escolha a UF.',
    });
  });

  it('confere CNPJ (inclusive o alfanumérico), e-mail, CEP e UF', () => {
    const com = (mudanca: Partial<DadosDoCliente>) => validarDadosDoCliente({ ...CLIENTE_VALIDO, ...mudanca });
    expect(com({ cnpj: '11.222.333/0001-82' })).toEqual({ cnpj: 'CNPJ inválido. Confira os números e as letras.' });
    expect(com({ cnpj: '12.ABC.345/01DE-35' })).toEqual({});
    for (const email of ['maria', 'maria@', 'maria@empresa', 'maria @empresa.com', 'maria@empresa.', '@empresa.com']) {
      expect([email, com({ email }).email]).toEqual([email, 'E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.']);
    }
    expect(com({ cep: '8966-500' })).toEqual({ cep: 'CEP inválido: são 8 números.' });
    expect(com({ cep: '89665000' })).toEqual({});
    expect(com({ uf: 'XX' })).toEqual({ uf: 'Escolha a UF.' });
    expect(com({ uf: 'sc' })).toEqual({});
  });

  it('recusa texto comprido demais e quebra de linha ou caractere de controle', () => {
    const com = (mudanca: Partial<DadosDoCliente>) => validarDadosDoCliente({ ...CLIENTE_VALIDO, ...mudanca });
    expect(com({ razaoSocial: 'x'.repeat(121) })).toEqual({ razaoSocial: 'Use no máximo 120 caracteres.' });
    expect(com({ razaoSocial: `  ${'x'.repeat(120)}  ` })).toEqual({});
    expect(com({ contato: 'Maria\nSouza' })).toEqual({ contato: 'Tire as quebras de linha e os caracteres especiais.' });
    expect(com({ complemento: 'Sala\u00002' })).toEqual({ complemento: 'Tire as quebras de linha e os caracteres especiais.' });
  });

  it('normaliza para guardar: aparado, e-mail em minúsculas, CNPJ e CEP sem pontuação, UF em maiúsculas', () => {
    expect(normalizarDadosDoCliente({ ...CLIENTE_VALIDO, razaoSocial: '  Boa Vista  ', uf: 'sc' })).toEqual({
      ...CLIENTE_VALIDO,
      razaoSocial: 'Boa Vista',
      email: 'compras@boavista.com.br',
      cnpj: '11222333000181',
      cep: '89665000',
      uf: 'SC',
    });
  });

  it('lê da API só um objeto com os 12 campos de texto', () => {
    expect(lerDadosDoCliente(CLIENTE_VALIDO)).toEqual(CLIENTE_VALIDO);
    expect(lerDadosDoCliente({ ...CLIENTE_VALIDO, extra: 'x' })).toBeNull();
    expect(lerDadosDoCliente({ ...CLIENTE_VALIDO, numero: 297 })).toBeNull();
    const { uf: _uf, ...semUf } = CLIENTE_VALIDO;
    expect(lerDadosDoCliente(semUf)).toBeNull();
    for (const valor of [null, 'texto', [], 1]) expect(lerDadosDoCliente(valor)).toBeNull();
  });

  it('mostra o nome de exibição, o endereço numa linha e o CNPJ e o CEP com pontuação', () => {
    const guardado = normalizarDadosDoCliente(CLIENTE_VALIDO);
    expect(nomeDeExibicao(guardado)).toBe('Boa Vista Agro');
    expect(nomeDeExibicao({ ...guardado, nomeFantasia: '' })).toBe('Agropecuária Boa Vista Ltda');
    expect(enderecoEmLinha(guardado)).toBe('Rua Fortunato Melotto, 297 - Centro - Capinzal/SC - CEP 89665-000');
    expect(enderecoEmLinha({ ...guardado, complemento: 'Sala 2' })).toBe('Rua Fortunato Melotto, 297 - Sala 2 - Centro - Capinzal/SC - CEP 89665-000');
    expect(dadosParaMostrar(guardado)).toMatchObject({ cnpj: '11.222.333/0001-81', cep: '89665-000' });
  });
});
