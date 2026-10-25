'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';

/** Menu das linhas no celular: fecha ao navegar (o layout persiste entre páginas) e com Esc. */
export function MenuCelular({ children, rotulo = 'Linhas' }: { children: ReactNode; rotulo?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const caminho = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [caminho]);

  return (
    <details
      ref={ref}
      className="relative md:hidden"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && ref.current) ref.current.open = false;
      }}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center border border-papel/40 px-4 font-mono text-xs uppercase">
        {rotulo}
      </summary>
      {children}
    </details>
  );
}
