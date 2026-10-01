// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Rodape } from './Rodape';

describe('Rodape', () => {
  it('explica como pedir e mostra os contatos da loja', () => {
    render(<Rodape config={conteudoExemplo().config} />);
    expect(screen.getByRole('heading', { name: 'Como fazer seu pedido' })).toBeInTheDocument();
    expect(screen.getByText('Envie o pedido pelo WhatsApp. A loja responde com preços e condições.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WhatsApp (49) 3555-2636' })).toHaveAttribute('href', 'https://wa.me/554935552636');
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/realacessorios.sc/');
    expect(screen.getByText('Fabricação própria em couro desde 1988.')).toBeInTheDocument();
  });
});
