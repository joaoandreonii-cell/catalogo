/**
 * Medidas do Cinto para Carpinteiro em Couro Cromo com cinta de polipropileno (Ref. 1727), em milímetros.
 *
 * As da cinta (largura, espessura, comprimento) são as da descrição do produto. As outras foram tiradas das fotos da loja: a escala
 * veio das marcas de centímetro do esquadro na foto da Ref. 1727, e a câmera e as bolsas foram ajustadas juntas aos pontos medidos
 * nela, com as proporções da foto do cinto aberto. Onde nenhuma foto mostra (o verso da dobra da fivela, o fundo por baixo), é
 * estimativa.
 */
export const COURO = { espessura: 2.8, chanfro: 0.7 };

export const CINTA = {
  largura: 40,
  espessura: 2,
  chanfro: 0.55,
  /** Metade da largura e da profundidade do cinto fechado, visto de cima. */
  meiaLargura: 160,
  meiaProfundidade: 116,
  /** Expoente do contorno: 2 é uma elipse; acima disso, a frente fica mais reta, como numa cintura. */
  contorno: 2.5,
  /** Posições ao longo da cinta, a partir do centro da frente (positivo para a direita de quem olha). */
  barraDaFivela: -9,
  rolete: -47,
  passador: 30,
  ponta: 220,
  sobraDobrada: 46,
  primeiroIlhos: -37,
  passoDosIlhoses: 33.5,
  ilhosesAntes: 3,
  ilhosesDepois: 7,
};

export type MedidasDaAlca = {
  /** Da altura do centro da cinta ao topo da alça. */
  topo: number;
  largura: number;
  /** Largura da tira do meio, entre as duas fendas. */
  tira: number;
  /** Quantas voltas da cinta passam por trás da tira. */
  voltas: 1 | 2;
  /** Alturas em que o pescoço começa a abrir e em que chega ao ombro. */
  pescoco: number;
  ombro: number;
};

export type MedidasDaBolsa = {
  alca: MedidasDaAlca;
  /** Por fora, na frente. */
  largura: number;
  fundo: number;
  /** Alturas da boca da frente e do fundo, a partir do centro da cinta. */
  boca: number;
  base: number;
  /** Distância entre as duas colunas de rebites e a altura deles abaixo da boca. */
  colunas: number;
  rebitesDaFrente: number[];
  rebitesDeTras: number[];
  /** Quanto a frente e os lados estufam no meio, na boca, e quanto a boca da frente desce no meio. */
  barriga: number;
  barrigaDosLados: number;
  descida: number;
};

export const FENDA = { topo: 24, fundo: -29 };

export const TRENA: MedidasDaBolsa = {
  alca: { topo: 37, largura: 54, tira: 24, voltas: 1, pescoco: -17, ombro: -36 },
  largura: 88,
  fundo: 46,
  boca: -53,
  base: -126,
  colunas: 69,
  rebitesDaFrente: [-61.5, -88, -114.5],
  rebitesDeTras: [-46, -80, -114.5],
  barriga: 4.5,
  barrigaDosLados: 5,
  descida: 1.5,
};

export const PREGO: MedidasDaBolsa = {
  alca: { topo: 39, largura: 59, tira: 32, voltas: 2, pescoco: -25, ombro: -62 },
  largura: 121,
  fundo: 70,
  boca: -79,
  base: -179,
  colunas: 101,
  rebitesDaFrente: [-88, -115.7, -143.3, -171],
  rebitesDeTras: [-72, -105, -138, -171],
  barriga: 6,
  barrigaDosLados: 7.5,
  descida: 2,
};

/** O tubo do lápis, preso atrás da aba de trás do lado esquerdo do porta-trena. Raios no meio do couro. */
export const LAPIS = { topo: -61, base: -142, raioDoTopo: 6.7, raioDaBase: 5, espessura: 2.2, fimDaAba: -124, inclina: 0.05 };

export const MARTELO = {
  alca: { topo: 39, largura: 54, tira: 25, voltas: 1, pescoco: -34, ombro: -58 } as MedidasDaAlca,
  largura: 76,
  /** Alturas da segunda camada, da base e das três fileiras de rebites. */
  camada: -58,
  base: -126,
  colunas: 63,
  rebites: [-66.5, -91.5, -117],
  argola: { topo: -83, base: -125, largura: 47, fundo: 41 },
};

/** Onde cada peça fica na cinta (`s`, a partir do centro da frente), quanto gira além do contorno e quanto a base sai para a frente. */
export const POSICOES = {
  martelo: { s: -176, giro: 22, balanco: 3, rolagem: 1.5 },
  trena: { s: -67, giro: 10, balanco: 4, rolagem: -1.8 },
  prego: { s: 124, giro: -3, balanco: 6, rolagem: 2.2 },
};

export const REBITE = { raio: 4.6, altura: 1.5 };
