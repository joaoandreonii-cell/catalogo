import type { Grade } from '../conteudo/esquemas';

export const CHAVE_SEM_EIXOS = '_';

/** Chave de uma célula da grade (spec §6.3): "_", "<principal>" ou "<principal>|<secundario>". */
export function chaveCelula(principal: string | null, secundario: string | null): string {
  if (!principal) return CHAVE_SEM_EIXOS;
  return secundario ? `${principal}|${secundario}` : principal;
}

/** Células que o lojista pode preencher, em ordem de leitura (linha a linha da matriz). */
export function chavesValidas(grade: Grade): string[] {
  const { principal, secundario, indisponiveis } = grade;
  if (!principal) return [CHAVE_SEM_EIXOS];
  if (!secundario) return principal.valores.map((v) => chaveCelula(v.id, null));
  const fora = new Set(indisponiveis);
  return principal.valores
    .flatMap((p) => secundario.valores.map((s) => chaveCelula(p.id, s.id)))
    .filter((chave) => !fora.has(chave));
}
