import type { Quantidades } from '../grade/quantidades';
import type { ItemPedido } from './pedido';
import type { ItemValorizado, LinhaValorizada, Total } from './valores';

/**
 * A cópia de um pedido enviado (spec da fase 8, §8): o que o histórico guarda e mostra, tudo como estava no dia do envio. É
 * calculada no servidor e nunca traz a categoria do cliente. A versão deixa o formato mudar um dia sem quebrar o que já está
 * guardado.
 */
export const VERSAO_DA_COPIA = 1;

export type CopiaDoItem = {
  produtoId: string;
  nome: string;
  ref: string | null;
  semEixos: boolean;
  /** As quantidades por chave de célula, como o pedido em montagem as guarda: é com elas que "Repetir" monta o pedido. */
  quantidades: Quantidades;
  /** Cada linha com o preço unitário e o valor do dia (`null` é "sob consulta"). */
  linhas: LinhaValorizada[];
  unidades: number;
  subtotal: Total;
};

export type CopiaDoPedido = { versao: typeof VERSAO_DA_COPIA; itens: CopiaDoItem[]; unidades: number; total: Total; observacoes: string };

/**
 * Monta a cópia: `itens` são os do pedido como a pessoa os montou (de onde vêm as quantidades por célula) e `valorizados` e `total`
 * saem de `valorizarPedido`, que já conferiu os itens contra o catálogo. Só as células que valem no catálogo entram.
 */
export function copiarPedido(entrada: { itens: readonly ItemPedido[]; valorizados: readonly ItemValorizado[]; total: Total; observacoes: string }): CopiaDoPedido {
  const itens = entrada.valorizados.map(({ resumo, linhas, total }): CopiaDoItem => {
    const { produto } = resumo;
    const montado = entrada.itens.find((item) => item.produtoId === produto.id);
    const quantidades = Object.fromEntries(produto.celulas.flatMap((chave) => ((montado?.quantidades[chave] ?? 0) > 0 ? [[chave, montado!.quantidades[chave]]] : [])));
    return { produtoId: produto.id, nome: produto.nome, ref: produto.ref, semEixos: resumo.semEixos, quantidades, linhas, unidades: resumo.total, subtotal: total };
  });
  return { versao: VERSAO_DA_COPIA, itens, unidades: itens.reduce((soma, item) => soma + item.unidades, 0), total: entrada.total, observacoes: entrada.observacoes };
}

/** Os itens da cópia como o pedido em montagem os guarda, para "Repetir". */
export function itensDaCopia(copia: CopiaDoPedido): ItemPedido[] {
  return copia.itens.map((item) => ({ produtoId: item.produtoId, nome: item.nome, quantidades: item.quantidades }));
}
