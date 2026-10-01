// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { SecaoGrade } from './SecaoGrade';

const { cores, produtos } = conteudoExemplo();

describe('SecaoGrade', () => {
  it('é a âncora #grade e mostra as variações e o WhatsApp da loja', () => {
    const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
    render(<SecaoGrade produto={coleira} cores={cores} whatsapp="554935552636" />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByText('Tamanho')).toBeInTheDocument();
    expect(within(secao).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
    expect(within(secao).getByRole('list', { name: 'Cores: Preto, Azul' })).toBeInTheDocument();
    expect(within(secao).getByText('Preto · Azul')).toBeInTheDocument();
    expect(within(secao).getByRole('link', { name: 'Falar no WhatsApp →' })).toHaveAttribute('href', 'https://wa.me/554935552636');
  });

  it('produto sem grade continua com a âncora e diz que não há variações', () => {
    const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
    render(<SecaoGrade produto={cinto} cores={cores} whatsapp="554935552636" />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByText('Sem variações de tamanho ou cor.')).toBeInTheDocument();
  });
});
