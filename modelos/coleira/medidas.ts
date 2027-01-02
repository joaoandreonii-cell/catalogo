/**
 * Medidas de uma coleira de couro de fivela, em milímetros. A faixa anda da fivela para a direita, dá a volta no pescoço e passa de
 * novo pela frente, por cima: as posições (`s`) são medidas no contorno, a partir do centro da frente.
 */
export type MedidasDaColeira = {
  tira: { largura: number; espessura: number; chanfro: number };
  /** O couro fechado, visto de cima. */
  contorno: { meiaLargura: number; meiaProfundidade: number; contorno: number };
  /** Onde a tira dobra na fivela, e quanto dela volta por dentro depois da dobra. */
  barra: number;
  sobra: number;
  /** Os rebites que prendem as duas camadas, a partir do centro da frente. */
  rebites: number[];
  rebite: { raio: number; altura: number };
  /** O vão aberto na dobra, por onde o pino passa: meia largura e quanto avança além da barra, por fora e por dentro. */
  fenda: { meia: number; fora: number; dentro: number };
  furos: { quantos: number; raio: number; passo: number; /** Do último furo ao fim da ponta. */ ateAPonta: number; /** Em que furo o pino está, contando do lado da fivela. */ noPino: number };
  /** A parte arredondada da ponta, e onde o fim da tira deixa de acompanhar a volta: quantos mm depois do último rebite, e com que raio segue dali. */
  ponta: { comprimento: number; soltaEm: number; raio: number };
  /** O tamanho, gravado na ponta. */
  numero: { texto: '4'; altura: number; largura: number; /** Do fim da ponta ao pé do número. */ daPonta: number };
  fivela: { arame: number; altura: number; comprimento: number; canto: number; /** Graus que o quadro abre para fora. */ abre: number; rolete: { lado: number; comprimento: number }; pino: number };
  /** `s` é a barra que fica entre as camadas; `inclina`, os graus que a peça cai para o lado da fivela. */
  passador: { s: number; arame: number; altura: number; fundo: number; inclina: number };
  argola: { s: number; arame: number; altura: number; fundo: number; inclina: number };
  /** Nas fotos dos tamanhos 01 a 07 a fivela está à direita; do 08 em diante, à esquerda. */
  fivelaADireita: boolean;
};

/**
 * Coleira de Couro Cromo Nº 04 (Ref. 1659). O comprimento (34 cm, da dobra da fivela ao fim da ponta) é o do cadastro, e dá a escala
 * da foto da coleira aberta: dela saem a largura, os furos, os rebites, a ponta e o número. O contorno fechado, o furo em que o pino
 * está e as ferragens vêm da foto de capa: as medidas foram ajustadas até o modelo cair em cima dela. Nenhuma foto mostra o lado de
 * dentro dos rebites nem a espessura de frente: as duas são estimativas.
 */
export const COLEIRA_04: MedidasDaColeira = {
  tira: { largura: 18.2, espessura: 2.4, chanfro: 0.55 },
  contorno: { meiaLargura: 45, meiaProfundidade: 31.3, contorno: 2.6 },
  barra: -28.8,
  sobra: 58,
  rebites: [-17.8, 0, 17.3],
  rebite: { raio: 4, altura: 1.55 },
  fenda: { meia: 1.8, fora: 5.5, dentro: 3.5 },
  furos: { quantos: 7, raio: 1.7, passo: 18.7, ateAPonta: 32, noPino: 4 },
  ponta: { comprimento: 12, soltaEm: -2, raio: 1500 },
  numero: { texto: '4', altura: 10.2, largura: 6.1, daPonta: 6.2 },
  fivela: { arame: 1.35, altura: 21.1, comprimento: 21, canto: 2.6, abre: 0, rolete: { lado: 4.6, comprimento: 17.4 }, pino: 1.05 },
  passador: { s: -5.5, arame: 0.85, altura: 20.4, fundo: 8.8, inclina: 2 },
  argola: { s: 10.7, arame: 1.3, altura: 22, fundo: 14.4, inclina: 18 },
  fivelaADireita: true,
};
