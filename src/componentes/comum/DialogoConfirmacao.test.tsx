// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DialogoConfirmacao } from './DialogoConfirmacao';

function renderizar(aberto: boolean, aoConfirmar = vi.fn(), aoFechar = vi.fn()) {
  return render(
    <DialogoConfirmacao aberto={aberto} titulo="Limpar a grade?" confirmar="Limpar" aoConfirmar={aoConfirmar} aoFechar={aoFechar}>
      <p>As quantidades voltam a zero.</p>
    </DialogoConfirmacao>,
  );
}

describe('DialogoConfirmacao', () => {
  it('aberto, mostra o título e o texto, com o foco em "Cancelar"', () => {
    renderizar(true);
    const dialogo = screen.getByRole('dialog', { name: 'Limpar a grade?' });
    expect(dialogo).toHaveAttribute('open');
    expect(screen.getByText('As quantidades voltam a zero.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('"Cancelar" chama aoFechar e o botão de confirmação chama aoConfirmar', () => {
    const aoConfirmar = vi.fn();
    const aoFechar = vi.fn();
    renderizar(true, aoConfirmar, aoFechar);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(aoFechar).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it('fecha quando aberto volta a false', () => {
    const { rerender } = renderizar(true);
    const dialogo = document.querySelector('dialog')!;
    rerender(
      <DialogoConfirmacao aberto={false} titulo="Limpar a grade?" confirmar="Limpar" aoConfirmar={vi.fn()} aoFechar={vi.fn()} />,
    );
    expect(dialogo).not.toHaveAttribute('open');
  });
});
