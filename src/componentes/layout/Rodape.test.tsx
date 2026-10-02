// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Rodape } from './Rodape';

const PDFS = [
  { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1_782_579, atualizadoEm: '2026-10-02T11:00:00.000Z' },
  { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', bytes: 430_000, atualizadoEm: '2026-10-02T11:00:00.000Z' },
];

describe('Rodape', () => {
  it('explica como pedir e mostra os contatos da loja', () => {
    render(<Rodape config={conteudoExemplo().config} pdfs={[]} />);
    expect(screen.getByRole('heading', { name: 'Como fazer seu pedido' })).toBeInTheDocument();
    expect(screen.getByText('Envie o pedido pelo WhatsApp. A loja responde com preços e condições.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WhatsApp (49) 3555-2636' })).toHaveAttribute('href', 'https://wa.me/554935552636');
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/realacessorios.sc/');
    expect(screen.getByText('Fabricação própria em couro desde 1988.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Catálogo em PDF' })).toBeNull();
  });

  it('tem os links dos PDFs com o tamanho', () => {
    render(<Rodape config={conteudoExemplo().config} pdfs={PDFS} />);
    expect(screen.getByRole('heading', { name: 'Catálogo em PDF' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catálogo completo 1,7 MB' })).toHaveAttribute('href', '/pdf/catalogo-completo.pdf');
    expect(screen.getByRole('link', { name: 'Linha Pet 420 KB' })).toHaveAttribute('href', '/pdf/linha-pet.pdf');
  });
});
