// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { linhasVisiveis, produtosDaLinha } from '@/lib/conteudo/consultas';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { SecaoLinha } from './SecaoLinha';

describe('SecaoLinha', () => {
  it('mostra o número, o nome, o link "ver todos" e um cartão por produto', () => {
    const c = conteudoExemplo();
    const profissional = linhasVisiveis(c)[0];
    render(
      <SecaoLinha
        linhaVisivel={profissional}
        produtos={produtosDaLinha(c, 'profissional')}
        categorias={c.categorias}
        cores={c.cores}
      />,
    );
    expect(screen.getByRole('region', { name: '01 Linha Profissional' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '02 produtos — ver todos →' })).toHaveAttribute('href', '/linha/profissional');
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Bainhas para Facão')).toBeInTheDocument();
  });

  it('concorda "produto" no singular quando a linha tem 1 produto', () => {
    const c = conteudoExemplo();
    const pet = linhasVisiveis(c).find((l) => l.linha.id === 'pet')!;
    render(<SecaoLinha linhaVisivel={pet} produtos={produtosDaLinha(c, 'pet')} categorias={c.categorias} cores={c.cores} />);
    expect(screen.getByRole('link', { name: '01 produto — ver todos →' })).toHaveAttribute('href', '/linha/pet');
  });
});
