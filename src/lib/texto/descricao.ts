/**
 * A descrição do produto com os estilos fixos (spec da 7b, §3.3), no mesmo campo de sempre: **negrito**, *itálico*, subtítulo
 * (linha que começa com "## ") e lista (linhas que começam com "- "); a linha em branco separa os parágrafos. O texto nunca
 * vira HTML: quem desenha monta os elementos a partir destes blocos.
 */
export type Trecho = { texto: string; negrito?: true; italico?: true };
export type BlocoDaDescricao =
  | { tipo: 'paragrafo'; linhas: Trecho[][] }
  | { tipo: 'subtitulo'; trechos: Trecho[] }
  | { tipo: 'lista'; itens: Trecho[][] };

export const MARCA_SUBTITULO = '## ';
export const MARCA_ITEM = '- ';

type Estilo = Omit<Trecho, 'texto'>;

/**
 * ***os dois***, **negrito** e *itálico* (o itálico não começa nem termina em espaço: "5 * 3" fica como está). O itálico
 * aceita **negrito** dentro: é o que os botões I e B geram quando o B vem depois.
 */
const MARCAS = /\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(?=\S)((?:\*\*(?=\S).+?(?<=\S)\*\*|[^*])+?)(?<=\S)\*/g;

/** Os trechos de uma linha, com o estilo de cada um. Marca sem par fica como texto. */
export function lerTrechos(texto: string, estilo: Estilo = {}): Trecho[] {
  const trechos: Trecho[] = [];
  let depois = 0;
  for (const marca of texto.matchAll(MARCAS)) {
    if (marca.index > depois) trechos.push({ texto: texto.slice(depois, marca.index), ...estilo });
    if (marca[1] !== undefined) trechos.push(...lerTrechos(marca[1], { ...estilo, negrito: true, italico: true }));
    else if (marca[2] !== undefined) trechos.push(...lerTrechos(marca[2], { ...estilo, negrito: true }));
    else trechos.push(...lerTrechos(marca[3], { ...estilo, italico: true }));
    depois = marca.index + marca[0].length;
  }
  if (depois < texto.length) trechos.push({ texto: texto.slice(depois), ...estilo });
  return trechos;
}

/** Os blocos da descrição, na ordem: parágrafos (com as quebras de linha), subtítulos e listas. */
export function blocosDaDescricao(descricao: string): BlocoDaDescricao[] {
  const blocos: BlocoDaDescricao[] = [];
  let aberto: BlocoDaDescricao | null = null;
  for (const bruta of descricao.split(/\r?\n/)) {
    const linha = bruta.trim();
    if (linha === '') {
      aberto = null;
      continue;
    }
    const subtitulo = /^##(?:\s+(.*))?$/.exec(linha);
    if (subtitulo) {
      aberto = null;
      const texto = (subtitulo[1] ?? '').trim();
      if (texto) blocos.push({ tipo: 'subtitulo', trechos: lerTrechos(texto) });
      continue;
    }
    if (linha.startsWith(MARCA_ITEM)) {
      const item = lerTrechos(linha.slice(MARCA_ITEM.length).trim());
      if (aberto?.tipo === 'lista') aberto.itens.push(item);
      else blocos.push((aberto = { tipo: 'lista', itens: [item] }));
      continue;
    }
    if (aberto?.tipo === 'paragrafo') aberto.linhas.push(lerTrechos(linha));
    else blocos.push((aberto = { tipo: 'paragrafo', linhas: [lerTrechos(linha)] }));
  }
  return blocos;
}

const semMarcas = (trechos: Trecho[]) => trechos.map((t) => t.texto).join('');

/**
 * O começo da descrição em texto simples, para onde o site usa a descrição no lugar do resumo (a descrição para o Google):
 * o primeiro bloco que não é subtítulo, sem as marcas e numa linha só.
 */
export function primeiroParagrafo(descricao: string): string {
  const bloco = blocosDaDescricao(descricao).find((b) => b.tipo !== 'subtitulo');
  if (bloco?.tipo === 'paragrafo') return bloco.linhas.map(semMarcas).join(' ');
  if (bloco?.tipo === 'lista') return bloco.itens.map(semMarcas).join('; ');
  return '';
}
