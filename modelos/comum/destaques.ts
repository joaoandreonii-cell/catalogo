import type { Camera3D, Destaque3D } from '../../src/lib/modelos/modelos';
import { subtrair, unitario, type V3 } from './vetor';

/** Um destaque como a fonte do modelo o escreve: em milímetros, no quadro da peça dele. */
export type FonteDoDestaque = {
  titulo: string;
  texto: string;
  /** Leva um ponto do quadro da peça ao lugar dele no modelo: se uma medida ou o lugar da peça mudar, o marcador vai junto. O terceiro eixo aponta para fora da peça. */
  quadro: (p: V3) => V3;
  ponto: V3;
  /** A vista. `mira` diz quantos mm à direita e acima do marcador a câmera aponta: mirar abaixo dele deixa o cartão sem cobrir a peça. */
  camera: Omit<Camera3D, 'alvo'> & { mira: readonly [number, number] };
};

const metros = (p: V3) => p.map((v) => Math.round(v * 10) / 10_000);

/** Os destaques como a página os lê: em metros, no modelo inteiro. */
export const destaquesProntos = (fontes: FonteDoDestaque[]): Destaque3D[] =>
  fontes.map(({ titulo, texto, quadro, ponto, camera: { mira, ...camera } }) => {
    const [x, y, z] = quadro(ponto);
    const fora = quadro([ponto[0], ponto[1], ponto[2] + 1]);
    return {
      titulo,
      texto,
      posicao: metros([x, y, z]),
      normal: unitario(subtrair(fora, [x, y, z])).map((v) => Math.round(v * 100) / 100),
      camera: { ...camera, alvo: metros([x + mira[0], y + mira[1], z]) },
    };
  });
