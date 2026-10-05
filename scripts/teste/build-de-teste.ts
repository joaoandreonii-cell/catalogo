import fs from 'node:fs';
import path from 'node:path';
import { obterConteudo } from '../../src/lib/conteudo/carregar';
import { gerarCatalogo, type CatalogoIndice } from '../../src/lib/conteudo/indice';

/** A cópia fixa do conteúdo inicial: o gabarito dos testes ponta a ponta do site (o `content/` de verdade muda pelo painel). */
export const PASTA_DA_COPIA_FIXA = 'scripts/fixtures/conteudo-inicial';

/**
 * `null` se o `out/` saiu da cópia fixa; senão, o que fazer. Compara os produtos do `catalogo.json` do build com os que a
 * cópia fixa geraria (nome, linha, referências, fotos, grade), sem a data do build nem os PDFs.
 */
export function problemaDoBuildDeTeste(outDir: string, copiaFixa: string): string | null {
  const arquivo = path.join(outDir, 'catalogo.json');
  if (!fs.existsSync(arquivo)) return 'Não há catalogo.json no out/. Rode "npm run build:teste" antes dos testes ponta a ponta.';
  const doBuild = (JSON.parse(fs.readFileSync(arquivo, 'utf8')) as CatalogoIndice).produtos;
  const daCopia = gerarCatalogo(obterConteudo(copiaFixa), '').produtos;
  if (JSON.stringify(doBuild) === JSON.stringify(daCopia)) return null;
  return 'O out/ não saiu da cópia fixa do conteúdo inicial, e os testes ponta a ponta dependem dela. Rode "npm run build:teste" e depois os testes.';
}
