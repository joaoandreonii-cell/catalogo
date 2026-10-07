'use client';

import { useEffect, useState } from 'react';
import { urlWebp, type Largura } from '@/lib/imagens/variantes';
import { usePainel } from './ProvedorDoPainel';

/**
 * O endereço para mostrar uma foto no painel (spec §9.4): foto nova, ainda só no rascunho, vem dos bytes guardados (e o
 * endereço é liberado ao sair); foto publicada vem de `/img/`. `null` nos instantes até o endereço dos bytes existir.
 *
 * A foto publicada leva no endereço o commit que o site mostra (`?site=`). Logo depois de publicar, ela ainda não existe e o
 * site responde 404; como `/img/*` fica guardado por um ano, um 404 guardado no endereço de sempre ficaria "Processando" até
 * limpar o navegador (e estragaria a foto no site público, aberto no mesmo navegador). Com o commit no endereço, o 404 fica
 * num endereço que ninguém mais pede: quando a publicação entra no ar, o commit muda e a foto é pedida de novo.
 */
export function useUrlDaFoto(arquivo: string, largura: Largura = 400): string | null {
  const painel = usePainel();
  const bytes = painel.rascunho?.fotos[arquivo];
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
  if (bytes) return url;
  const versao = painel.commitNoAr ?? painel.base?.sha;
  return versao ? `${urlWebp(arquivo, largura)}?site=${versao.slice(0, 12)}` : urlWebp(arquivo, largura);
}
