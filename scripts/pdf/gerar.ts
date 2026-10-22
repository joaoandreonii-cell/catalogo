import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { arquivosDePdf, montarDocumento, type DocumentoPdf, type PaginaPdf } from '../../src/lib/pdf/documento';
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

/**
 * `paginas` são as do documento; `paginasNoArquivo`, as que o react-pdf de fato gravou (uma a mais = uma página
 * continuou na seguinte); `continuaram`, o nome de cada página que não coube (vazio quando não sobrou página).
 */
export type PdfGerado = { arquivo: string; titulo: string; bytes: number; paginas: number; paginasNoArquivo: number; continuaram: string[] };

/** A linha do log do build: as páginas que o arquivo tem de verdade. */
export function linhaDoPdf(pdf: PdfGerado): string {
  return `  ${pdf.arquivo}: ${pdf.paginasNoArquivo} páginas, ${tamanhoArquivo(pdf.bytes)}`;
}

export function avisoDeTamanho(pdf: PdfGerado): string | null {
  if (pdf.bytes <= LIMITE_AVISO_PDF) return null;
  return `Aviso: ${pdf.arquivo} tem ${tamanhoArquivo(pdf.bytes)}, acima de 15 MB. Reduza as fotos ou divida o catálogo.`;
}

/**
 * A página que não cabe continua na seguinte, com a faixa repetida e a numeração certa (spec da 7c, §4.2). Não é
 * erro, mas o build avisa e diz qual foi: um produto (nome, ficha ou tabela longos) ou uma abertura (texto longo).
 */
export function avisoDePaginas(pdf: PdfGerado): string | null {
  if (pdf.paginasNoArquivo === pdf.paginas) return null;
  const quais = pdf.continuaram.length > 0 ? `Não coube numa página e continuou na seguinte: ${pdf.continuaram.join(', ')}.` : 'Alguma página não coube e continuou na seguinte.';
  return `Aviso: ${pdf.arquivo} tem ${pdf.paginasNoArquivo} páginas, mas o catálogo previa ${pdf.paginas}. ${quais}`;
}

/** Como o aviso chama uma página: o produto pelo nome, as outras pelo que são. */
function nomeDaPagina(pagina: PaginaPdf): string {
  switch (pagina.tipo) {
    case 'produto':
      return `"${pagina.produto.nome}"`;
    case 'abertura':
      return `abertura "${pagina.secao.nome}"`;
    case 'capa':
      return 'a capa';
    case 'contracapa':
      return 'a contracapa';
  }
}

/** Conta os objetos `/Type /Page` do arquivo (sem `/Pages`), para não depender do pdfjs-dist, que só roda nos testes. */
function contarPaginasDoArquivo(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page(?![A-Za-z])/g) ?? []).length;
}

/** Quais páginas do documento passam de uma página: cada uma é desenhada sozinha. Só roda quando o arquivo saiu com páginas a mais. */
async function paginasQueContinuaram(doc: DocumentoPdf, recursos: RecursosPdf): Promise<string[]> {
  const nomes: string[] = [];
  for (const pagina of doc.paginas) {
    const sozinha = await renderizarPdf({ ...doc, paginas: [pagina] }, recursos);
    if (contarPaginasDoArquivo(sozinha) > 1) nomes.push(nomeDaPagina(pagina));
  }
  return nomes;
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
    const paginasNoArquivo = contarPaginasDoArquivo(pdf);
    gerados.push({
      arquivo: doc.arquivo,
      titulo: arquivoPdf.titulo,
      bytes: pdf.length,
      paginas: doc.paginas.length,
      paginasNoArquivo,
      continuaram: paginasNoArquivo === doc.paginas.length ? [] : await paginasQueContinuaram(doc, recursos),
    });
  }
  return gerados;
}
