import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo } from '../conteudo/esquemas';
import { esquemaProduto } from '../conteudo/esquemas';
import { agruparProdutos, duplicarProduto, efeitoDaExclusao, idParaProduto, moverProduto, mudarDeCategoria, novoProduto, produtosDaCategoria } from './produtos';

/** Três coleiras na categoria "coleiras", com ordens 10, 20 e 30. */
function conteudoComColeiras(ordens = [10, 20, 30]): Conteudo {
  const c = conteudoExemplo();
  c.produtos = [
    c.produtos[0],
    c.produtos[1],
    ...ordens.map((ordem, i) => produtoExemplo({ id: `coleira-${i + 1}`, nome: `Coleira ${i + 1}`, ordem, ref: String(500 + i * 7) })),
  ];
  return c;
}

describe('idParaProduto e novoProduto', () => {
  it('o id sai do nome, sem acento nem símbolo, e ganha sufixo quando já existe', () => {
    const c = conteudoExemplo();
    expect(idParaProduto('Guia Reforçada nº 2!', c)).toBe('guia-reforcada-n-2');
    expect(idParaProduto('Coleira Teste', c)).toBe('coleira-teste-2');
    expect(idParaProduto('???', c)).toBe('produto');
  });

  it('um produto novo vem vazio, ativo, no fim da categoria (de 10 em 10) e só falta o que o editor pede', () => {
    const c = conteudoComColeiras();
    const p = novoProduto(c, { nome: '  Guia Nova ', linha: 'pet', categoria: 'coleiras' });
    expect(p).toMatchObject({ id: 'guia-nova', nome: 'Guia Nova', linha: 'pet', categoria: 'coleiras', ordem: 40, ativo: true, ref: null, resumo: '', descricao: '', ficha: [], fotos: [], pdfPaginaInteira: false, revisar: [] });
    expect(p.grade).toEqual({ principal: null, secundario: null, indisponiveis: [] });
    const erros = esquemaProduto.safeParse(p);
    expect(erros.success).toBe(false);
    expect(erros.error?.issues.map((i) => i.path.join('.')).sort()).toEqual(['descricao', 'fotos']);
  });

  it('numa categoria vazia, a primeira ordem é 10', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.filter((p) => p.categoria !== 'coleiras');
    expect(novoProduto(c, { nome: 'A', linha: 'pet', categoria: 'coleiras' }).ordem).toBe(10);
  });
});

describe('duplicarProduto', () => {
  it('copia o produto com "(cópia)", id novo, no fim da categoria e inativo, mantendo as fotos', () => {
    const c = conteudoComColeiras();
    const original = c.produtos[2];
    const copia = duplicarProduto(c, original);
    expect(copia).toMatchObject({ id: 'coleira-1-copia', nome: 'Coleira 1 (cópia)', ordem: 40, ativo: false, categoria: 'coleiras' });
    expect(copia.fotos).toEqual(original.fotos);
    expect(copia.ficha).toEqual(original.ficha);
    expect(copia.fotos).not.toBe(original.fotos);
    expect(original.ativo).toBe(true);
  });

  it('duplicar a cópia de novo dá outro id', () => {
    const c = conteudoComColeiras();
    const copia = duplicarProduto(c, c.produtos[2]);
    c.produtos.push(copia);
    expect(duplicarProduto(c, c.produtos[2]).id).toBe('coleira-1-copia-2');
  });
});

describe('moverProduto', () => {
  it('troca a ordem com o vizinho: só dois produtos mudam', () => {
    const c = conteudoComColeiras();
    const mudados = moverProduto(c, 'coleira-2', -1);
    expect(mudados.map((p) => [p.id, p.ordem])).toEqual([
      ['coleira-2', 10],
      ['coleira-1', 20],
    ]);
    expect(moverProduto(c, 'coleira-2', 1).map((p) => [p.id, p.ordem])).toEqual([
      ['coleira-2', 30],
      ['coleira-3', 20],
    ]);
  });

  it('no começo não sobe e no fim não desce', () => {
    const c = conteudoComColeiras();
    expect(moverProduto(c, 'coleira-1', -1)).toEqual([]);
    expect(moverProduto(c, 'coleira-3', 1)).toEqual([]);
    expect(moverProduto(c, 'não-existe', 1)).toEqual([]);
  });

  it('com ordens repetidas, renumera a categoria de 10 em 10 e só devolve o que mudou', () => {
    const c = conteudoComColeiras([10, 10, 10]);
    const fila = produtosDaCategoria(c, 'coleiras').map((p) => p.id);
    expect(fila).toEqual(['coleira-1', 'coleira-2', 'coleira-3']);
    const mudados = moverProduto(c, 'coleira-3', -1);
    const aplicado = { ...c, produtos: c.produtos.map((p) => mudados.find((m) => m.id === p.id) ?? p) };
    expect(produtosDaCategoria(aplicado, 'coleiras').map((p) => p.id)).toEqual(['coleira-1', 'coleira-3', 'coleira-2']);
    expect(new Set(produtosDaCategoria(aplicado, 'coleiras').map((p) => p.ordem)).size).toBe(3);
  });

  it('só mexe na própria categoria', () => {
    const c = conteudoComColeiras();
    expect(moverProduto(c, 'cinto-teste', 1)).toEqual([]);
  });
});

describe('mudarDeCategoria', () => {
  const coleira = (c: Conteudo) => c.produtos.find((p) => p.id === 'coleira-teste')!;

  it('vai para o fim da categoria nova: a ordem de antes era da outra categoria e o deixaria empatado ou no meio', () => {
    const c = conteudoExemplo();
    expect(mudarDeCategoria(c, coleira(c), 'profissional', 'bainhas')).toEqual({ ...coleira(c), linha: 'profissional', categoria: 'bainhas', ordem: 20 });
  });

  it('numa categoria sem produtos, começa em 10', () => {
    const c = conteudoExemplo();
    c.categorias.push({ id: 'guias', linha: 'pet', nome: 'Guias', ordem: 2 });
    expect(mudarDeCategoria(c, coleira(c), 'pet', 'guias')).toMatchObject({ categoria: 'guias', ordem: 10 });
  });

  it('escolher a mesma categoria não muda nada, nem a ordem', () => {
    const c = conteudoExemplo();
    expect(mudarDeCategoria(c, coleira(c), 'pet', 'coleiras')).toBe(coleira(c));
  });
});

describe('agruparProdutos', () => {
  const c = conteudoComColeiras();
  c.produtos[0].revisar = [];
  c.produtos[3] = { ...c.produtos[3], ativo: false };

  it('sem filtro: todas as categorias, na ordem das linhas, com os inativos também', () => {
    const grupos = agruparProdutos(c, { busca: '', linha: '', categoria: '' });
    expect(grupos.map((g) => `${g.linha.id}/${g.categoria.id}: ${g.produtos.map((p) => p.id).join(',')}`)).toEqual([
      'profissional/cintos-carpinteiro: cinto-teste',
      'profissional/bainhas: bainha-teste',
      'pet/coleiras: coleira-1,coleira-2,coleira-3',
    ]);
  });

  it('filtra por linha e por categoria', () => {
    expect(agruparProdutos(c, { busca: '', linha: 'pet', categoria: '' }).map((g) => g.categoria.id)).toEqual(['coleiras']);
    expect(agruparProdutos(c, { busca: '', linha: 'profissional', categoria: 'bainhas' }).map((g) => g.categoria.id)).toEqual(['bainhas']);
    expect(agruparProdutos(c, { busca: '', linha: 'pet', categoria: 'bainhas' })).toEqual([]);
  });

  it('a busca ignora acento e maiúscula e olha nome, REF e ficha, e esconde os grupos sem resultado', () => {
    expect(agruparProdutos(c, { busca: 'COLEIRA 2', linha: '', categoria: '' }).map((g) => g.produtos.map((p) => p.id))).toEqual([['coleira-2']]);
    expect(agruparProdutos(c, { busca: '1727', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id))).toEqual(['cinto-teste']);
    expect(agruparProdutos(c, { busca: 'natural', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id)).length).toBeGreaterThan(0);
    expect(agruparProdutos(c, { busca: 'nada disso', linha: '', categoria: '' })).toEqual([]);
  });

  it('a busca acha a REF de uma variação', () => {
    const comGrade = conteudoExemplo();
    expect(agruparProdutos(comGrade, { busca: '1594', linha: '', categoria: '' }).flatMap((g) => g.produtos.map((p) => p.id))).toEqual(['coleira-teste']);
  });
});

describe('efeitoDaExclusao', () => {
  it('as fotos que só o produto usa saem; as que outro produto ou uma linha usa ficam', () => {
    const c = conteudoExemplo();
    c.produtos[1].fotos.push({ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Compartilhada', pontos: [] });
    c.linhas[0].fotoAbertura = 'bainha-teste-22222222.jpg';
    expect(efeitoDaExclusao(c, 'coleira-teste')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: ['coleira-teste-0a1b2c3d.jpg'] });
    expect(efeitoDaExclusao(c, 'bainha-teste')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: ['bainha-teste-22222222.jpg', 'coleira-teste-0a1b2c3d.jpg'] });
  });

  it('um produto comum perde todas as fotos dele', () => {
    const c = conteudoExemplo();
    expect(efeitoDaExclusao(c, 'bainha-teste')).toEqual({ bloqueio: null, fotosQueSaem: ['bainha-teste-22222222.jpg'], fotosQueFicam: [] });
  });

  it('o destaque da página inicial não pode ser excluído', () => {
    expect(efeitoDaExclusao(conteudoExemplo(), 'cinto-teste').bloqueio).toBe('destaque');
  });

  it('um id que não existe não causa nada', () => {
    expect(efeitoDaExclusao(conteudoExemplo(), 'x')).toEqual({ bloqueio: null, fotosQueSaem: [], fotosQueFicam: [] });
  });
});
