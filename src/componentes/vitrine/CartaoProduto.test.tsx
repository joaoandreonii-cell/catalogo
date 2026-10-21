// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Grade } from '@/lib/conteudo/esquemas';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { CartaoProduto } from './CartaoProduto';

const { cores, produtos } = conteudoExemplo();
const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;

describe('CartaoProduto', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
  });

  it('mostra o selo "No pedido" com as unidades quando o produto já está no pedido', () => {
    armazemPedido.atualizar((p) =>
      salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 30, 'n-04|preto': 5 } }),
    );
    render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
    expect(screen.getByText('No pedido · 35 un.')).toBeInTheDocument();
  });

  it('fora do pedido, não há selo', () => {
    render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
    expect(screen.queryByText(/No pedido/)).toBeNull();
  });

  it('produto com grade mostra a faixa de refs, o resumo da grade e "+ Montar grade"', () => {
    render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
    expect(screen.getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
    expect(screen.getByText('Coleiras')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
    expect(screen.getByText('Tamanho')).toBeInTheDocument();
    expect(screen.getByText('Nº 02 · Nº 03 · Nº 04')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cores: Preto, Azul ou sortidas' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute('href', '/p/coleira-teste#grade');
  });

  it('produto sem grade mostra só os 2 primeiros itens da ficha e "+ Adicionar"', () => {
    render(<CartaoProduto produto={cinto} categoriaNome="Cintos para Carpinteiro" cores={cores} />);
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
    expect(screen.getByText('Material')).toBeInTheDocument();
    expect(screen.getByText('Destorcedor')).toBeInTheDocument();
    expect(screen.queryByText('Natural')).toBeNull();
    expect(screen.getByRole('link', { name: '+ Adicionar' })).toHaveAttribute('href', '/p/cinto-teste#grade');
  });

  it('mantém as aspas de polegada no resumo da grade da bainha', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
      secundario: null,
      indisponiveis: [],
    };
    render(<CartaoProduto produto={produtoExemplo({ grade, ref: '23' })} categoriaNome="Bainhas" cores={cores} />);
    expect(screen.getByText('Tamanho do facão')).toBeInTheDocument();
    expect(screen.getByText('10" · 20"')).toBeInTheDocument();
  });

  it('produto sem ficha e sem grade não renderiza lista vazia e ainda tem o botão', () => {
    const { container } = render(
      <CartaoProduto produto={produtoExemplo({ ficha: [], ref: null })} categoriaNome="Coleiras" cores={cores} />,
    );
    expect(container.querySelector('dl')).toBeNull();
    expect(screen.getByRole('link', { name: '+ Adicionar' })).toBeInTheDocument();
  });

  it('o nome do produto é um link para a página do produto, sem a âncora da grade', () => {
    render(<CartaoProduto produto={cinto} categoriaNome="Cintos para Carpinteiro" cores={cores} />);
    const link = screen.getByRole('link', { name: 'Cinto Teste' });
    expect(link).toHaveAttribute('href', '/p/cinto-teste');
    expect(screen.getByRole('heading', { level: 3, name: 'Cinto Teste' })).toContainElement(link);
  });

  it('usa h2 no nome quando a página não tem título de seção entre o h1 e os cartões', () => {
    render(<CartaoProduto produto={cinto} categoriaNome="Cintos para Carpinteiro" cores={cores} nivelTitulo={2} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Cinto Teste' })).toBeInTheDocument();
  });
});
