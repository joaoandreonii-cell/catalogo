import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conferirSenha } from '../src/lib/api/senha';

const tsx = path.resolve('node_modules/tsx/dist/cli.mjs');

function rodar(entrada: string, ...argumentos: string[]) {
  const r = spawnSync(process.execPath, [tsx, 'scripts/gerar-hash-senha.ts', ...argumentos], { input: entrada, encoding: 'utf8', timeout: 60_000 });
  return { codigo: r.status, saida: r.stdout, erros: r.stderr };
}

describe('npm run gerar-hash-senha', () => {
  it('lê a senha da entrada padrão e imprime ADMIN_SENHA_HASH=pbkdf2$10000$… que confere com ela', async () => {
    const { codigo, saida, erros } = rodar('uma-senha-longa-12\n');
    expect(codigo).toBe(0);
    const linha = saida.trim();
    expect(linha).toMatch(/^ADMIN_SENHA_HASH=pbkdf2\$10000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await conferirSenha('uma-senha-longa-12', linha.replace('ADMIN_SENHA_HASH=', ''))).toBe(true);
    expect(await conferirSenha('uma-senha-longa-13', linha.replace('ADMIN_SENHA_HASH=', ''))).toBe(false);
    expect(erros).toContain('Secret');
  });

  it('nunca repete a senha na saída', () => {
    const { saida, erros } = rodar('uma-senha-longa-12\r\n');
    expect(saida + erros).not.toContain('uma-senha-longa-12');
  });

  it('o fim de linha da entrada não faz parte da senha', async () => {
    for (const entrada of ['uma-senha-longa-12\n', 'uma-senha-longa-12\r\n', 'uma-senha-longa-12']) {
      const hash = rodar(entrada).saida.trim().replace('ADMIN_SENHA_HASH=', '');
      expect(await conferirSenha('uma-senha-longa-12', hash), JSON.stringify(entrada)).toBe(true);
    }
  });

  it('recusa senha com menos de 12 caracteres, sem imprimir hash', () => {
    const { codigo, saida, erros } = rodar('curta\n');
    expect(codigo).toBe(1);
    expect(saida).toBe('');
    expect(erros).toContain('pelo menos 12 caracteres');
  });

  it('aceita --iteracoes e recusa valor fora do que os Workers aceitam', () => {
    expect(rodar('uma-senha-longa-12\n', '--iteracoes', '20000').saida).toContain('pbkdf2$20000$');
    const ruim = rodar('uma-senha-longa-12\n', '--iteracoes', '500000');
    expect(ruim.codigo).toBe(1);
    expect(ruim.saida).toBe('');
    expect(ruim.erros).toContain('Iterações fora de 1000 a 100000');
  });
});
