// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { armazemPedido } from '@/lib/pedido/armazem';
import { removerItem, salvarItem } from '@/lib/pedido/pedido';
import { BotaoPedido } from './BotaoPedido';
import { SeloNoPedido } from './SeloNoPedido';

const caminho = vi.hoisted(() => ({ atual: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => caminho.atual }));

const coleira = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 30, 'n-04|preto': 5 } };
const cinto = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };

describe('BotaoPedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    caminho.atual = '/';
  });

  it('leva ao pedido e diz quantos produtos ele tem', () => {
    render(<BotaoPedido />);
    const botao = screen.getByRole('link', { name: 'Pedido, vazio' });
    expect(botao).toHaveAttribute('href', '/pedido');
    act(() => armazemPedido.atualizar((p) => salvarItem(p, coleira)));
    expect(screen.getByRole('link', { name: 'Pedido, 1 produto' })).toHaveTextContent('1');
    act(() => armazemPedido.atualizar((p) => salvarItem(p, cinto)));
    expect(screen.getByRole('link', { name: 'Pedido, 2 produtos' })).toBeInTheDocument();
  });

  it('marca a página atual em /pedido', () => {
    caminho.atual = '/pedido';
    render(<BotaoPedido />);
    expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('SeloNoPedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
  });

  it('mostra "No pedido · N un." só enquanto o produto está no pedido', () => {
    armazemPedido.atualizar((p) => salvarItem(p, coleira));
    const { container } = render(<SeloNoPedido produtoId="coleira-teste" />);
    expect(screen.getByText('No pedido · 35 un.')).toBeInTheDocument();
    act(() => armazemPedido.atualizar((p) => removerItem(p, 'coleira-teste')));
    expect(container).toBeEmptyDOMElement();
  });
});
