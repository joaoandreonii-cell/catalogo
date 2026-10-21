import { MARCADORES_REVISAR, type Conteudo, type Produto } from '../../src/lib/conteudo/esquemas';

/**
 * A mesclagem dos cintos da fase 7b (spec da 7b, §3.1), feita uma vez só por script na branch: o tipo de couro separa os
 * produtos, e o tipo de cinta vira variante (um valor do eixo principal "Cinta", com a REF de cada um). Junto, as descrições
 * de hoje são convertidas para os estilos fixos (§3.3). Depois o João revisa os textos no painel.
 */
export type VarianteDaMescla = { produto: string; ref: string; valor: { id: string; rotulo: string } };
export type Mescla = { id: string; nome: string; eixo: string; variantes: VarianteDaMescla[] };

/** Os 8 cintos viram 4 produtos: 3 mesclados (abaixo) e o eletricista em couro cromo (REF 1691), que fica como está. */
export const MESCLAS_DOS_CINTOS: Mescla[] = [
  {
    id: 'cinto-para-carpinteiro-couro-cromo',
    nome: 'Cinto para Carpinteiro em Couro Cromo',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno', ref: '1727', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
      { produto: 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro', ref: '1690', valor: { id: 'couro', rotulo: 'Couro' } },
    ],
  },
  {
    id: 'cinto-para-carpinteiro-couro-atanado',
    nome: 'Cinto para Carpinteiro em Couro Atanado',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-carpinteiro-couro-e-polipropileno', ref: '105', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
      { produto: 'cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno', ref: '1547', valor: { id: 'couro', rotulo: 'Couro' } },
    ],
  },
  {
    id: 'cinto-para-eletricista-couro-atanado',
    nome: 'Cinto para Eletricista em Couro Atanado',
    eixo: 'Cinta',
    variantes: [
      { produto: 'cinto-para-eletricista-rebitado', ref: '894', valor: { id: 'polipropileno-com-fivela', rotulo: 'Polipropileno com fivela' } },
      { produto: 'cinto-para-eletricista-rebitado-couro-natural', ref: '1548', valor: { id: 'couro', rotulo: 'Couro' } },
      {
        produto: 'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
        ref: '1549',
        valor: { id: 'polipropileno-com-fecho-cor-pinhao', rotulo: 'Polipropileno com fecho, cor pinhão' },
      },
    ],
  },
];

export class ErroDaMescla extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDaMescla';
  }
}

export type ResultadoDaMescla = { conteudo: Conteudo; apagados: string[] };

function mesclar(mescla: Mescla, absorvidos: Produto[]): Produto {
  const [base] = absorvidos;
  return {
    id: mescla.id,
    nome: mescla.nome,
    linha: base.linha,
    categoria: base.categoria,
    ordem: Math.min(...absorvidos.map((p) => p.ordem)),
    ativo: absorvidos.some((p) => p.ativo),
    ref: null,
    resumo: base.resumo,
    descricao: base.descricao,
    // A cinta agora é a variante: o item "Cinta" da ficha da primeira valeria só para ela.
    ficha: base.ficha.filter((item) => item.rotulo.trim().toLowerCase() !== mescla.eixo.toLowerCase()),
    fotos: mescla.variantes.flatMap((v, i) => absorvidos[i].fotos.map((foto) => ({ ...foto, variante: v.valor.id }))),
    grade: {
      principal: { nome: mescla.eixo, tipo: 'texto', valores: mescla.variantes.map((v) => ({ id: v.valor.id, rotulo: v.valor.rotulo, ref: v.ref })) },
      secundario: null,
      indisponiveis: [],
    },
    pdfPaginaInteira: absorvidos.some((p) => p.pdfPaginaInteira),
    revisar: MARCADORES_REVISAR.filter((m) => m === 'ficha' || absorvidos.some((p) => p.revisar.includes(m))),
  };
}

/**
 * Junta os produtos de cada mescla num produto novo e tira os absorvidos; o destaque da página inicial que era um deles
 * passa para o novo. Confere tudo antes: produto que falta, REF diferente, produto que já tem grade ou id novo ocupado param
 * a mescla com uma mensagem, sem devolver nada pela metade. Não mexe no conteúdo recebido.
 */
export function mesclarProdutos(conteudo: Conteudo, mesclas: readonly Mescla[]): ResultadoDaMescla {
  const copia = structuredClone(conteudo);
  const porId = new Map(copia.produtos.map((p) => [p.id, p]));
  const novos: Produto[] = [];
  const destinos = new Map<string, string>();
  for (const mescla of mesclas) {
    if (porId.has(mescla.id)) throw new ErroDaMescla(`O id ${mescla.id} já existe`);
    const absorvidos = mescla.variantes.map((v) => {
      const produto = porId.get(v.produto);
      if (!produto) throw new ErroDaMescla(`Produto não encontrado: ${v.produto} (REF ${v.ref}). Os cintos já foram mesclados?`);
      if (produto.ref !== v.ref) throw new ErroDaMescla(`${v.produto} tem a REF ${produto.ref ?? 'nenhuma'}, e a mescla espera ${v.ref}`);
      if (produto.grade.principal) throw new ErroDaMescla(`${v.produto} já tem grade; a mescla só junta produtos sem grade`);
      return produto;
    });
    novos.push(mesclar(mescla, absorvidos));
    for (const v of mescla.variantes) destinos.set(v.produto, mescla.id);
  }
  const { catalogo } = copia.config;
  catalogo.destaqueInicio = destinos.get(catalogo.destaqueInicio) ?? catalogo.destaqueInicio;
  copia.produtos = [...copia.produtos.filter((p) => !destinos.has(p.id)), ...novos];
  return { conteudo: copia, apagados: [...destinos.keys()] };
}

/** O `public/_redirects` da Cloudflare: cada endereço antigo leva ao produto novo (301, permanente). */
export function textoDosRedirecionamentos(mesclas: readonly Mescla[]): string {
  const linhas = mesclas.flatMap((m) => m.variantes.map((v) => `/p/${v.produto} /p/${m.id} 301`));
  return `# Endereços antigos dos cintos mesclados na fase 7b (scripts/conteudo/mesclar-cintos.ts).\n${linhas.join('\n')}\n`;
}

/** Até quantos caracteres uma linha terminada em ":" é subtítulo; mais longa, é a frase que apresenta a lista. */
const LIMITE_DO_SUBTITULO = 40;

const ehSubtitulo = (linha: string) => linha.endsWith(':') && linha.length <= LIMITE_DO_SUBTITULO;

/**
 * Converte uma descrição de hoje para os estilos fixos (spec da 7b, §3.3). A heurística não é perfeita, e o João revisa
 * no painel:
 * - linha curta (até 40 caracteres) terminada em ":" vira subtítulo, sem os dois-pontos; a mais longa fica no parágrafo;
 * - as linhas logo abaixo (pulando as em branco logo depois) viram lista, sem o ";" do fim, se forem duas ou mais;
 *   uma linha só continua parágrafo. A lista acaba na linha em branco ou no próximo subtítulo;
 * - linhas que já começam com "## " ou "- " ficam como estão.
 */
export function converterDescricao(texto: string): string {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim());
  const blocos: string[][] = [];
  let paragrafo: string[] = [];
  const fecharParagrafo = () => {
    if (paragrafo.length > 0) blocos.push(paragrafo);
    paragrafo = [];
  };
  for (let i = 0; i < linhas.length; ) {
    const linha = linhas[i];
    if (linha === '') {
      fecharParagrafo();
      i += 1;
      continue;
    }
    if (linha.startsWith('## ') || linha.startsWith('- ') || !linha.endsWith(':')) {
      paragrafo.push(linha);
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < linhas.length && linhas[j] === '') j += 1;
    const itens: string[] = [];
    while (j < linhas.length && linhas[j] !== '' && !ehSubtitulo(linhas[j])) itens.push(linhas[j++]);
    if (ehSubtitulo(linha)) {
      fecharParagrafo();
      blocos.push([`## ${linha.slice(0, -1).trim()}`]);
    } else {
      paragrafo.push(linha);
      fecharParagrafo();
    }
    if (itens.length >= 2) blocos.push(itens.map((item) => `- ${item.replace(/;$/, '')}`));
    else if (itens.length === 1) blocos.push(itens);
    i = j;
  }
  fecharParagrafo();
  return blocos.map((bloco) => bloco.join('\n')).join('\n\n');
}

/** Todas as descrições convertidas, sem mexer no conteúdo recebido. */
export function converterDescricoes(conteudo: Conteudo): Conteudo {
  return { ...conteudo, produtos: conteudo.produtos.map((p) => ({ ...p, descricao: converterDescricao(p.descricao) })) };
}
