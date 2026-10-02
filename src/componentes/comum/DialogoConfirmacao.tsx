'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  aberto: boolean;
  titulo: string;
  children?: ReactNode;
  confirmar: string;
  cancelar?: string;
  aoConfirmar: () => void;
  /** Cancelar, Esc ou o próprio fechamento do diálogo. Precisa aceitar ser chamado mais de uma vez. */
  aoFechar: () => void;
};

/** Pergunta de confirmação num <dialog> modal. O foco começa em "Cancelar", a opção que não apaga nada. */
export function DialogoConfirmacao({ aberto, titulo, children, confirmar, cancelar = 'Cancelar', aoConfirmar, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const botaoCancelar = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      botaoCancelar.current?.focus();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] bg-concreto p-0 text-tinta backdrop:bg-marinho/70"
    >
      <div className="border-t-2 border-marinho p-5">
        <h2 id={`${id}-titulo`} className="texto-secao text-2xl text-marinho">
          {titulo}
        </h2>
        {children && <div className="mt-3 space-y-2 text-sm leading-relaxed">{children}</div>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            ref={botaoCancelar}
            type="button"
            onClick={aoFechar}
            className="min-h-11 border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
          >
            {cancelar}
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            className="min-h-11 bg-caramelo-acao px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
          >
            {confirmar}
          </button>
        </div>
      </div>
    </dialog>
  );
}
