import type { Destaque3D } from '../../src/lib/modelos/modelos';
import { destaquesProntos } from '../comum/destaques';
import { quadroNa } from '../comum/folha';
import { escalar, somar, type V3 } from '../comum/vetor';
import { caminhoDaTira, type EixoDaPeca } from './caminho';
import type { MedidasDaColeira } from './medidas';

/** O que muda de um tamanho para outro nos textos. Vem do cadastro do produto. */
type Tamanho = { numero: string; medida: string; furos: string };

/** Os seis destaques de uma coleira de fivela, na ordem das letras. Só dizem o que o cadastro e as fotos dizem. */
export function destaquesDaColeira(m: MedidasDaColeira, { numero, medida, furos }: Tamanho): Destaque3D[] {
  const c = caminhoDaTira(m);
  const noLugar = ([x, y, z]: V3): V3 => [m.fivelaADireita ? -x : x, y, z];
  /** Um ponto da tira: `q` ao longo dela, `y` acima do centro e `w` para fora do lado liso. */
  const naTira = ([q, y, w]: V3): V3 => {
    const { origem, ez } = quadroNa(c.superficie, y, -q, 0);
    return noLugar(somar(origem, escalar(ez, w)));
  };
  /** Um ponto do arame da meia argola ou do passador: `u` da barra para fora, e o marcador olhando para a frente da peça. */
  const noArame = ({ origem, fora }: EixoDaPeca) => ([u, y, w]: V3): V3 => noLugar([origem[0] + fora[0] * (u + w), origem[1] + y, origem[2] + fora[2] * (u + w)]);
  const noLiso = m.tira.espessura / 2;
  const ultimo = c.furos.length - 1;

  return destaquesProntos([
    {
      titulo: 'Couro cromo',
      texto: 'Couro legítimo curtido em cromo, resistente e maleável, tingido em tom marrom avermelhado.',
      // Na parte de trás, pelo lado de dentro: é o couro que se vê por cima das ferragens.
      quadro: ([s, y, w]) => naTira([c.qDe(c.volta / 2 + s, 'fora'), y, -w]),
      ponto: [-4, 1, noLiso],
      camera: { giro: 6, altura: 58, distancia: 0.4, campo: 13, mira: [0, -12] },
    },
    {
      titulo: 'Fivela',
      texto: 'De ferro niquelado, com rolete. O pino entra num dos furos e trava o ajuste.',
      quadro: (p) => noLugar(c.naFivela(...p)),
      ponto: [m.fivela.comprimento, -5.5, m.fivela.rolete.lado / 2],
      camera: { giro: 30, altura: 68, distancia: 0.4, campo: 11, mira: [-7, -9] },
    },
    {
      titulo: 'Meia argola',
      texto: 'De ferro niquelado, presa por rebites entre as duas camadas de couro. É onde se prende a guia.',
      quadro: noArame(c.argola),
      ponto: [m.argola.fundo, -4, m.argola.arame],
      camera: { giro: -30, altura: 64, distancia: 0.4, campo: 11, mira: [0, -12] },
    },
    {
      titulo: 'Passador',
      texto: 'De ferro niquelado. Segura a ponta da coleira depois do ajuste.',
      quadro: noArame(c.passador),
      ponto: [m.passador.fundo, 7, m.passador.arame],
      camera: { giro: 20, altura: 60, distancia: 0.4, campo: 10, mira: [0, -11] },
    },
    {
      titulo: 'Furos de ajuste',
      texto: `${furos} furos no ${numero}, para acertar a coleira ao pescoço.`,
      quadro: naTira,
      ponto: [c.furos[ultimo - 2], -m.furos.raio - 1.6, noLiso],
      camera: { giro: 12, altura: 74, distancia: 0.4, campo: 10, mira: [0, -11] },
    },
    {
      titulo: 'Número do tamanho',
      texto: `Gravado na ponta da coleira. Este é o ${numero}, com ${medida}.`,
      quadro: naTira,
      // Ao lado do número, para não cobri-lo.
      ponto: [c.fim - m.numero.daPonta - m.numero.altura - 5, 0, noLiso],
      camera: { giro: -24, altura: 74, distancia: 0.4, campo: 9, mira: [-6, -10] },
    },
  ]);
}
