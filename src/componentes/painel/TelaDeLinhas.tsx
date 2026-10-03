'use client';

import type { FotoReduzida } from '@/lib/painel/fotos';
import { linhasEmOrdem } from '@/lib/painel/estrutura';
import { CartaoDeLinha } from './CartaoDeLinha';
import { usePainel } from './ProvedorDoPainel';

/** A tela "Linhas e categorias" (spec §9.2). As linhas são as do site (não se criam nem se excluem aqui); as categorias, sim. */
export function TelaDeLinhas({ reduzirFoto }: { reduzirFoto?: (arquivo: Blob) => Promise<FotoReduzida> } = {}) {
  const { conteudo } = usePainel();
  if (!conteudo) return null;
  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Linhas e categorias</h1>
      <p className="mt-1 text-sm text-cinza">A ordem daqui é a ordem do site. As linhas não se criam nem se excluem; as categorias sim, enquanto estiverem vazias.</p>
      <div className="mt-4 grid gap-6">
        {linhasEmOrdem(conteudo).map((linha) => (
          <CartaoDeLinha key={linha.id} linha={linha} conteudo={conteudo} reduzir={reduzirFoto} />
        ))}
      </div>
    </div>
  );
}
