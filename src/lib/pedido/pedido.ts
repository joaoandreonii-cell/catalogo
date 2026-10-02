import { QUANTIDADE_MAXIMA, totalDe, type Quantidades } from '../grade/quantidades';
import { CAMPOS_LOJISTA, LIMITE_OBSERVACOES, lojistaVazio, type DadosLojista } from './lojista';

export const VERSAO_PEDIDO = 1;

/** Um produto no pedido. `nome` é uma cópia, usada só no aviso de remoção (o produto pode ter saído do catálogo). */
export type ItemPedido = { produtoId: string; nome: string; quantidades: Quantidades };
export type Pedido = { versao: typeof VERSAO_PEDIDO; itens: ItemPedido[]; lojista: DadosLojista };

export function pedidoVazio(): Pedido {
  return { versao: VERSAO_PEDIDO, itens: [], lojista: lojistaVazio() };
}

type Objeto = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function lerQuantidades(valor: unknown): Record<string, number> {
  const quantidades: Record<string, number> = {};
  if (!ehObjeto(valor)) return quantidades;
  for (const [chave, n] of Object.entries(valor)) {
    if (chave && typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= QUANTIDADE_MAXIMA) quantidades[chave] = n;
  }
  return quantidades;
}

function lerItem(valor: unknown): ItemPedido | null {
  if (!ehObjeto(valor)) return null;
  const { produtoId, nome } = valor;
  if (typeof produtoId !== 'string' || !produtoId) return null;
  const quantidades = lerQuantidades(valor.quantidades);
  if (Object.keys(quantidades).length === 0) return null;
  return { produtoId, nome: typeof nome === 'string' && nome ? nome : produtoId, quantidades };
}

function lerLojista(valor: unknown): DadosLojista {
  const dados = lojistaVazio();
  if (!ehObjeto(valor)) return dados;
  for (const campo of CAMPOS_LOJISTA) {
    const texto = valor[campo];
    if (typeof texto === 'string') dados[campo] = texto;
  }
  dados.observacoes = dados.observacoes.slice(0, LIMITE_OBSERVACOES);
  return dados;
}

/**
 * Lê o pedido do localStorage (spec §8.7) sem confiar no conteúdo: JSON inválido ou de outra versão vira pedido
 * vazio; itens e quantidades inválidos são descartados; um produto repetido fica só com a primeira ocorrência.
 */
export function lerPedidoSalvo(texto: string | null): Pedido {
  if (!texto) return pedidoVazio();
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return pedidoVazio();
  }
  if (!ehObjeto(dados) || dados.versao !== VERSAO_PEDIDO) return pedidoVazio();
  const itens: ItemPedido[] = [];
  for (const bruto of Array.isArray(dados.itens) ? dados.itens : []) {
    const item = lerItem(bruto);
    if (item && !itens.some((i) => i.produtoId === item.produtoId)) itens.push(item);
  }
  return { versao: VERSAO_PEDIDO, itens, lojista: lerLojista(dados.lojista) };
}

export function itemDoPedido(pedido: Pedido, produtoId: string): ItemPedido | undefined {
  return pedido.itens.find((i) => i.produtoId === produtoId);
}

export function totalDoItem(item: ItemPedido): number {
  return totalDe(item.quantidades);
}

export function totalDoPedido(pedido: Pedido): number {
  return pedido.itens.reduce((total, item) => total + totalDoItem(item), 0);
}

export function removerItem(pedido: Pedido, produtoId: string): Pedido {
  if (!itemDoPedido(pedido, produtoId)) return pedido;
  return { ...pedido, itens: pedido.itens.filter((i) => i.produtoId !== produtoId) };
}

/** Grava a grade de um produto (spec §8.5): o item mantém o lugar; com total 0, sai do pedido. */
export function salvarItem(pedido: Pedido, item: ItemPedido): Pedido {
  const quantidades = lerQuantidades(item.quantidades);
  if (Object.keys(quantidades).length === 0) return removerItem(pedido, item.produtoId);
  const novo: ItemPedido = { produtoId: item.produtoId, nome: item.nome, quantidades };
  const itens = itemDoPedido(pedido, item.produtoId)
    ? pedido.itens.map((i) => (i.produtoId === item.produtoId ? novo : i))
    : [...pedido.itens, novo];
  return { ...pedido, itens };
}

/** "Limpar pedido" e "Sim, limpar pedido": tira os produtos e mantém os dados do lojista. */
export function limparItens(pedido: Pedido): Pedido {
  return pedido.itens.length === 0 ? pedido : { ...pedido, itens: [] };
}

export function definirLojista(pedido: Pedido, dados: Partial<DadosLojista>): Pedido {
  return { ...pedido, lojista: { ...pedido.lojista, ...dados } };
}
