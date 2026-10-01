// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LegendaPontos, letraPonto } from './anatomia';

const pontos = [
  { x: 10, y: 20, texto: 'Fivela de metal' },
  { x: 10, y: 20, texto: 'Mesmo lugar, outro detalhe' },
];

describe('letraPonto', () => {
  it('converte índice em letra', () => {
    expect([0, 1, 2].map(letraPonto)).toEqual(['A', 'B', 'C']);
  });
});

describe('LegendaPontos', () => {
  it('lista os pontos com a letra, sem chave repetida quando dois têm as mesmas coordenadas', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<LegendaPontos pontos={pontos} />);
    const itens = screen.getAllByRole('listitem');
    expect(itens.map((li) => li.textContent)).toEqual(['AFivela de metal', 'BMesmo lugar, outro detalhe']);
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });

  it('marca o item ativo', () => {
    render(<LegendaPontos pontos={pontos} ativo={1} />);
    const itens = screen.getAllByRole('listitem');
    expect(itens[1]).toHaveAttribute('aria-current', 'true');
    expect(itens[0]).not.toHaveAttribute('aria-current');
  });
});
