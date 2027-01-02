import type { FonteDoModelo } from '../fontes';
import { destaquesDaColeira } from './destaques';
import { gerarColeira } from './gerar';
import { COLEIRA_04 } from './medidas';

/** A Coleira de Couro Cromo sem destorcedor, no Nº 04 (Ref. 1659): o tamanho que aparece fechado na foto de capa. */
export const coleiraDeCouroCromo: FonteDoModelo = {
  nome: 'coleira-couro-cromo',
  produto: 'coleira-de-couro-cromo-sem-destorcedor',
  variante: 'n-04',
  descricao: 'Coleira de couro cromo em 3D, no tamanho Nº 04: a tira de couro fechada na fivela, com a meia argola, o passador e o número gravado na ponta',
  camera: { giro: -10, altura: 63, distancia: 0.42, campo: 19, alvo: [0.002, -0.002, 0.004] },
  destaques: destaquesDaColeira(COLEIRA_04, { numero: 'Nº 04', medida: '34 cm', furos: 'Sete' }),
  gerar: () => gerarColeira('coleira-couro-cromo', COLEIRA_04),
};
