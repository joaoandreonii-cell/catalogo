import type { Produto } from '../conteudo/esquemas';

/** Spec §11: até 14 valores no eixo principal (2 blocos de 7) e até 6 itens de ficha cabem em meia página. */
export const LIMITE_VALORES_MEIA_PAGINA = 14;
export const LIMITE_FICHA_MEIA_PAGINA = 6;

export function usaPaginaInteira(p: Produto): boolean {
  return (
    p.pdfPaginaInteira ||
    (p.grade.principal?.valores.length ?? 0) > LIMITE_VALORES_MEIA_PAGINA ||
    p.ficha.length > LIMITE_FICHA_MEIA_PAGINA
  );
}

export type PaginaDeProdutos<T> = { tipo: 'meia'; cima: T; baixo: T | null } | { tipo: 'inteira'; produto: T };

/**
 * Paginação dos produtos de uma linha (spec §11), já na ordem do catálogo:
 * - dois produtos em meia página por página, na metade de cima e na de baixo;
 * - o produto de página inteira começa sempre numa página nova (a metade de baixo anterior fica vazia);
 * - cada categoria começa numa página nova (Decisão 2 deste plano).
 */
export function paginarProdutos(produtos: readonly Produto[]): PaginaDeProdutos<Produto>[] {
  const paginas: PaginaDeProdutos<Produto>[] = [];
  let aberta: { tipo: 'meia'; cima: Produto; baixo: Produto | null } | null = null;
  for (const produto of produtos) {
    if (usaPaginaInteira(produto)) {
      paginas.push({ tipo: 'inteira', produto });
      aberta = null;
    } else if (aberta && aberta.cima.categoria === produto.categoria) {
      aberta.baixo = produto;
      aberta = null;
    } else {
      aberta = { tipo: 'meia', cima: produto, baixo: null };
      paginas.push(aberta);
    }
  }
  return paginas;
}
