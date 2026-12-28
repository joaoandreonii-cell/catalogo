import type { Camera3D, Destaque3D } from '../../src/lib/modelos/modelos';
import { subtrair, unitario, type V3 } from '../comum/vetor';
import { naCinta, VOLTA, type Colocar } from './contorno';
import { QUADROS } from './modelo';

type Fonte = {
  titulo: string;
  texto: string;
  /** Onde o marcador fica, em mm, no quadro da peça dele: se uma medida ou o lugar da peça mudar, ele vai junto. */
  quadro: Colocar;
  ponto: V3;
  /** A vista. `mira` diz quantos mm à direita e acima do marcador a câmera aponta: mirar abaixo dele deixa o cartão sem cobrir a peça. */
  camera: Omit<Camera3D, 'alvo'> & { mira: readonly [number, number] };
};

const naVolta: Colocar = ([s, y, w]) => naCinta(VOLTA + s, y, w);

/** Os seis destaques do cinto (spec da fase 9, §4), na ordem das letras. */
const FONTES: Fonte[] = [
  {
    titulo: 'Porta-martelo e esquadro',
    texto: 'Alça rebitada para o cabo do martelo. A régua do esquadro passa por trás, entre as duas camadas de couro.',
    quadro: QUADROS.martelo,
    ponto: [0, -106, 45],
    camera: { giro: -30, altura: 66, distancia: 0.55, campo: 21, mira: [0, -2] },
  },
  {
    titulo: 'Porta-trena e lápis',
    texto: 'Bolsa reforçada com rebites para a trena. Na lateral, um tubo de couro guarda o lápis.',
    quadro: QUADROS.trena,
    ponto: [4, -90, 43],
    camera: { giro: -26, altura: 66, distancia: 0.55, campo: 21, mira: [0, -18] },
  },
  {
    titulo: 'Cinta de polipropileno',
    texto: 'Cinta reforçada, com cerca de 40 mm de largura, 2 mm de espessura e 1,2 m de comprimento. Os ilhoses de metal servem para o ajuste.',
    quadro: naVolta,
    ponto: [64, 0, 3],
    camera: { giro: 14, altura: 80, distancia: 0.5, campo: 15, mira: [0, -26] },
  },
  {
    titulo: 'Porta-pregos',
    texto: 'A bolsa maior, reforçada com rebites nas laterais. Suporta mais de 1 kg.',
    quadro: QUADROS.prego,
    ponto: [-26, -146, 67],
    camera: { giro: 14, altura: 62, distancia: 0.65, campo: 24, mira: [0, -4] },
  },
  {
    titulo: 'Fivela e passador',
    texto: 'De ferro niquelado. O passador segura a sobra da cinta depois do ajuste.',
    quadro: naVolta,
    ponto: [-46, 6, 9],
    camera: { giro: -8, altura: 78, distancia: 0.5, campo: 13, mira: [26, -24] },
  },
  {
    titulo: 'Rebites',
    texto: 'Rebites de ferro no lugar da costura, para resistir mais ao uso no canteiro de obras.',
    quadro: QUADROS.prego,
    ponto: [50.5, -129.5, 67],
    camera: { giro: 42, altura: 76, distancia: 0.5, campo: 15, mira: [0, -14] },
  },
];

const metros = (p: V3) => p.map((v) => Math.round(v * 10) / 10_000);

export const DESTAQUES: Destaque3D[] = FONTES.map(({ titulo, texto, quadro, ponto, camera: { mira, ...camera } }) => {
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
