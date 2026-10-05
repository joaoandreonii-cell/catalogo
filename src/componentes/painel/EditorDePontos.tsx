'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto, Ponto } from '@/lib/conteudo/esquemas';
import {
  adicionarPonto,
  LIMITE_DE_PONTOS,
  moverPonto,
  moverPontoPorPasso,
  passoDaSeta,
  posicaoNaFoto,
  removerPonto,
  textoDoPonto,
  coordenada,
} from '@/lib/painel/pontos';
import { AVISO, BOTAO_PERIGO, CAMPO, ROTULO } from './classes';
import { useImagemQuebrada } from './useImagemQuebrada';
import { useUrlDaFoto } from './useUrlDaFoto';
import { useChavesEstaveis } from './useChavesEstaveis';

type Props = {
  foto: Foto;
  /** Muda os pontos da foto: recebe a função que transforma a lista atual. */
  mudar: (transformar: (pontos: Ponto[]) => Ponto[]) => void;
};

/**
 * Os pontos de anatomia de uma foto (spec §9.4): tocar na foto cria um ponto com legenda, arrastar o move (ou as setas do
 * teclado, ou os campos de posição), até 6. As coordenadas são em % da própria foto, como na página do produto.
 */
export function EditorDePontos({ foto, mudar }: Props) {
  const src = useUrlDaFoto(foto.arquivo, 800);
  const { quebrada, aoFalhar } = useImagemQuebrada(src);
  const pontos = foto.pontos;
  const imagem = useRef<HTMLImageElement>(null);
  const arrastando = useRef<number | null>(null);
  const { chaves, aoAdicionar, aoRemover, refDoRemover, refSeVazia } = useChavesEstaveis(pontos.length);
  const [ativo, setAtivo] = useState<number | null>(null);
  const [focarUltimo, setFocarUltimo] = useState(false);
  const cheio = pontos.length >= LIMITE_DE_PONTOS;

  useEffect(() => {
    if (!focarUltimo) return;
    setFocarUltimo(false);
    document.getElementById(`ponto-${chaves[chaves.length - 1]}-texto`)?.focus();
  }, [focarUltimo, chaves]);

  const posicao = (clientX: number, clientY: number) => posicaoNaFoto(imagem.current!.getBoundingClientRect(), clientX, clientY);

  function criar(evento: MouseEvent<HTMLImageElement>) {
    if (cheio) return;
    const { x, y } = posicao(evento.clientX, evento.clientY);
    mudar((lista) => adicionarPonto(lista, x, y));
    aoAdicionar();
    setAtivo(pontos.length);
    setFocarUltimo(true);
  }

  function aoApertar(evento: PointerEvent<HTMLButtonElement>, i: number) {
    arrastando.current = i;
    setAtivo(i);
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
  }

  function aoArrastar(evento: PointerEvent<HTMLButtonElement>, i: number) {
    if (arrastando.current !== i) return;
    const { x, y } = posicao(evento.clientX, evento.clientY);
    mudar((lista) => moverPonto(lista, i, x, y));
  }

  function aoTecla(evento: KeyboardEvent<HTMLButtonElement>, i: number) {
    const passo = passoDaSeta(evento.key, evento.shiftKey);
    if (passo) {
      evento.preventDefault();
      mudar((lista) => moverPontoPorPasso(lista, i, passo.dx, passo.dy));
    } else if (evento.key === 'Delete' || evento.key === 'Backspace') {
      evento.preventDefault();
      remover(i);
    }
  }

  function remover(i: number) {
    mudar((lista) => removerPonto(lista, i));
    aoRemover(i);
    setAtivo(null);
  }

  return (
    <details className="mt-3 border border-borda bg-white">
      <summary ref={refSeVazia} className="flex min-h-11 cursor-pointer items-center px-3 font-mono text-xs uppercase text-marinho">
        Pontos de anatomia ({pontos.length}/{LIMITE_DE_PONTOS})
      </summary>
      <div className="grid gap-3 p-3">
        <p className="text-sm text-cinza">Toque na foto para criar um ponto e escreva a legenda. Arraste o ponto para movê-lo, ou use as setas do teclado com o ponto em foco (Shift anda mais). Até {LIMITE_DE_PONTOS} pontos.</p>
        {cheio && (
          <p role="status" className={AVISO}>
            Esta foto já tem os {LIMITE_DE_PONTOS} pontos permitidos. Remova um para criar outro.
          </p>
        )}
        <div className="relative mx-auto w-full max-w-md bg-fundo-foto">
          {quebrada ? (
            // Foto recém-publicada que o site ainda não gerou: sem ela não dá para tocar nem arrastar, mas os campos de posição seguem valendo.
            <p role="status" className="p-4 text-center text-sm text-cinza">
              A foto ainda está sendo preparada pelo site, o que leva alguns minutos depois de publicar. Até ela aparecer, ajuste os pontos pelos campos de posição.
            </p>
          ) : (
            src && (
              // Sem o recorte quadrado: a imagem aparece inteira e as coordenadas valem para ela, como na página do produto.
              <img ref={imagem} src={src} alt={`Foto para marcar os pontos: ${foto.alt}`} onClick={criar} onError={aoFalhar} className="block h-auto w-full cursor-crosshair select-none mix-blend-multiply" draggable={false} />
            )
          )}
          {!quebrada && pontos.map((ponto, i) => (
            <button
              key={chaves[i]}
              type="button"
              aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto || 'sem legenda'}, em ${ponto.x}% × ${ponto.y}%`}
              aria-pressed={ativo === i}
              onPointerDown={(e) => aoApertar(e, i)}
              onPointerMove={(e) => aoArrastar(e, i)}
              onPointerUp={() => (arrastando.current = null)}
              onPointerCancel={() => (arrastando.current = null)}
              onKeyDown={(e) => aoTecla(e, i)}
              onFocus={() => setAtivo(i)}
              className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center"
              style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
            >
              <Marcador indice={i} ativo={ativo === i} />
            </button>
          ))}
        </div>

        {pontos.length > 0 && (
          // As colunas da linha dependem da largura do editor (container), não da janela: no computador, ao lado da
          // pré-visualização, a coluna é estreita e a legenda sumia.
          <ul className="@container grid gap-3">
            {pontos.map((ponto, i) => (
              <li key={chaves[i]} className="grid grid-cols-2 gap-2 border-t border-borda pt-3 @md:grid-cols-[auto_minmax(0,1fr)_5.5rem_5.5rem_auto] @md:items-end">
                <span className="hidden @md:flex @md:min-h-11 @md:items-center">
                  <Marcador indice={i} tamanho="pequeno" ativo={ativo === i} />
                </span>
                <div className="col-span-2 @md:col-span-1">
                  <label htmlFor={`ponto-${chaves[i]}-texto`} className={ROTULO}>
                    Legenda do ponto {letraPonto(i)}
                  </label>
                  <input id={`ponto-${chaves[i]}-texto`} value={ponto.texto} onChange={(e) => mudar((lista) => textoDoPonto(lista, i, e.target.value))} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor={`ponto-${chaves[i]}-x`} className={ROTULO}>
                    Horizontal do ponto {letraPonto(i)} (%)
                  </label>
                  <input
                    id={`ponto-${chaves[i]}-x`}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={ponto.x}
                    onChange={(e) => mudar((lista) => moverPonto(lista, i, coordenada(Number(e.target.value)), lista[i]?.y ?? 0))}
                    className={`${CAMPO} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor={`ponto-${chaves[i]}-y`} className={ROTULO}>
                    Vertical do ponto {letraPonto(i)} (%)
                  </label>
                  <input
                    id={`ponto-${chaves[i]}-y`}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={ponto.y}
                    onChange={(e) => mudar((lista) => moverPonto(lista, i, lista[i]?.x ?? 0, coordenada(Number(e.target.value))))}
                    className={`${CAMPO} font-mono`}
                  />
                </div>
                <button ref={refDoRemover(chaves[i])} type="button" aria-label={`Remover o ponto ${letraPonto(i)}`} onClick={() => remover(i)} className={`${BOTAO_PERIGO} col-span-2 px-3 @md:col-span-1`}>
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
