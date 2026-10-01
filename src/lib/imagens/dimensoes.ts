import fs from 'node:fs';
import path from 'node:path';
import type { Dimensoes } from './variantes';

const PADRAO = { largura: 1000, altura: 1000 };

export function lerDimensoes(arquivo = path.join(process.cwd(), 'public', 'img', 'dimensoes.json')): Dimensoes {
  if (!fs.existsSync(arquivo)) return {};
  return JSON.parse(fs.readFileSync(arquivo, 'utf8')) as Dimensoes;
}

export function dimensoesDe(arquivo: string, dims: Dimensoes = lerDimensoes()): { largura: number; altura: number } {
  return dims[arquivo] ?? PADRAO;
}
