import { describe, expect, it } from 'vitest';
import { tamanhoArquivo } from './tamanho';

describe('tamanhoArquivo', () => {
  it('abaixo de 1 MB, em KB inteiros (nunca "0 KB")', () => {
    expect(tamanhoArquivo(200)).toBe('1 KB');
    expect(tamanhoArquivo(512 * 1024)).toBe('512 KB');
    expect(tamanhoArquivo(1024 * 1024 - 1)).toBe('1024 KB');
  });

  it('a partir de 1 MB, com uma casa decimal e vírgula', () => {
    expect(tamanhoArquivo(1024 * 1024)).toBe('1,0 MB');
    expect(tamanhoArquivo(4.24 * 1024 * 1024)).toBe('4,2 MB');
    expect(tamanhoArquivo(8 * 1024 * 1024)).toBe('8,0 MB');
  });
});
