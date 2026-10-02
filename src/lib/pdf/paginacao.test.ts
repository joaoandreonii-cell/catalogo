import { describe, expect, it } from 'vitest';
import { gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Produto } from '../conteudo/esquemas';
import { paginarProdutos, usaPaginaInteira, type PaginaDeProdutos } from './paginacao';

function comValores(n: number) {
  const grade = gradeTamanhoCor();
  grade.secundario = null;
  grade.indisponiveis = [];
  grade.principal!.valores = Array.from({ length: n }, (_, i) => ({ id: `t-${i + 1}`, rotulo: `T${i + 1}` }));
  return grade;
}

const ficha = (n: number) => Array.from({ length: n }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'x' }));

describe('usaPaginaInteira', () => {
  it('meia página até 14 valores no eixo principal e 6 itens de ficha', () => {
    expect(usaPaginaInteira(produtoExemplo())).toBe(false);
    expect(usaPaginaInteira(produtoExemplo({ grade: comValores(14), ficha: ficha(6) }))).toBe(false);
  });

  it('página inteira com a opção marcada, mais de 14 valores ou mais de 6 itens de ficha', () => {
    expect(usaPaginaInteira(produtoExemplo({ pdfPaginaInteira: true }))).toBe(true);
    expect(usaPaginaInteira(produtoExemplo({ grade: comValores(15) }))).toBe(true);
    expect(usaPaginaInteira(produtoExemplo({ ficha: ficha(7) }))).toBe(true);
  });
});

/** Resume a paginação em texto: "a+b" (meia página cheia), "c+_" (só a metade de cima) e "[d]" (página inteira). */
function resumo(paginas: PaginaDeProdutos<Produto>[]): string[] {
  return paginas.map((p) => (p.tipo === 'inteira' ? `[${p.produto.id}]` : `${p.cima.id}+${p.baixo?.id ?? '_'}`));
}

const meia = (id: string, categoria = 'coleiras') => produtoExemplo({ id, categoria });
const inteira = (id: string, categoria = 'coleiras') => produtoExemplo({ id, categoria, pdfPaginaInteira: true });

describe('paginarProdutos', () => {
  it('põe dois produtos por página, em cima e embaixo, na ordem', () => {
    expect(resumo(paginarProdutos([meia('a'), meia('b'), meia('c'), meia('d'), meia('e')]))).toEqual(['a+b', 'c+d', 'e+_']);
  });

  it('página inteira depois de uma metade de cima deixa a de baixo vazia e preserva a ordem', () => {
    expect(resumo(paginarProdutos([meia('a'), inteira('b'), meia('c'), meia('d')]))).toEqual(['a+_', '[b]', 'c+d']);
    expect(resumo(paginarProdutos([inteira('a'), inteira('b'), meia('c')]))).toEqual(['[a]', '[b]', 'c+_']);
  });

  it('cada categoria começa numa página nova', () => {
    const produtos = [meia('a', 'cintos'), meia('b', 'cintos'), meia('c', 'cintos'), meia('d', 'bainhas'), meia('e', 'bainhas')];
    expect(resumo(paginarProdutos(produtos))).toEqual(['a+b', 'c+_', 'd+e']);
  });

  it('sem produtos, sem páginas', () => {
    expect(paginarProdutos([])).toEqual([]);
  });
});
