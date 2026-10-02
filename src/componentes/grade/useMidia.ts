import { useCallback, useSyncExternalStore } from 'react';

/** true quando a media query vale. No HTML estático e na hidratação é false: o layout do celular vem primeiro. */
export function useMidia(consulta: string): boolean {
  const assinar = useCallback(
    (avisar: () => void) => {
      const lista = window.matchMedia(consulta);
      lista.addEventListener('change', avisar);
      return () => lista.removeEventListener('change', avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(assinar, () => window.matchMedia(consulta).matches, () => false);
}
