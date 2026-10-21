// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lojistaVazio } from '@/lib/pedido/lojista';
import { FormularioLojista } from './FormularioLojista';

const formulario = () => render(<FormularioLojista dados={lojistaVazio()} erros={{}} aoMudar={vi.fn()} />);

describe('FormularioLojista', () => {
  it('chama o comprador de "Contato", sem mudar o nome do campo guardado', () => {
    formulario();
    expect(screen.getByRole('textbox', { name: 'Contato' })).toHaveAttribute('name', 'comprador');
    expect(screen.queryByText('Comprador')).toBeNull();
  });

  it('mostra um exemplo dentro de cada caixa, e o rótulo continua dando o nome do campo', () => {
    formulario();
    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toHaveAttribute('placeholder', 'Ex.: Agropecuária Boa Vista');
    expect(screen.getByRole('textbox', { name: /^CNPJ/ })).toHaveAttribute('placeholder', 'Ex.: 12.345.678/0001-90');
    expect(screen.getByRole('textbox', { name: 'Cidade' })).toHaveAttribute('placeholder', 'Ex.: Chapecó');
    expect(screen.getByRole('textbox', { name: 'Contato' })).toHaveAttribute('placeholder', 'Ex.: Maria Souza');
    expect(screen.getByRole('textbox', { name: /^Observações/ })).toHaveAttribute(
      'placeholder',
      'Ex.: prazo de entrega, transportadora, forma de pagamento',
    );
    expect(screen.getByRole('combobox', { name: 'UF' })).not.toHaveAttribute('placeholder');
  });
});
