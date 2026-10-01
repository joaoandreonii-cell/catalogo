import { describe, expect, it } from 'vitest';
import { slugify, slugUnico } from './slug';

describe('slugify', () => {
  it('remove acentos e símbolos e separa com hífen', () => {
    expect(slugify('Coleira Dupla de Polipropileno')).toBe('coleira-dupla-de-polipropileno');
    expect(slugify('Bainha p/ Facão — Esquerda')).toBe('bainha-p-facao-esquerda');
  });

  it('trata o "Nº" dos tamanhos', () => {
    expect(slugify('Nº 02')).toBe('n-02');
    expect(slugify('nº 14')).toBe('n-14');
  });

  it('mantém só o número quando o rótulo está em polegadas', () => {
    expect(slugify('10"')).toBe('10');
  });

  it('devolve texto vazio quando não sobra nenhum caractere válido', () => {
    expect(slugify('—')).toBe('');
  });
});

describe('slugUnico', () => {
  it('devolve a base quando ela está livre', () => {
    expect(slugUnico('n-02', ['n-03'])).toBe('n-02');
  });

  it('acrescenta sufixo numérico quando a base já existe', () => {
    expect(slugUnico('n-02', ['n-02'])).toBe('n-02-2');
    expect(slugUnico('n-02', ['n-02', 'n-02-2'])).toBe('n-02-3');
  });
});
