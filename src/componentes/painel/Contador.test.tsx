// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Contador } from './Contador';

describe('Contador', () => {
  it('o número não é anunciado a cada tecla (não é uma região ao vivo); o campo o lê pela descrição', () => {
    render(<Contador id="contador-nome" atual={12} limite={86} />);
    const numero = screen.getByText('12/86');
    expect(numero).toHaveAttribute('id', 'contador-nome');
    expect(numero).not.toHaveAttribute('aria-live');
    expect(numero).not.toHaveAttribute('role');
  });

  it('passar do limite do PDF é anunciado uma vez, numa região à parte; voltar para dentro do limite a esvazia', () => {
    const { rerender } = render(<Contador id="c" atual={86} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
    rerender(<Contador id="c" atual={87} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent('Passou de 86 caracteres: o PDF pode estourar a página.');
    expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
    rerender(<Contador id="c" atual={80} limite={86} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
  });

  it('no limite "duro" (o campo já impede com maxLength) não há aviso nem região ao vivo', () => {
    render(<Contador id="c" atual={180} limite={180} tipo="duro" />);
    expect(screen.getByText('180/180')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
