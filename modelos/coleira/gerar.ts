import type { MaterialDoModelo } from '../comum/glb';
import { montarGlb } from '../comum/montar';
import * as texturas from '../comum/texturas';
import type { MedidasDaColeira } from './medidas';
import { pecasDaColeira, tintaDaColeira } from './modelo';
import type { Material } from './pecas';

/** O couro fino da coleira tem o grão mais fechado que o do cinto: o mesmo desenho, menor. */
const GRAO_MIUDO = texturas.GRAO.map((mm) => mm * 0.6) as [number, number];
const manchas = { corTextura: { imagem: 'manchas', azulejo: texturas.MANCHAS } };

/** Couro cromo com ferragens niqueladas: as cores foram acertadas pela foto de capa. */
const CROMO: Record<Material, MaterialDoModelo> = {
  flor: { cor: [128, 72, 74], aspereza: 0.37, metal: 0, ...manchas, relevo: { imagem: 'grao', azulejo: GRAO_MIUDO, forca: 0.3 } },
  carnal: { cor: [156, 104, 104], aspereza: 0.95, metal: 0, ...manchas, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.3 } },
  borda: { cor: [146, 97, 97], aspereza: 0.95, metal: 0, ...manchas, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.9 } },
  niquel: { cor: [240, 240, 239], aspereza: 0.12, metal: 0.84 },
};

/** A coleira pronta, num arquivo .glb. */
export async function gerarColeira(nome: string, medidas: MedidasDaColeira): Promise<Buffer> {
  const [grao, manchas, felpa] = await Promise.all([texturas.graoDoCouro(), texturas.manchasDoCouro(), texturas.felpaDoCarnal()]);
  return montarGlb({ nome, pecas: pecasDaColeira(medidas), materiais: CROMO, imagens: { grao, manchas, felpa }, tinta: tintaDaColeira(medidas) });
}
