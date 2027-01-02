'use client';

import type { ModelViewerElement } from '@google/model-viewer';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent as ToqueDoReact } from 'react';
import { letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import type { Camera3D, Modelo3D } from '@/lib/modelos/modelos';
import { baixarVisualizador } from '@/lib/modelos/visualizador';

/** O aparelho não tem WebGL 2, um arquivo não baixou, ou o aparelho fechou o desenho com o 3D aberto (falta de memória de vídeo). */
export type FalhaDo3D = 'aparelho' | 'conexao' | 'parou';

type Props = {
  modelo: Modelo3D;
  /** Quantas vezes o 3D já falhou nesta página: o visualizador guarda a falha de um endereço, e a nova tentativa precisa de outro. */
  falhas: number;
  /** O modelo já está desenhado; antes disso a foto continua embaixo e o quadro mostra a barra de progresso. */
  aberto: boolean;
  ativo: number | null;
  aoAbrir: () => void;
  aoFalhar: (motivo: FalhaDo3D) => void;
  aoTocar: (indice: number) => void;
  aoFechar: () => void;
};

/** O leitor de tela ouve em português de que lado o modelo está e como girá-lo. */
const LADOS = { front: 'Visto de frente', back: 'Visto de trás', left: 'Visto pela esquerda', right: 'Visto pela direita' };
const A11Y = JSON.stringify({
  ...Object.fromEntries(Object.entries(LADOS).flatMap(([lado, texto]) => [[lado, texto], [`upper-${lado}`, `${texto}, por cima`], [`lower-${lado}`, `${texto}, por baixo`]])),
  'interaction-prompt': 'Use o mouse, o toque ou as setas do teclado para girar.',
});
/** Quantos pixels o dedo anda num marcador antes de o toque virar arrasto. */
const FOLGA_DO_TOQUE = 6;

const alvoDe = (camera: Camera3D) => camera.alvo.map((v) => `${v}m`).join(' ');
const arredondar = (x: number) => Number(x.toFixed(2));
const querMenosMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Com o que o aparelho desenha em 3D: a placa de vídeo, o processador (uns 3 quadros por segundo) ou nada. */
function desenhoDoAparelho(): 'placa' | 'processador' | null {
  const desenha = (failIfMajorPerformanceCaveat: boolean) => {
    const contexto = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat });
    // O navegador só aceita alguns desenhos por página e fecha o mais antigo quando passa da conta: o do teste é devolvido na hora.
    contexto?.getExtension('WEBGL_lose_context')?.loseContext();
    return contexto !== null;
  };
  return desenha(true) ? 'placa' : desenha(false) ? 'processador' : null;
}

/** Leva a câmera a uma vista. `giro` está em graus, no quadro do visualizador (já com o quanto o giro automático andou). */
function levarA(mv: ModelViewerElement, camera: Camera3D, giro: number, semAnimacao: boolean) {
  mv.autoRotate = false;
  mv.cameraTarget = alvoDe(camera);
  mv.cameraOrbit = `${giro}deg ${camera.altura}deg ${camera.distancia}m`;
  // Um valor igual ao último pedido é ignorado, mesmo que a pessoa tenha mexido no zoom depois: o "auto" antes força a troca.
  mv.fieldOfView = 'auto';
  mv.fieldOfView = `${camera.campo}deg`;
  if (semAnimacao) void mv.updateComplete.then(() => mv.jumpCameraToGoal());
}

/** O modelo 3D dentro do quadro da galeria (spec da fase 9, §3). O visualizador e o modelo só são baixados quando ele é montado. */
export function Quadro3D({ modelo, falhas, aberto, ativo, aoAbrir, aoFalhar, aoTocar, aoFechar }: Props) {
  const [desenho] = useState(desenhoDoAparelho);
  // Num computador sem placa de vídeo, o giro contínuo travaria a página: o modelo só se mexe quando a pessoa pede.
  const parado = desenho === 'processador' || querMenosMovimento();
  const [baixado, setBaixado] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const visualizador = useRef<ModelViewerElement>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const abriu = useEffectEvent(aoAbrir);
  const falhou = useEffectEvent(aoFalhar);

  useEffect(() => {
    let vivo = true;
    if (!desenho) {
      falhou('aparelho');
      return;
    }
    baixarVisualizador().then(
      () => vivo && setBaixado(true),
      () => vivo && falhou('conexao'),
    );
    return () => {
      vivo = false;
    };
  }, [desenho]);

  useLayoutEffect(() => {
    const mv = visualizador.current;
    if (!mv) return;
    const controle = new AbortController();
    const ouvir = (tipo: string, fazer: (e: CustomEvent) => void) => mv.addEventListener(tipo, fazer as EventListener, { signal: controle.signal });
    ouvir('progress', (e) => setProgresso((p) => Math.max(p, e.detail.totalProgress)));
    ouvir('load', () => {
      // Depois de o aparelho perder o vídeo, o primeiro desenho sai em branco. Sem o giro automático não viria outro: este pedido o garante.
      mv.jumpCameraToGoal();
      abriu();
    });
    ouvir('error', (e) => falhou(e.detail.type === 'webglcontextlost' ? 'parou' : 'conexao'));
    ouvir('camera-change', (e) => {
      if (e.detail.source === 'user-interaction') mv.autoRotate = false;
    });
    return () => controle.abort();
  }, [baixado]);

  const anterior = useRef<number | null>(null);
  useEffect(() => {
    const mv = visualizador.current;
    if (!mv || anterior.current === ativo) return;
    anterior.current = ativo;
    if (ativo === null) {
      // Sai do destaque para a vista inteira, do lado em que a pessoa está.
      levarA(mv, modelo.camera, (mv.getCameraOrbit().theta * 180) / Math.PI, parado);
    } else {
      const { camera } = modelo.destaques[ativo];
      levarA(mv, camera, camera.giro + (mv.turntableRotation * 180) / Math.PI, parado);
    }
  }, [ativo, modelo, parado]);

  useEffect(() => {
    // Numa janela baixa, o pé do quadro, onde o cartão abre, pode estar fora da tela.
    if (ativo !== null) cartao.current?.scrollIntoView({ block: 'nearest' });
  }, [ativo]);

  // O marcador fica por cima do modelo e receberia sozinho o arrasto que começa nele. Quando o dedo anda, o gesto é entregue ao
  // visualizador do ponto em que pousou; um toque parado continua sendo o clique do marcador.
  const pouso = useRef<PointerEvent | null>(null);
  function seguirDedo(e: ToqueDoReact) {
    const inicio = pouso.current;
    if (inicio?.pointerId !== e.pointerId || Math.hypot(e.clientX - inicio.clientX, e.clientY - inicio.clientY) < FOLGA_DO_TOQUE) return;
    pouso.current = null;
    visualizador.current?.shadowRoot?.querySelector('.userInput')?.dispatchEvent(new PointerEvent('pointerdown', inicio));
  }
  const soltarDedo = () => {
    pouso.current = null;
  };

  const porcento = Math.round((baixado ? 10 + progresso * 90 : 5));
  const destaque = ativo === null ? null : modelo.destaques[ativo];

  return (
    <>
      {baixado && (
        <model-viewer
          ref={visualizador}
          className={`absolute inset-0 size-full ${aberto ? '' : 'pointer-events-none opacity-0'}`}
          src={falhas === 0 ? modelo.glb : `${modelo.glb}?${falhas}`}
          alt={modelo.descricao}
          a11y={A11Y}
          loading="eager"
          environment-image={modelo.luz}
          shadow-intensity="0"
          interaction-prompt="none"
          camera-controls
          disable-tap
          touch-action="pan-y"
          auto-rotate={!parado}
          auto-rotate-delay="0"
          rotation-per-second="14deg"
          interpolation-decay="110"
          camera-orbit={`${modelo.camera.giro}deg ${modelo.camera.altura}deg ${modelo.camera.distancia}m`}
          camera-target={alvoDe(modelo.camera)}
          field-of-view={`${modelo.camera.campo}deg`}
          // Uma coleira é bem menor que um cinto: quanto se pode chegar perto sai da vista em que o modelo abre.
          min-camera-orbit={`auto 12deg ${arredondar(modelo.camera.distancia * 0.38)}m`}
          max-camera-orbit={`auto 108deg ${modelo.camera.distancia * 1.2}m`}
          min-field-of-view={`${arredondar(modelo.camera.campo * 0.3)}deg`}
          max-field-of-view={`${modelo.camera.campo}deg`}
        >
          {/* No lugar da barra de progresso de fábrica: a do catálogo está aqui embaixo. */}
          <span slot="progress-bar" />
          {modelo.destaques.map((d, i) => (
            // A lista embaixo do quadro faz o mesmo para o teclado e o leitor de tela: aqui, só o toque e o mouse.
            <button
              key={i}
              type="button"
              slot={`hotspot-${letraPonto(i)}`}
              data-position={d.posicao.map((v) => `${v}m`).join(' ')}
              data-normal={d.normal.join(' ')}
              data-visibility-attribute="na-frente"
              data-testid={`marcador-${letraPonto(i)}`}
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => aoTocar(i)}
              onPointerDown={(e) => {
                pouso.current = e.nativeEvent;
              }}
              onPointerMove={seguirDedo}
              onPointerUp={soltarDedo}
              onPointerCancel={soltarDedo}
              className="grid size-11 cursor-pointer touch-pan-y place-items-center not-data-na-frente:opacity-25"
            >
              <Marcador indice={i} ativo={ativo === i} />
            </button>
          ))}
        </model-viewer>
      )}
      {!aberto && (
        <div
          role="progressbar"
          aria-label="Abrindo o 3D"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={porcento}
          className="absolute left-1/2 top-1/2 w-48 -translate-x-1/2 -translate-y-1/2 bg-marinho p-3 font-mono text-xs font-semibold uppercase tracking-wide text-white"
        >
          Abrindo o 3D…
          <span className="mt-2 block h-1.5 bg-white/25">
            <span className="block h-full bg-amarelo" style={{ width: `${porcento}%` }} />
          </span>
        </div>
      )}
      {/* Do botão "Voltar à foto" ao pé do quadro: com a letra do aparelho aumentada, o texto que não couber rola dentro do cartão. */}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-2 bottom-2 top-16 flex flex-col justify-end">
        {destaque && (
          <div ref={cartao} className="pointer-events-auto max-h-full scroll-mt-20 overflow-y-auto border-2 border-marinho bg-papel p-3 pt-1">
            <div className="sticky top-0 flex items-center gap-2 bg-papel">
              <Marcador indice={ativo!} tamanho="pequeno" />
              <p className="min-w-0 flex-1 break-words font-bold leading-tight text-marinho">{destaque.titulo}</p>
              <button type="button" onClick={aoFechar} className="-mr-3 grid size-11 shrink-0 place-items-center text-2xl leading-none text-marinho">
                <span aria-hidden="true">×</span>
                <span className="sr-only">Fechar</span>
              </button>
            </div>
            <p className="text-sm leading-snug">{destaque.texto}</p>
          </div>
        )}
      </div>
    </>
  );
}
