import type { ProdutoIndice } from '../conteudo/indice';
import { plural } from '../texto/plural';
import type { ItemPedido, Pedido } from './pedido';

export type Remocao =
  | { tipo: 'produto'; produtoId: string; nome: string }
  | { tipo: 'grade'; produtoId: string; nome: string }
  | { tipo: 'celulas'; produtoId: string; nome: string; quantidade: number };

export type Reconciliacao = { pedido: Pedido; remocoes: Remocao[] };

/**
 * Compara o pedido salvo com o `/catalogo.json` (spec §8.7): tira produtos inexistentes ou inativos e células
 * inválidas, e atualiza o nome dos produtos. Sem mudança, devolve o mesmo objeto de pedido.
 */
export function reconciliar(pedido: Pedido, produtos: readonly ProdutoIndice[]): Reconciliacao {
  const porId = new Map(produtos.map((p) => [p.id, p]));
  const remocoes: Remocao[] = [];
  const itens: ItemPedido[] = [];
  let mudou = false;
  for (const item of pedido.itens) {
    const produto = porId.get(item.produtoId);
    if (!produto) {
      remocoes.push({ tipo: 'produto', produtoId: item.produtoId, nome: item.nome });
      mudou = true;
      continue;
    }
    const validas = new Set(produto.celulas);
    const chaves = Object.keys(item.quantidades);
    const mantidas = chaves.filter((chave) => validas.has(chave));
    if (mantidas.length === 0) {
      remocoes.push({ tipo: 'grade', produtoId: item.produtoId, nome: produto.nome });
      mudou = true;
      continue;
    }
    if (mantidas.length < chaves.length) {
      remocoes.push({ tipo: 'celulas', produtoId: item.produtoId, nome: produto.nome, quantidade: chaves.length - mantidas.length });
    }
    if (mantidas.length < chaves.length || item.nome !== produto.nome) {
      mudou = true;
      const quantidades = Object.fromEntries(mantidas.map((chave) => [chave, item.quantidades[chave]]));
      itens.push({ produtoId: item.produtoId, nome: produto.nome, quantidades });
    } else {
      itens.push(item);
    }
  }
  return { pedido: mudou ? { ...pedido, itens } : pedido, remocoes };
}

/** Uma linha da faixa "Atualizamos seu pedido". */
export function textoRemocao(remocao: Remocao): string {
  switch (remocao.tipo) {
    case 'produto':
      return `${remocao.nome} foi removido porque saiu do catálogo.`;
    case 'grade':
      return `${remocao.nome} foi removido porque a grade mudou. Monte a grade de novo.`;
    case 'celulas':
      return `${remocao.nome}: ${remocao.quantidade} ${plural(remocao.quantidade, 'variação saiu', 'variações saíram')} do catálogo.`;
  }
}
