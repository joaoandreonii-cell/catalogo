import fs from 'node:fs';
import path from 'node:path';
import type { PdfIndice } from '../conteudo/indice';

/**
 * PDFs publicados neste build, lidos do `public/catalogo.json` (spec §11: o menu sai de lá). Sem o arquivo,
 * ou com ele inválido, devolve uma lista vazia e o site esconde o menu.
 */
export function lerPdfsPublicados(arquivo = path.join(process.cwd(), 'public', 'catalogo.json')): PdfIndice[] {
  try {
    const catalogo = JSON.parse(fs.readFileSync(arquivo, 'utf8')) as { pdfs?: unknown };
    return Array.isArray(catalogo.pdfs) ? (catalogo.pdfs as PdfIndice[]) : [];
  } catch {
    return [];
  }
}
