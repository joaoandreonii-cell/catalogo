// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FichaTecnica } from './FichaTecnica';

describe('FichaTecnica', () => {
  it('mostra a ficha como tabela de rótulo e valor', () => {
    render(
      <FichaTecnica
        itens={[
          { rotulo: 'Couro', valor: 'Cromo' },
          { rotulo: 'Porta-pregos', valor: 'Suporta mais de 1 kg' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Ficha técnica' })).toBeInTheDocument();
    const linhas = within(screen.getByRole('table', { name: 'Ficha técnica' })).getAllByRole('row');
    expect(linhas).toHaveLength(2);
    expect(within(linhas[1]).getByRole('rowheader')).toHaveTextContent('Porta-pregos');
    expect(within(linhas[1]).getByRole('cell')).toHaveTextContent('Suporta mais de 1 kg');
  });

  it('não renderiza nada sem itens', () => {
    const { container } = render(<FichaTecnica itens={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
