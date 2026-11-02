import type { PrecosDoCliente } from '../api/tipos';
import { CHAVE_SEM_EIXOS } from '../grade/celulas';
import type { Quantidades } from '../grade/quantidades';
import { reaisComSimbolo } from '../texto/reais';
import type { LinhaResumo, ResumoItem } from './resumo';

/**
 * Os valores do pedido de quem entrou (spec da fase 8, §7.7). Contas em centavos inteiros e funções puras: servem à página do
 * produto, à do pedido e à mensagem do WhatsApp, e a 8c as usa de novo no servidor para gravar o histórico.
 */

/** Os preços de um produto: `{ <id do valor do eixo principal, ou "_">: centavos }`. */
export type PrecosDoProduto = Readonly<Record<string, number>>;

/** Só o que decide a chave do preço: o tipo do eixo principal. */
type EixoPrincipal = { tipo: 'texto' | 'cor' } | null;

/**
 * Um preço por valor do eixo principal de texto (tamanho, cinta…). Sem eixos, ou com o principal de cor, o produto tem um preço
 * só (`_`): a cor nunca muda o preço, e as "Sortidas" usam o preço do tamanho da linha.
 */
export function chaveDoPreco(principal: EixoPrincipal, idDoPrincipal: string): string {
  return principal?.tipo === 'texto' ? idDoPrincipal : CHAVE_SEM_EIXOS;
}

/** O preço unitário em centavos, ou `null` para "sob consulta". */
export function precoDoValor(principal: EixoPrincipal, idDoPrincipal: string, precos: PrecosDoProduto | undefined): number | null {
  const chave = chaveDoPreco(principal, idDoPrincipal);
  const centavos = precos && Object.hasOwn(precos, chave) ? precos[chave] : undefined;
  return typeof centavos === 'number' && Number.isInteger(centavos) && centavos > 0 ? centavos : null;
}

/** A soma dos itens que têm preço (`null` se nenhum tem) e se algum item ficou "sob consulta". */
export type Total = { centavos: number | null; semPreco: boolean };

export function somar(totais: readonly Total[]): Total {
  const comPreco = totais.filter((t) => t.centavos !== null);
  return {
    centavos: comPreco.length > 0 ? comPreco.reduce((soma, t) => soma + (t.centavos ?? 0), 0) : null,
    semPreco: totais.some((t) => t.semPreco),
  };
}

/** "R$ 310,40", "R$ 144,00 + itens sob consulta" ou "sob consulta" (quando nenhum item tem preço). */
export function textoDoTotal(total: Total): string {
  if (total.centavos === null) return total.semPreco ? 'sob consulta' : reaisComSimbolo(0);
  return total.semPreco ? `${reaisComSimbolo(total.centavos)} + itens sob consulta` : reaisComSimbolo(total.centavos);
}

/** O total de uma grade na página do produto: `quantidades` por chave de célula ("n-02|preto", "n-02", "_"). */
export function valorDaGrade(visao: { principal: EixoPrincipal }, quantidades: Quantidades, precos: PrecosDoProduto | undefined): Total {
  const itens = Object.entries(quantidades)
    .filter(([, quantidade]) => quantidade > 0)
    .map(([chave, quantidade]): Total => {
      const unitario = precoDoValor(visao.principal, chave.split('|')[0], precos);
      return { centavos: unitario === null ? null : unitario * quantidade, semPreco: unitario === null };
    });
  return somar(itens);
}

export type LinhaValorizada = { linha: LinhaResumo; unitario: number | null; valor: number | null };
export type ItemValorizado = { resumo: ResumoItem; linhas: LinhaValorizada[]; total: Total };

/** As linhas de um item do pedido com o preço unitário e o valor de cada uma (quantidade × preço). */
export function valorizarItem(resumo: ResumoItem, precos: PrecosDoProduto | undefined): ItemValorizado {
  const linhas = resumo.linhas.map((linha): LinhaValorizada => {
    const unitario = precoDoValor(resumo.produto.principal, linha.chave, precos);
    return { linha, unitario, valor: unitario === null ? null : unitario * linha.quantidade };
  });
  return { resumo, linhas, total: somar(linhas.map((l) => ({ centavos: l.valor, semPreco: l.valor === null }))) };
}

export function valorizarPedido(itens: readonly ResumoItem[], precos: PrecosDoCliente): { itens: ItemValorizado[]; total: Total } {
  const valorizados = itens.map((item) => valorizarItem(item, Object.hasOwn(precos, item.produto.id) ? precos[item.produto.id] : undefined));
  return { itens: valorizados, total: somar(valorizados.map((v) => v.total)) };
}

/**
 * "15 × R$ 9,60 = R$ 144,00" na página do pedido; "15 un. × R$ 9,60 = R$ 144,00" na mensagem. Sem preço: "15 un. · preço sob
 * consulta".
 */
export function textoDaConta(linha: LinhaValorizada, comUn: boolean): string {
  const { quantidade } = linha.linha;
  if (linha.unitario === null || linha.valor === null) return `${quantidade} un. · preço sob consulta`;
  return `${quantidade}${comUn ? ' un.' : ''} × ${reaisComSimbolo(linha.unitario)} = ${reaisComSimbolo(linha.valor)}`;
}
