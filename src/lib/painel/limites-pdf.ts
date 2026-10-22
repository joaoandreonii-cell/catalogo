import type { Produto } from '../conteudo/esquemas';
import { LIMITE_VALORES_PDF } from '../pdf/produto';

/**
 * O que cabe na página de um produto no PDF (spec da 7c, §4.3), medido com o gerador de verdade num produto comum
 * (foto, 3 itens de ficha, nome de 1 ou 2 linhas). O PDF não quebra quando passa: o produto continua na página
 * seguinte. Por isso o painel só avisa, com contadores e avisos, e nunca bloqueia.
 */
export const LIMITES_PDF = {
  /** O nome em até 2 linhas (25 pt); acima disso, vai para a 3ª. */
  nome: 90,
  /** A medida numa linha da tabela, com a coluna Ref. */
  medida: 13,
  /** O valor de um item da ficha em até 3 linhas, na coluna ao lado da foto. */
  valorDaFicha: 88,
  /** Itens de ficha ao lado da foto, com uma tabela de 13 tamanhos embaixo. */
  itensDaFicha: 7,
  /** Valores do eixo principal que cabem na tabela da página. */
  valoresNumaPagina: 18,
  /** A tabela mostra até 60 valores; o resto fica para o catálogo online. */
  valores: LIMITE_VALORES_PDF,
} as const;

export type AvisoDePdf = { campo: 'nome' | 'ficha' | 'grade'; mensagem: string };

/** O que o produto tem a mais para a página dele no PDF. Só avisa: quem decide se publica assim é a pessoa. */
export function avisosDePdf(produto: Produto): AvisoDePdf[] {
  const avisos: AvisoDePdf[] = [];
  const valores = produto.grade.principal?.valores ?? [];

  if (produto.nome.length > LIMITES_PDF.nome) {
    avisos.push({
      campo: 'nome',
      mensagem: `O nome tem ${produto.nome.length} caracteres. Acima de ${LIMITES_PDF.nome}, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.`,
    });
  }

  const medidaLonga = valores.filter((v) => (v.medida ?? '').length > LIMITES_PDF.medida);
  if (medidaLonga.length > 0) {
    avisos.push({
      campo: 'grade',
      mensagem: `A medida "${medidaLonga[0].medida}" tem ${medidaLonga[0].medida?.length} caracteres${medidaLonga.length > 1 ? ` (e mais ${medidaLonga.length - 1} valores com medida longa)` : ''}. Acima de ${LIMITES_PDF.medida}, ela quebra a linha na tabela do PDF.`,
    });
  }

  if (valores.length > LIMITES_PDF.valores) {
    avisos.push({
      campo: 'grade',
      mensagem: `São ${valores.length} valores no eixo principal. O PDF mostra os ${LIMITES_PDF.valores} primeiros e avisa "+ ${valores.length - LIMITES_PDF.valores} valores no catálogo online"; o produto passa de uma página.`,
    });
  } else if (valores.length > LIMITES_PDF.valoresNumaPagina) {
    avisos.push({
      campo: 'grade',
      mensagem: `São ${valores.length} valores no eixo principal. Acima de ${LIMITES_PDF.valoresNumaPagina}, o produto passa de uma página no PDF e continua na seguinte.`,
    });
  }

  const fichaLonga = produto.ficha.filter((item) => item.valor.length > LIMITES_PDF.valorDaFicha);
  if (fichaLonga.length > 0) {
    avisos.push({
      campo: 'ficha',
      mensagem: `O valor de "${fichaLonga[0].rotulo}" tem ${fichaLonga[0].valor.length} caracteres${fichaLonga.length > 1 ? ` (e mais ${fichaLonga.length - 1} itens longos)` : ''}. Acima de ${LIMITES_PDF.valorDaFicha}, ele passa de 3 linhas na ficha do PDF e o produto pode ocupar 2 páginas.`,
    });
  }

  if (produto.ficha.length > LIMITES_PDF.itensDaFicha) {
    avisos.push({
      campo: 'ficha',
      mensagem: `São ${produto.ficha.length} itens de ficha técnica. Acima de ${LIMITES_PDF.itensDaFicha}, a ficha fica mais alta que a foto e o produto pode ocupar 2 páginas no PDF.`,
    });
  }
  return avisos;
}
