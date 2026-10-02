// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { useMidia } from './useMidia';

function Layout() {
  return <p>{useMidia('(min-width: 900px)') ? 'planilha' : 'sanfona'}</p>;
}

describe('useMidia', () => {
  afterEach(() => definirLarguraDaJanela(1024));

  it('acompanha a largura da janela', () => {
    definirLarguraDaJanela(1024);
    render(<Layout />);
    expect(screen.getByText('planilha')).toBeInTheDocument();
    act(() => definirLarguraDaJanela(899));
    expect(screen.getByText('sanfona')).toBeInTheDocument();
    act(() => definirLarguraDaJanela(900));
    expect(screen.getByText('planilha')).toBeInTheDocument();
  });
});
