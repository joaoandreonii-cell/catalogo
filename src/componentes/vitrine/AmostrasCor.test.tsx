// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AmostrasCor } from './AmostrasCor';

describe('AmostrasCor', () => {
  it('mostra uma amostra por cor, com nome acessível', () => {
    render(
      <AmostrasCor
        cores={[
          { id: 'preto', nome: 'Preto', hex: '#1B1B1B' },
          { id: 'azul', nome: 'Azul', hex: '#1447C4' },
        ]}
      />,
    );
    const lista = screen.getByRole('list', { name: 'Cores: Preto, Azul' });
    const itens = screen.getAllByRole('listitem');
    expect(lista).toBeInTheDocument();
    expect(itens).toHaveLength(2);
    expect(itens[1]).toHaveAttribute('title', 'Azul');
    expect(itens[1]).toHaveStyle({ backgroundColor: '#1447C4' });
  });

  it('com sortidas, a lista de cores termina com "ou sortidas"', () => {
    render(<AmostrasCor cores={[{ id: 'preto', nome: 'Preto', hex: '#1B1B1B' }, { id: 'azul', nome: 'Azul', hex: '#1447C4' }]} sortidas />);
    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul ou sortidas' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('ou sortidas')).toBeInTheDocument();
  });

  it('é HTML válido: o invólucro é um <span> (cabe num texto corrido), então a lista não usa <ul> nem <li>', () => {
    const { container } = render(<AmostrasCor cores={[{ id: 'preto', nome: 'Preto', hex: '#1B1B1B' }, { id: 'azul', nome: 'Azul', hex: '#1447C4' }]} sortidas />);
    expect(container.querySelector('span ul, span li')).toBeNull();
    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul ou sortidas' })).toBeInTheDocument();
  });
});
