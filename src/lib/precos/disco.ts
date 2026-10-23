import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from '../conteudo/esquemas';
import type { Problema } from '../conteudo/validar';
import { esquemaPrecos, PRECOS_VAZIOS, type Precos } from './esquema';
import { validarPrecos } from './validar';

/**
 * Lê `precos.json` da pasta do conteúdo para a validação do build. Sem o arquivo, não há preço nenhum (e nenhum problema).
 * Só `scripts/validar-conteudo.ts` chama isto: o resto do build (páginas, índices, PDFs) nunca lê os preços.
 */
export function lerPrecosDaPasta(dir: string, conteudo: Conteudo): { precos: Precos; problemas: Problema[] } {
  const arquivo = path.join(dir, 'precos.json');
  if (!fs.existsSync(arquivo)) return { precos: PRECOS_VAZIOS, problemas: [] };
  let dado: unknown;
  try {
    dado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch (e) {
    return { precos: PRECOS_VAZIOS, problemas: [{ nivel: 'erro', caminho: 'precos.json', mensagem: `JSON malformado: ${(e as Error).message}` }] };
  }
  const lido = esquemaPrecos.safeParse(dado);
  if (!lido.success) {
    const problemas = lido.error.issues.map((issue): Problema => {
      const campo = issue.path.join('.');
      return { nivel: 'erro', caminho: campo ? `precos.json → ${campo}` : 'precos.json', mensagem: issue.message };
    });
    return { precos: PRECOS_VAZIOS, problemas };
  }
  return { precos: lido.data, problemas: validarPrecos(lido.data, conteudo) };
}
