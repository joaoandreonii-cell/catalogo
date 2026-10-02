// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { usePedido, usePedidoPersistente } from './usePedido';

function Contador() {
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  return (
    <p>
      {pedido.itens.length} no pedido · {persistente ? 'salvo' : 'só nesta página'}
    </p>
  );
}

describe('usePedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
  });

  it('mostra o pedido salvo e acompanha as mudanças', () => {
    render(<Contador />);
    expect(screen.getByText('0 no pedido · salvo')).toBeInTheDocument();
    act(() => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    });
    expect(screen.getByText('1 no pedido · salvo')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('ra-pedido-v1')!).itens).toHaveLength(1);
  });
});
