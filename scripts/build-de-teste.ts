import { spawnSync } from 'node:child_process';
import { PASTA_DA_COPIA_FIXA } from './teste/build-de-teste';

/**
 * `npm run build:teste`: o build de sempre, mas com a cópia fixa do conteúdo inicial no lugar do `content/`. É sobre ele que
 * os testes ponta a ponta rodam: o `content/` de verdade muda pelo painel e não serve de gabarito.
 */
const resultado = spawnSync('npm run build', { stdio: 'inherit', shell: true, env: { ...process.env, PASTA_DO_CONTEUDO: PASTA_DA_COPIA_FIXA } });
process.exit(resultado.status ?? 1);
