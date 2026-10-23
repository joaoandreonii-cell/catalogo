import type { Conteudo, Produto } from '../conteudo/esquemas';
import { ITEM_UNICO } from './esquema';

/** Uma linha da tela "Preços": um tamanho ou variante de um produto (ou o produto inteiro, no item único). */
export type ItemDePreco = {
  produtoId: string;
  produto: string;
  ativo: boolean;
  /** O id do valor do eixo principal, ou `ITEM_UNICO`. */
  chave: string;
  /** "Nº 02", "Couro"; `null` no item único. */
  rotulo: string | null;
  medida: string | null;
  /** A REF do valor ou, se ele não tiver, a geral do produto. */
  ref: string | null;
};

/** Um preço por valor do eixo principal de texto; um só (`ITEM_UNICO`) sem eixo ou com eixo principal de cor. */
export function chavesDoProduto(produto: Produto): string[] {
  const principal = produto.grade.principal;
  if (!principal || principal.tipo === 'cor') return [ITEM_UNICO];
  return principal.valores.map((v) => v.id);
}

/** Todos os itens com preço possível, na ordem do catálogo (linha, categoria, produto), com os produtos inativos no fim. */
export function itensDePreco(c: Conteudo): ItemDePreco[] {
  const ordemDaLinha = new Map(c.linhas.map((l) => [l.id, l.ordem]));
  const ordemDaCategoria = new Map(c.categorias.map((cat) => [cat.id, cat.ordem]));
  const produtos = [...c.produtos].sort(
    (a, b) =>
      Number(b.ativo) - Number(a.ativo) ||
      (ordemDaLinha.get(a.linha) ?? 0) - (ordemDaLinha.get(b.linha) ?? 0) ||
      (ordemDaCategoria.get(a.categoria) ?? 0) - (ordemDaCategoria.get(b.categoria) ?? 0) ||
      a.ordem - b.ordem ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  );
  return produtos.flatMap((p): ItemDePreco[] => {
    const base = { produtoId: p.id, produto: p.nome, ativo: p.ativo };
    const principal = p.grade.principal;
    if (!principal || principal.tipo === 'cor') return [{ ...base, chave: ITEM_UNICO, rotulo: null, medida: null, ref: p.ref }];
    return principal.valores.map((v) => ({ ...base, chave: v.id, rotulo: v.rotulo ?? v.id, medida: v.medida ?? null, ref: v.ref ?? p.ref }));
  });
}
