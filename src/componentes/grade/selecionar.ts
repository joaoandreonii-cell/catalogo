import type { FocusEvent, MouseEvent } from 'react';

/**
 * "Digitar substitui o valor" (spec §8.5): o campo seleciona todo o texto ao receber o foco. Quando o foco vem de
 * um clique, o mouseup logo depois desfaria a seleção em alguns navegadores; por isso ele é ignorado uma vez.
 */
export const selecionarAoFocar = {
  onFocus(e: FocusEvent<HTMLInputElement>) {
    e.currentTarget.select();
    e.currentTarget.dataset.recemFocado = 'sim';
  },
  onMouseUp(e: MouseEvent<HTMLInputElement>) {
    if (e.currentTarget.dataset.recemFocado) e.preventDefault();
    delete e.currentTarget.dataset.recemFocado;
  },
  onBlur(e: FocusEvent<HTMLInputElement>) {
    delete e.currentTarget.dataset.recemFocado;
  },
};
