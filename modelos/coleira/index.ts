import type { FonteDoModelo } from '../fontes';
import { destaquesDaColeira } from './destaques';
import { ATANADO, CROMO, FITA_PRETA, gerarColeira } from './gerar';
import { COLEIRA_04, COLEIRA_ATANADO_10, COLEIRA_COM_DESTORCEDOR_13, COLEIRA_DE_FITA_13, COLEIRA_DUPLA_13 } from './medidas';

const COURO_CROMO = { titulo: 'Couro cromo', texto: 'Couro legítimo curtido em cromo, resistente e maleável, tingido em tom marrom avermelhado.', onde: 'dentro' } as const;

/** A Coleira de Couro Cromo sem destorcedor, no Nº 04 (Ref. 1659): o tamanho que aparece fechado na foto de capa. */
export const coleiraDeCouroCromo: FonteDoModelo = {
  nome: 'coleira-couro-cromo',
  produto: 'coleira-de-couro-cromo-sem-destorcedor',
  variante: 'n-04',
  descricao: 'Coleira de couro cromo em 3D, no tamanho Nº 04: a tira de couro fechada na fivela, com a meia argola, o passador e o número gravado na ponta',
  camera: { giro: -10, altura: 63, distancia: 0.42, campo: 19, alvo: [0.002, -0.002, 0.004] },
  destaques: destaquesDaColeira(COLEIRA_04, {
    tamanho: { numero: 'Nº 04', medida: '34 cm', furos: 'Sete' },
    couro: COURO_CROMO,
    furo: 2,
    naArgola: -4,
  }),
  gerar: () => gerarColeira('coleira-couro-cromo', COLEIRA_04, CROMO),
};

/** A Coleira de Couro Atanado sem destorcedor, no Nº 10 (Ref. 21): o tamanho da foto de capa. */
export const coleiraDeCouroAtanado: FonteDoModelo = {
  nome: 'coleira-couro-atanado',
  produto: 'coleira-de-couro-natural-sem-destorcedor',
  variante: 'n-10',
  descricao: 'Coleira de couro atanado em 3D, no tamanho Nº 10: a tira de couro natural fechada na fivela, com a meia argola, o passador e o número gravado na ponta',
  camera: { giro: -12, altura: 63, distancia: 0.72, campo: 17, alvo: [0, -0.002, 0.004] },
  destaques: destaquesDaColeira(COLEIRA_ATANADO_10, {
    tamanho: { numero: 'Nº 10', medida: '62 cm', furos: 'Seis' },
    couro: { titulo: 'Couro atanado', texto: 'Curtido em tanino, na cor natural, com o lado de fora estampado em quadradinhos.', onde: 'frente' },
    furo: 1,
    naArgola: -14,
  }),
  gerar: () => gerarColeira('coleira-couro-atanado', COLEIRA_ATANADO_10, ATANADO),
};

/** As coleiras com destorcedor, no Nº 13: o mesmo modelo nos dois couros. O marcador do couro fica dentro, porque o anel só deixa livre o furo perto da fivela. */
const comDestorcedor = (couro: 'cromo' | 'atanado', produto: string, material: typeof CROMO, texto: { titulo: string; texto: string }): FonteDoModelo => ({
  nome: `coleira-couro-${couro}-destorcedor`,
  produto,
  variante: 'n-13',
  descricao: `Coleira de couro ${couro} com destorcedor em 3D, no tamanho Nº 13: a tira de couro ${couro === 'atanado' ? 'natural ' : ''}fechada na fivela, com o destorcedor, o passador e o número gravado na ponta`,
  camera: { giro: -12, altura: 63, distancia: 0.98, campo: 17, alvo: [0, -0.006, 0.012] },
  destaques: destaquesDaColeira(COLEIRA_COM_DESTORCEDOR_13, { tamanho: { numero: 'Nº 13', medida: '83 cm', furos: 'Seis' }, couro: { ...texto, onde: 'dentro' }, furo: 3, naArgola: 14 }),
  gerar: () => gerarColeira(`coleira-couro-${couro}-destorcedor`, COLEIRA_COM_DESTORCEDOR_13, material),
});

/** Ref. 1794. */
export const coleiraDeCouroCromoComDestorcedor = comDestorcedor('cromo', 'coleira-de-couro-cromo-com-destorcedor', CROMO, COURO_CROMO);
/** Ref. 1798. */
export const coleiraDeCouroAtanadoComDestorcedor = comDestorcedor('atanado', 'coleira-de-couro-natural-atanado-com-destorcedor', ATANADO, {
  titulo: 'Couro atanado',
  texto: 'Curtido em tanino, na cor natural. O lado de dentro é liso, e o de fora, estampado em quadradinhos.',
});

/** A Coleira de Couro Dupla com Destorcedor, no Nº 13 (Ref. 1689): o modelo das outras com destorcedor, com o forro costurado. */
export const coleiraDeCouroDupla: FonteDoModelo = {
  nome: 'coleira-couro-dupla',
  produto: 'coleira-de-couro-dupla-com-destorcedor',
  variante: 'n-13',
  descricao: 'Coleira de couro dupla com destorcedor em 3D, no tamanho Nº 13: duas camadas de couro cromo costuradas, fechadas na fivela, com o destorcedor, o passador e o número gravado na ponta',
  camera: { giro: -12, altura: 63, distancia: 0.98, campo: 17, alvo: [0, -0.006, 0.012] },
  destaques: destaquesDaColeira(COLEIRA_DUPLA_13, {
    tamanho: { numero: 'Nº 13', medida: '83 cm', furos: 'Seis' },
    couro: { titulo: 'Couro duplo', texto: 'Duas camadas de couro cromo, coladas e costuradas uma sobre a outra, para animais com muita força de tração.', onde: 'dentro' },
    furo: 3,
    naArgola: 14,
  }),
  gerar: () => gerarColeira('coleira-couro-dupla', COLEIRA_DUPLA_13, CROMO),
};

/** A Coleira Dupla de Polipropileno, no Nº 13 (Ref. 1784), preta como na foto de capa. */
export const coleiraDePolipropileno: FonteDoModelo = {
  nome: 'coleira-polipropileno',
  produto: 'coleira-dupla-de-polipropileno',
  variante: 'n-13',
  descricao: 'Coleira dupla de polipropileno preta em 3D, no tamanho Nº 13: duas fitas costuradas, fechadas na fivela, com a meia argola, o passador e os ilhoses',
  camera: { giro: 8, altura: 63, distancia: 0.98, campo: 17, alvo: [0, -0.004, 0.006] },
  destaques: destaquesDaColeira(COLEIRA_DE_FITA_13, {
    couro: { titulo: 'Fita dupla', texto: 'Duas fitas de polipropileno costuradas uma sobre a outra. Macia, resistente e lavável em máquina.', onde: 'dentro' },
    furo: 3,
    naArgola: 15,
  }),
  gerar: () => gerarColeira('coleira-polipropileno', COLEIRA_DE_FITA_13, FITA_PRETA),
};
