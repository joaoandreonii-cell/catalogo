'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Foto } from '@/lib/conteudo/esquemas';
import type { VarianteDaFoto } from '@/lib/grade/variantes';
import { caixaNoQuadrado } from '@/lib/imagens/enquadramento';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';
import type { ModeloDaPagina } from '@/lib/modelos/modelos';
import { ouvirVariante } from './canalDaVariante';
import { LegendaDaVariante } from './LegendaDaVariante';
import { Quadro3D, type FalhaDo3D } from './Quadro3D';

type Dimensoes = { largura: number; altura: number };
export type PropsDaGaleria = {
  fotos: Foto[];
  dimensoes: Dimensoes[];
  /** A variante que cada foto mostra (`variantesDasFotos`), ou null na foto do produto todo. */
  variantes?: (VarianteDaFoto | null)[];
  /** O modelo 3D do produto (`modeloDaPagina`), quando existe. */
  modelo?: ModeloDaPagina | null;
  /** A foto que abre primeiro (a da `?ref=`, em `GaleriaComRef`). */
  inicial?: number;
};

const PADRAO: Dimensoes = { largura: 1000, altura: 1000 };
const SEM_VARIANTES: (VarianteDaFoto | null)[] = [];
const AVISOS: Record<FalhaDo3D, string> = {
  aparelho: 'Este aparelho não consegue mostrar o 3D. A foto continua aqui.',
  conexao: 'O 3D não abriu. Confira a conexão e toque de novo em “Ver em 3D”.',
  parou: 'O 3D parou. Toque de novo em “Ver em 3D”.',
};

/**
 * Galeria da página de produto (spec §8.4): foto inteira no quadro 1:1, pontos de anatomia e miniaturas. A foto de uma
 * variante leva o nome e a REF dela escritos, e a grade de pedido pode pedir a foto da variante em que o lojista mexeu.
 * No produto que tem modelo 3D (spec da fase 9), o mesmo quadro troca a foto pelo modelo quando o lojista pede.
 */
export function Galeria({ fotos, dimensoes, variantes = SEM_VARIANTES, modelo = null, inicial = 0 }: PropsDaGaleria) {
  const [atual, setAtual] = useState(inicial);
  /** O ponto da foto ou o destaque do 3D que está aberto. */
  const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
  const [fase, setFase] = useState<'foto' | 'abrindo' | '3d'>('foto');
  const [falhas, setFalhas] = useState(0);
  const [aviso, setAviso] = useState('');
  const galeria = useRef<HTMLDivElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const foto = fotos[atual];
  const dims = dimensoes[atual] ?? PADRAO;
  const caixa = caixaNoQuadrado(dims);
  const no3D = modelo !== null && fase !== 'foto';
  const variante = no3D ? modelo.legenda : (variantes[atual] ?? null);
  const varianteNaTela = variante?.id;
  // A foto do produto todo (a capa de uma coleira não diz o tamanho) também leva ao 3D; a de outra variante, não.
  const fotoDeOutra = variantes[atual] != null && variantes[atual].id !== modelo?.variante;

  function trocarFoto(i: number) {
    setAtual(i);
    setPontoAtivo(null);
    setFase('foto');
    setAviso('');
  }

  function abrir3D() {
    const i = fotoDeOutra ? variantes.findIndex((v) => v?.id === modelo?.variante) : atual;
    trocarFoto(i >= 0 ? i : atual);
    setFase('abrindo');
  }

  function falhar(motivo: FalhaDo3D) {
    setPontoAtivo(null);
    setFase('foto');
    setFalhas((n) => n + 1);
    setAviso(AVISOS[motivo]);
  }

  function tocarDestaque(i: number) {
    setPontoAtivo(pontoAtivo === i ? null : i);
    quadro.current?.scrollIntoView({ block: 'nearest' });
  }

  function fecharDestaque() {
    // Quem fechou pelo "×" ou pelo Esc continua do item que abriu; sem isso, o foco do teclado volta ao topo da página.
    if (pontoAtivo !== null) lista.current?.querySelectorAll('button')[pontoAtivo]?.focus({ preventScroll: true });
    setPontoAtivo(null);
  }

  // Quem abre pela miniatura, ou com a janela baixa, pode estar com o quadro fora da tela.
  useEffect(() => {
    if (no3D) quadro.current?.scrollIntoView({ block: 'nearest' });
  }, [no3D]);

  const fecharPeloEsc = useEffectEvent(fecharDestaque);
  const destaqueAberto = no3D && pontoAtivo !== null;
  useEffect(() => {
    if (!destaqueAberto) return;
    const ouvirTecla = (e: KeyboardEvent) => {
      // O Esc de quem está na busca ou num campo da grade é de lá: não fecha o cartão nem tira o foco da pessoa.
      const foco = document.activeElement;
      const daqui = !foco || foco === document.body || galeria.current?.contains(foco);
      if (e.key === 'Escape' && daqui) fecharPeloEsc();
    };
    window.addEventListener('keydown', ouvirTecla);
    return () => window.removeEventListener('keydown', ouvirTecla);
  }, [destaqueAberto]);

  useEffect(
    () =>
      ouvirVariante((valorId) => {
        // Quem já está numa foto dessa variante (a 2ª ou a 3ª dela), ou no 3D dela, fica onde está.
        if (varianteNaTela === valorId) return;
        const i = variantes.findIndex((v) => v?.id === valorId);
        if (i >= 0) trocarFoto(i);
      }),
    [variantes, varianteNaTela],
  );

  return (
    <div ref={galeria} className="min-w-0">
      {/* No celular deitado, o quadro da largura da página não cabe na altura: com o 3D aberto, ele encolhe até caber. */}
      <div
        ref={quadro}
        className={`relative aspect-square scroll-mt-20 overflow-hidden bg-fundo-foto ${no3D ? '[@media(max-height:500px)]:mx-auto [@media(max-height:500px)]:max-w-[calc(100svh-6rem)]' : ''}`}
      >
        {fase !== '3d' && (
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
            {!no3D &&
              foto.pontos.map((ponto, i) => (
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
        )}
        {no3D && (
          <Quadro3D
            modelo={modelo}
            falhas={falhas}
            aberto={fase === '3d'}
            ativo={pontoAtivo}
            aoAbrir={() => setFase('3d')}
            aoFalhar={falhar}
            aoTocar={tocarDestaque}
            aoFechar={fecharDestaque}
          />
        )}
        {variante && !(no3D && pontoAtivo !== null) && <LegendaDaVariante variante={variante} />}
        {modelo && (no3D || !fotoDeOutra) && (
          <button
            type="button"
            onClick={(e) => {
              // No clique duplo, o segundo cai neste mesmo botão, que já virou "Voltar à foto": o 3D abriria e fecharia na hora.
              if (e.detail > 1) return;
              if (no3D) trocarFoto(atual);
              else abrir3D();
            }}
            className="absolute right-2 top-2 min-h-11 border-2 border-marinho bg-amarelo px-3 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo"
          >
            {no3D ? 'Voltar à foto' : 'Ver em 3D'}
          </button>
        )}
      </div>
      {modelo && (
        <p role="status" className={aviso ? 'mt-3 border-l-4 border-amarelo bg-cartao px-3 py-2 text-sm' : ''}>
          {aviso}
        </p>
      )}
      {no3D ? (
        <ol ref={lista} aria-label="Partes do produto" className="mt-3 grid border-t-2 border-marinho bg-cartao p-3 font-mono text-xs uppercase sm:grid-cols-2">
          {modelo.destaques.map((d, i) => (
            <li key={i}>
              <button
                type="button"
                disabled={fase === 'abrindo'}
                aria-pressed={pontoAtivo === i}
                onClick={() => tocarDestaque(i)}
                className={`flex min-h-11 w-full items-center gap-2 px-1 text-left uppercase disabled:opacity-60 ${pontoAtivo === i ? 'bg-amarelo-claro' : 'enabled:hover:bg-amarelo-claro'}`}
              >
                <Marcador indice={i} tamanho="pequeno" />
                {d.titulo}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        foto.pontos.length > 0 && (
          <div className="mt-3 border-t-2 border-marinho bg-cartao p-3">
            <LegendaPontos pontos={foto.pontos} ativo={pontoAtivo} />
          </div>
        )
      )}
      {(fotos.length > 1 || modelo) && (
        <ul aria-label="Fotos do produto" className="mt-3 flex flex-wrap gap-2">
          {fotos.map((f, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`Foto ${i + 1} de ${fotos.length}${variantes[i] ? `: ${variantes[i].rotulo}` : ''}`}
                aria-pressed={!no3D && i === atual}
                onClick={() => trocarFoto(i)}
                className={`block size-16 border-2 bg-fundo-foto ${!no3D && i === atual ? 'border-marinho' : 'border-transparent hover:border-borda'}`}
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
          {modelo && (
            <li>
              <button
                type="button"
                aria-label={`Modelo em 3D: ${modelo.legenda.rotulo}`}
                aria-pressed={no3D}
                onClick={() => !no3D && abrir3D()}
                className={`relative block size-16 border-2 bg-fundo-foto ${no3D ? 'border-marinho' : 'border-transparent hover:border-borda'}`}
              >
                <img src={modelo.miniatura} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                <span aria-hidden="true" className="absolute bottom-0 right-0 bg-marinho px-1 font-mono text-[10px] font-bold leading-4 text-white">
                  3D
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
