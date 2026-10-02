'use client';

import { lerQuantidade, QUANTIDADE_MAXIMA } from '@/lib/grade/quantidades';
import { selecionarAoFocar } from './selecionar';

type Props = { rotulo: string; valor: number; aoMudar: (n: number) => void };

const BOTAO =
  'grid size-11 shrink-0 place-items-center border border-marinho bg-white text-lg font-bold text-marinho hover:bg-caramelo-claro disabled:cursor-not-allowed disabled:border-borda disabled:bg-white disabled:text-cinza';

/** "− campo +" da grade (spec §8.5): botões de 44 px e campo numérico em que digitar substitui o valor. */
export function ControleQuantidade({ rotulo, valor, aoMudar }: Props) {
  return (
    <div className="flex shrink-0 items-stretch">
      <button type="button" aria-label={`Diminuir ${rotulo}`} disabled={valor <= 0} onClick={() => aoMudar(valor - 1)} className={BOTAO}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={rotulo}
        value={String(valor)}
        onChange={(e) => aoMudar(lerQuantidade(e.target.value))}
        {...selecionarAoFocar}
        className={`h-11 w-14 scroll-mt-20 scroll-mb-32 border-y border-marinho text-center font-mono text-sm ${
          valor > 0 ? 'bg-caramelo-claro font-semibold text-caramelo-acao' : 'bg-white text-tinta'
        }`}
      />
      <button
        type="button"
        aria-label={`Aumentar ${rotulo}`}
        disabled={valor >= QUANTIDADE_MAXIMA}
        onClick={() => aoMudar(valor + 1)}
        className={BOTAO}
      >
        +
      </button>
    </div>
  );
}
