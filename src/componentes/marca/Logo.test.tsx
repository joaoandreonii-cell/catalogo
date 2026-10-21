// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('usa o arquivo azul ou o claro conforme a variante', () => {
    const { container, rerender } = render(<Logo variante="azul" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/marca/logo.svg');
    rerender(<Logo variante="clara" className="h-12" />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/marca/logo-clara.svg');
    expect(img).toHaveClass('h-12');
    expect(img).toHaveAttribute('width', '130');
    expect(img).toHaveAttribute('height', '120');
  });

  it('é decorativo: sem nome de marca escrito no código (o link em volta dá o nome)', () => {
    const { container } = render(<Logo variante="clara" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});
