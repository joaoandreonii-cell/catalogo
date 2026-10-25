'use client';

import { CAMPO, ROTULO } from './classes';

type Props = { valor: string; aoMudar: (valor: string) => void; erro?: string | null; id?: string };

/**
 * O código de 6 números (spec da fase 8, §7.3). Uma caixa só, com as 6 casas desenhadas pelo espaçamento: colar o código e o
 * preenchimento automático do celular (`one-time-code`) funcionam sem truque, e o leitor de tela lê um campo só.
 */
export function CampoDoCodigo({ valor, aoMudar, erro, id = 'codigo' }: Props) {
  return (
    <div>
      <label htmlFor={id} className={ROTULO}>
        Código de 6 números
      </label>
      <input
        id={id}
        name="codigo"
        value={valor}
        onChange={(e) => aoMudar(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={7}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`${CAMPO} max-w-[14rem] text-center font-mono text-2xl tracking-[0.5em]`}
      />
      {erro && (
        <p id={`${id}-erro`} className="mt-1 text-sm text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
