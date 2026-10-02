import { describe, expect, it } from 'vitest';
import { cnpjValido, formatarCnpj, normalizarCnpj } from './cnpj';

describe('normalizarCnpj', () => {
  it('tira pontuação e espaços e passa letras para maiúsculas', () => {
    expect(normalizarCnpj(' 11.222.333/0001-81 ')).toBe('11222333000181');
    expect(normalizarCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });
});

describe('cnpjValido', () => {
  it('aceita CNPJ numérico com ou sem pontuação', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11444777000161')).toBe(true);
  });

  it('aceita CNPJ alfanumérico (julho de 2026), também em minúsculas', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12abc34501de35')).toBe(true);
    expect(cnpjValido('A1.B2C.3D4/E5F6-68')).toBe(true);
  });

  it('recusa dígito verificador errado', () => {
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
    expect(cnpjValido('12.ABC.345/01DE-36')).toBe(false);
  });

  it('recusa tamanho errado, letra nos dígitos verificadores e caracteres todos iguais', () => {
    expect(cnpjValido('')).toBe(false);
    expect(cnpjValido('11.222.333/0001-8')).toBe(false);
    expect(cnpjValido('11.222.333/0001-811')).toBe(false);
    expect(cnpjValido('12.ABC.345/01DE-3A')).toBe(false);
    expect(cnpjValido('00.000.000/0000-00')).toBe(false);
    expect(cnpjValido('CNPJ 11.222.333/0001-81')).toBe(false);
  });
});

describe('formatarCnpj', () => {
  it('formata no padrão XX.XXX.XXX/XXXX-XX', () => {
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatarCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
  });

  it('devolve o texto aparado quando não tem 14 caracteres', () => {
    expect(formatarCnpj(' 123 ')).toBe('123');
  });
});
