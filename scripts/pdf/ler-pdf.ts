import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export type PdfLido = { paginas: string[]; titulo: string; idioma: string | null };

/**
 * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
 * normalizados, mais o título e o idioma dos metadados.
 */
export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
  // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
  const tarefa = getDocument({ data: new Uint8Array(dados) });
  try {
    const pdf = await tarefa.promise;
    const paginas: string[] = [];
    for (let n = 1; n <= pdf.numPages; n += 1) {
      const pagina = await pdf.getPage(n);
      const { items } = await pagina.getTextContent();
      const texto = items.map((item) => ('str' in item ? item.str : '')).join(' ');
      paginas.push(texto.replace(/\s+/g, ' ').trim());
    }
    const { info } = await pdf.getMetadata();
    const { Title, Language } = info as { Title?: string; Language?: string };
    return { paginas, titulo: Title ?? '', idioma: Language ?? null };
  } finally {
    await tarefa.destroy();
  }
}
