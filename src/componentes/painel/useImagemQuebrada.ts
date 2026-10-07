'use client';

import { useEffect, useState } from 'react';

/**
 * Uma foto publicada cujo build ainda não terminou não existe em `/img/` (spec §9.4): o `<img>` falha e a tela mostra
 * "processando" no lugar dele. Um endereço novo volta a tentar: trocar de foto, ou o site trocar de versão (o endereço da foto
 * publicada leva o commit no ar; veja `useUrlDaFoto`).
 */
export function useImagemQuebrada(src: string | null) {
  const [quebrada, setQuebrada] = useState(false);
  useEffect(() => setQuebrada(false), [src]);
  return { quebrada, aoFalhar: () => setQuebrada(true) };
}
