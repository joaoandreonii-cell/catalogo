// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ControleQuantidade } from './ControleQuantidade';

describe('ControleQuantidade', () => {
  it('tem rótulo acessível nos três controles e soma ou subtrai 1', () => {
    const aoMudar = vi.fn();
    render(<ControleQuantidade rotulo="Nº 05, Preto" valor={3} aoMudar={aoMudar} />);
    expect(screen.getByRole('textbox', { name: 'Nº 05, Preto' })).toHaveValue('3');
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 05, Preto' }));
    expect(aoMudar).toHaveBeenLastCalledWith(4);
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir Nº 05, Preto' }));
    expect(aoMudar).toHaveBeenLastCalledWith(2);
  });

  it('desabilita "−" em 0 e "+" em 9999', () => {
    const { rerender } = render(<ControleQuantidade rotulo="Quantidade" valor={0} aoMudar={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Diminuir Quantidade' })).toBeDisabled();
    rerender(<ControleQuantidade rotulo="Quantidade" valor={9999} aoMudar={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Aumentar Quantidade' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Diminuir Quantidade' })).toBeEnabled();
  });

  it('o campo lê só dígitos ("1.000" → 1000, "-5" → 5) e limita a 9999', () => {
    const aoMudar = vi.fn();
    render(<ControleQuantidade rotulo="Quantidade" valor={0} aoMudar={aoMudar} />);
    const campo = screen.getByRole('textbox', { name: 'Quantidade' });
    fireEvent.change(campo, { target: { value: '1.000' } });
    expect(aoMudar).toHaveBeenLastCalledWith(1000);
    fireEvent.change(campo, { target: { value: '-5' } });
    expect(aoMudar).toHaveBeenLastCalledWith(5);
    fireEvent.change(campo, { target: { value: '123456' } });
    expect(aoMudar).toHaveBeenLastCalledWith(9999);
  });

  it('ao focar, seleciona o valor inteiro: digitar substitui', () => {
    render(<ControleQuantidade rotulo="Quantidade" valor={12} aoMudar={vi.fn()} />);
    const campo = screen.getByRole<HTMLInputElement>('textbox', { name: 'Quantidade' });
    fireEvent.focus(campo);
    expect([campo.selectionStart, campo.selectionEnd]).toEqual([0, 2]);
  });
});
