import { bolsa } from './bolsa';
import { cinta, ferragens } from './cinta';
import { colocarNoCinto } from './contorno';
import { tuboDoLapis } from './lapis';
import { martelo } from './martelo';
import { POSICOES, PREGO, TRENA } from './medidas';
import type { PecaDoCinto } from './pecas';

/** O lugar de cada bolsa: levam um ponto da peça (x para a direita, y desde o centro da cinta, z para fora) ao cinto montado. */
export const QUADROS = {
  martelo: colocarNoCinto(POSICOES.martelo, -26, -56),
  trena: colocarNoCinto(POSICOES.trena, -22, -44),
  prego: colocarNoCinto(POSICOES.prego, -24, -62),
};

/** O cinto inteiro, em milímetros: x para a direita de quem olha, y para cima, z para quem olha; a origem é o centro da cinta fechada. */
export function pecasDoCinto(): PecaDoCinto[] {
  return [
    ...martelo(QUADROS.martelo, 100),
    ...bolsa('porta-trena', TRENA, QUADROS.trena, 200),
    tuboDoLapis(TRENA, QUADROS.trena, 260),
    ...bolsa('porta-pregos', PREGO, QUADROS.prego, 300),
    ...cinta(),
    ...ferragens(),
  ];
}
