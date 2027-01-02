import { gravarGlb, type MaterialDoModelo, type ParteDoModelo } from './glb';
import { comNormais, type Peca } from './malha';
import { luzGravada } from './oclusao';
import type { V2, V3 } from './vetor';

/** Acima de 1, as sombras ficam mais fundas, como na luz dura da foto da loja. */
const CONTRASTE = 1.35;

/** Luz que chega ao vértice já contando o rebatimento na própria cor do material: dentro de uma bolsa de couro a sombra é avermelhada, não cinza. */
function rebater(ceu: number, cor: readonly [number, number, number]): [number, number, number] {
  return cor.map((c) => {
    const a = Math.min(0.85, (c / 255) ** 2.2);
    const [p, q, r] = [2.0404 * a - 0.3324, -4.7951 * a + 0.6417, 2.7552 * a + 0.6903];
    return Math.max(ceu, ((ceu * p + q) * ceu + r) * ceu);
  }) as [number, number, number];
}

type OpcoesDaMontagem<M extends string> = {
  nome: string;
  pecas: Peca<M>[];
  materiais: Record<M, MaterialDoModelo>;
  imagens: Record<string, Buffer>;
  /** Escurece pontos da peça plana (um número gravado, a volta de um furo): multiplica a luz do vértice em vermelho, verde e azul, de 0 a 1. */
  tinta?: (peca: string, material: M, uv: V2) => Readonly<V3>;
  /** A menor luz de um material, de 0 a 1. O metal na sombra reflete o que está em volta: não chega a ficar preto. */
  piso?: Partial<Record<M, number>>;
};

/** Junta as peças num arquivo .glb, com as sombras de umas nas outras gravadas em cada vértice. */
export function montarGlb<M extends string>({ nome, pecas, materiais, imagens, tinta, piso }: OpcoesDaMontagem<M>): Buffer {
  const prontas = pecas.flatMap((p) => [...comNormais(p)].map(([material, malha]) => ({ peca: p.nome, material, malha })));
  const ceus = luzGravada(prontas.map((p) => p.malha));
  const partes: ParteDoModelo[] = prontas.map(({ peca, material, malha }, i) => {
    const luz = new Float32Array(malha.posicoes.length);
    ceus[i].forEach((c, k) => {
      const cor = rebater(Math.max(piso?.[material] ?? 0, c ** CONTRASTE), materiais[material].cor);
      const escuro = tinta?.(peca, material, [malha.uvs[k * 2], malha.uvs[k * 2 + 1]]) ?? [1, 1, 1];
      luz.set(cor.map((v, c) => v * escuro[c]), k * 3);
    });
    return { material, malha, luz };
  });
  return gravarGlb({ nome, partes, materiais, imagens });
}
