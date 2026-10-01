import { describe, expect, it } from 'vitest';
import { normalizar } from './normalizar';

describe('normalizar', () => {
  it('tira acentos, passa para minúsculas e junta os espaços', () => {
    expect(normalizar('  Bainha para FACÃO  ')).toBe('bainha para facao');
    expect(normalizar('Lilás\tVerde-musgo')).toBe('lilas verde-musgo');
    expect(normalizar('Ç')).toBe('c');
  });
});
