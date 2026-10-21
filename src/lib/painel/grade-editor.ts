import type { Eixo, Foto, Grade, Produto, ValorEixo } from '../conteudo/esquemas';
import { slugify, slugUnico } from '../texto/slug';
import { chaveCelula } from '../grade/celulas';
import { comItem, semItem, trocar } from './listas';

/** O montador de grade do painel (spec §6.3 e §9.3): tudo o que muda uma `Grade`, sempre devolvendo uma grade nova. */
export type NomeDoEixo = 'principal' | 'secundario';
export type FormaDaGrade = 'sem' | 'um' | 'dois';
export type TipoDoEixo = Eixo['tipo'];

export const GRADE_VAZIA: Grade = { principal: null, secundario: null, indisponiveis: [] };

export const eixoVazio = (nome: string, tipo: TipoDoEixo): Eixo => ({ nome, tipo, valores: [] });

export function formaDaGrade(grade: Grade): FormaDaGrade {
  if (!grade.principal) return 'sem';
  return grade.secundario ? 'dois' : 'um';
}

/**
 * Muda a forma da grade (passo 1). Ao reduzir, o que sobra de fora some: sem variação perde os dois eixos; um eixo perde o
 * secundário e as combinações indisponíveis. Ao ampliar, nasce o eixo que faltava ("Tamanho" e "Cor").
 */
export function definirForma(grade: Grade, forma: FormaDaGrade): Grade {
  if (forma === 'sem') return { ...GRADE_VAZIA };
  const principal = grade.principal ?? eixoVazio('Tamanho', 'texto');
  if (forma === 'um') return { principal, secundario: null, indisponiveis: [] };
  return { principal, secundario: grade.secundario ?? eixoVazio('Cor', 'cor'), indisponiveis: grade.indisponiveis };
}

/** Quanto a grade perde se for para `forma`: para o aviso "esta mudança apaga N valores". */
export function perdaAoMudarForma(grade: Grade, forma: FormaDaGrade): number {
  const atual = formaDaGrade(grade);
  if (forma === atual) return 0;
  const doPrincipal = grade.principal?.valores.length ?? 0;
  const doSecundario = grade.secundario?.valores.length ?? 0;
  if (forma === 'sem') return doPrincipal + doSecundario;
  if (forma === 'um') return doSecundario + grade.indisponiveis.length;
  return 0;
}

const eixoDe = (grade: Grade, nome: NomeDoEixo): Eixo | null => grade[nome];

function comEixo(grade: Grade, nome: NomeDoEixo, eixo: Eixo): Grade {
  return { ...grade, [nome]: eixo };
}

/** Tira das combinações indisponíveis as que citam um valor que saiu (a combinação "p|s" tem o principal antes e o secundário depois). */
function semCombinacoesDe(indisponiveis: readonly string[], nome: NomeDoEixo, idDoValor: string): string[] {
  const posicao = nome === 'principal' ? 0 : 1;
  return indisponiveis.filter((chave) => chave.split('|')[posicao] !== idDoValor);
}

export function definirNomeDoEixo(grade: Grade, nome: NomeDoEixo, texto: string): Grade {
  const eixo = eixoDe(grade, nome);
  return eixo ? comEixo(grade, nome, { ...eixo, nome: texto }) : grade;
}

/** Trocar o tipo (texto ↔ cor) muda o sentido dos valores, então começa de novo: valores e combinações desse eixo saem. */
export function definirTipoDoEixo(grade: Grade, nome: NomeDoEixo, tipo: TipoDoEixo): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo === tipo) return grade;
  const trocada = comEixo(grade, nome, { ...eixo, tipo, valores: [] });
  return { ...trocada, indisponiveis: eixo.valores.reduce((lista, v) => semCombinacoesDe(lista, nome, v.id), grade.indisponiveis) };
}

/** Um valor de texto novo: o id nasce do rótulo ("Nº 02" → `n-02`), ganha sufixo se repetir e não muda mais (spec §6.3). */
export function adicionarValorDeTexto(grade: Grade, nome: NomeDoEixo, rotulo: string): Grade {
  const eixo = eixoDe(grade, nome);
  const limpo = rotulo.trim();
  if (!eixo || eixo.tipo !== 'texto' || limpo === '') return grade;
  const id = slugUnico(slugify(limpo) || 'valor', eixo.valores.map((v) => v.id));
  return comEixo(grade, nome, { ...eixo, valores: [...eixo.valores, { id, rotulo: limpo }] });
}

/** Os rótulos de uma lista colada ("02, 03, 04", ou um por linha): sem vazios e sem repetir. */
export function rotulosDeUmaLista(texto: string): string[] {
  const vistos = new Set<string>();
  return texto
    .split(/[,;\n\t]+/)
    .map((parte) => parte.trim())
    .filter((parte) => {
      const chave = parte.toLowerCase();
      if (parte === '' || vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });
}

/** "Colar lista" (spec §9.3): cria os valores de uma vez, pulando os rótulos que o eixo já tem. */
export function colarLista(grade: Grade, nome: NomeDoEixo, texto: string): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo !== 'texto') return grade;
  const existentes = new Set(eixo.valores.map((v) => (v.rotulo ?? '').toLowerCase()));
  return rotulosDeUmaLista(texto)
    .filter((rotulo) => !existentes.has(rotulo.toLowerCase()))
    .reduce((atual, rotulo) => adicionarValorDeTexto(atual, nome, rotulo), grade);
}

export type CamposDoValor = { rotulo?: string; medida?: string; ref?: string };

/** Edita rótulo, medida e referência de um valor. `medida` e `ref` só existem no eixo principal (spec §6.3); vazio apaga o campo. */
export function definirCamposDoValor(grade: Grade, nome: NomeDoEixo, indice: number, campos: CamposDoValor): Grade {
  const eixo = eixoDe(grade, nome);
  const atual = eixo?.valores[indice];
  if (!eixo || !atual) return grade;
  const novo: ValorEixo = { ...atual };
  if (campos.rotulo !== undefined && eixo.tipo === 'texto') novo.rotulo = campos.rotulo;
  if (nome === 'principal') {
    for (const campo of ['medida', 'ref'] as const) {
      const valor = campos[campo];
      if (valor === undefined) continue;
      if (valor.trim() === '') delete novo[campo];
      else novo[campo] = valor;
    }
  }
  return comEixo(grade, nome, { ...eixo, valores: comItem(eixo.valores, indice, novo) });
}

export function moverValor(grade: Grade, nome: NomeDoEixo, indice: number, direcao: -1 | 1): Grade {
  const eixo = eixoDe(grade, nome);
  return eixo ? comEixo(grade, nome, { ...eixo, valores: trocar(eixo.valores, indice, direcao) }) : grade;
}

export function removerValor(grade: Grade, nome: NomeDoEixo, indice: number): Grade {
  const eixo = eixoDe(grade, nome);
  const valor = eixo?.valores[indice];
  if (!eixo || !valor) return grade;
  return { ...comEixo(grade, nome, { ...eixo, valores: semItem(eixo.valores, indice) }), indisponiveis: semCombinacoesDe(grade.indisponiveis, nome, valor.id) };
}

/** Liga ou desliga uma cor da paleta num eixo de tipo cor (o id do valor é o id da cor). */
export function alternarCor(grade: Grade, nome: NomeDoEixo, idDaCor: string): Grade {
  const eixo = eixoDe(grade, nome);
  if (!eixo || eixo.tipo !== 'cor') return grade;
  const indice = eixo.valores.findIndex((v) => v.id === idDaCor);
  if (indice >= 0) return removerValor(grade, nome, indice);
  return comEixo(grade, nome, { ...eixo, valores: [...eixo.valores, { id: idDaCor }] });
}

const posicaoDe = (eixo: Eixo | null, id: string) => eixo?.valores.findIndex((v) => v.id === id) ?? -1;

/** As combinações indisponíveis na ordem da matriz (linha a linha), para o arquivo não mudar de ordem à toa. */
function emOrdemDaMatriz(grade: Grade, indisponiveis: readonly string[]): string[] {
  const chave = (c: string) => {
    const [p, s] = c.split('|');
    return posicaoDe(grade.principal, p) * 10_000 + posicaoDe(grade.secundario, s);
  };
  return [...indisponiveis].sort((a, b) => chave(a) - chave(b));
}

/** Passo 4: um clique alterna a célula entre disponível e indisponível. Só vale com dois eixos. */
export function alternarIndisponivel(grade: Grade, idPrincipal: string, idSecundario: string): Grade {
  if (!grade.principal || !grade.secundario) return grade;
  const chave = chaveCelula(idPrincipal, idSecundario);
  const lista = grade.indisponiveis.includes(chave) ? grade.indisponiveis.filter((c) => c !== chave) : [...grade.indisponiveis, chave];
  return { ...grade, indisponiveis: emOrdemDaMatriz(grade, lista) };
}

export function estaDisponivel(grade: Grade, idPrincipal: string, idSecundario: string): boolean {
  return !grade.indisponiveis.includes(chaveCelula(idPrincipal, idSecundario));
}

/** A foto sem a ligação com a variante: volta a ser foto do produto todo. */
function semVariante({ variante: _variante, ...foto }: Foto): Foto {
  return foto;
}

/** "A foto mostra": liga a foto ao valor do eixo principal; vazio ("O produto todo") tira o campo, em vez de gravar texto vazio. */
export function ligarFotoAVariante(foto: Foto, variante: string): Foto {
  return variante === '' ? semVariante(foto) : { ...foto, variante };
}

/**
 * Depois de uma mudança na grade: a foto ligada a um valor que saiu do eixo principal (removido, ou o eixo mudou de tipo
 * ou deixou de existir) volta a ser do produto todo. Sem nada a soltar, devolve o mesmo produto.
 */
export function soltarFotosSemVariante(produto: Produto): Produto {
  const valores = new Set(produto.grade.principal?.valores.map((v) => v.id) ?? []);
  const soltas = (foto: Foto) => foto.variante !== undefined && !valores.has(foto.variante);
  if (!produto.fotos.some(soltas)) return produto;
  return { ...produto, fotos: produto.fotos.map((foto) => (soltas(foto) ? semVariante(foto) : foto)) };
}

/** Lembretes do passo a passo (não bloqueiam; quem bloqueia é a validação da publicação). */
export function lembretesDaGrade(grade: Grade): string[] {
  const lembretes: string[] = [];
  for (const [nome, rotulo] of [['principal', 'principal'], ['secundario', 'secundário']] as const) {
    const eixo = grade[nome];
    if (!eixo) continue;
    if (eixo.nome.trim() === '') lembretes.push(`Dê um nome ao eixo ${rotulo}.`);
    if (eixo.valores.length === 0) lembretes.push(`O eixo ${rotulo} precisa de pelo menos um valor.`);
    if (eixo.tipo === 'texto') {
      const rotulos = eixo.valores.map((v) => (v.rotulo ?? '').trim().toLowerCase());
      if (rotulos.some((r) => r === '')) lembretes.push(`Há valor sem rótulo no eixo ${rotulo}.`);
      if (new Set(rotulos.filter(Boolean)).size < rotulos.filter(Boolean).length) lembretes.push(`Há dois valores com o mesmo rótulo no eixo ${rotulo}.`);
    }
  }
  return lembretes;
}
