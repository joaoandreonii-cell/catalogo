import { describe, expect, it } from 'vitest';
import { conferirSenha } from '../../src/lib/api/senha';
import { iteracoesPedidas, linhaDoHash, senhaDaEntrada } from './linha-do-hash';

const SENHA = 'uma-senha-longa-12';
const hashDa = (saida: string) => saida.trim().replace('ADMIN_SENHA_HASH=', '');

describe('linhaDoHash (o que npm run gerar-hash-senha imprime)', () => {
  it('imprime ADMIN_SENHA_HASH=pbkdf2$10000$… que confere com a senha, e o lembrete de cadastrar como segredo', async () => {
    const { codigo, saida, erros } = await linhaDoHash(SENHA, []);
    expect(codigo).toBe(0);
    expect(saida).toMatch(/^ADMIN_SENHA_HASH=pbkdf2\$10000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+\n$/);
    expect(await conferirSenha(SENHA, hashDa(saida))).toBe(true);
    expect(await conferirSenha('uma-senha-longa-13', hashDa(saida))).toBe(false);
    expect(erros).toContain('Secret');
  });

  it('nunca repete a senha na saída', async () => {
    const { saida, erros } = await linhaDoHash(SENHA, []);
    expect(saida + erros).not.toContain(SENHA);
  });

  it('recusa senha com menos de 12 caracteres, sem imprimir hash', async () => {
    expect(await linhaDoHash('curta', [])).toEqual({ codigo: 1, saida: '', erros: 'A senha precisa ter pelo menos 12 caracteres.\n' });
  });

  it('aceita --iteracoes e recusa valor fora do que os Workers aceitam', async () => {
    expect((await linhaDoHash(SENHA, ['--iteracoes', '20000'])).saida).toContain('pbkdf2$20000$');
    expect(await linhaDoHash(SENHA, ['--iteracoes', '500000'])).toEqual({ codigo: 1, saida: '', erros: 'Iterações fora de 1000 a 100000: 500000\n' });
  });
});

describe('senhaDaEntrada', () => {
  it.each(['uma-senha-longa-12\n', 'uma-senha-longa-12\r\n', 'uma-senha-longa-12'])('o fim de linha não faz parte da senha: %j', (entrada) => {
    expect(senhaDaEntrada(entrada)).toBe(SENHA);
  });

  it('só um fim de linha sai: espaços e o resto da senha ficam', () => {
    expect(senhaDaEntrada(' senha com espaço \n\n')).toBe(' senha com espaço \n');
  });
});

describe('iteracoesPedidas', () => {
  it('lê --iteracoes e, sem ele, usa as 10.000 de padrão', () => {
    expect(iteracoesPedidas(['--iteracoes', '20000'])).toBe(20000);
    expect(iteracoesPedidas([])).toBe(10000);
  });
});
