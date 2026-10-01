import type {
  Categoria,
  Config,
  Conteudo,
  Cor,
  Grade,
  ItemFicha,
  Linha,
  MarcadorRevisar,
  Ponto,
} from '../../src/lib/conteudo/esquemas';

export type ProdutoRaspado = { slug: string; nome: string; sku: string; descricao: string; imagens: string[] };
export type DadosRaspados = { produtos: ProdutoRaspado[] };

export type CuradoriaProduto = {
  nome: string;
  categoria: string;
  ordem: number;
  resumo: string;
  ficha: ItemFicha[];
  grade?: Grade;
  revisar: MarcadorRevisar[];
  pontos?: Ponto[];
};

/** Produtos do protótipo cujo slug começa com `prefixoSlug` viram um só produto `id`. */
export type Agrupamento = { id: string; prefixoSlug: string; fotoDe: string };

export type Curadoria = {
  config: Config;
  linhas: Linha[];
  categorias: Categoria[];
  cores: Cor[];
  agrupamentos: Agrupamento[];
  produtos: Record<string, CuradoriaProduto>;
};

/** `origem` é o caminho da imagem dentro de `public/` do protótipo (ex.: `/produtos/x.png`). */
export type FotoAImportar = { origem: string; destino: string };
export type PlanoImportacao = { conteudo: Conteudo; fotos: FotoAImportar[] };
