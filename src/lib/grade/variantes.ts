import type { Cor, Produto } from '../conteudo/esquemas';
import { rotuloValor } from './resumo';

/** A variante que uma foto mostra (spec da 7b, §3.1): o valor do eixo principal ligado a ela, com o rótulo e a REF. */
export type VarianteDaFoto = { id: string; rotulo: string; ref: string | null };

/** A variante de id `valorId` no eixo principal do produto, ou null quando ele não tem essa variante. */
export function varianteDoProduto(produto: Produto, cores: readonly Cor[], valorId: string | undefined): VarianteDaFoto | null {
  const eixo = produto.grade.principal;
  const valor = eixo?.valores.find((v) => v.id === valorId);
  return eixo && valor ? { id: valor.id, rotulo: rotuloValor(eixo, valor, cores), ref: valor.ref ?? null } : null;
}

/** Para cada foto do produto, a variante que ela mostra, ou null quando a foto é do produto todo. */
export function variantesDasFotos(produto: Produto, cores: readonly Cor[]): (VarianteDaFoto | null)[] {
  return produto.fotos.map((foto) => varianteDoProduto(produto, cores, foto.variante));
}

/** A legenda escrita na foto: "Couro · Ref. 1690", no formato da busca; sem REF, só o nome. */
export function legendaDaVariante(variante: VarianteDaFoto): string {
  return variante.ref ? `${variante.rotulo} · Ref. ${variante.ref}` : variante.rotulo;
}
