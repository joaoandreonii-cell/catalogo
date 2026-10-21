import type { Cor, Produto } from '../conteudo/esquemas';
import { rotuloValor } from './resumo';

/** A variante que uma foto mostra (spec da 7b, §3.1): o valor do eixo principal ligado a ela, com o rótulo e a REF. */
export type VarianteDaFoto = { id: string; rotulo: string; ref: string | null };

/** Para cada foto do produto, a variante que ela mostra, ou null quando a foto é do produto todo. */
export function variantesDasFotos(produto: Produto, cores: readonly Cor[]): (VarianteDaFoto | null)[] {
  const eixo = produto.grade.principal;
  return produto.fotos.map((foto) => {
    const valor = eixo?.valores.find((v) => v.id === foto.variante);
    return eixo && valor ? { id: valor.id, rotulo: rotuloValor(eixo, valor, cores), ref: valor.ref ?? null } : null;
  });
}

/** A legenda escrita na foto: "Couro · Ref. 1690", no formato da busca; sem REF, só o nome. */
export function legendaDaVariante(variante: VarianteDaFoto): string {
  return variante.ref ? `${variante.rotulo} · Ref. ${variante.ref}` : variante.rotulo;
}
