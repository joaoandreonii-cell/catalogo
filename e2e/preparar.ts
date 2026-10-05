import path from 'node:path';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from '../scripts/teste/build-de-teste';

/** Antes de qualquer teste: o `out/` tem de ter saído da cópia fixa do conteúdo inicial (`npm run build:teste`). */
export default function preparar(): void {
  const problema = problemaDoBuildDeTeste(path.resolve('out'), path.resolve(PASTA_DA_COPIA_FIXA));
  if (problema) throw new Error(problema);
}
