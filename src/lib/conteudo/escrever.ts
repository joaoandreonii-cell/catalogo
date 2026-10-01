import fs from 'node:fs';
import path from 'node:path';
import type { Conteudo } from './esquemas';

export function serializarJson(valor: unknown): string {
  return `${JSON.stringify(valor, null, 2)}\n`;
}

/** Grava os JSON de `content/` (não mexe nas fotos). */
export function escreverConteudo(dir: string, conteudo: Conteudo): void {
  fs.mkdirSync(path.join(dir, 'produtos'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'config.json'), serializarJson(conteudo.config));
  fs.writeFileSync(path.join(dir, 'linhas.json'), serializarJson(conteudo.linhas));
  fs.writeFileSync(path.join(dir, 'categorias.json'), serializarJson(conteudo.categorias));
  fs.writeFileSync(path.join(dir, 'cores.json'), serializarJson(conteudo.cores));
  for (const produto of conteudo.produtos) {
    fs.writeFileSync(path.join(dir, 'produtos', `${produto.id}.json`), serializarJson(produto));
  }
}
