import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conferirSenha } from '../src/lib/api/senha';

const tsx = path.resolve('node_modules/tsx/dist/cli.mjs');

/**
 * Cada rodada abre um Node com o tsx (que ainda abre o esbuild): uns 0,3 s com a máquina parada, vários segundos com a
 * suíte inteira rodando junto. Por isso só estes dois casos abrem o processo de verdade; o resto é testado dentro do
 * processo, em `senha/linha-do-hash.test.ts`.
 */
function rodar(entrada: string) {
  const r = spawnSync(process.execPath, [tsx, 'scripts/gerar-hash-senha.ts'], { input: entrada, encoding: 'utf8', timeout: 60_000 });
  return { codigo: r.status, saida: r.stdout, erros: r.stderr };
}

describe('npm run gerar-hash-senha (o processo de verdade)', () => {
  it('lê a senha da entrada padrão, sem o fim de linha, e imprime ADMIN_SENHA_HASH=… que confere com ela', async () => {
    const { codigo, saida, erros } = rodar('uma-senha-longa-12\r\n');
    expect(codigo).toBe(0);
    expect(saida).toMatch(/^ADMIN_SENHA_HASH=pbkdf2\$10000\$/);
    expect(await conferirSenha('uma-senha-longa-12', saida.trim().replace('ADMIN_SENHA_HASH=', ''))).toBe(true);
    expect(saida + erros).not.toContain('uma-senha-longa-12');
  });

  it('com senha curta, sai com código 1 e não imprime hash', () => {
    const { codigo, saida, erros } = rodar('curta\n');
    expect(codigo).toBe(1);
    expect(saida).toBe('');
    expect(erros).toContain('pelo menos 12 caracteres');
  });
});
