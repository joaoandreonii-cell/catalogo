import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** Um pedaço de texto da página e o tamanho da letra, em pontos: no celular, cada ponto vira uns 0,63 px. */
export type TextoPdf = { texto: string; tamanho: number };
export type PdfLido = { paginas: string[]; textos: TextoPdf[][]; links: string[][]; titulo: string; idioma: string | null };

/**
 * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
 * normalizados; os pedaços de texto com o tamanho da letra; os endereços dos links de cada página;
 * e o título e o idioma dos metadados.
 */
export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
  // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
  const tarefa = getDocument({ data: new Uint8Array(dados) });
  try {
    const pdf = await tarefa.promise;
    const paginas: string[] = [];
    const textos: TextoPdf[][] = [];
    const links: string[][] = [];
    for (let n = 1; n <= pdf.numPages; n += 1) {
      const pagina = await pdf.getPage(n);
      const { items } = await pagina.getTextContent();
      const texto = items.map((item) => ('str' in item ? item.str : '')).join(' ');
      paginas.push(texto.replace(/\s+/g, ' ').trim());
      textos.push(
        items.flatMap((item) =>
          'str' in item && item.str.trim() ? [{ texto: item.str, tamanho: Math.round(Math.hypot(item.transform[0], item.transform[1]) * 10) / 10 }] : [],
        ),
      );
      const anotacoes = (await pagina.getAnnotations()) as { subtype: string; url?: string }[];
      links.push(anotacoes.flatMap((a) => (a.subtype === 'Link' && a.url ? [a.url] : [])));
    }
    const { info } = await pdf.getMetadata();
    const { Title, Language } = info as { Title?: string; Language?: string };
    return { paginas, textos, links, titulo: Title ?? '', idioma: Language ?? null };
  } finally {
    await tarefa.destroy();
  }
}
