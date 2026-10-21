'use client';

import { useEffect, useState } from 'react';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto } from '@/lib/conteudo/esquemas';
import type { VarianteDaFoto } from '@/lib/grade/variantes';
import { caixaNoQuadrado } from '@/lib/imagens/enquadramento';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';
import { ouvirVariante } from './canalDaVariante';
import { LegendaDaVariante } from './LegendaDaVariante';

type Dimensoes = { largura: number; altura: number };
export type PropsDaGaleria = {
  fotos: Foto[];
  dimensoes: Dimensoes[];
  /** A variante que cada foto mostra (`variantesDasFotos`), ou null na foto do produto todo. */
  variantes?: (VarianteDaFoto | null)[];
  /** A foto que abre primeiro (a da `?ref=`, em `GaleriaComRef`). */
  inicial?: number;
};

const PADRAO: Dimensoes = { largura: 1000, altura: 1000 };
const SEM_VARIANTES: (VarianteDaFoto | null)[] = [];

/**
 * Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. A foto de uma
 * variante leva o nome e a REF dela escritos, e a grade de pedido pode pedir a foto da variante em que o lojista mexeu.
 */
export function Galeria({ fotos, dimensoes, variantes = SEM_VARIANTES, inicial = 0 }: PropsDaGaleria) {
  const [atual, setAtual] = useState(inicial);
  const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
  const foto = fotos[atual];
  const dims = dimensoes[atual] ?? PADRAO;
  const caixa = caixaNoQuadrado(dims);
  const variante = variantes[atual] ?? null;

  function trocarFoto(i: number) {
    setAtual(i);
    setPontoAtivo(null);
  }

  useEffect(
    () =>
      ouvirVariante((valorId) => {
        // Quem já está numa foto dessa variante (a 2ª ou a 3ª dela) fica onde está.
        if (variantes[atual]?.id === valorId) return;
        const i = variantes.findIndex((v) => v?.id === valorId);
        if (i >= 0) trocarFoto(i);
      }),
    [variantes, atual],
  );

  return (
    <div className="min-w-0">
      <div className="relative aspect-square overflow-hidden bg-fundo-foto">
        <div
          data-testid="caixa-foto"
          className="absolute"
          style={{ left: `${caixa.esquerda}%`, top: `${caixa.topo}%`, width: `${caixa.largura}%`, height: `${caixa.altura}%` }}
        >
          <img
            key={foto.arquivo}
            src={urlWebp(foto.arquivo, 1200)}
            srcSet={srcSetWebp(foto.arquivo)}
            sizes="(min-width: 1024px) 50vw, 100vw"
            width={dims.largura}
            height={dims.altura}
            alt={foto.alt}
            fetchPriority={atual === 0 ? 'high' : 'auto'}
            className="absolute inset-0 h-full w-full object-contain mix-blend-multiply"
          />
          {foto.pontos.map((ponto, i) => (
            <button
              key={`${atual}-${i}`}
              type="button"
              aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto}`}
              aria-pressed={pontoAtivo === i}
              onClick={() => setPontoAtivo(pontoAtivo === i ? null : i)}
              className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
            >
              <Marcador indice={i} ativo={pontoAtivo === i} />
            </button>
          ))}
        </div>
        {variante && <LegendaDaVariante variante={variante} />}
      </div>
      {foto.pontos.length > 0 && (
        <div className="mt-3 border-t-2 border-marinho bg-cartao p-3">
          <LegendaPontos pontos={foto.pontos} ativo={pontoAtivo} />
        </div>
      )}
      {fotos.length > 1 && (
        <ul aria-label="Fotos do produto" className="mt-3 flex flex-wrap gap-2">
          {fotos.map((f, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`Foto ${i + 1} de ${fotos.length}${variantes[i] ? `: ${variantes[i].rotulo}` : ''}`}
                aria-pressed={i === atual}
                onClick={() => trocarFoto(i)}
                className={`block size-16 border-2 bg-fundo-foto ${i === atual ? 'border-marinho' : 'border-transparent hover:border-borda'}`}
              >
                <img
                  src={urlWebp(f.arquivo, 400)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover mix-blend-multiply"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
