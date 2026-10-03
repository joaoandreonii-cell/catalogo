'use client';

import { useEffect, useState } from 'react';
import { urlWebp, type Largura } from '@/lib/imagens/variantes';
import { usePainel } from './ProvedorDoPainel';

/**
 * O endereço para mostrar uma foto no painel (spec §9.4): foto nova, ainda só no rascunho, vem dos bytes guardados (e o
 * endereço é liberado ao sair); foto publicada vem de `/img/`. `null` nos instantes até o endereço dos bytes existir.
 */
export function useUrlDaFoto(arquivo: string, largura: Largura = 400): string | null {
  const bytes = usePainel().rascunho?.fotos[arquivo];
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!bytes) {
      setUrl(null);
      return;
    }
    const criada = URL.createObjectURL(bytes);
    setUrl(criada);
    return () => URL.revokeObjectURL(criada);
  }, [bytes]);
  return bytes ? url : urlWebp(arquivo, largura);
}
