// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Abertura } from './Abertura';

describe('Abertura', () => {
  it('mostra os metadados, o título com a última palavra em destaque, o botão e os números', () => {
    render(
      <Abertura
        config={conteudoExemplo().config}
        totalLinhas={2}
        totalProdutos={16}
        hrefPedido="/linha/profissional"
        destaque={<div>destaque</div>}
      />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 16 produtos — 2 linhas')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feito para o trabalho.');
    expect(screen.getByText('trabalho.')).toHaveClass('text-caramelo');
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(screen.getByText('1988')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('destaque')).toBeInTheDocument();
  });

  it('concorda no singular com 1 produto e 1 linha', () => {
    render(
      <Abertura config={conteudoExemplo().config} totalLinhas={1} totalProdutos={1} hrefPedido="/linha/pet" destaque={null} />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 1 produto — 1 linha')).toBeInTheDocument();
    expect(screen.getByText('linha')).toBeInTheDocument();
    expect(screen.getByText('produto')).toBeInTheDocument();
  });
});
