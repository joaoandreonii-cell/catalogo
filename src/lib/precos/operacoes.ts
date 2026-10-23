import type { Conteudo } from '../conteudo/esquemas';
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco, type PrecoDoItem, type Precos } from './esquema';
import { itensDePreco } from './itens';

export function precoDe(precos: Precos, produtoId: string, chave: string, categoria: CategoriaDePreco): number | undefined {
  return precos.precos[produtoId]?.[chave]?.[categoria];
}

/** Os preços com um valor trocado (`null` tira o preço). Item e produto que ficam sem nenhum preço saem do arquivo. */
export function comPreco(precos: Precos, produtoId: string, chave: string, categoria: CategoriaDePreco, centavos: number | null): Precos {
  const doProduto = { ...precos.precos[produtoId] };
  const doItem: PrecoDoItem = { ...doProduto[chave] };
  if (centavos === null) delete doItem[categoria];
  else doItem[categoria] = centavos;
  if (Object.keys(doItem).length > 0) doProduto[chave] = doItem;
  else delete doProduto[chave];
  const todos = { ...precos.precos };
  if (Object.keys(doProduto).length > 0) todos[produtoId] = doProduto;
  else delete todos[produtoId];
  return { precos: todos };
}

/**
 * Só os preços de itens que existem no catálogo, na ordem dele (o arquivo publicado fica sempre arrumado igual).
 * Excluir um produto ou um valor do eixo tira o preço dele na mesma publicação.
 */
export function podarPrecos(precos: Precos, c: Conteudo): Precos {
  const podados: Precos['precos'] = {};
  for (const item of itensDePreco(c)) {
    const atual = precos.precos[item.produtoId]?.[item.chave];
    if (!atual) continue;
    const doItem: PrecoDoItem = {};
    for (const categoria of CATEGORIAS_DE_PRECO) if (atual[categoria] !== undefined) doItem[categoria] = atual[categoria];
    if (Object.keys(doItem).length === 0) continue;
    podados[item.produtoId] = { ...podados[item.produtoId], [item.chave]: doItem };
  }
  return { precos: podados };
}

/** O item não tem preço em pelo menos uma das categorias. */
export function faltaPreco(precos: Precos, produtoId: string, chave: string): boolean {
  return CATEGORIAS_DE_PRECO.some((categoria) => precoDe(precos, produtoId, chave, categoria) === undefined);
}
