import type { ReactNode } from 'react';

export function EtiquetaRef({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block bg-marinho px-2 py-1 font-mono text-[11px] font-semibold leading-none tracking-wide text-white">
      {children}
    </span>
  );
}
