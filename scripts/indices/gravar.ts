import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { gerarCatalogo, gerarVersao, type CatalogoIndice, type VersaoPublicada } from '../../src/lib/conteudo/indice';
import { pdfsPublicados } from './pdfs';

/** Grava os índices públicos do build (spec §5.4, passo 4). Os PDFs já estão em `<destinoDir>/pdf` (passo 3). */
export function gravarIndices(
  destinoDir: string,
  conteudo: Conteudo,
  env: Record<string, string | undefined>,
  geradoEm: string,
): { catalogo: CatalogoIndice; versao: VersaoPublicada } {
  fs.mkdirSync(destinoDir, { recursive: true });
  const catalogo = gerarCatalogo(conteudo, geradoEm, pdfsPublicados(path.join(destinoDir, 'pdf'), conteudo));
  const versao = gerarVersao(env, geradoEm);
  fs.writeFileSync(path.join(destinoDir, 'catalogo.json'), JSON.stringify(catalogo));
  fs.writeFileSync(path.join(destinoDir, 'versao.json'), JSON.stringify(versao));
  return { catalogo, versao };
}
