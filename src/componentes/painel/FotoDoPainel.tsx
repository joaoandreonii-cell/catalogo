'use client';

import { useEffect, useState } from 'react';
import { useUrlDaFoto } from './useUrlDaFoto';

type Props = { arquivo: string; alt: string; className?: string };

/**
 * Uma foto do catálogo no painel, recortada no quadrado. Foto nova vem dos bytes do rascunho; foto publicada vem de
 * `/img/` (spec §9.4). Uma foto publicada cujo build ainda não terminou não tem arquivo em `/img/`: aparece como "processando".
 */
export function FotoDoPainel({ arquivo, alt, className = '' }: Props) {
  const src = useUrlDaFoto(arquivo);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [arquivo]);

  return (
    <div className={`relative aspect-square overflow-hidden bg-fundo-foto ${className}`}>
      {falhou ? (
        <span role="img" aria-label={`${alt} (processando)`} data-estado="processando" className="absolute inset-0 grid place-items-center p-1 text-center font-mono text-[10px] uppercase text-cinza">
          Processando
        </span>
      ) : (
        src && <img src={src} alt={alt} onError={() => setFalhou(true)} className="absolute inset-0 size-full object-cover mix-blend-multiply" />
      )}
    </div>
  );
}
