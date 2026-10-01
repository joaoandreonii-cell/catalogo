// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Trilha } from './Trilha';

describe('Trilha', () => {
  it('liga a linha e a categoria e marca o produto como página atual', () => {
    render(<Trilha linha={{ id: 'pet', nome: 'Linha Pet' }} categoria={{ id: 'coleiras', nome: 'Coleiras' }} nome="Coleira Teste" />);
    const nav = screen.getByRole('navigation', { name: 'Trilha' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
    expect(within(nav).getByRole('link', { name: 'Linha Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(within(nav).getByRole('link', { name: 'Coleiras' })).toHaveAttribute('href', '/linha/pet?categoria=coleiras');
    expect(within(nav).getByText('Coleira Teste')).toHaveAttribute('aria-current', 'page');
  });
});
