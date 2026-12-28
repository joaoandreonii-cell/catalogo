import { gravarGlb, type MaterialDoModelo, type ParteDoModelo } from '../comum/glb';
import { comNormais } from '../comum/malha';
import { luzGravada } from '../comum/oclusao';
import * as texturas from '../comum/texturas';
import { pecasDoCinto } from './modelo';
import type { Material } from './pecas';

const couro = { corTextura: { imagem: 'manchas', azulejo: texturas.MANCHAS } };
const MATERIAIS: Record<Material, MaterialDoModelo> = {
  flor: { cor: [183, 90, 80], aspereza: 0.36, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.55 } },
  dentro: { cor: [183, 90, 80], aspereza: 0.92, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.55 } },
  fosco: { cor: [173, 94, 87], aspereza: 0.58, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.5 } },
  carnal: { cor: [202, 143, 129], aspereza: 0.95, metal: 0, ...couro, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.7 } },
  borda: { cor: [191, 122, 104], aspereza: 0.85, metal: 0, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.8 } },
  trama: { cor: [88, 88, 92], aspereza: 0.42, metal: 0, corTextura: { imagem: 'tramaCor', azulejo: texturas.TRAMA }, relevo: { imagem: 'trama', azulejo: texturas.TRAMA, forca: 1 } },
  niquel: { cor: [214, 209, 200], aspereza: 0.27, metal: 1 },
  rebite: { cor: [30, 29, 30], aspereza: 0.32, metal: 0 },
};

/** Acima de 1, as sombras ficam mais fundas, como na luz dura da foto da loja. */
const CONTRASTE = 1.35;

/** Luz que chega ao vértice já contando o rebatimento na própria cor do couro: dentro da bolsa a sombra é avermelhada, não cinza. */
function rebater(ceu: number, cor: readonly [number, number, number]): [number, number, number] {
  return cor.map((c) => {
    const a = Math.min(0.85, (c / 255) ** 2.2);
    const [p, q, r] = [2.0404 * a - 0.3324, -4.7951 * a + 0.6417, 2.7552 * a + 0.6903];
    return Math.max(ceu, ((ceu * p + q) * ceu + r) * ceu);
  }) as [number, number, number];
}

/** O cinto pronto, num arquivo .glb. */
export async function gerarCinto(): Promise<Buffer> {
  const prontas = pecasDoCinto().flatMap((p) => [...comNormais(p)].map(([material, malha]) => ({ material, malha })));
  const ceus = luzGravada(prontas.map((p) => p.malha));
  const partes: ParteDoModelo[] = prontas.map(({ material, malha }, i) => {
    const luz = new Float32Array(malha.posicoes.length);
    ceus[i].forEach((c, k) => luz.set(rebater(c ** CONTRASTE, MATERIAIS[material].cor), k * 3));
    return { material, malha, luz };
  });
  const [grao, manchas, felpa, trama, tramaCor] = await Promise.all([texturas.graoDoCouro(), texturas.manchasDoCouro(), texturas.felpaDoCarnal(), texturas.relevoDaTrama(), texturas.corDaTrama()]);
  return gravarGlb({ nome: 'cinto-carpinteiro', partes, materiais: MATERIAIS, imagens: { grao, manchas, felpa, trama, tramaCor } });
}
