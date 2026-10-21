// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo, LOGOS } from './Logo';

describe('Logo', () => {
  it('usa o oval na compacta e o logo com o subtítulo na completa, com o tamanho de cada um', () => {
    const { container, rerender } = render(<Logo variante="compacta" className="h-12" />);
    const img = () => container.querySelector('img');
    expect(img()).toHaveAttribute('src', '/marca/logo.svg');
    expect(img()).toHaveClass('h-12');
    expect(img()).toHaveAttribute('width', '153');
    expect(img()).toHaveAttribute('height', '59');
    rerender(<Logo variante="completa" />);
    expect(img()).toHaveAttribute('src', '/marca/logo-completo.svg');
    expect(img()).toHaveAttribute('width', '155');
    expect(img()).toHaveAttribute('height', '70');
  });

  it('é decorativo: sem nome de marca escrito no código (o link em volta dá o nome)', () => {
    const { container } = render(<Logo variante="compacta" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it.each(Object.entries(LOGOS))('o tamanho da variante %s é o do arquivo gerado (npm run logos)', (_, { src, largura, altura }) => {
    const svg = fs.readFileSync(path.resolve('public', src.slice(1)), 'utf8');
    const [, , w, h] = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)!.slice(1).map(Number);
    expect(largura).toBe(Math.round(w));
    expect(altura).toBe(Math.round(h));
  });
});
