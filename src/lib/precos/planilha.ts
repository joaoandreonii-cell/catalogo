import { normalizar } from '../busca/normalizar';
import type { Conteudo } from '../conteudo/esquemas';
import { formatarReais, lerReais } from './dinheiro';
import { CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, NOME_DA_CATEGORIA, type CategoriaDePreco, type Precos } from './esquema';
import { itensDePreco, type ItemDePreco } from './itens';
import { comPreco, precoDe } from './operacoes';
import type { Celula, Coluna, PlanilhaParaGravar } from './xlsx';

/** As colunas da planilha de preços (spec da fase 8, §14.2), na ordem. Só Lojista, Atacado e Código são lidas na volta. */
export const COLUNAS_DA_PLANILHA: Coluna[] = [
  { titulo: 'Linha', largura: 20 },
  { titulo: 'Produto', largura: 46 },
  { titulo: 'Tamanho ou variante', largura: 26 },
  { titulo: 'Medida', largura: 16 },
  { titulo: 'REF', largura: 10 },
  { titulo: 'Lojista', largura: 12, dinheiro: true },
  { titulo: 'Atacado', largura: 12, dinheiro: true },
  { titulo: 'Código (não altere)', largura: 50 },
];

/** O código de um item na planilha: "coleira-dupla-de-polipropileno/n-02", "cinto-para-eletricista-em-couro-cromo/_". */
export const codigoDoItem = (item: { produtoId: string; chave: string }) => `${item.produtoId}/${item.chave}`;

/** A planilha com os preços dados (os da tela, com o rascunho), um item por linha, na ordem da tela. */
export function planilhaDePrecos(c: Conteudo, precos: Precos): PlanilhaParaGravar {
  const nomeDaLinha = new Map(c.linhas.map((l) => [l.id, l.nome]));
  const linhaDoProduto = new Map(c.produtos.map((p) => [p.id, p.linha]));
  const linhas = itensDePreco(c).map((item): Celula[] => {
    const reais = (categoria: CategoriaDePreco) => {
      const centavos = precoDe(precos, item.produtoId, item.chave, categoria);
      return centavos === undefined ? null : centavos / 100;
    };
    return [
      nomeDaLinha.get(linhaDoProduto.get(item.produtoId) ?? '') ?? null,
      item.ativo ? item.produto : `${item.produto} (inativo)`,
      item.rotulo,
      item.medida,
      item.ref,
      reais('lojista'),
      reais('atacado'),
      codigoDoItem(item),
    ];
  });
  return { aba: 'Preços', colunas: COLUNAS_DA_PLANILHA, linhas };
}

/** "precos-pacce-2026-10-24.xlsx", com a data do computador de quem baixa. */
export function nomeDaPlanilha(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `precos-pacce-${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}.xlsx`;
}

export type Mudanca = { item: ItemDePreco; categoria: CategoriaDePreco; antes: number | undefined; depois: number | undefined };

export type Importacao =
  /** Nada é aplicado: cada erro diz a linha e a coluna, para corrigir no Excel e importar de novo. */
  | { tipo: 'erros'; erros: string[] }
  | { tipo: 'pronta'; mudancas: Mudanca[]; iguais: number; avisos: string[] };

const comoTexto = (valor: Celula) => (typeof valor === 'number' ? String(valor).replace('.', ',') : (valor ?? '').trim());

/** O valor de uma célula de preço: `null` é sem preço; `'invalido'` não é um preço. Número vem em reais (7,8 ou 7,8000000000000007). */
function centavosDe(valor: Celula): number | null | 'invalido' {
  if (typeof valor === 'number') {
    const centavos = Math.round(valor * 100);
    return Number.isFinite(valor) && centavos >= 1 && centavos <= MAXIMO_EM_CENTAVOS ? centavos : 'invalido';
  }
  const lido = lerReais(valor ?? '');
  if (lido.tipo === 'vazio') return null;
  return lido.tipo === 'valor' ? lido.centavos : 'invalido';
}

/**
 * A planilha que voltou (spec da fase 8, §14.3), comparada com os preços de agora. Acha as colunas Lojista, Atacado e
 * Código pelo título, em qualquer ordem; as outras são ignoradas. A linha 1 é a dos títulos, e os números de linha das
 * mensagens são os do Excel.
 */
export function importarPlanilha(linhas: Celula[][], c: Conteudo, precos: Precos): Importacao {
  const titulos = (linhas[0] ?? []).map((t) => normalizar(comoTexto(t)));
  const colunaDe = (inicio: string) => titulos.findIndex((t) => t.startsWith(inicio));
  const colunas = { lojista: colunaDe('lojista'), atacado: colunaDe('atacado'), codigo: colunaDe('codigo') };
  const faltando = (['lojista', 'atacado', 'codigo'] as const).filter((k) => colunas[k] < 0).map((k) => (k === 'codigo' ? 'Código' : NOME_DA_CATEGORIA[k]));
  if (faltando.length > 0) {
    const lista = faltando.length === 1 ? `Falta a coluna ${faltando[0]}` : `Faltam as colunas ${faltando.slice(0, -1).join(', ')} e ${faltando.at(-1)}`;
    return { tipo: 'erros', erros: [`${lista} na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.`] };
  }

  const itens = itensDePreco(c);
  const porCodigo = new Map(itens.map((item) => [codigoDoItem(item), item]));
  const lidos = new Map<string, { linha: number; valores: Record<CategoriaDePreco, number | null> }>();
  const erros: string[] = [];
  const avisos: string[] = [];
  for (const [i, celulas] of linhas.entries()) {
    if (i === 0 || celulas.every((v) => comoTexto(v) === '')) continue;
    const numero = i + 1;
    // Os códigos do painel são em minúsculas; colado de outro sistema, "Coleira-Teste/N-03" também vale.
    const codigo = comoTexto(celulas[colunas.codigo] ?? null).toLowerCase();
    const temPreco = CATEGORIAS_DE_PRECO.some((cat) => comoTexto(celulas[colunas[cat]] ?? null) !== '');
    if (codigo === '') {
      if (temPreco) erros.push(`Linha ${numero}: falta o código do item (coluna Código).`);
      continue;
    }
    const anterior = lidos.get(codigo);
    if (anterior) {
      erros.push(`Linha ${numero}: o código ${codigo} já apareceu na linha ${anterior.linha}.`);
      continue;
    }
    if (!porCodigo.has(codigo)) {
      avisos.push(`Linha ${numero}: o código ${codigo} não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.`);
      continue;
    }
    const valores = { lojista: null, atacado: null } as Record<CategoriaDePreco, number | null>;
    for (const categoria of CATEGORIAS_DE_PRECO) {
      const celula = celulas[colunas[categoria]] ?? null;
      const centavos = centavosDe(celula);
      if (centavos === 'invalido') erros.push(`Linha ${numero}, coluna ${NOME_DA_CATEGORIA[categoria]}: “${comoTexto(celula)}” não é um preço.`);
      else valores[categoria] = centavos;
    }
    lidos.set(codigo, { linha: numero, valores });
  }
  if (erros.length > 0) return { tipo: 'erros', erros };

  const mudancas: Mudanca[] = [];
  let iguais = 0;
  let foraDaPlanilha = 0;
  for (const item of itens) {
    const lido = lidos.get(codigoDoItem(item));
    if (!lido) {
      foraDaPlanilha += 1;
      continue;
    }
    for (const categoria of CATEGORIAS_DE_PRECO) {
      const antes = precoDe(precos, item.produtoId, item.chave, categoria);
      const depois = lido.valores[categoria] ?? undefined;
      if (antes === depois) iguais += 1;
      else mudancas.push({ item, categoria, antes, depois });
    }
  }
  if (foraDaPlanilha > 0) {
    avisos.push(`${foraDaPlanilha} ${foraDaPlanilha === 1 ? 'item do catálogo não está' : 'itens do catálogo não estão'} na planilha e ${foraDaPlanilha === 1 ? 'fica' : 'ficam'} como ${foraDaPlanilha === 1 ? 'está' : 'estão'}.`);
  }
  return { tipo: 'pronta', mudancas, iguais, avisos };
}

/** Os preços com as mudanças da importação aplicadas (para `editarPrecos`). */
export function aplicarMudancas(precos: Precos, mudancas: readonly Mudanca[]): Precos {
  return mudancas.reduce((p, m) => comPreco(p, m.item.produtoId, m.item.chave, m.categoria, m.depois ?? null), precos);
}

/** "Coleira Teste, Nº 02, Lojista: 7,80 → 8,40" (uma linha do resumo da importação). */
export function descreverMudanca(m: Mudanca): string {
  const valor = (centavos: number | undefined) => (centavos === undefined ? 'sem preço' : formatarReais(centavos));
  const onde = m.item.rotulo ? `${m.item.produto}, ${m.item.rotulo}` : m.item.produto;
  return `${onde}, ${NOME_DA_CATEGORIA[m.categoria]}: ${valor(m.antes)} → ${valor(m.depois)}`;
}
