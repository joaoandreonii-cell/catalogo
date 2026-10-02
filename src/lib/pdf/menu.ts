import type { PdfIndice } from '../conteudo/indice';
import { dataCurta } from '../texto/datas';
import { tamanhoArquivo } from '../texto/tamanho';

/** URL fixa do PDF (spec §11): o mesmo link sempre serve a versão mais recente. */
export function urlDoPdf(pdf: Pick<PdfIndice, 'arquivo'>): string {
  return `/pdf/${pdf.arquivo}`;
}

/** "1,7 MB · 02/10/2026" (spec §8.2: tamanho e data de atualização). */
export function descricaoPdf(pdf: Pick<PdfIndice, 'bytes' | 'atualizadoEm'>): string {
  return `${tamanhoArquivo(pdf.bytes)} · ${dataCurta(new Date(pdf.atualizadoEm))}`;
}
