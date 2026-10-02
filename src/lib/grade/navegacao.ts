import { chaveCelula } from './celulas';
import type { VisaoGrade } from './visao';

export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';

const PASSOS: Record<Direcao, readonly [number, number]> = {
  cima: [-1, 0],
  baixo: [1, 0],
  esquerda: [0, -1],
  direita: [0, 1],
};

/**
 * Teclado da planilha (spec §8.5): a próxima célula disponível na direção, pulando as indisponíveis.
 * Devolve null na borda da matriz (ou se a chave não for de uma célula da grade).
 */
export function moverNaPlanilha(visao: VisaoGrade, chave: string, direcao: Direcao): string | null {
  const linhas = visao.principal?.valores ?? [];
  const colunas = visao.secundario?.valores ?? [];
  const [principalId, secundarioId] = chave.split('|');
  let linha = linhas.findIndex((v) => v.id === principalId);
  let coluna = colunas.findIndex((v) => v.id === secundarioId);
  if (linha < 0 || coluna < 0) return null;
  const validas = new Set(visao.celulas);
  const [passoLinha, passoColuna] = PASSOS[direcao];
  for (;;) {
    linha += passoLinha;
    coluna += passoColuna;
    if (linha < 0 || linha >= linhas.length || coluna < 0 || coluna >= colunas.length) return null;
    const proxima = chaveCelula(linhas[linha].id, colunas[coluna].id);
    if (validas.has(proxima)) return proxima;
  }
}
