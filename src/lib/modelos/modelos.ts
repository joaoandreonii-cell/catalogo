import type { Cor, Produto } from '../conteudo/esquemas';
import { varianteDoProduto, type VarianteDaFoto } from '../grade/variantes';
import PRONTOS from './prontos.json';

/** De onde a câmera olha: giro e altura em graus, distância e alvo em metros, campo de visão em graus. */
export type Camera3D = { giro: number; altura: number; distancia: number; campo: number; alvo: readonly number[] };

/** Um destaque do modelo: o ponto da peça onde o marcador fica (metros), a direção para onde ela olha e o texto do cartão. */
export type Destaque3D = { titulo: string; texto: string; posicao: readonly number[]; normal: readonly number[]; camera: Camera3D };

/** Um modelo pronto, como `npm run modelos` escreve em `prontos.json`. Os caminhos são os de `public/`. */
export type Modelo3D = {
  produto: string;
  variante: string;
  descricao: string;
  glb: string;
  luz: string;
  miniatura: string;
  camera: Camera3D;
  destaques: Destaque3D[];
};

export type ModeloDaPagina = Modelo3D & { legenda: VarianteDaFoto };

/**
 * O modelo 3D do produto, ou null. A ligação é pelo id do produto e pelo id da variante: se a loja apagar um dos dois pelo painel, o
 * 3D some da página e o site publica normalmente (spec da fase 9, §6).
 */
export function modeloDaPagina(produto: Produto, cores: readonly Cor[], modelos: readonly Modelo3D[] = PRONTOS.modelos): ModeloDaPagina | null {
  const modelo = modelos.find((m) => m.produto === produto.id);
  const legenda = modelo ? varianteDoProduto(produto, cores, modelo.variante) : null;
  return modelo && legenda ? { ...modelo, legenda } : null;
}
