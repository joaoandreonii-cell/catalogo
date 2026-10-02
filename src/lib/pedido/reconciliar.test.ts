import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { reconciliar, textoRemocao } from './reconciliar';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
const lojista = { loja: 'Pet Shop', cnpj: '', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria', observacoes: '' };
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens, lojista });

const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10 } };

describe('reconciliar', () => {
  it('pedido em dia volta o mesmo objeto, sem remoções', () => {
    const pedido = comItens(cinto, coleira);
    const resultado = reconciliar(pedido, produtos);
    expect(resultado.pedido).toBe(pedido);
    expect(resultado.remocoes).toEqual([]);
  });

  it('tira o produto que saiu do catálogo (inexistente ou inativo), com o nome guardado', () => {
    const conteudo = conteudoExemplo();
    conteudo.produtos[0] = { ...conteudo.produtos[0], ativo: false };
    const semCinto = gerarCatalogo(conteudo, '2026-10-01T12:00:00.000Z').produtos;
    const guia: ItemPedido = { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } };
    const { pedido, remocoes } = reconciliar(comItens(guia, cinto, coleira), semCinto);
    expect(pedido.itens).toEqual([coleira]);
    expect(pedido.lojista).toEqual(lojista);
    expect(remocoes).toEqual([
      { tipo: 'produto', produtoId: 'guia-antiga', nome: 'Guia Antiga' },
      { tipo: 'produto', produtoId: 'cinto-teste', nome: 'Cinto Teste' },
    ]);
  });

  it('tira só as células inválidas (combinação indisponível ou valor removido) e conta quantas saíram', () => {
    const item: ItemPedido = { ...coleira, quantidades: { 'n-02|azul': 2, 'n-03|azul': 10, 'n-09|preto': 1 } };
    const { pedido, remocoes } = reconciliar(comItens(cinto, item), produtos);
    expect(pedido.itens).toEqual([cinto, { ...coleira, quantidades: { 'n-03|azul': 10 } }]);
    expect(remocoes).toEqual([{ tipo: 'celulas', produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidade: 2 }]);
  });

  it('tira o produto cuja grade mudou de forma (nenhuma célula vale mais)', () => {
    const item: ItemPedido = { ...cinto, quantidades: { 'n-02': 3 } };
    const { pedido, remocoes } = reconciliar(comItens(item, coleira), produtos);
    expect(pedido.itens).toEqual([coleira]);
    expect(remocoes).toEqual([{ tipo: 'grade', produtoId: 'cinto-teste', nome: 'Cinto Teste' }]);
  });

  it('atualiza o nome de um produto renomeado, sem aviso', () => {
    const { pedido, remocoes } = reconciliar(comItens({ ...cinto, nome: 'Nome Antigo' }), produtos);
    expect(pedido.itens).toEqual([cinto]);
    expect(remocoes).toEqual([]);
  });
});

describe('textoRemocao', () => {
  it('explica cada remoção em português, com singular e plural', () => {
    expect(textoRemocao({ tipo: 'produto', produtoId: 'x', nome: 'Guia Antiga' })).toBe(
      'Guia Antiga foi removido porque saiu do catálogo.',
    );
    expect(textoRemocao({ tipo: 'grade', produtoId: 'x', nome: 'Cinto Teste' })).toBe(
      'Cinto Teste foi removido porque a grade mudou. Monte a grade de novo.',
    );
    expect(textoRemocao({ tipo: 'celulas', produtoId: 'x', nome: 'Coleira Teste', quantidade: 1 })).toBe(
      'Coleira Teste: 1 variação saiu do catálogo.',
    );
    expect(textoRemocao({ tipo: 'celulas', produtoId: 'x', nome: 'Coleira Teste', quantidade: 2 })).toBe(
      'Coleira Teste: 2 variações saíram do catálogo.',
    );
  });
});
