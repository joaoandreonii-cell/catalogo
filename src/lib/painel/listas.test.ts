import { describe, expect, it } from 'vitest';
import { comItem, semItem, trocar } from './listas';

describe('listas editáveis', () => {
  it('trocar sobe e desce um item sem alterar a lista original', () => {
    const original = ['a', 'b', 'c'];
    expect(trocar(original, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(trocar(original, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('nas pontas, e com posição fora da lista, devolve uma cópia igual', () => {
    const original = ['a', 'b'];
    for (const resultado of [trocar(original, 0, -1), trocar(original, 1, 1), trocar(original, 5, -1), trocar(original, -1, 1)]) {
      expect(resultado).toEqual(['a', 'b']);
      expect(resultado).not.toBe(original);
    }
  });

  it('semItem e comItem', () => {
    expect(semItem(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
    expect(semItem(['a'], 3)).toEqual(['a']);
    expect(comItem(['a', 'b', 'c'], 1, 'x')).toEqual(['a', 'x', 'c']);
  });
});
