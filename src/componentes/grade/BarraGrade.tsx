import Link from 'next/link';

export type AvisoGrade = 'adicionado' | 'removido' | null;

type Props = {
  total: number;
  rotuloBotao: string;
  desabilitado: boolean;
  aoConfirmar: () => void;
  aviso: AvisoGrade;
  persistente: boolean;
  /** O valor em reais da grade, para quem entrou: "R$ 310,40" ou "R$ 144,00 + itens sob consulta". */
  valor?: string | null;
};

/** Rodapé fixo da grade (spec §8.5): total sempre visível, o botão principal e o aviso depois de gravar. */
export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, aviso, persistente, valor }: Props) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t-2 border-marinho bg-concreto px-4 py-3 sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-live="polite" className="font-mono text-[11px] uppercase text-cinza">
          Total desta grade: <strong className="texto-secao font-sans text-2xl text-marinho">{total} un.</strong>
          {valor && (
            <>
              {' '}
              <span aria-hidden="true">·</span>{' '}
              <strong className="texto-secao font-sans text-xl text-marinho">{valor}</strong>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={aoConfirmar}
          disabled={desabilitado}
          className="ml-auto min-h-12 border-2 border-marinho bg-amarelo px-5 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo disabled:cursor-not-allowed disabled:border-cinza disabled:bg-cinza disabled:text-white"
        >
          {rotuloBotao}
        </button>
      </div>
      <p role="status" className="text-sm">
        {aviso && (
          <span className="mt-1 inline-flex flex-wrap items-center gap-x-2">
            {aviso === 'adicionado' ? 'Adicionado ✓' : 'Removido do pedido'}
            <span aria-hidden="true">·</span>
            <Link href="/pedido" className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
              Ver pedido
            </Link>
          </span>
        )}
      </p>
      {!persistente && <p className="mt-1 text-xs text-erro">O pedido não será salvo se você fechar a página.</p>}
    </div>
  );
}
