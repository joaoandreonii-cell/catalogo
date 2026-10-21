import { primeiroParagrafo } from '../texto/descricao';
import type { Categoria, Conteudo, Linha, Produto } from './esquemas';

export type LinhaVisivel = { linha: Linha; numero: string; emBreve: boolean; quantidade: number };

const porOrdem = <T extends { ordem: number }>(a: T, b: T) => a.ordem - b.ordem;

export function obterLinha(c: Conteudo, id: string): Linha | undefined {
  return c.linhas.find((l) => l.id === id);
}

export function obterCategoria(c: Conteudo, id: string): Categoria | undefined {
  return c.categorias.find((cat) => cat.id === id);
}

export function obterProduto(c: Conteudo, id: string): Produto | undefined {
  return c.produtos.find((p) => p.id === id);
}

/** Nome da linha sem o prefixo "Linha" (menu do cabeçalho e subtítulo do PDF completo). */
export function nomeCurto(nome: string): string {
  return nome.replace(/^Linha\s+/i, '');
}

export function produtosDaLinha(c: Conteudo, linhaId: string): Produto[] {
  const ordemCategoria = new Map(c.categorias.map((cat) => [cat.id, cat.ordem]));
  return c.produtos
    .filter((p) => p.ativo && p.linha === linhaId)
    .sort(
      (a, b) =>
        (ordemCategoria.get(a.categoria) ?? 0) - (ordemCategoria.get(b.categoria) ?? 0) ||
        a.ordem - b.ordem ||
        a.nome.localeCompare(b.nome, 'pt-BR'),
    );
}

export function linhasVisiveis(c: Conteudo): LinhaVisivel[] {
  return [...c.linhas]
    .sort(porOrdem)
    .map((linha) => ({ linha, quantidade: produtosDaLinha(c, linha.id).length }))
    .filter(({ linha, quantidade }) => quantidade > 0 || linha.emBreve)
    .map(({ linha, quantidade }, i) => ({
      linha,
      quantidade,
      emBreve: quantidade === 0,
      numero: String(i + 1).padStart(2, '0'),
    }));
}

export function categoriasDaLinha(c: Conteudo, linhaId: string): Categoria[] {
  const usadas = new Set(produtosDaLinha(c, linhaId).map((p) => p.categoria));
  return c.categorias.filter((cat) => cat.linha === linhaId && usadas.has(cat.id)).sort(porOrdem);
}

/** Resumo do produto (spec §6.2): o campo `resumo` ou o primeiro parágrafo truncado, sem as marcas da descrição formatada. */
export function resumoTexto(p: Produto, limite = 180): string {
  if (p.resumo.trim()) return p.resumo.trim();
  const primeiro = primeiroParagrafo(p.descricao).replace(/\s+/g, ' ').trim();
  if (primeiro.length <= limite) return primeiro;
  const corte = primeiro.slice(0, limite - 1);
  const ultimoEspaco = corte.lastIndexOf(' ');
  const base = ultimoEspaco > 0 ? corte.slice(0, ultimoEspaco) : corte;
  return `${base.replace(/[\s,.;:]+$/, '')}…`;
}

/** Todos os produtos ativos na ordem do catálogo (linha → categoria → produto). */
export function produtosAtivos(c: Conteudo): Produto[] {
  return linhasVisiveis(c).flatMap(({ linha }) => produtosDaLinha(c, linha.id));
}

/** Seção "Mesma categoria" da página de produto (spec §8.4). */
export function produtosDaMesmaCategoria(c: Conteudo, produto: Produto, limite = 4): Produto[] {
  return produtosDaLinha(c, produto.linha)
    .filter((p) => p.categoria === produto.categoria && p.id !== produto.id)
    .slice(0, limite);
}

/** Foto que representa a linha (spec §6.1): a de abertura ou a capa do primeiro produto. */
export function fotoDaLinha(c: Conteudo, linhaId: string): { arquivo: string; alt: string } | null {
  const linha = obterLinha(c, linhaId);
  if (!linha) return null;
  if (linha.fotoAbertura) return { arquivo: linha.fotoAbertura, alt: linha.nome };
  const capa = produtosDaLinha(c, linhaId)[0]?.fotos[0];
  return capa ? { arquivo: capa.arquivo, alt: capa.alt } : null;
}
