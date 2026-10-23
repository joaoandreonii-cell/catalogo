import { normalizar } from '../busca/normalizar';
import type { Conteudo } from '../conteudo/esquemas';
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco, type PrecoDoItem, type Precos } from './esquema';
import { itensDePreco, type ItemDePreco } from './itens';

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

/** A lista que a tela mostra: a busca acha pelo nome do produto (sem acento, sem maiúscula) ou pela REF; o filtro deixa só os itens sem algum preço. */
export function filtrarItens(itens: readonly ItemDePreco[], busca: string, soSemPreco: boolean, precos: Precos): ItemDePreco[] {
  const termo = normalizar(busca);
  return itens.filter((item) => {
    if (soSemPreco && !faltaPreco(precos, item.produtoId, item.chave)) return false;
    return termo === '' || normalizar(item.produto).includes(termo) || normalizar(item.ref ?? '').includes(termo);
  });
}

/**
 * Colar uma coluna (spec da fase 8, §6.4): o campo do item `inicio` e os de baixo, na ordem da lista que está na tela, recebem
 * os valores na mesma categoria (`null` limpa). O que passa do fim da lista sobra e não é colado.
 */
export function colarNaColuna(
  precos: Precos,
  itens: readonly ItemDePreco[],
  inicio: number,
  categoria: CategoriaDePreco,
  valores: readonly (number | null)[],
): { precos: Precos; colados: number; sobraram: number } {
  const colados = Math.min(valores.length, Math.max(itens.length - inicio, 0));
  let novos = precos;
  for (let i = 0; i < colados; i += 1) {
    const item = itens[inicio + i];
    novos = comPreco(novos, item.produtoId, item.chave, categoria, valores[i]);
  }
  return { precos: novos, colados, sobraram: valores.length - colados };
}
