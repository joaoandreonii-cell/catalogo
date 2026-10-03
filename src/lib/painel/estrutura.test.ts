import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Categoria, Conteudo, Linha } from '../conteudo/esquemas';
import {
  categoriasDaLinha,
  excluirCategoria,
  linhasEmOrdem,
  mudarLinhaDaCategoria,
  moverCategoria,
  moverLinha,
  novaCategoria,
  opcoesDeFotoDeAbertura,
  produtosNaCategoria,
} from './estrutura';

const linha = (id: string, ordem: number): Linha => ({ id, nome: id.toUpperCase(), ordem, abertura: '', fotoAbertura: null, emBreve: false });
const categoria = (id: string, linhaId: string, ordem: number, nome = id): Categoria => ({ id, linha: linhaId, nome, ordem });
const ordens = (itens: { id: string; ordem: number }[]) => Object.fromEntries(itens.map((i) => [i.id, i.ordem]));

describe('ordem de linhas e categorias', () => {
  it('as linhas e as categorias da linha saem pela ordem, depois pelo nome', () => {
    const c: Conteudo = { ...conteudoExemplo(), linhas: [linha('b', 2), linha('a', 1), linha('c', 2)], categorias: [categoria('z', 'a', 1, 'Zebra'), categoria('y', 'a', 1, 'Abelha'), categoria('x', 'b', 1), categoria('w', 'a', 0)] };
    expect(linhasEmOrdem(c).map((l) => l.id)).toEqual(['a', 'b', 'c']);
    expect(categoriasDaLinha(c, 'a').map((x) => x.id)).toEqual(['w', 'y', 'z']);
    expect(categoriasDaLinha(c, 'sem-linha')).toEqual([]);
  });

  it('subir e descer uma linha troca a ordem com a vizinha e não mexe nas outras', () => {
    const linhas = [linha('a', 1), linha('b', 2), linha('c', 3)];
    expect(ordens(moverLinha(linhas, 'b', -1))).toEqual({ a: 2, b: 1, c: 3 });
    expect(ordens(moverLinha(linhas, 'b', 1))).toEqual({ a: 1, b: 3, c: 2 });
    expect(moverLinha(linhas, 'a', -1)).toEqual(linhas);
    expect(moverLinha(linhas, 'c', 1)).toEqual(linhas);
    expect(moverLinha(linhas, 'nao-existe', 1)).toEqual(linhas);
    expect(linhas.map((l) => l.id)).toEqual(['a', 'b', 'c']);
    expect(moverLinha(linhas, 'b', -1).map((l) => l.id)).toEqual(['a', 'b', 'c']);
  });

  it('com a mesma ordem nas duas, renumera a lista de 1 em 1', () => {
    const linhas = [linha('a', 5), linha('b', 5), linha('c', 5)];
    expect(ordens(moverLinha(linhas, 'c', -1))).toEqual({ a: 1, b: 3, c: 2 });
  });

  it('as categorias só trocam de lugar dentro da própria linha', () => {
    const categorias = [categoria('a1', 'a', 1), categoria('b1', 'b', 1), categoria('a2', 'a', 2), categoria('b2', 'b', 2)];
    expect(ordens(moverCategoria(categorias, 'a2', -1))).toEqual({ a1: 2, b1: 1, a2: 1, b2: 2 });
    expect(moverCategoria(categorias, 'a1', -1)).toEqual(categorias);
    expect(moverCategoria(categorias, 'b2', 1)).toEqual(categorias);
    expect(moverCategoria(categorias, 'nao-existe', 1)).toEqual(categorias);
  });
});

describe('novaCategoria', () => {
  const c = conteudoExemplo();

  it('o id nasce do nome, a ordem é a última da linha mais um e o nome perde os espaços das pontas', () => {
    expect(novaCategoria(c, { nome: '  Guias Reforçadas ', linha: 'pet' })).toEqual({ id: 'guias-reforcadas', linha: 'pet', nome: 'Guias Reforçadas', ordem: 2 });
    expect(novaCategoria(c, { nome: 'Capas', linha: 'pecuaria' })).toEqual({ id: 'capas', linha: 'pecuaria', nome: 'Capas', ordem: 1 });
  });

  it('um id que já existe, em qualquer linha, ganha sufixo', () => {
    expect(novaCategoria(c, { nome: 'Coleiras', linha: 'profissional' }).id).toBe('coleiras-2');
    expect(novaCategoria({ ...c, categorias: [...c.categorias, categoria('coleiras-2', 'pet', 3)] }, { nome: 'Coleiras', linha: 'pet' }).id).toBe('coleiras-3');
  });

  it('um nome só de símbolos ainda vira um id válido', () => {
    expect(novaCategoria(c, { nome: '???', linha: 'pet' }).id).toBe('categoria');
  });
});

describe('quem tem produto não sai nem muda de linha', () => {
  const base = conteudoExemplo();
  const comVazia: Conteudo = { ...base, categorias: [...base.categorias, categoria('vazia', 'pet', 2, 'Vazia')], produtos: [...base.produtos, produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false })] };

  it('conta os produtos da categoria, inativos também', () => {
    expect(produtosNaCategoria(comVazia, 'coleiras')).toBe(2);
    expect(produtosNaCategoria(comVazia, 'vazia')).toBe(0);
    expect(produtosNaCategoria(comVazia, 'nao-existe')).toBe(0);
  });

  it('uma categoria vazia pode ser excluída; uma com produto, não', () => {
    expect(excluirCategoria(comVazia, 'vazia').map((x) => x.id)).toEqual(['cintos-carpinteiro', 'bainhas', 'coleiras']);
    expect(excluirCategoria(comVazia, 'coleiras')).toEqual(comVazia.categorias);
  });

  it('uma categoria vazia pode mudar de linha (e vai para o fim dela); uma com produto, não', () => {
    const movida = mudarLinhaDaCategoria(comVazia, 'vazia', 'profissional');
    expect(movida.find((x) => x.id === 'vazia')).toEqual({ id: 'vazia', linha: 'profissional', nome: 'Vazia', ordem: 3 });
    expect(mudarLinhaDaCategoria(comVazia, 'coleiras', 'profissional')).toEqual(comVazia.categorias);
    expect(mudarLinhaDaCategoria(comVazia, 'vazia', 'nao-existe')).toEqual(comVazia.categorias);
    expect(mudarLinhaDaCategoria(comVazia, 'vazia', 'pet')).toEqual(comVazia.categorias);
  });
});

describe('opcoesDeFotoDeAbertura', () => {
  it('lista as fotos dos produtos da linha, com o nome do produto e o número da foto', () => {
    const c = conteudoExemplo();
    c.produtos[0].fotos.push({ arquivo: 'cinto-teste-33333333.jpg', alt: 'Outra', pontos: [] });
    expect(opcoesDeFotoDeAbertura(c, 'profissional')).toEqual([
      { arquivo: 'cinto-teste-11111111.jpg', rotulo: 'Cinto Teste, foto 1' },
      { arquivo: 'cinto-teste-33333333.jpg', rotulo: 'Cinto Teste, foto 2' },
      { arquivo: 'bainha-teste-22222222.jpg', rotulo: 'Bainha Teste, foto 1' },
    ]);
    expect(opcoesDeFotoDeAbertura(c, 'pecuaria')).toEqual([]);
  });
});
