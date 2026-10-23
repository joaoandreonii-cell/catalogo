import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO } from './esquema';
import { chavesDoProduto, itensDePreco } from './itens';

describe('chavesDoProduto', () => {
  it('um preço por valor do eixo principal de texto', () => {
    const coleira = conteudoExemplo().produtos.find((p) => p.id === 'coleira-teste')!;
    expect(chavesDoProduto(coleira)).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('sem eixo, um preço só para o produto', () => {
    expect(chavesDoProduto(produtoExemplo())).toEqual([ITEM_UNICO]);
  });

  it('com o eixo principal de cor, também um preço só: a cor nunca muda o preço', () => {
    const produto = produtoExemplo({
      grade: { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] }, secundario: null, indisponiveis: [] },
    });
    expect(chavesDoProduto(produto)).toEqual([ITEM_UNICO]);
  });
});

describe('itensDePreco', () => {
  it('na ordem do catálogo (linha, categoria, produto), com o rótulo, a medida e a REF de cada item', () => {
    expect(itensDePreco(conteudoExemplo())).toEqual([
      { produtoId: 'cinto-teste', produto: 'Cinto Teste', ativo: true, chave: ITEM_UNICO, rotulo: null, medida: null, ref: '1727' },
      { produtoId: 'bainha-teste', produto: 'Bainha Teste', ativo: true, chave: ITEM_UNICO, rotulo: null, medida: null, ref: '23' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594' },
      { produtoId: 'coleira-teste', produto: 'Coleira Teste', ativo: true, chave: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595' },
    ]);
  });

  it('o tamanho sem REF própria leva a REF geral do produto', () => {
    const c = conteudoExemplo();
    const coleira = c.produtos.find((p) => p.id === 'coleira-teste')!;
    coleira.ref = '1656';
    delete coleira.grade.principal!.valores[0].ref;
    expect(itensDePreco(c).find((i) => i.chave === 'n-02')?.ref).toBe('1656');
  });

  it('os produtos inativos vão para o fim da lista', () => {
    const c = conteudoExemplo();
    c.produtos.find((p) => p.id === 'cinto-teste')!.ativo = false;
    const ids = itensDePreco(c).map((i) => i.produtoId);
    expect(ids.at(-1)).toBe('cinto-teste');
    expect(ids[0]).toBe('bainha-teste');
  });
});
