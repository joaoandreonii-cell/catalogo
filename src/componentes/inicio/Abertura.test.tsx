// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Abertura } from './Abertura';

const PDFS = [{ arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1_782_579, atualizadoEm: '2026-10-02T11:00:00.000Z' }];

describe('Abertura', () => {
  it('mostra os metadados, o título com a última palavra em destaque, o botão e os números', () => {
    render(
      <Abertura
        config={conteudoExemplo().config}
        totalLinhas={2}
        totalProdutos={16}
        hrefPedido="/linha/profissional"
        destaque={<div>destaque</div>}
        pdfs={[]}
      />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 16 produtos — 2 linhas')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feito para o trabalho.');
    // Letra azul numa faixa amarela, como as letras no oval do logo (o amarelo nunca é letra sobre fundo claro).
    expect(screen.getByText('trabalho.')).toHaveClass('marca-texto');
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(screen.getByText('1988')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('destaque')).toBeInTheDocument();
  });

  it('concorda no singular com 1 produto e 1 linha', () => {
    render(
      <Abertura config={conteudoExemplo().config} totalLinhas={1} totalProdutos={1} hrefPedido="/linha/pet" destaque={null} pdfs={[]} />,
    );
    expect(screen.getByText('Catálogo atacado — Ed. 2026 — 1 produto — 1 linha')).toBeInTheDocument();
    expect(screen.getByText('linha')).toBeInTheDocument();
    expect(screen.getByText('produto')).toBeInTheDocument();
  });

  it('tem o menu "PDF ↓" ao lado de "Montar pedido →" quando o build gerou os PDFs', () => {
    const { container } = render(
      <Abertura config={conteudoExemplo().config} totalLinhas={2} totalProdutos={16} hrefPedido="/linha/profissional" destaque={null} pdfs={PDFS} />,
    );
    const botoes = screen.getByRole('link', { name: 'Montar pedido →' }).parentElement;
    expect(botoes).toHaveClass('relative');
    expect(botoes?.querySelector('summary')).toHaveTextContent('Catálogos em PDF ↓');
    expect(container.querySelector('a[href="/pdf/catalogo-completo.pdf"]')).toBeInTheDocument();
  });
});
