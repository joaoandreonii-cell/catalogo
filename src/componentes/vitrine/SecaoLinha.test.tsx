// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { linhasVisiveis, produtosDaLinha } from '@/lib/conteudo/consultas';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { SecaoLinha } from './SecaoLinha';

describe('SecaoLinha', () => {
  it('quando a linha tem mais produtos do que os mostrados, só o último cartão ganha a seta "ver todos"', () => {
    const c = conteudoExemplo();
    const profissional = linhasVisiveis(c)[0];
    // A página inicial corta a lista: aqui a linha tem 2 produtos e só 1 aparece.
    render(<SecaoLinha linhaVisivel={profissional} produtos={produtosDaLinha(c, 'profissional').slice(0, 1)} categorias={c.categorias} cores={c.cores} />);
    const setas = screen.getAllByRole('link', { name: 'Ver todos os 2 produtos da Linha Profissional' });
    expect(setas).toHaveLength(1);
    expect(setas[0]).toHaveAttribute('href', '/linha/profissional');
    const cartoes = screen.getAllByRole('article');
    expect(within(cartoes[cartoes.length - 1]).getByRole('link', { name: /^Ver todos os/ })).toBe(setas[0]);
    // Acima do link esticado do cartão (o resto do cartão continua abrindo o produto).
    expect(setas[0]).toHaveClass('z-10');
  });

  it('sem produto escondido, não há seta', () => {
    const c = conteudoExemplo();
    const profissional = linhasVisiveis(c)[0];
    render(<SecaoLinha linhaVisivel={profissional} produtos={produtosDaLinha(c, 'profissional')} categorias={c.categorias} cores={c.cores} />);
    expect(screen.queryByRole('link', { name: /^Ver todos os/ })).toBeNull();
  });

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
