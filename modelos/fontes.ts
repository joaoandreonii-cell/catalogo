import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Modelo3D } from '../src/lib/modelos/modelos';
import { cintoDeCarpinteiro } from './cinto-carpinteiro';
import { coleiraDeCouroAtanado, coleiraDeCouroAtanadoComDestorcedor, coleiraDeCouroCromo, coleiraDeCouroCromoComDestorcedor, coleiraDeCouroDupla, coleiraDePolipropileno } from './coleira';

/** O que cada modelo declara. `npm run modelos` monta o arquivo e grava a ficha em `src/lib/modelos/prontos.json`. */
export type FonteDoModelo = Omit<Modelo3D, 'glb' | 'luz' | 'miniatura'> & { /** Nome dos arquivos prontos. */ nome: string; gerar: () => Promise<Buffer> };

export const FONTES: FonteDoModelo[] = [cintoDeCarpinteiro, coleiraDeCouroCromo, coleiraDeCouroAtanado, coleiraDeCouroCromoComDestorcedor, coleiraDeCouroAtanadoComDestorcedor, coleiraDeCouroDupla, coleiraDePolipropileno];

export const PASTA_DOS_PRONTOS = path.resolve('public/modelos');

/** Nome com hash do conteúdo, como o das fotos: conteúdo novo, nome novo, e o navegador pode guardar por um ano. */
export const nomeComHash = (nome: string, conteudo: Buffer, extensao: string) => `${nome}-${createHash('sha256').update(conteudo).digest('hex').slice(0, 8)}.${extensao}`;

/**
 * Impressão digital de tudo o que decide os modelos (os .ts desta pasta, menos os testes). `npm run modelos` a grava junto com os
 * arquivos prontos, e um teste a confere: quem muda uma medida e esquece de gerar de novo descobre ali.
 */
export function impressaoDasFontes(pasta = path.resolve('modelos')): string {
  const arquivos = fs.readdirSync(pasta, { recursive: true, encoding: 'utf8' }).map((a) => a.replaceAll('\\', '/'));
  const hash = createHash('sha256');
  for (const a of arquivos.filter((a) => a.endsWith('.ts') && !a.endsWith('.test.ts')).sort()) hash.update(`${a}\n${fs.readFileSync(path.join(pasta, a), 'utf8').replaceAll('\r\n', '\n')}`);
  return hash.digest('hex').slice(0, 16);
}
