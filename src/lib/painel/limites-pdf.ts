import type { Produto } from '../conteudo/esquemas';
import { LIMITE_FICHA_MEIA_PAGINA, LIMITE_VALORES_MEIA_PAGINA, usaPaginaInteira } from '../pdf/paginacao';
import { LIMITE_VALORES_PAGINA_INTEIRA } from '../pdf/produto';

/**
 * O que cabe numa página do PDF (spec §11), medido com o gerador de verdade na fase 5a. O build só AVISA quando uma
 * página transborda, e o painel faz o mesmo: contadores com aviso, nunca bloqueio. Os limites não são independentes
 * (é a soma das alturas que estoura), então cada número vale com o resto do produto no pior caso.
 */
export const LIMITES_PDF = {
  /** O nome do produto, em 2 linhas da meia página (53 com um nome só de letras largas, como W e M). */
  nome: 86,
  /** A medida de um valor do eixo principal, na meia página. */
  medida: 18,
  /** A medida, na página inteira com muitos valores. */
  medidaComMuitosValores: 15,
  /** O valor de um item da ficha técnica, na meia página com 6 itens. */
  valorDaFicha: 59,
  /** O valor de um item da ficha técnica, na página inteira. */
  valorDaFichaPaginaInteira: 128,
  /** A tabela da página inteira mostra até 60 valores. */
  valores: LIMITE_VALORES_PAGINA_INTEIRA,
} as const;

export const AJUDA_PAGINA_INTEIRA = `O produto já vai para a página inteira do PDF com mais de ${LIMITE_VALORES_MEIA_PAGINA} valores no eixo principal ou mais de ${LIMITE_FICHA_MEIA_PAGINA} itens de ficha técnica.`;

/** Quantos itens de ficha cabem na página inteira, conforme o tamanho da tabela da grade. */
export function maximoDeItensDeFicha(valores: number): number {
  if (valores <= 14) return 20;
  if (valores <= 30) return 15;
  if (valores <= 40) return 12;
  return 6;
}

export type AvisoDePdf = { campo: 'nome' | 'ficha' | 'grade'; mensagem: string };

/** O que o produto tem a mais para o PDF. Só avisa: quem decide se publica assim é a pessoa. */
export function avisosDePdf(produto: Produto): AvisoDePdf[] {
  const avisos: AvisoDePdf[] = [];
  const valores = produto.grade.principal?.valores ?? [];
  const inteira = usaPaginaInteira(produto);

  if (produto.nome.length > LIMITES_PDF.nome) {
    avisos.push({ campo: 'nome', mensagem: `O nome tem ${produto.nome.length} caracteres. Acima de ${LIMITES_PDF.nome}, o PDF pode estourar a página.` });
  }

  const limiteDaMedida = inteira && valores.length > 40 ? LIMITES_PDF.medidaComMuitosValores : LIMITES_PDF.medida;
  const medidaLonga = valores.filter((v) => (v.medida ?? '').length > limiteDaMedida);
  if (medidaLonga.length > 0) {
    avisos.push({
      campo: 'grade',
      mensagem: `A medida "${medidaLonga[0].medida}" tem ${medidaLonga[0].medida?.length} caracteres${medidaLonga.length > 1 ? ` (e mais ${medidaLonga.length - 1} valores com medida longa)` : ''}. Acima de ${limiteDaMedida}, a tabela do PDF pode estourar a página.`,
    });
  }

  if (inteira && valores.length > LIMITES_PDF.valores) {
    avisos.push({
      campo: 'grade',
      mensagem: `São ${valores.length} valores no eixo principal. O PDF mostra os ${LIMITES_PDF.valores} primeiros e avisa "+ ${valores.length - LIMITES_PDF.valores} valores no catálogo online".`,
    });
  }

  const limiteDaFicha = inteira ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;
  const fichaLonga = produto.ficha.filter((item) => item.valor.length > limiteDaFicha);
  if (fichaLonga.length > 0) {
    avisos.push({
      campo: 'ficha',
      mensagem: `O valor de "${fichaLonga[0].rotulo}" tem ${fichaLonga[0].valor.length} caracteres${fichaLonga.length > 1 ? ` (e mais ${fichaLonga.length - 1} itens longos)` : ''}. Acima de ${limiteDaFicha}, o PDF pode estourar a página.`,
    });
  }

  if (inteira && produto.ficha.length > maximoDeItensDeFicha(valores.length)) {
    avisos.push({
      campo: 'ficha',
      mensagem: `Com ${valores.length} valores na grade, cabem até ${maximoDeItensDeFicha(valores.length)} itens de ficha técnica no PDF (são ${produto.ficha.length}).`,
    });
  }
  return avisos;
}
