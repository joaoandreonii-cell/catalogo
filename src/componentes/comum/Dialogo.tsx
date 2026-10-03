'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  aberto: boolean;
  titulo: string;
  /** Esc, o botão de fechar ou o próprio fechamento do diálogo. Precisa aceitar ser chamado mais de uma vez. */
  aoFechar: () => void;
  /** Enquanto verdadeiro, o Esc não fecha (uma publicação em andamento). */
  bloqueado?: boolean;
  children: ReactNode;
};

/** Um <dialog> modal sem botões fixos, para os diálogos do painel que mudam de conteúdo (a publicação). O foco vai para o título. */
export function Dialogo({ aberto, titulo, aoFechar, bloqueado = false, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cabecalho = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      cabecalho.current?.focus();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onCancel={(e) => {
        if (bloqueado) e.preventDefault();
      }}
      className="m-auto max-h-[90vh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto bg-concreto p-0 text-tinta backdrop:bg-marinho/70"
    >
      <div className="border-t-2 border-marinho p-5">
        <h2 ref={cabecalho} id={`${id}-titulo`} tabIndex={-1} className="texto-secao text-2xl text-marinho focus:outline-none">
          {titulo}
        </h2>
        <div className="mt-3 grid gap-3 text-sm leading-relaxed">{children}</div>
      </div>
    </dialog>
  );
}
