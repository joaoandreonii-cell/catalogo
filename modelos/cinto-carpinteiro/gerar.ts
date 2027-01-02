import type { MaterialDoModelo } from '../comum/glb';
import { montarGlb } from '../comum/montar';
import * as texturas from '../comum/texturas';
import { pecasDoCinto } from './modelo';
import type { Material } from './pecas';

const couro = { corTextura: { imagem: 'manchas', azulejo: texturas.MANCHAS } };
const MATERIAIS: Record<Material, MaterialDoModelo> = {
  flor: { cor: [183, 90, 80], aspereza: 0.36, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.55 } },
  dentro: { cor: [183, 90, 80], aspereza: 0.92, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.55 } },
  fosco: { cor: [173, 94, 87], aspereza: 0.58, metal: 0, ...couro, relevo: { imagem: 'grao', azulejo: texturas.GRAO, forca: 0.5 } },
  carnal: { cor: [202, 143, 129], aspereza: 0.95, metal: 0, ...couro, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.7 } },
  borda: { cor: [191, 122, 104], aspereza: 0.85, metal: 0, relevo: { imagem: 'felpa', azulejo: texturas.FELPA, forca: 0.8 } },
  trama: { cor: [88, 88, 92], aspereza: 0.42, metal: 0, corTextura: { imagem: 'tramaCor', azulejo: texturas.TRAMA }, relevo: { imagem: 'trama', azulejo: texturas.TRAMA, forca: 1 } },
  niquel: { cor: [214, 209, 200], aspereza: 0.27, metal: 1 },
  rebite: { cor: [30, 29, 30], aspereza: 0.32, metal: 0 },
};

/** O cinto pronto, num arquivo .glb. */
export async function gerarCinto(): Promise<Buffer> {
  const [grao, manchas, felpa, trama, tramaCor] = await Promise.all([texturas.graoDoCouro(), texturas.manchasDoCouro(), texturas.felpaDoCarnal(), texturas.relevoDaTrama(), texturas.corDaTrama()]);
  return montarGlb({ nome: 'cinto-carpinteiro', pecas: pecasDoCinto(), materiais: MATERIAIS, imagens: { grao, manchas, felpa, trama, tramaCor } });
}
