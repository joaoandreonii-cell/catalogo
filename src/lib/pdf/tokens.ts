/**
 * Cores da identidade Oficina para o PDF (spec §7.1). O PDF não lê CSS, então os valores repetem os
 * tokens de `src/app/globals.css`; o teste ao lado garante que os dois continuam iguais.
 */
export const CORES_PDF = {
  marinho: '#133163',
  caramelo: '#BF6429',
  carameloAcao: '#A3521E',
  carameloClaro: '#FBEBDD',
  carameloLuz: '#E89A62',
  concreto: '#EEECE6',
  tinta: '#15171C',
  cinza: '#5A5F6A',
  borda: 'rgba(19, 49, 99, 0.2)',
  fundoFoto: '#E3E1DB',
  papel: '#F4F1EA',
  branco: '#FFFFFF',
} as const;

/** Linhas da grade de desenho técnico (utilidades `fundo-tecnico` e `fundo-tecnico-escuro`): cor e opacidade do traço. */
export const GRADE_TECNICA = {
  clara: { cor: CORES_PDF.marinho, opacidade: 0.055 },
  escura: { cor: CORES_PDF.branco, opacidade: 0.06 },
} as const;
