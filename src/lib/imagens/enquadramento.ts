/** Posição da foto dentro do quadro 1:1 da página de produto, em % do quadro. */
export type Caixa = { esquerda: number; topo: number; largura: number; altura: number };

const arredondar = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A foto aparece inteira no quadro quadrado (decisão da fase 2). Os pontos de anatomia, gravados
 * em % da foto, caem sempre no lugar certo. A sobra fica na cor do fundo das fotos.
 */
export function caixaNoQuadrado({ largura, altura }: { largura: number; altura: number }): Caixa {
  if (largura <= 0 || altura <= 0) return { esquerda: 0, topo: 0, largura: 100, altura: 100 };
  if (largura >= altura) {
    const h = (altura / largura) * 100;
    return { esquerda: 0, topo: arredondar((100 - h) / 2), largura: 100, altura: arredondar(h) };
  }
  const l = (largura / altura) * 100;
  return { esquerda: arredondar((100 - l) / 2), topo: 0, largura: arredondar(l), altura: 100 };
}
