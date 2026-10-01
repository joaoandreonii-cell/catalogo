// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('usa o arquivo azul ou o claro conforme a variante', () => {
    const { rerender } = render(<Logo variante="azul" />);
    expect(screen.getByAltText('Real Acessórios')).toHaveAttribute('src', '/marca/logo.svg');
    rerender(<Logo variante="clara" className="h-12" />);
    const img = screen.getByAltText('Real Acessórios');
    expect(img).toHaveAttribute('src', '/marca/logo-clara.svg');
    expect(img).toHaveClass('h-12');
    expect(img).toHaveAttribute('width', '130');
    expect(img).toHaveAttribute('height', '120');
  });
});
