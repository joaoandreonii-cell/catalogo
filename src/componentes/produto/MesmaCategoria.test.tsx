// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { MesmaCategoria } from './MesmaCategoria';

const { cores, produtos } = conteudoExemplo();

describe('MesmaCategoria', () => {
  it('mostra os cartões com o nome em h3, abaixo do título da seção', () => {
    render(<MesmaCategoria produtos={produtos.slice(0, 2)} categoriaNome="Cintos para Carpinteiro" cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Mesma categoria' });
    expect(within(secao).getByRole('heading', { level: 2, name: 'Mesma categoria' })).toBeInTheDocument();
    expect(within(secao).getAllByRole('article')).toHaveLength(2);
    expect(within(secao).getByRole('heading', { level: 3, name: 'Cinto Teste' })).toBeInTheDocument();
  });

  it('some quando não há outros produtos na categoria', () => {
    const { container } = render(<MesmaCategoria produtos={[]} categoriaNome="Bainhas" cores={cores} />);
    expect(container).toBeEmptyDOMElement();
  });
});
