import { obterCategoria, resumoTexto } from '../conteudo/consultas';
import type { Conteudo, Eixo, ItemFicha, Produto } from '../conteudo/esquemas';
import { chaveCelula } from '../grade/celulas';
import { medidasDaGrade, type LinhaMedida } from '../grade/medidas';
import { faixaReferencias } from '../grade/resumo';
import { ID_SORTIDAS } from '../grade/sortidas';
import { variantesDasFotos, type VarianteDaFoto } from '../grade/variantes';
import { visaoDaGrade, type EixoVisao } from '../grade/visao';
import { urlAbsoluta } from '../site/url';

/** Spec da 7c, §4.2: até 5 linhas, a tabela fica num bloco só; acima disso, em 2 blocos lado a lado. */
export const LINHAS_DE_UM_BLOCO = 5;
/** A tabela mostra até 60 valores do eixo principal; o resto fica para o catálogo online (o painel avisa). */
export const LIMITE_VALORES_PDF = 60;
/** Caracteres da nota de indisponíveis: até 2 linhas na largura da página; mais, vira o convite ao catálogo online. */
export const LIMITE_NOTA_INDISPONIVEIS = 160;
export const NOTA_CONSULTE_COMBINACOES = 'Consulte combinações no catálogo online';
/** Nos produtos com variantes fotografadas, até 3 fotos lado a lado, cada uma com a legenda. */
export const MAXIMO_FOTOS_DE_VARIANTE = 3;

/** Uma foto do PDF e, quando ela mostra uma variante, a legenda com o nome e a REF (como na galeria do site). */
export type FotoProdutoPdf = { arquivo: string; alt: string; legenda: VarianteDaFoto | null };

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
  /** A foto de capa ou, com 2 variantes fotografadas ou mais, a primeira foto de cada uma (até 3), com a legenda. */
  fotos: FotoProdutoPdf[];
  grade: GradePdf;
  /** A página do produto no site, onde se monta o pedido: o botão "Ver no catálogo online e fazer o pedido". */
  url: string;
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

/** Com 2 variantes fotografadas ou mais, a primeira foto de cada uma, na ordem das fotos; senão, só a capa. */
function fotosPdf(produto: Produto, c: Conteudo): FotoProdutoPdf[] {
  const variantes = variantesDasFotos(produto, c.cores);
  const vistas = new Set<string>();
  const deVariantes = produto.fotos.flatMap((foto, i) => {
    const variante = variantes[i];
    if (!variante || vistas.has(variante.id)) return [];
    vistas.add(variante.id);
    return [{ arquivo: foto.arquivo, alt: foto.alt, legenda: variante }];
  });
  if (deVariantes.length >= 2) return deVariantes.slice(0, MAXIMO_FOTOS_DE_VARIANTE);
  const [capa] = produto.fotos;
  return [{ arquivo: capa.arquivo, alt: capa.alt, legenda: null }];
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
export function produtoPdf(produto: Produto, c: Conteudo, env?: Record<string, string | undefined>): ProdutoPdf {
  const visao = visaoDaGrade(produto, c.cores);
  const fotos = fotosPdf(produto, c);
  // Quando cada valor do eixo principal já está numa legenda (as cintas dos cintos), a tabela e a lista de valores somem.
  // A legenda só mostra o nome e a REF: com alguma medida, a tabela fica para ela não se perder; e as Sortidas, que
  // não têm foto, só aparecem na lista de cores do eixo principal.
  const legendados = new Set(fotos.flatMap((f) => (f.legenda ? [f.legenda.id] : [])));
  const principal = produto.grade.principal?.valores ?? [];
  const comSortidas = visao.principal?.valores.some((v) => v.id === ID_SORTIDAS) ?? false;
  const tudoNasLegendas = principal.length > 0 && principal.every((v) => legendados.has(v.id)) && !principal.some((v) => v.medida) && !comSortidas;
  const medidas = tudoNasLegendas ? null : tabelaDeMedidas(produto, c);
  return {
    id: produto.id,
    nome: produto.nome,
    categoria: obterCategoria(c, produto.categoria)?.nome ?? produto.categoria,
    rotuloRef: faixaReferencias(produto),
    resumo: resumoTexto(produto),
    ficha: produto.ficha,
    fotos,
    grade: {
      medidas,
      valores: medidas || tudoNasLegendas ? null : eixoPdf(visao.principal),
      secundario: eixoPdf(visao.secundario),
      indisponiveis: notaIndisponiveis(produto, c),
    },
    url: urlAbsoluta(`/p/${produto.id}`, env),
  };
}
