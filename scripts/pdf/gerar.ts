import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { arquivosDePdf, montarDocumento } from '../../src/lib/pdf/documento';
import { tamanhoArquivo } from '../../src/lib/texto/tamanho';
import type { RecursosPdf } from './fotos-pdf';
import { renderizarPdf } from './renderizar';

/** Spec §11: o build avisa (sem falhar) quando um PDF passa de 15 MB. */
export const LIMITE_AVISO_PDF = 15 * 1024 * 1024;

export type OpcoesGeracao = RecursosPdf & {
  destinoDir: string;
  geradoEm: Date;
  env?: Record<string, string | undefined>;
};

/** `paginas` são as do documento; `paginasNoArquivo`, as que o react-pdf de fato gravou (uma a mais = um produto continuou na seguinte). */
export type PdfGerado = { arquivo: string; titulo: string; bytes: number; paginas: number; paginasNoArquivo: number };

export function avisoDeTamanho(pdf: PdfGerado): string | null {
  if (pdf.bytes <= LIMITE_AVISO_PDF) return null;
  return `Aviso: ${pdf.arquivo} tem ${tamanhoArquivo(pdf.bytes)}, acima de 15 MB. Reduza as fotos ou divida o catálogo.`;
}

/**
 * O produto que não cabe na página dele continua na seguinte, com a faixa repetida e a numeração certa (spec da 7c,
 * §4.2). Não é erro, mas o build avisa: o produto ficou em duas páginas.
 */
export function avisoDePaginas(pdf: PdfGerado): string | null {
  if (pdf.paginasNoArquivo === pdf.paginas) return null;
  return `Aviso: ${pdf.arquivo} tem ${pdf.paginasNoArquivo} páginas, mas o catálogo previa ${pdf.paginas}. Algum produto não coube na página dele (nome, ficha ou tabela longos) e continuou na seguinte.`;
}

/** Conta os objetos `/Type /Page` do arquivo (sem `/Pages`), para não depender do pdfjs-dist, que só roda nos testes. */
function contarPaginasDoArquivo(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page(?![A-Za-z])/g) ?? []).length;
}

/**
 * Gera os PDFs do catálogo (spec §11) em `destinoDir`, que é esvaziada antes (um PDF de linha que saiu
 * não pode sobrar). A data de modificação de cada arquivo fica igual a `geradoEm`: é a data que o
 * `catalogo.json` publica e a mesma impressa no rodapé do PDF.
 */
export async function gerarPdfs(conteudo: Conteudo, opcoes: OpcoesGeracao): Promise<PdfGerado[]> {
  const { destinoDir, geradoEm, env, ...recursos } = opcoes;
  fs.rmSync(destinoDir, { recursive: true, force: true });
  fs.mkdirSync(destinoDir, { recursive: true });
  const gerados: PdfGerado[] = [];
  for (const arquivoPdf of arquivosDePdf(conteudo)) {
    const doc = montarDocumento(conteudo, arquivoPdf, { geradoEm, env });
    const pdf = await renderizarPdf(doc, recursos);
    const destino = path.join(destinoDir, doc.arquivo);
    fs.writeFileSync(destino, pdf);
    fs.utimesSync(destino, geradoEm, geradoEm);
    gerados.push({
      arquivo: doc.arquivo,
      titulo: arquivoPdf.titulo,
      bytes: pdf.length,
      paginas: doc.paginas.length,
      paginasNoArquivo: contarPaginasDoArquivo(pdf),
    });
  }
  return gerados;
}
