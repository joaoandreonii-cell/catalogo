import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

/**
 * Um pedaço de texto da página e o tamanho da letra, em pontos: no celular, cada ponto vira uns 0,63 px.
 * `dentroDaPagina`: a linha de base cai na página (o que passa do pé existe no arquivo, mas ninguém vê).
 */
export type TextoPdf = { texto: string; tamanho: number; dentroDaPagina: boolean };
/** Um caminho desenhado na página: a cor ("#133163") e a largura e a altura, em pontos, da caixa que o contém. */
export type FormaPdf = { cor: string; largura: number; altura: number };
export type PdfLido = {
  paginas: string[];
  textos: TextoPdf[][];
  links: string[][];
  /** A cor de fundo de cada página ("#133163"): a primeira cor de preenchimento, a do retângulo da página inteira. */
  fundos: (string | null)[];
  /** Os caminhos preenchidos (fundos de caixas, amostras) e os contornados (bordas) de cada página, na ordem em que foram desenhados. */
  preenchimentos: FormaPdf[][];
  contornos: FormaPdf[][];
  titulo: string;
  idioma: string | null;
};

/**
 * Só para testes (spec §14): o texto de cada página, extraído com o pdfjs-dist, com os espaços
 * normalizados; os pedaços de texto com o tamanho da letra; os endereços dos links, a cor de
 * fundo e as formas (caixas e bordas) de cada página; e o título e o idioma dos metadados.
 */
export async function lerPdf(dados: Uint8Array): Promise<PdfLido> {
  // O pdfjs-dist toma posse do buffer que recebe: passa uma cópia.
  const tarefa = getDocument({ data: new Uint8Array(dados) });
  try {
    const pdf = await tarefa.promise;
    const paginas: string[] = [];
    const textos: TextoPdf[][] = [];
    const links: string[][] = [];
    const fundos: (string | null)[] = [];
    const preenchimentos: FormaPdf[][] = [];
    const contornos: FormaPdf[][] = [];
    for (let n = 1; n <= pdf.numPages; n += 1) {
      const pagina = await pdf.getPage(n);
      const { items } = await pagina.getTextContent();
      const texto = items.map((item) => ('str' in item ? item.str : '')).join(' ');
      paginas.push(texto.replace(/\s+/g, ' ').trim());
      const altura = pagina.getViewport({ scale: 1 }).height;
      textos.push(
        items.flatMap((item) =>
          'str' in item && item.str.trim()
            ? [{ texto: item.str, tamanho: Math.round(Math.hypot(item.transform[0], item.transform[1]) * 10) / 10, dentroDaPagina: item.transform[5] >= 0 && item.transform[5] <= altura }]
            : [],
        ),
      );
      const anotacoes = (await pagina.getAnnotations()) as { subtype: string; url?: string }[];
      links.push(anotacoes.flatMap((a) => (a.subtype === 'Link' && a.url ? [a.url] : [])));
      const { fnArray, argsArray } = await pagina.getOperatorList();
      const primeira = fnArray.indexOf(OPS.setFillRGBColor);
      fundos.push(primeira >= 0 ? String(argsArray[primeira][0]) : null);

      const cheios: FormaPdf[] = [];
      const bordas: FormaPdf[] = [];
      let corCheia = '';
      let corBorda = '';
      fnArray.forEach((op, i) => {
        if (op === OPS.setFillRGBColor) corCheia = String(argsArray[i][0]);
        if (op === OPS.setStrokeRGBColor) corBorda = String(argsArray[i][0]);
        if (op !== OPS.constructPath) return;
        const [pintura, , caixa] = argsArray[i] as [number, unknown, number[] | null];
        if (!caixa) return;
        const medida = (cor: string): FormaPdf => ({ cor, largura: Math.round((caixa[2] - caixa[0]) * 10) / 10, altura: Math.round((caixa[3] - caixa[1]) * 10) / 10 });
        if (pintura === OPS.fill || pintura === OPS.fillStroke) cheios.push(medida(corCheia));
        if (pintura === OPS.stroke || pintura === OPS.fillStroke) bordas.push(medida(corBorda));
      });
      preenchimentos.push(cheios);
      contornos.push(bordas);
    }
    const { info } = await pdf.getMetadata();
    const { Title, Language } = info as { Title?: string; Language?: string };
    return { paginas, textos, links, fundos, preenchimentos, contornos, titulo: Title ?? '', idioma: Language ?? null };
  } finally {
    await tarefa.destroy();
  }
}
