import { describe, expect, it } from 'vitest';
import { trocarCores } from './cores-svg';

describe('trocarCores', () => {
  it('troca as cores ao mesmo tempo, sem encadear substituições', () => {
    const svg = '<path fill="#133163"/><path fill="#FEFEFE"/>';
    expect(trocarCores(svg, { '#133163': '#F4F1EA', '#FEFEFE': '#133163' })).toBe(
      '<path fill="#F4F1EA"/><path fill="#133163"/>',
    );
  });

  it('ignora diferença entre maiúsculas e minúsculas', () => {
    expect(trocarCores('<path fill="#fefefe"/>', { '#FEFEFE': '#133163' })).toBe('<path fill="#133163"/>');
  });

  it('devolve o SVG intacto com mapa vazio', () => {
    expect(trocarCores('<svg/>', {})).toBe('<svg/>');
  });
});
