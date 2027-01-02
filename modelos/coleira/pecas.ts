import { quadroNa, type Superficie } from '../comum/folha';
import type { Peca } from '../comum/malha';
import { torneado } from '../comum/metal';
import type { V2, V3 } from '../comum/vetor';

/** Os materiais da coleira: o lado liso do couro, o lado de dentro, a aresta cortada, o metal niquelado, o zincado do destorcedor, a linha da costura e o escuro do furo dos rebites. */
export type Material = 'flor' | 'carnal' | 'borda' | 'niquel' | 'zinco' | 'linha' | 'furo';
export type PecaDaColeira = Peca<Material>;

export const COURO = { frente: 'flor', verso: 'carnal', borda: 'borda' } as const;
/** O forro tem o lado liso virado para o pescoço. */
export const COURO_DO_FORRO = { frente: 'carnal', verso: 'flor', borda: 'borda' } as const;

/** A cabeça redonda do rebite, assentada na camada de fora. */
export function cabecaDoRebite(peca: PecaDaColeira, superficie: Superficie, [x, y]: V2, meia: number, { raio: r, altura: h }: { raio: number; altura: number }): void {
  const perfil: V2[] = [[r * 0.94, -0.5], [r, 0.12], [r * 0.985, 0.3], [r * 0.9, h * 0.52], [r * 0.7, h * 0.79], [r * 0.38, h * 0.95], [0, h]];
  torneado(peca, 'niquel', quadroNa(superficie, x, y, meia), perfil, 28);
}

/** O outro lado do rebite, virado para o pescoço: uma argolinha rebatida em volta do furo, como na foto de trás da coleira atanado. */
export function pontaDoRebite(peca: PecaDaColeira, superficie: Superficie, [x, y]: V2, meia: number, raio: number): void {
  const r = raio * 0.82;
  const quadro = quadroNa(superficie, x, y, meia);
  torneado(peca, 'niquel', quadro, [[r, -0.4], [r, 0.15], [r * 0.93, 0.34], [r * 0.78, 0.42], [r * 0.62, 0.34], [r * 0.54, 0.05]], 24);
  torneado(peca, 'furo', quadro, [[r * 0.56, 0.1], [0, 0.06]], 24);
}

export const noEixo = (origem: V3, fora: V3, u: number, y: number): V3 => [origem[0] + fora[0] * u, origem[1] + y, origem[2] + fora[2] * u];
