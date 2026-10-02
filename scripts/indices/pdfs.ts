import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import type { PdfIndice } from '../../src/lib/conteudo/indice';
import { arquivosDePdf } from '../../src/lib/pdf/documento';

/**
 * Metadados dos PDFs gerados neste build (spec §5.4, passo 4), na ordem do menu: o completo e as linhas.
 * O tamanho vem do arquivo, e a data é a de modificação, que `gerarPdfs` iguala à data impressa no PDF.
 * Um PDF que não está na pasta fica de fora.
 */
export function pdfsPublicados(dirPdf: string, conteudo: Conteudo): PdfIndice[] {
  return arquivosDePdf(conteudo).flatMap(({ arquivo, titulo }) => {
    const caminho = path.join(dirPdf, arquivo);
    if (!fs.existsSync(caminho)) return [];
    const { size, mtime } = fs.statSync(caminho);
    return [{ arquivo, titulo, bytes: size, atualizadoEm: mtime.toISOString() }];
  });
}
