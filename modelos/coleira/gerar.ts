import type { MaterialDoModelo } from '../comum/glb';
import { montarGlb } from '../comum/montar';
import * as texturas from '../comum/texturas';
import type { MedidasDaColeira } from './medidas';
import { pecasDaColeira, tintaDaColeira, type MarcasNoCouro } from './modelo';
import type { Material } from './pecas';

/** O que muda de um couro para outro. */
type Couro = { materiais: Record<Material, MaterialDoModelo>; imagens: Record<string, () => Promise<Buffer>>; marcas: MarcasNoCouro };

/** O couro fino da coleira tem o grão mais fechado que o do cinto: o mesmo desenho, menor. */
const GRAO_MIUDO = texturas.GRAO.map((mm) => mm * 0.6) as [number, number];
const manchas = { corTextura: { imagem: 'manchas', azulejo: texturas.MANCHAS } };
const felpa = (forca: number) => ({ relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca } });
const FERRAGENS = { niquel: { cor: [240, 240, 239], aspereza: 0.12, metal: 0.84 }, zinco: { cor: [226, 238, 245], aspereza: 0.11, metal: 0.8 }, linha: { cor: [30, 16, 16], aspereza: 0.8, metal: 0 }, furo: { cor: [20, 17, 16], aspereza: 1, metal: 0 } } as const;

/** Couro cromo marrom avermelhado, liso. As cores foram acertadas pela foto de capa. */
export const CROMO: Couro = {
  materiais: {
    flor: { cor: [122, 76, 78], aspereza: 0.37, metal: 0, ...manchas, relevo: { imagem: 'grao', azulejo: GRAO_MIUDO, forca: 0.3 } },
    carnal: { cor: [156, 104, 104], aspereza: 0.95, metal: 0, ...manchas, ...felpa(0.3) },
    borda: { cor: [146, 97, 97], aspereza: 0.95, metal: 0, ...manchas, ...felpa(0.9) },
    ...FERRAGENS,
  },
  imagens: { grao: texturas.graoDoCouro, manchas: texturas.manchasDoCouro, felpa: texturas.felpaDoCarnal },
  marcas: { numero: [0.2, 0.2, 0.2], furo: 0.65 },
};

/** Couro atanado na cor natural, estampado em quadradinhos. As cores foram acertadas pela foto de capa. */
export const ATANADO: Couro = {
  materiais: {
    flor: { cor: [202, 189, 164], aspereza: 0.55, metal: 0, corTextura: { imagem: 'estampa', azulejo: texturas.ESTAMPA }, relevo: { imagem: 'quadradinhos', azulejo: texturas.ESTAMPA, forca: 0.38 } },
    carnal: { cor: [206, 192, 167], aspereza: 0.95, metal: 0, ...manchas, ...felpa(0.2) },
    borda: { cor: [176, 158, 131], aspereza: 0.95, metal: 0, ...manchas, ...felpa(0.9) },
    ...FERRAGENS,
  },
  imagens: { estampa: texturas.corDaEstampa, quadradinhos: texturas.relevoDaEstampa, manchas: () => texturas.manchasDoCouro(0.3), felpa: texturas.felpaDoCarnal },
  marcas: { numero: [0.55, 0.43, 0.24], furo: 0.8 },
};

const trama = { aspereza: 0.5, metal: 0, corTextura: { imagem: 'tramaCor', azulejo: texturas.COSTELAS }, relevo: { imagem: 'trama', azulejo: texturas.COSTELAS, forca: 1 } } as const;

/** Fita de polipropileno preta, a cor da foto de capa. */
export const FITA_PRETA: Couro = {
  materiais: {
    flor: { cor: [68, 69, 64], ...trama },
    // Por dentro a fita é bem mais lisa.
    carnal: { cor: [44, 45, 41], aspereza: 0.6, metal: 0, relevo: { ...trama.relevo, forca: 0.3 } },
    borda: { cor: [62, 63, 58], ...trama },
    ...FERRAGENS,
    linha: { cor: [24, 24, 22], aspereza: 0.8, metal: 0 },
  },
  imagens: { trama: texturas.relevoDasCostelas, tramaCor: texturas.corDasCostelas },
  marcas: { numero: [1, 1, 1], furo: 1 },
};

/** A coleira pronta, num arquivo .glb. */
export async function gerarColeira(nome: string, medidas: MedidasDaColeira, couro: Couro): Promise<Buffer> {
  const imagens = Object.fromEntries(await Promise.all(Object.entries(couro.imagens).map(async ([k, desenhar]) => [k, await desenhar()] as const)));
  return montarGlb({ nome, pecas: pecasDaColeira(medidas), materiais: couro.materiais, imagens, tinta: tintaDaColeira(medidas, couro.marcas), piso: { niquel: 0.16, zinco: 0.22 } });
}
