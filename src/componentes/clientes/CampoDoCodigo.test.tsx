// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CampoDoCodigo } from './CampoDoCodigo';

describe('CampoDoCodigo', () => {
  it('colar "482 - 913" fica com os 6 números: o campo não corta o que é colado antes de tirar o que não é número', () => {
    const aoMudar = vi.fn();
    render(<CampoDoCodigo valor="" aoMudar={aoMudar} />);
    const campo = screen.getByLabelText('Código de 6 números');
    // O navegador corta o que é colado em `maxlength` ANTES do onChange: com 7, "482 - 913" virava "4829".
    expect(campo).not.toHaveAttribute('maxlength');
    fireEvent.change(campo, { target: { value: '482 - 913' } });
    expect(aoMudar).toHaveBeenCalledWith('482913');
  });

  it('o que passa de 6 números é cortado', () => {
    const aoMudar = vi.fn();
    render(<CampoDoCodigo valor="" aoMudar={aoMudar} />);
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: '1234567' } });
    expect(aoMudar).toHaveBeenCalledWith('123456');
  });
});
