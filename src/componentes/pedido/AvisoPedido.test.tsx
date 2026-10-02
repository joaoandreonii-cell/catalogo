// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem, type ItemPedido } from '@/lib/pedido/pedido';
import { AvisoPedido } from './AvisoPedido';

const caminho = vi.hoisted(() => ({ atual: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => caminho.atual }));

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

const guia: ItemPedido = { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } };
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-02|azul': 2 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };

function comPedido(...itens: ItemPedido[]) {
  for (const item of itens) armazemPedido.atualizar((p) => salvarItem(p, item));
}

describe('AvisoPedido', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    caminho.atual = '/';
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('tira do pedido o que saiu do catálogo, grava e mostra o que saiu', async () => {
    comPedido(guia, coleira, cinto);
    render(<AvisoPedido />);
    expect(await screen.findByText('Atualizamos seu pedido')).toBeInTheDocument();
    expect(screen.getByText('Guia Antiga foi removido porque saiu do catálogo.')).toBeInTheDocument();
    expect(screen.getByText('Coleira Teste: 1 variação saiu do catálogo.')).toBeInTheDocument();
    expect(armazemPedido.obter().itens).toEqual([{ ...coleira, quantidades: { 'n-03|azul': 10 } }, cinto]);
    expect(JSON.parse(localStorage.getItem('ra-pedido-v1')!).itens).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Ver pedido' })).toHaveAttribute('href', '/pedido');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByText('Atualizamos seu pedido')).toBeNull();
  });

  it('pedido em dia: confere o catálogo e não mostra nada', async () => {
    comPedido(cinto);
    render(<AvisoPedido />);
    await vi.waitFor(() => expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(armazemPedido.obter().itens).toEqual([cinto]);
  });

  it('sem pedido, nem baixa o catálogo', () => {
    render(<AvisoPedido />);
    expect(buscarArquivo).not.toHaveBeenCalled();
  });

  it('se o catálogo não vier, deixa o pedido como está e não avisa nada', async () => {
    buscarArquivo.mockResolvedValue(falha());
    comPedido(guia);
    render(<AvisoPedido />);
    await vi.waitFor(() => expect(buscarArquivo).toHaveBeenCalled());
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(armazemPedido.obter().itens).toEqual([guia]);
  });

  it('se o catálogo não vier, tenta de novo na próxima página (o layout não remonta na navegação) e para depois de conferir', async () => {
    buscarArquivo.mockResolvedValueOnce(falha());
    comPedido(guia, cinto);
    const { rerender } = render(<AvisoPedido />);
    await vi.waitFor(() => expect(buscarArquivo).toHaveBeenCalledTimes(1));
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(armazemPedido.obter().itens).toEqual([guia, cinto]);
    caminho.atual = '/pedido';
    rerender(<AvisoPedido />);
    expect(await screen.findByText('Guia Antiga foi removido porque saiu do catálogo.')).toBeInTheDocument();
    expect(armazemPedido.obter().itens).toEqual([cinto]);
    caminho.atual = '/linha/pet';
    rerender(<AvisoPedido />);
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });
});
