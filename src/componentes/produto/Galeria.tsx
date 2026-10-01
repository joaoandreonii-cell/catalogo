'use client';

import { useState } from 'react';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto } from '@/lib/conteudo/esquemas';
import { caixaNoQuadrado } from '@/lib/imagens/enquadramento';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Dimensoes = { largura: number; altura: number };
type Props = { fotos: Foto[]; dimensoes: Dimensoes[] };

const PADRAO: Dimensoes = { largura: 1000, altura: 1000 };

/** Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. */
export function Galeria({ fotos, dimensoes }: Props) {
  const [atual, setAtual] = useState(0);
  const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
  const foto = fotos[atual];
  const dims = dimensoes[atual] ?? PADRAO;
  const caixa = caixaNoQuadrado(dims);

  function trocarFoto(i: number) {
    setAtual(i);
    setPontoAtivo(null);
  }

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
                aria-label={`Foto ${i + 1} de ${fotos.length}`}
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
