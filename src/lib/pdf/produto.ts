import { obterCategoria, resumoTexto } from '../conteudo/consultas';
import type { Conteudo, Eixo, ItemFicha, Produto } from '../conteudo/esquemas';
import { chaveCelula } from '../grade/celulas';
import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
import { faixaReferencias } from '../grade/resumo';
import { ID_SORTIDAS } from '../grade/sortidas';
import { visaoDaGrade, type EixoVisao } from '../grade/visao';

/** Spec da 7c, §4.2: até 5 linhas, a tabela fica num bloco só; acima disso, em 2 blocos lado a lado. */
export const LINHAS_DE_UM_BLOCO = 5;
/** A tabela mostra até 60 valores do eixo principal; o resto fica para o catálogo online (o painel avisa). */
export const LIMITE_VALORES_PDF = 60;
/** Caracteres da nota de indisponíveis: até 2 linhas na largura da página; mais, vira o convite ao catálogo online. */
export const LIMITE_NOTA_INDISPONIVEIS = 160;
export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';

export type AmostraPdf = { rotulo: string; hex: string | null };
/** `sortidas`: o eixo de cor tem as Sortidas, que fecham a lista de cores (spec da 7b, §3.2). */
export type EixoPdf = { nome: string; tipo: Eixo['tipo']; valores: AmostraPdf[]; sortidas: boolean };
export type TabelaMedidasPdf = { nomeEixo: string; temRef: boolean; temMedida: boolean; blocos: LinhaMedida[][]; restantes: number };

export type GradePdf = {
  /** Eixo principal com medida ou ref: colunas Valor · Ref. · Medida. */
  medidas: TabelaMedidasPdf | null;
  /** Eixo principal sem medida nem ref: só a lista de valores (ou amostras, no tipo cor). */
  valores: EixoPdf | null;
  secundario: EixoPdf | null;
  indisponiveis: string | null;
};

export type ProdutoPdf = {
  id: string;
  nome: string;
  categoria: string;
  rotuloRef: string | null;
  resumo: string;
  ficha: ItemFicha[];
  /** A foto de capa do produto. */
  fotos: { arquivo: string; alt: string }[];
  grade: GradePdf;
};

function emBlocos<T>(itens: T[], porBloco: number): T[][] {
  const blocos: T[][] = [];
  for (let i = 0; i < itens.length; i += porBloco) blocos.push(itens.slice(i, i + porBloco));
  return blocos;
}

/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor comum: fecham a lista. */
function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
  if (!eixo) return null;
  const valores = eixo.valores.filter((v) => v.id !== ID_SORTIDAS);
  return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })), sortidas: valores.length < eixo.valores.length };
}

function tabelaDeMedidas(produto: Produto, c: Conteudo): TabelaMedidasPdf | null {
  const medidas = medidasDaGrade(produto.grade, c.cores);
  if (!medidas) return null;
  const { linhas: todas, ...colunas } = medidas;
  const linhas = todas.slice(0, LIMITE_VALORES_PDF);
  const porBloco = linhas.length <= LINHAS_DE_UM_BLOCO ? LINHAS_DE_UM_BLOCO : Math.ceil(linhas.length / 2);
  return { ...colunas, blocos: emBlocos(linhas, porBloco), restantes: todas.length - linhas.length };
}

/** "Não disponível: Nº 02 Lilás, Nº 05 Rosa", na ordem da grade; longa demais, vira o convite ao catálogo online. */
function notaIndisponiveis(produto: Produto, c: Conteudo): string | null {
  const { principal, secundario } = visaoDaGrade(produto, c.cores);
  const fora = new Set(produto.grade.indisponiveis);
  if (!principal || !secundario || fora.size === 0) return null;
  const nomes = principal.valores.flatMap((p) =>
    secundario.valores.filter((s) => fora.has(chaveCelula(p.id, s.id))).map((s) => `${p.rotulo} ${s.rotulo}`),
  );
  const nota = `Não disponível: ${nomes.join(', ')}`;
  return nota.length <= LIMITE_NOTA_INDISPONIVEIS ? nota : NOTA_CONSULTE_COMBINACOES;
}

/** O que o PDF mostra de um produto, numa página só dele (spec da 7c, §4.2). */
export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
  const visao = visaoDaGrade(produto, c.cores);
  const medidas = tabelaDeMedidas(produto, c);
  const [capa] = produto.fotos;
  return {
    id: produto.id,
    nome: produto.nome,
    categoria: obterCategoria(c, produto.categoria)?.nome ?? produto.categoria,
    rotuloRef: faixaReferencias(produto),
    resumo: resumoTexto(produto),
    ficha: produto.ficha,
    fotos: [{ arquivo: capa.arquivo, alt: capa.alt }],
    grade: {
      medidas,
      valores: medidas ? null : eixoPdf(visao.principal),
      secundario: eixoPdf(visao.secundario),
      indisponiveis: notaIndisponiveis(produto, c),
    },
  };
}
