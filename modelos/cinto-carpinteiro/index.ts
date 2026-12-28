import type { FonteDoModelo } from '../fontes';
import { DESTAQUES } from './destaques';
import { gerarCinto } from './gerar';

/** O cinto de polipropileno (Ref. 1727). O de couro (Ref. 1690) continua em foto. */
export const cintoDeCarpinteiro: FonteDoModelo = {
  nome: 'cinto-carpinteiro',
  produto: 'cinto-para-carpinteiro-couro-cromo',
  variante: 'polipropileno',
  descricao: 'Cinto de carpinteiro em 3D: porta-martelo, porta-trena e porta-pregos de couro presos à cinta preta de polipropileno',
  camera: { giro: -20, altura: 74, distancia: 1.05, campo: 27, alvo: [0.012, -0.075, 0.03] },
  destaques: DESTAQUES,
  gerar: gerarCinto,
};
