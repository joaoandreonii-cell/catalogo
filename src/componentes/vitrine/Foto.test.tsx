// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Foto } from './Foto';

describe('Foto', () => {
  it('usa as variantes WebP com srcset e carrega sob demanda', () => {
    render(<Foto arquivo="coleira-1a2b3c4d.jpg" alt="Coleira" sizes="50vw" />);
    const img = screen.getByAltText('Coleira');
    expect(img).toHaveAttribute('src', '/img/coleira-1a2b3c4d-800.webp');
    expect(img).toHaveAttribute(
      'srcset',
      '/img/coleira-1a2b3c4d-400.webp 400w, /img/coleira-1a2b3c4d-800.webp 800w, /img/coleira-1a2b3c4d-1200.webp 1200w',
    );
    expect(img).toHaveAttribute('sizes', '50vw');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveClass('mix-blend-multiply');
    expect(img.parentElement).toHaveClass('aspect-[4/3]', 'bg-fundo-foto');
  });

  it('carrega na hora quando é prioridade e aceita proporção quadrada', () => {
    render(<Foto arquivo="cinto-1a2b3c4d.jpg" alt="Cinto" sizes="100vw" proporcao="1/1" prioridade />);
    const img = screen.getByAltText('Cinto');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img.parentElement).toHaveClass('aspect-square');
  });
});
