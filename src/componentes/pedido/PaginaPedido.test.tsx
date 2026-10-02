// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { PaginaPedido } from './PaginaPedido';

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

function comPedido() {
  armazemPedido.atualizar((p) =>
    salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-04|azul': 6, 'n-03|azul': 10 } }),
  );
  armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
}

const pagina = <PaginaPedido whatsapp="554935552636" nomeLoja="Real Acessórios" hrefMontar="/linha/profissional" />;

describe('PaginaPedido', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lista os produtos na ordem de inclusão, com as células, o subtotal e o total', async () => {
    comPedido();
    render(pagina);
    expect(screen.getByText('Carregando o pedido…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Coleira Teste', 'Cinto Teste']);
    expect(screen.getByText('Nº 03 (Ref. 1594): Azul 10')).toBeInTheDocument();
    expect(screen.getByText('Nº 04 (Ref. 1595): Azul 6')).toBeInTheDocument();
    expect(screen.getByText('Quantidade: 6 un.')).toBeInTheDocument();
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
    expect(screen.getByText('2 produtos · 22 un.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar grade de Coleira Teste' })).toHaveAttribute('href', '/p/coleira-teste#grade');
  });

  it('pedido vazio convida a montar o pedido e nem baixa o catálogo', () => {
    render(pagina);
    expect(screen.getByText('Seu pedido está vazio.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(buscarArquivo).not.toHaveBeenCalled();
  });

  it('catálogo fora do ar: avisa e "Tentar de novo" funciona', async () => {
    buscarArquivo.mockResolvedValueOnce(falha());
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
  });

  it('"Remover" pede confirmação e tira só aquele produto', async () => {
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Remover Coleira Teste do pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Remover Coleira Teste?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover' }));
    expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['cinto-teste']);
    expect(screen.getByText('1 produto · 6 un.')).toBeInTheDocument();
  });
});
