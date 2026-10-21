import type { Eixo, Grade } from '../conteudo/esquemas';
import { chaveCelula } from './celulas';

/**
 * "Sortidas" (spec da 7b, §3.2): o valor que o catálogo põe sozinho no fim de todo eixo de cor com duas cores ou mais. Não é
 * gravado no conteúdo, e o id fica reservado: nenhuma cor da paleta pode se chamar assim.
 */
export const ID_SORTIDAS = 'sortidas';
export const ROTULO_SORTIDAS = 'Sortidas';

/** Com uma cor só, não há o que sortir. */
export function temSortidas(eixo: Eixo | null): boolean {
  return eixo?.tipo === 'cor' && eixo.valores.length >= 2;
}

/**
 * A grade como o lojista a preenche: "Sortidas" no fim do eixo de cor. Com dois eixos, a célula das Sortidas de um tamanho
 * (ou de uma coluna, quando a cor é o eixo principal) fica indisponível se nenhuma cor dele estiver disponível.
 */
export function gradeComSortidas(grade: Grade): Grade {
  const { principal, secundario, indisponiveis } = grade;
  const fora = new Set(indisponiveis);
  if (principal && secundario && temSortidas(secundario)) {
    const semCor = principal.valores.filter((p) => secundario.valores.every((s) => fora.has(chaveCelula(p.id, s.id))));
    return {
      principal,
      secundario: { ...secundario, valores: [...secundario.valores, { id: ID_SORTIDAS }] },
      indisponiveis: [...indisponiveis, ...semCor.map((p) => chaveCelula(p.id, ID_SORTIDAS))],
    };
  }
  if (principal && temSortidas(principal)) {
    const semCor = (secundario?.valores ?? []).filter((s) => principal.valores.every((p) => fora.has(chaveCelula(p.id, s.id))));
    return {
      principal: { ...principal, valores: [...principal.valores, { id: ID_SORTIDAS }] },
      secundario,
      indisponiveis: [...indisponiveis, ...semCor.map((s) => chaveCelula(ID_SORTIDAS, s.id))],
    };
  }
  return grade;
}

const porcento = (n: number) => `${Math.round(n * 100) / 100}%`;

/** A amostra listrada das Sortidas: faixas diagonais do mesmo tamanho com as cores do produto (um `background-image`). */
export function listrasDeCores(hexes: readonly string[]): string {
  const passo = 100 / hexes.length;
  const faixas = hexes.map((hex, i) => `${hex} ${porcento(i * passo)} ${porcento((i + 1) * passo)}`);
  return `linear-gradient(135deg, ${faixas.join(', ')})`;
}
