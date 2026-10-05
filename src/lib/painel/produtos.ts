import { normalizar } from '../busca/normalizar';
import type { Categoria, Conteudo, Linha, Produto } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';
import { fotosEmUso } from './rascunho';

const PASSO_DA_ORDEM = 10;

/** A próxima `ordem` de uma categoria: de 10 em 10, depois do último produto (inclusive os inativos). */
function proximaOrdem(conteudo: Conteudo, categoria: string): number {
  const ordens = conteudo.produtos.filter((p) => p.categoria === categoria).map((p) => p.ordem);
  return ordens.length === 0 ? PASSO_DA_ORDEM : Math.max(...ordens) + PASSO_DA_ORDEM;
}

/** O id nasce do nome ("Guia Reforçada" → `guia-reforcada`), ganha sufixo se já existe e não muda mais (spec §6.2 e §9.3). */
export function idParaProduto(nome: string, conteudo: Conteudo): string {
  return slugUnico(slugify(nome) || 'produto', conteudo.produtos.map((p) => p.id));
}

/** Um produto novo, vazio e válido só a partir das fotos, da descrição e do que a pessoa preencher no editor. */
export function novoProduto(conteudo: Conteudo, { nome, linha, categoria }: { nome: string; linha: string; categoria: string }): Produto {
  return {
    id: idParaProduto(nome, conteudo),
    nome: nome.trim(),
    linha,
    categoria,
    ordem: proximaOrdem(conteudo, categoria),
    ativo: true,
    ref: null,
    resumo: '',
    descricao: '',
    ficha: [],
    fotos: [],
    grade: { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: [],
  };
}

/**
 * Uma cópia para o produto parecido: nome "(cópia)", id novo e **inativa**, para não aparecer no site nem no PDF (com as
 * mesmas referências) antes de a pessoa revisar. As fotos são as mesmas (as órfãs só saem quando nenhum produto as cita).
 */
export function duplicarProduto(conteudo: Conteudo, original: Produto): Produto {
  const nome = `${original.nome} (cópia)`;
  return { ...JSON.parse(JSON.stringify(original)), id: idParaProduto(nome, conteudo), nome, ordem: proximaOrdem(conteudo, original.categoria), ativo: false };
}

/**
 * O produto troca de categoria (e talvez de linha) e vai para o fim da categoria nova: a `ordem` que ele tinha era a da
 * categoria antiga e o deixaria empatado ou no meio da nova. Escolher a mesma categoria não muda nada.
 */
export function mudarDeCategoria(conteudo: Conteudo, produto: Produto, linha: string, categoria: string): Produto {
  if (produto.linha === linha && produto.categoria === categoria) return produto;
  return { ...produto, linha, categoria, ordem: proximaOrdem(conteudo, categoria) };
}

/** Os produtos de uma categoria na ordem do catálogo (a mesma do site: `ordem`, depois o nome). */
export function produtosDaCategoria(conteudo: Conteudo, categoria: string): Produto[] {
  return conteudo.produtos.filter((p) => p.categoria === categoria).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Sobe (`-1`) ou desce (`+1`) um produto dentro da categoria: troca a `ordem` com a do vizinho (só dois arquivos mudam).
 * Se os dois têm a mesma `ordem`, renumera a categoria de 10 em 10 antes. Devolve os produtos que mudaram; vazio no fim da fila.
 */
export function moverProduto(conteudo: Conteudo, id: string, direcao: -1 | 1): Produto[] {
  const alvo = conteudo.produtos.find((p) => p.id === id);
  if (!alvo) return [];
  const fila = produtosDaCategoria(conteudo, alvo.categoria);
  const posicao = fila.findIndex((p) => p.id === id);
  const vizinho = fila[posicao + direcao];
  if (!vizinho) return [];
  if (alvo.ordem === vizinho.ordem) {
    const trocada = [...fila];
    [trocada[posicao], trocada[posicao + direcao]] = [trocada[posicao + direcao], trocada[posicao]];
    return trocada.map((p, i) => ({ ...p, ordem: (i + 1) * PASSO_DA_ORDEM })).filter((p) => p.ordem !== fila.find((f) => f.id === p.id)!.ordem);
  }
  return [
    { ...alvo, ordem: vizinho.ordem },
    { ...vizinho, ordem: alvo.ordem },
  ];
}

export type FiltroDeProdutos = { busca: string; linha: string; categoria: string };
export type GrupoDeProdutos = { linha: Linha; categoria: Categoria; produtos: Produto[] };

/** Os produtos da lista do painel (inativos incluídos), por linha e categoria. A busca ignora acentos e maiúsculas e olha nome, REF geral, REF das variações e a ficha. */
export function agruparProdutos(conteudo: Conteudo, filtro: FiltroDeProdutos): GrupoDeProdutos[] {
  const termos = normalizar(filtro.busca).split(' ').filter(Boolean);
  const casa = (p: Produto) => {
    if (termos.length === 0) return true;
    const refs = [p.ref, ...(p.grade.principal?.valores ?? []).map((v) => v.ref)].filter(Boolean).join(' ');
    const texto = normalizar([p.nome, refs, ...p.ficha.map((f) => f.valor)].join(' '));
    return termos.every((t) => texto.includes(t));
  };
  const grupos: GrupoDeProdutos[] = [];
  for (const linha of [...conteudo.linhas].sort((a, b) => a.ordem - b.ordem)) {
    if (filtro.linha && filtro.linha !== linha.id) continue;
    for (const categoria of conteudo.categorias.filter((c) => c.linha === linha.id).sort((a, b) => a.ordem - b.ordem)) {
      if (filtro.categoria && filtro.categoria !== categoria.id) continue;
      const produtos = produtosDaCategoria(conteudo, categoria.id).filter(casa);
      if (produtos.length > 0 || (termos.length === 0 && !filtro.categoria && !filtro.linha)) grupos.push({ linha, categoria, produtos });
    }
  }
  return grupos;
}

export type EfeitoDaExclusao = {
  /** O produto não pode ser excluído enquanto for o destaque da página inicial. */
  bloqueio: 'destaque' | null;
  /** Fotos que só este produto usa: saem junto. */
  fotosQueSaem: string[];
  /** Fotos dele que outro produto ou a abertura de uma linha ainda usa: ficam. */
  fotosQueFicam: string[];
};

/** O que excluir um produto causa (spec §9.3), para o diálogo de confirmação. */
export function efeitoDaExclusao(conteudo: Conteudo, id: string): EfeitoDaExclusao {
  const produto = conteudo.produtos.find((p) => p.id === id);
  if (!produto) return { bloqueio: null, fotosQueSaem: [], fotosQueFicam: [] };
  const restante = { ...conteudo, produtos: conteudo.produtos.filter((p) => p.id !== id) };
  const emUso = fotosEmUso(restante);
  const suas = [...new Set(produto.fotos.map((f) => f.arquivo))];
  return {
    bloqueio: conteudo.config.catalogo.destaqueInicio === id ? 'destaque' : null,
    fotosQueSaem: suas.filter((a) => !emUso.has(a)),
    fotosQueFicam: suas.filter((a) => emUso.has(a)),
  };
}
