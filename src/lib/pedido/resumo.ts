import type { ProdutoIndice } from '../conteudo/indice';
import { CHAVE_SEM_EIXOS, chaveCelula } from '../grade/celulas';
import type { ItemPedido, Pedido } from './pedido';

export type CelulaResumo = { rotulo: string; quantidade: number };
/** Uma linha do item no pedido e na mensagem: um valor principal (`chave` é o id dele), ou "Quantidade" sem eixos (`chave` "_"). */
export type LinhaResumo = { chave: string; rotulo: string; ref: string | null; celulas: CelulaResumo[]; quantidade: number };
export type ResumoItem = { produto: ProdutoIndice; linhas: LinhaResumo[]; total: number; semEixos: boolean };

/** As células preenchidas de um item, na ordem dos eixos (spec §8.7). Null se nenhuma célula vale. */
export function resumirItem(item: ItemPedido, produto: ProdutoIndice): ResumoItem | null {
  const validas = new Set(produto.celulas);
  const quantidade = (chave: string) => (validas.has(chave) ? (item.quantidades[chave] ?? 0) : 0);
  const { principal, secundario } = produto;
  const linhas: LinhaResumo[] = [];
  if (!principal) {
    const n = quantidade(CHAVE_SEM_EIXOS);
    if (n > 0) linhas.push({ chave: CHAVE_SEM_EIXOS, rotulo: 'Quantidade', ref: null, celulas: [], quantidade: n });
  } else {
    for (const p of principal.valores) {
      if (!secundario) {
        const n = quantidade(chaveCelula(p.id, null));
        if (n > 0) linhas.push({ chave: p.id, rotulo: p.rotulo, ref: p.ref, celulas: [], quantidade: n });
        continue;
      }
      const celulas = secundario.valores
        .map((s) => ({ rotulo: s.rotulo, quantidade: quantidade(chaveCelula(p.id, s.id)) }))
        .filter((c) => c.quantidade > 0);
      if (celulas.length > 0) {
        linhas.push({ chave: p.id, rotulo: p.rotulo, ref: p.ref, celulas, quantidade: celulas.reduce((total, c) => total + c.quantidade, 0) });
      }
    }
  }
  if (linhas.length === 0) return null;
  return { produto, linhas, total: linhas.reduce((total, l) => total + l.quantidade, 0), semEixos: !principal };
}

/** Os itens do pedido, na ordem de inclusão, com o que o catálogo atual reconhece. */
export function resumirPedido(pedido: Pedido, produtos: readonly ProdutoIndice[]): ResumoItem[] {
  const porId = new Map(produtos.map((p) => [p.id, p]));
  return pedido.itens.flatMap((item) => {
    const produto = porId.get(item.produtoId);
    const resumo = produto ? resumirItem(item, produto) : null;
    return resumo ? [resumo] : [];
  });
}

/** "Nº 05 (Ref. 1596)", "Nº 08" ou "Quantidade": o começo da linha, antes dos dois pontos. */
export function cabecaDaLinha(linha: LinhaResumo): string {
  return linha.ref ? `${linha.rotulo} (Ref. ${linha.ref})` : linha.rotulo;
}

/** "Nº 05 (Ref. 1596): Preto 10 · Vermelho 5", "Nº 08: 4 un." ou "Quantidade: 6 un." */
export function textoLinha(linha: LinhaResumo): string {
  const cabeca = cabecaDaLinha(linha);
  const corpo =
    linha.celulas.length > 0 ? linha.celulas.map((c) => `${c.rotulo} ${c.quantidade}`).join(' · ') : `${linha.quantidade} un.`;
  return `${cabeca}: ${corpo}`;
}
