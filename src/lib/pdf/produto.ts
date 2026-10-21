import { obterCategoria, resumoTexto } from '../conteudo/consultas';
import type { Conteudo, Eixo, ItemFicha, Produto } from '../conteudo/esquemas';
import { chaveCelula } from '../grade/celulas';
import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
import { faixaReferencias } from '../grade/resumo';
import { ID_SORTIDAS } from '../grade/sortidas';
import { visaoDaGrade, type EixoVisao } from '../grade/visao';
import { LIMITE_FICHA_MEIA_PAGINA, usaPaginaInteira } from './paginacao';

/** Spec §11: em meia página, a tabela tem 2 blocos de até 7 linhas. */
export const LINHAS_POR_BLOCO_MEIA_PAGINA = 7;
/** Na página inteira, a tabela tem 2 blocos lado a lado; acima disso, o resto fica para o catálogo online. */
export const LIMITE_VALORES_PAGINA_INTEIRA = 60;
/** Caracteres da nota de indisponíveis: 1 linha em meia página, até 3 na página inteira. */
export const LIMITE_NOTA_INDISPONIVEIS = { meia: 76, inteira: 180 } as const;
export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';

export type AmostraPdf = { rotulo: string; hex: string | null };
/** `sortidas`: o eixo de cor tem as Sortidas, e a lista de cores termina com "ou sortidas" (spec da 7b, §3.2). */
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
  fotos: { arquivo: string; alt: string }[];
  paginaInteira: boolean;
  grade: GradePdf;
};

function emBlocos<T>(itens: T[], porBloco: number): T[][] {
  const blocos: T[][] = [];
  for (let i = 0; i < itens.length; i += porBloco) blocos.push(itens.slice(i, i + porBloco));
  return blocos;
}

/** O eixo como o PDF o desenha. As Sortidas da grade de pedido não viram amostra de cor: viram o "ou sortidas" no fim. */
function eixoPdf(eixo: EixoVisao | null): EixoPdf | null {
  if (!eixo) return null;
  const valores = eixo.valores.filter((v) => v.id !== ID_SORTIDAS);
  return { nome: eixo.nome, tipo: eixo.tipo, valores: valores.map((v) => ({ rotulo: v.rotulo, hex: v.hex })), sortidas: valores.length < eixo.valores.length };
}

function tabelaDeMedidas(produto: Produto, c: Conteudo, paginaInteira: boolean): TabelaMedidasPdf | null {
  const medidas = medidasDaGrade(produto.grade, c.cores);
  if (!medidas) return null;
  const { linhas: todas, ...colunas } = medidas;
  if (!paginaInteira) return { ...colunas, blocos: emBlocos(todas, LINHAS_POR_BLOCO_MEIA_PAGINA), restantes: 0 };
  const linhas = todas.slice(0, LIMITE_VALORES_PAGINA_INTEIRA);
  const porBloco = Math.max(LINHAS_POR_BLOCO_MEIA_PAGINA, Math.ceil(linhas.length / 2));
  return { ...colunas, blocos: emBlocos(linhas, porBloco), restantes: todas.length - linhas.length };
}

/** "Não disponível: Nº 02 Lilás, Nº 05 Rosa", na ordem da grade; longa demais, vira o convite ao catálogo online. */
function notaIndisponiveis(produto: Produto, c: Conteudo, paginaInteira: boolean): string | null {
  const { principal, secundario } = visaoDaGrade(produto, c.cores);
  const fora = new Set(produto.grade.indisponiveis);
  if (!principal || !secundario || fora.size === 0) return null;
  const nomes = principal.valores.flatMap((p) =>
    secundario.valores.filter((s) => fora.has(chaveCelula(p.id, s.id))).map((s) => `${p.rotulo} ${s.rotulo}`),
  );
  const nota = `Não disponível: ${nomes.join(', ')}`;
  return nota.length <= LIMITE_NOTA_INDISPONIVEIS[paginaInteira ? 'inteira' : 'meia'] ? nota : NOTA_CONSULTE_COMBINACOES;
}

/** O que o PDF mostra de um produto (spec §11): meia página ou página inteira. */
export function produtoPdf(produto: Produto, c: Conteudo): ProdutoPdf {
  const paginaInteira = usaPaginaInteira(produto);
  const visao = visaoDaGrade(produto, c.cores);
  const medidas = tabelaDeMedidas(produto, c, paginaInteira);
  return {
    id: produto.id,
    nome: produto.nome,
    categoria: obterCategoria(c, produto.categoria)?.nome ?? produto.categoria,
    rotuloRef: faixaReferencias(produto),
    resumo: resumoTexto(produto),
    ficha: paginaInteira ? produto.ficha : produto.ficha.slice(0, LIMITE_FICHA_MEIA_PAGINA),
    fotos: produto.fotos.slice(0, paginaInteira ? 2 : 1).map(({ arquivo, alt }) => ({ arquivo, alt })),
    paginaInteira,
    grade: {
      medidas,
      valores: medidas ? null : eixoPdf(visao.principal),
      secundario: eixoPdf(visao.secundario),
      indisponiveis: notaIndisponiveis(produto, c, paginaInteira),
    },
  };
}
