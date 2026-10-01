import { describe, expect, it } from 'vitest';
import { contagem, plural } from './plural';

describe('plural', () => {
  it('usa o singular só para 1', () => {
    expect(plural(1, 'produto', 'produtos')).toBe('produto');
    expect(plural(0, 'produto', 'produtos')).toBe('produtos');
    expect(plural(2, 'linha', 'linhas')).toBe('linhas');
  });
});

describe('contagem', () => {
  it('mostra o número com dois dígitos e a palavra concordando', () => {
    expect(contagem(1, 'produto', 'produtos')).toBe('01 produto');
    expect(contagem(10, 'produto', 'produtos')).toBe('10 produtos');
    expect(contagem(120, 'produto', 'produtos')).toBe('120 produtos');
  });
});
