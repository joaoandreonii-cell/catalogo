import type { Destaque3D } from '../../src/lib/modelos/modelos';
import { destaquesProntos, type FonteDoDestaque } from '../comum/destaques';
import { quadroNa } from '../comum/folha';
import { escalar, somar, type V2, type V3 } from '../comum/vetor';
import { caminhoDaTira, type EixoDaPeca } from './caminho';
import { voltaDaArgola } from './ferragens';
import type { MedidasDaColeira } from './medidas';

/** O que muda de uma coleira para outra nos destaques. Os textos vêm do cadastro do produto. */
type DaColeira = {
  /** O que o destaque diz do tamanho gravado e dos furos. A coleira de fita não tem número, e os furos dela têm ilhós. */
  tamanho?: { numero: string; medida: string; furos: string };
  couro: { titulo: string; texto: string; /** `dentro`, atrás, onde se vê o avesso por cima das ferragens; `frente`, entre a fivela e o passador, onde se vê a estampa. */ onde: 'dentro' | 'frente' };
  /** Em que furo fica o marcador dos furos, contando do lado da ponta. */
  furo: number;
  /** A que altura fica o marcador da meia argola ou do quadro do destorcedor, a partir do meio deles. */
  naArgola: number;
};

/** A tira para a qual as vistas foram medidas: numa coleira maior, a câmera se afasta na mesma proporção. */
const TIRA_DAS_VISTAS = 18.2;

/** Os seis destaques de uma coleira de fivela, na ordem das letras. Só dizem o que o cadastro e as fotos dizem. */
export function destaquesDaColeira(m: MedidasDaColeira, { tamanho, couro, furo, naArgola }: DaColeira): Destaque3D[] {
  const c = caminhoDaTira(m);
  const noLugar = ([x, y, z]: V3): V3 => [m.fivelaADireita ? -x : x, y, z];
  /** Um ponto da tira: `q` ao longo dela, `y` acima do centro e `w` para fora do lado liso. */
  const naTira = ([q, y, w]: V3): V3 => {
    const { origem, ez } = quadroNa(c.superficie, y, -q, 0);
    return noLugar(somar(origem, escalar(ez, w)));
  };
  /** Um ponto do arame da meia argola, do destorcedor ou do passador: `u` da barra para fora, e o marcador olhando para a frente da peça. */
  const noArame = ({ origem, fora }: EixoDaPeca) => ([u, y, w]: V3): V3 => noLugar([origem[0] + fora[0] * (u + w), origem[1] + y, origem[2] + fora[2] * (u + w)]);
  const noLiso = m.tira.espessura / 2;
  const ultimo = c.furos.length - 1;
  const escala = m.tira.largura / TIRA_DAS_VISTAS;
  /** As vistas foram escritas para a fivela à direita. Com ela à esquerda, valem no espelho. */
  const vista = (giro: number, altura: number, campo: number, [x, y]: V2) => {
    const lado = m.fivelaADireita ? 1 : -1;
    return { giro: giro * lado, altura, distancia: Math.round(400 * escala) / 1000, campo, mira: [x * escala * lado, y * escala] as const };
  };

  const noCouro: Pick<FonteDoDestaque, 'quadro' | 'ponto' | 'camera'> =
    couro.onde === 'dentro'
      ? { quadro: ([s, y, w]) => naTira([c.qDe(c.volta / 2 + s, 'fora'), y, -w]), ponto: [-4, 1, noLiso + (m.forro ?? 0)], camera: vista(6, 58, 13, [0, -12]) }
      : { quadro: naTira, ponto: [c.furos[m.furos.noPino] + 2, -m.tira.largura * 0.26, noLiso], camera: vista(12, 72, 9, [2, -8]) };

  return destaquesProntos([
    { titulo: couro.titulo, texto: couro.texto, ...noCouro },
    {
      titulo: 'Fivela',
      texto: `De ferro niquelado, com rolete. O pino entra num dos ${tamanho ? 'furos' : 'ilhoses'} e trava o ajuste.`,
      quadro: (p) => noLugar(c.naFivela(...p)),
      ponto: [m.fivela.comprimento, -5.5, m.fivela.rolete.lado / 2],
      camera: vista(30, 68, 11, [-7, -9]),
    },
    {
      ...(m.destorcedor
        ? { titulo: 'Destorcedor', texto: `De ferro zincado, preso por rebites ${m.forro ? 'na dobra do couro' : 'entre as duas camadas de couro'}. O anel gira e evita a torção da corrente ou da guia durante o uso.` }
        : { titulo: 'Meia argola', texto: `De ferro niquelado, presa por ${tamanho ? 'rebites entre as duas camadas de couro' : 'costura entre as camadas de fita'}. É onde se prende a guia.` }),
      quadro: noArame(c.argola),
      ponto: [m.destorcedor ? m.argola.fundo : Math.max(...voltaDaArgola(m.argola).filter(([, y]) => Math.abs(y - naArgola) < 1.5).map(([u]) => u)), naArgola, m.argola.arame],
      camera: vista(-30, 64, 11, [0, -12]),
    },
    {
      titulo: 'Passador',
      texto: 'De ferro niquelado. Segura a ponta da coleira depois do ajuste.',
      quadro: noArame(c.passador),
      ponto: [m.passador.fundo, 7, m.passador.arame],
      camera: vista(20, 60, 10, [0, -11]),
    },
    {
      ...(tamanho
        ? { titulo: 'Furos de ajuste', texto: `${tamanho.furos} furos no ${tamanho.numero}, para acertar a coleira ao pescoço.` }
        : { titulo: 'Ilhoses', texto: 'Reforçam com metal os furos que acertam a coleira ao pescoço.' }),
      quadro: naTira,
      // Abaixo do furo, para não cobri-lo.
      ponto: [c.furos[ultimo - furo], m.ilhos ? -m.ilhos - 3.4 : (-m.furos.raio - 1.6) * escala, noLiso],
      camera: vista(12, 74, 10, [0, -11]),
    },
    {
      ...(tamanho
        ? { titulo: 'Número do tamanho', texto: `Gravado na ponta da coleira. Este é o ${tamanho.numero}, com ${tamanho.medida}.` }
        : { titulo: 'Ponta costurada', texto: 'As duas fitas também são costuradas uma na outra na ponta.' }),
      quadro: naTira,
      // Ao lado do número, para não cobri-lo.
      ponto: [m.numero ? c.fim - m.numero.daPonta - m.numero.altura - 5 * escala : c.fim - 9, m.numero ? 0 : -13, noLiso],
      camera: vista(-24, 74, 9, [-6, -10]),
    },
  ]);
}
