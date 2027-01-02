import type { V2 } from '../comum/vetor';

/**
 * Medidas de uma coleira de couro de fivela, em milímetros. A faixa anda da fivela para a direita, dá a volta no pescoço e passa de
 * novo pela frente, por cima: as posições (`s`) são medidas no contorno, a partir do centro da frente.
 */
export type MedidasDaColeira = {
  tira: { largura: number; espessura: number; chanfro: number };
  /** Só nas coleiras duplas: a grossura da segunda camada, costurada por dentro da tira, da fivela à ponta. */
  forro?: number;
  /** O couro fechado, visto de cima. */
  contorno: { meiaLargura: number; meiaProfundidade: number; contorno: number };
  /** Onde a tira dobra na fivela, e quanto dela volta por dentro depois da dobra. */
  barra: number;
  sobra: number;
  /** Raio dos dois cantos do fim da sobra, por dentro. */
  cantoDaSobra: number;
  /** Os rebites que prendem as duas camadas: a posição a partir do centro da frente e a altura a partir do meio da tira. */
  rebites: V2[];
  rebite: { raio: number; altura: number };
  /** Na coleira de fita não há rebites: costuras atravessadas prendem a dobra, nestas posições, e uma última fecha a ponta. */
  costuras?: number[];
  /** Na coleira de fita, quanto a ponta passa afastada da camada de baixo. */
  folga?: number;
  /** Meia largura da aba dos ilhoses de metal, na coleira que tem um em cada furo. */
  ilhos?: number;
  /** O vão aberto na dobra, por onde o pino passa: meia largura e quanto avança além da barra, por fora e por dentro. */
  fenda: { meia: number; fora: number; dentro: number };
  furos: { quantos: number; raio: number; passo: number; /** Do último furo ao fim da ponta. */ ateAPonta: number; /** Em que furo o pino está, contando do lado da fivela. */ noPino: number };
  /** A parte arredondada da ponta (`cheia`: 1 é uma parábola, com um ombro leve onde ela começa; acima disso o ombro some), e onde o fim da tira deixa de acompanhar a volta: quantos mm depois do último rebite, e com que raio segue dali. */
  ponta: { comprimento: number; cheia: number; soltaEm: number; raio: number };
  /** O tamanho, gravado na ponta. */
  numero?: { texto: string; altura: number; /** Do número inteiro, com todos os algarismos. */ largura: number; /** Meia largura do traço. */ traco: number; /** Do fim da ponta ao pé do número. */ daPonta: number };
  fivela: { arame: number; altura: number; comprimento: number; canto: number; /** Graus que o quadro abre para fora. */ abre: number; rolete: { lado: number; comprimento: number }; pino: number };
  /** `s` é a barra que fica entre as camadas; `inclina`, os graus que a peça cai para o lado da fivela. */
  passador: { s: number; arame: number; altura: number; fundo: number; inclina: number };
  argola: { s: number; arame: number; altura: number; fundo: number; inclina: number };
  /**
   * Só nas coleiras com destorcedor: no lugar da meia argola entra um quadro de cantos redondos, com as medidas de `argola`, e um olhal
   * rebitado no meio do lado de fora, que gira nele. `giro` são os graus que o anel virou em volta do pino dele (0, em pé), e `cai`, os
   * graus que o pino pende, porque o furo tem folga.
   */
  destorcedor?: { canto: number; anel: { raio: number; arame: number }; giro: number; cai: number };
  /** Nas fotos dos tamanhos 01 a 07 a fivela está à direita; do 08 em diante, à esquerda. */
  fivelaADireita: boolean;
};

/**
 * Coleira de Couro Cromo Nº 04 (Ref. 1659). O comprimento (34 cm, da dobra da fivela ao fim da ponta) é o do cadastro, e dá a escala
 * da foto da coleira aberta: dela saem a largura, os furos, os rebites, a ponta e o número. O contorno fechado, o furo em que o pino
 * está e as ferragens vêm da foto de capa: as medidas foram ajustadas até o modelo cair em cima dela. A espessura é uma estimativa:
 * nenhuma foto a mostra de frente. O lado de dentro (os rebites e o fim da sobra) segue a foto de trás da coleira atanado.
 */
export const COLEIRA_04: MedidasDaColeira = {
  tira: { largura: 18.2, espessura: 2.4, chanfro: 0.55 },
  contorno: { meiaLargura: 45, meiaProfundidade: 31.3, contorno: 2.6 },
  barra: -28.8,
  sobra: 58,
  cantoDaSobra: 2,
  rebites: [[-17.8, 0], [0, 0], [17.3, 0]],
  rebite: { raio: 4, altura: 1.55 },
  fenda: { meia: 1.8, fora: 5.5, dentro: 3.5 },
  furos: { quantos: 7, raio: 1.7, passo: 18.7, ateAPonta: 32, noPino: 4 },
  ponta: { comprimento: 12, cheia: 1, soltaEm: -2, raio: 1500 },
  numero: { texto: '4', altura: 10.2, largura: 6.1, traco: 0.36, daPonta: 6.2 },
  fivela: { arame: 1.35, altura: 21.1, comprimento: 21, canto: 2.6, abre: 0, rolete: { lado: 4.6, comprimento: 17.4 }, pino: 1.05 },
  passador: { s: -5.5, arame: 0.85, altura: 20.4, fundo: 8.8, inclina: 2 },
  argola: { s: 10.7, arame: 1.3, altura: 22, fundo: 14.4, inclina: 18 },
  fivelaADireita: true,
};

/**
 * Coleira de Couro Atanado Nº 10 (Ref. 21), o tamanho da foto de capa. O comprimento (62 cm) é o do cadastro. As medidas saíram de três
 * fotos ajustadas ao mesmo tempo (a capa, a de trás e a do Nº 10): os furos, os cinco rebites, a sobra e as ferragens são os mesmos nas
 * três, e só a curva do couro muda de uma para outra. Aqui a curva é a da capa. A espessura é uma estimativa.
 */
export const COLEIRA_ATANADO_10: MedidasDaColeira = {
  tira: { largura: 27.6, espessura: 2.6, chanfro: 0.55 },
  contorno: { meiaLargura: 78, meiaProfundidade: 80.2, contorno: 1.95 },
  barra: -52.4,
  sobra: 76,
  cantoDaSobra: 3.2,
  rebites: [[-39.1, 0], [-15.8, 7.7], [-15.8, -7.7], [14.6, 7.7], [14.6, -7.7]],
  rebite: { raio: 4.3, altura: 1.8 },
  fenda: { meia: 2.1, fora: 7.5, dentro: 5.5 },
  furos: { quantos: 6, raio: 2.05, passo: 22.6, ateAPonta: 37.3, noPino: 2 },
  ponta: { comprimento: 30, cheia: 1.2, soltaEm: -2, raio: 410 },
  numero: { texto: '10', altura: 9.6, largura: 11, traco: 0.48, daPonta: 6.4 },
  fivela: { arame: 1.6, altura: 31.6, comprimento: 26.4, canto: 3.4, abre: 0, rolete: { lado: 5.8, comprimento: 27 }, pino: 1.3 },
  passador: { s: -22.9, arame: 0.85, altura: 30, fundo: 9.6, inclina: -8 },
  argola: { s: 4.5, arame: 2, altura: 35.4, fundo: 21.9, inclina: 1 },
  fivelaADireita: false,
};

/**
 * Coleira com Destorcedor Nº 13, usada na cromo (Ref. 1794) e na atanado (Ref. 1798): só o couro muda. Saiu das fotos da cromo, o tamanho da foto de capa e o de baixo na foto de detalhe. O comprimento
 * (83 cm) é o do cadastro. As proporções dos rebites, da fivela e do destorcedor vieram da foto de detalhe, com ela aberta; a curva do
 * couro, os furos e o giro do anel, da capa. A espessura do couro e a grossura dos arames são estimativas.
 */
export const COLEIRA_COM_DESTORCEDOR_13: MedidasDaColeira = {
  tira: { largura: 32, espessura: 2.6, chanfro: 0.55 },
  contorno: { meiaLargura: 109.9, meiaProfundidade: 99.7, contorno: 2.54 },
  barra: -52.7,
  sobra: 79.7,
  cantoDaSobra: 3.2,
  rebites: [[-31, 0], [-7.6, 8.2], [-7.6, -8.2], [18, 8.2], [18, -8.2]],
  rebite: { raio: 4.1, altura: 1.8 },
  fenda: { meia: 2.1, fora: 7.5, dentro: 5.5 },
  furos: { quantos: 6, raio: 2.05, passo: 26.3, ateAPonta: 41.5, noPino: 2 },
  ponta: { comprimento: 25, cheia: 1, soltaEm: -3, raio: -1031 },
  numero: { texto: '13', altura: 10.2, largura: 12, traco: 0.48, daPonta: 16.5 },
  fivela: { arame: 1.6, altura: 40.2, comprimento: 31.5, canto: 3.4, abre: 0, rolete: { lado: 5.6, comprimento: 30.7 }, pino: 1.3 },
  passador: { s: -17.4, arame: 0.85, altura: 35.9, fundo: 10.7, inclina: -23 },
  argola: { s: 9, arame: 2.1, altura: 41.1, fundo: 29, inclina: -10 },
  destorcedor: { canto: 6, anel: { raio: 14.1, arame: 2.2 }, giro: 9, cai: 9 },
  fivelaADireita: false,
};

/**
 * Coleira Dupla com Destorcedor Nº 13 (Ref. 1689): a mesma coleira com destorcedor, com um forro de couro costurado por dentro. Nas
 * fotos só a camada de fora dobra na fivela. O passador é mais fundo, para caberem as camadas a mais. As grossuras são estimativas.
 */
export const COLEIRA_DUPLA_13: MedidasDaColeira = {
  ...COLEIRA_COM_DESTORCEDOR_13,
  tira: { ...COLEIRA_COM_DESTORCEDOR_13.tira, espessura: 2.2 },
  forro: 2,
  passador: { ...COLEIRA_COM_DESTORCEDOR_13.passador, fundo: 14 },
};

/**
 * Coleira Dupla de Polipropileno Nº 13 (Ref. 1784). A foto de capa não diz o tamanho: testados contra ela, os de 4 cm de largura e
 * comprimento perto de 80 cm são os que melhor encaixam. A largura e o comprimento (4 × 77 cm) são os do cadastro; a curva, os
 * ilhoses e as ferragens vieram da capa. A espessura das fitas, o lugar das costuras e a quantidade de ilhoses são estimativas.
 */
export const COLEIRA_DE_FITA_13: MedidasDaColeira = {
  tira: { largura: 40, espessura: 1.9, chanfro: 0.45 },
  forro: 1.9,
  contorno: { meiaLargura: 109.5, meiaProfundidade: 98.0, contorno: 2.36 },
  barra: -33.0,
  sobra: 55.3,
  cantoDaSobra: 1,
  rebites: [],
  rebite: { raio: 0, altura: 0 },
  costuras: [-21.0, -7.4, 4.0, 16.3],
  folga: 4.1,
  ilhos: 5.6,
  fenda: { meia: 2, fora: 7, dentro: 5 },
  furos: { quantos: 5, raio: 2.9, passo: 35.0, ateAPonta: 67.3, noPino: 4 },
  ponta: { comprimento: 1, cheia: 4, soltaEm: -0.7, raio: 534 },
  fivela: { arame: 1.6, altura: 45.6, comprimento: 26.2, canto: 5, abre: 9.4, rolete: { lado: 7, comprimento: 39 }, pino: 1.4 },
  passador: { s: -0.4, arame: 1, altura: 43.8, fundo: 13.9, inclina: -1.4 },
  argola: { s: 8.3, arame: 1.9, altura: 50.6, fundo: 34.2, inclina: -69.0 },
  fivelaADireita: true,
};
