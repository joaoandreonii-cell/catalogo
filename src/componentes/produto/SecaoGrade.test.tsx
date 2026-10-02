// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { armazemPedido } from '@/lib/pedido/armazem';
import { SecaoGrade } from './SecaoGrade';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

const { cores, produtos } = conteudoExemplo();
const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;

describe('SecaoGrade', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    definirLarguraDaJanela(1024);
  });
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('é a âncora #grade com a grade de pedido, sem o link provisório do WhatsApp', () => {
    render(<SecaoGrade produto={coleira} cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByRole('table', { name: 'Planilha: Tamanho × Cor' })).toBeInTheDocument();
    expect(within(secao).getByRole('button', { name: 'Adicionar ao pedido' })).toBeDisabled();
    expect(within(secao).queryByRole('link', { name: /WhatsApp/ })).toBeNull();
  });

  it('produto sem grade continua com a âncora e mostra o controle "Quantidade"', () => {
    render(<SecaoGrade produto={cinto} cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByRole('textbox', { name: 'Quantidade' })).toHaveValue('0');
  });

  it('?ref= destaca a linha da grade', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=1594');
    render(<SecaoGrade produto={coleira} cores={cores} />);
    expect(linhaDe('Nº 03')).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
  });

  it('?ref= desconhecida ou com caracteres estranhos não destaca nada', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=%22%5D%3Cb%3E');
    render(<SecaoGrade produto={coleira} cores={cores} />);
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0);
  });
});
