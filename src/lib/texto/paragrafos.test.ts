import { describe, expect, it } from 'vitest';
import { paragrafos } from './paragrafos';

describe('paragrafos', () => {
  it('separa por linha em branco e mantém as quebras simples dentro do parágrafo', () => {
    expect(paragrafos('Primeiro.\n\nLista:\nitem 1;\nitem 2\n\n\n  Último.  ')).toEqual([
      'Primeiro.',
      'Lista:\nitem 1;\nitem 2',
      'Último.',
    ]);
  });

  it('texto vazio não gera parágrafo', () => {
    expect(paragrafos('  \n\n ')).toEqual([]);
  });
});
