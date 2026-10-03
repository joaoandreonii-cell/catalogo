import type { Categoria, Conteudo, Linha } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';

type ComOrdem = { id: string; nome: string; ordem: number };

const porOrdemENome = (a: ComOrdem, b: ComOrdem) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR');

/** As linhas na ordem do site: `ordem`, depois o nome. */
export function linhasEmOrdem(conteudo: Conteudo): Linha[] {
  return [...conteudo.linhas].sort(porOrdemENome);
}

/** As categorias de uma linha na ordem do site. */
export function categoriasDaLinha(conteudo: Conteudo, linha: string): Categoria[] {
  return conteudo.categorias.filter((c) => c.linha === linha).sort(porOrdemENome);
}

/** Quantos produtos (inativos incluídos) uma categoria tem. Com produto, a categoria não pode ser excluída nem trocar de linha. */
export function produtosNaCategoria(conteudo: Conteudo, categoria: string): number {
  return conteudo.produtos.filter((p) => p.categoria === categoria).length;
}

/**
 * Sobe (`-1`) ou desce (`+1`) um item entre os do mesmo grupo: troca a `ordem` com a do vizinho e deixa os outros como estão.
 * Se os dois têm a mesma `ordem`, o grupo é renumerado de 1 em 1. O resultado tem os itens na mesma posição da lista de entrada.
 */
function moverNaOrdem<T extends ComOrdem>(todos: readonly T[], id: string, direcao: -1 | 1, mesmoGrupo: (item: T) => boolean): T[] {
  const grupo = todos.filter(mesmoGrupo).sort(porOrdemENome);
  const posicao = grupo.findIndex((item) => item.id === id);
  const vizinho = grupo[posicao + direcao];
  if (posicao < 0 || !vizinho) return [...todos];
  const alvo = grupo[posicao];
  const novas = new Map<string, number>();
  if (alvo.ordem === vizinho.ordem) {
    const trocado = [...grupo];
    [trocado[posicao], trocado[posicao + direcao]] = [trocado[posicao + direcao], trocado[posicao]];
    trocado.forEach((item, i) => novas.set(item.id, i + 1));
  } else {
    novas.set(alvo.id, vizinho.ordem);
    novas.set(vizinho.id, alvo.ordem);
  }
  return todos.map((item) => (novas.has(item.id) ? { ...item, ordem: novas.get(item.id)! } : item));
}

export function moverLinha(linhas: readonly Linha[], id: string, direcao: -1 | 1): Linha[] {
  return moverNaOrdem(linhas, id, direcao, () => true);
}

/** Troca a categoria de lugar só dentro da própria linha. */
export function moverCategoria(categorias: readonly Categoria[], id: string, direcao: -1 | 1): Categoria[] {
  const alvo = categorias.find((c) => c.id === id);
  return alvo ? moverNaOrdem(categorias, id, direcao, (c) => c.linha === alvo.linha) : [...categorias];
}

const ordemDoFim = (categorias: readonly Categoria[], linha: string) => Math.max(0, ...categorias.filter((c) => c.linha === linha).map((c) => c.ordem)) + 1;

/** Uma categoria nova no fim da linha. O id nasce do nome ("Guias Reforçadas" → `guias-reforcadas`), é único entre todas as categorias e não muda mais. */
export function novaCategoria(conteudo: Conteudo, { nome, linha }: { nome: string; linha: string }): Categoria {
  return {
    id: slugUnico(slugify(nome) || 'categoria', conteudo.categorias.map((c) => c.id)),
    linha,
    nome: nome.trim(),
    ordem: ordemDoFim(conteudo.categorias, linha),
  };
}

/** As categorias sem a que foi excluída. Uma categoria com produto não sai: devolve a lista como está. */
export function excluirCategoria(conteudo: Conteudo, id: string): Categoria[] {
  return produtosNaCategoria(conteudo, id) > 0 ? [...conteudo.categorias] : conteudo.categorias.filter((c) => c.id !== id);
}

/** Muda a categoria para outra linha (e para o fim dela). Só vale enquanto a categoria está vazia, e para uma linha que existe. */
export function mudarLinhaDaCategoria(conteudo: Conteudo, id: string, linha: string): Categoria[] {
  const atual = conteudo.categorias.find((c) => c.id === id);
  if (!atual || atual.linha === linha || produtosNaCategoria(conteudo, id) > 0 || !conteudo.linhas.some((l) => l.id === linha)) return [...conteudo.categorias];
  const ordem = ordemDoFim(conteudo.categorias, linha);
  return conteudo.categorias.map((c) => (c.id === id ? { ...c, linha, ordem } : c));
}

export type OpcaoDeFoto = { arquivo: string; rotulo: string };

/** As fotos que dá para escolher como foto de abertura de uma linha: as dos produtos dela. */
export function opcoesDeFotoDeAbertura(conteudo: Conteudo, linha: string): OpcaoDeFoto[] {
  return conteudo.produtos
    .filter((p) => p.linha === linha)
    .flatMap((p) => p.fotos.map((foto, i) => ({ arquivo: foto.arquivo, rotulo: `${p.nome || p.id}, foto ${i + 1}` })));
}
