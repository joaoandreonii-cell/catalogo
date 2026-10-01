import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { escreverConteudo } from './escrever';
import type { Conteudo } from './esquemas';

export function criarDiretorioTemporario(prefixo = 'catalogo-'): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefixo));
}

/** Grava o conteúdo e cria arquivos vazios para cada foto referenciada. */
export function escreverConteudoComFotos(dir: string, conteudo: Conteudo): void {
  escreverConteudo(dir, conteudo);
  fs.mkdirSync(path.join(dir, 'fotos'), { recursive: true });
  for (const produto of conteudo.produtos) {
    for (const foto of produto.fotos) fs.writeFileSync(path.join(dir, 'fotos', foto.arquivo), '');
  }
}
