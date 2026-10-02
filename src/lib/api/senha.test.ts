import { describe, expect, it } from 'vitest';
import {
  conferirSenha,
  erroDaSenhaNova,
  gerarHashSenha,
  hashValido,
  iguaisEmTempoConstante,
  ITERACOES_MAXIMAS,
  ITERACOES_MINIMAS,
  ITERACOES_PADRAO,
} from './senha';

describe('hash de senha PBKDF2', () => {
  it('gera pbkdf2$<iteracoes>$<sal>$<hash> com 10.000 iterações por padrão', async () => {
    const hash = await gerarHashSenha('uma-senha-longa-12');
    const [rotulo, iteracoes, sal, derivado] = hash.split('$');
    expect(rotulo).toBe('pbkdf2');
    expect(Number(iteracoes)).toBe(ITERACOES_PADRAO);
    expect(ITERACOES_PADRAO).toBe(10_000);
    expect(atob(sal)).toHaveLength(16);
    expect(atob(derivado)).toHaveLength(32);
    expect(hashValido(hash)).toBe(true);
  });

  it('confere a senha certa e recusa a errada', async () => {
    const hash = await gerarHashSenha('uma-senha-longa-12', ITERACOES_MINIMAS);
    expect(await conferirSenha('uma-senha-longa-12', hash)).toBe(true);
    expect(await conferirSenha('uma-senha-longa-13', hash)).toBe(false);
    expect(await conferirSenha('', hash)).toBe(false);
    expect(await conferirSenha('UMA-SENHA-LONGA-12', hash)).toBe(false);
  });

  it('usa um sal novo a cada hash', async () => {
    const [a, b] = await Promise.all([gerarHashSenha('mesma-senha-12', ITERACOES_MINIMAS), gerarHashSenha('mesma-senha-12', ITERACOES_MINIMAS)]);
    expect(a).not.toBe(b);
  });

  it('respeita as iterações gravadas no próprio hash', async () => {
    const hash = await gerarHashSenha('uma-senha-longa-12', 5_000);
    expect(hash.split('$')[1]).toBe('5000');
    expect(await conferirSenha('uma-senha-longa-12', hash)).toBe(true);
  });

  it('trata "é" composto e "e" + acento como a mesma senha (NFC)', async () => {
    const hash = await gerarHashSenha('café-com-leite-12', ITERACOES_MINIMAS);
    expect(await conferirSenha('café-com-leite-12', hash)).toBe(true);
  });

  it('aceita senha com emoji e espaços', async () => {
    const hash = await gerarHashSenha('minha senha 🔒 é forte', ITERACOES_MINIMAS);
    expect(await conferirSenha('minha senha 🔒 é forte', hash)).toBe(true);
  });

  it('recusa gerar hash com iterações fora do intervalo que os Workers aceitam', async () => {
    await expect(gerarHashSenha('uma-senha-longa-12', ITERACOES_MINIMAS - 1)).rejects.toThrow(RangeError);
    await expect(gerarHashSenha('uma-senha-longa-12', ITERACOES_MAXIMAS + 1)).rejects.toThrow(RangeError);
    await expect(gerarHashSenha('uma-senha-longa-12', 1500.5)).rejects.toThrow(RangeError);
  });

  it('um hash que não entendemos nunca confere (e não lança)', async () => {
    const bom = await gerarHashSenha('uma-senha-longa-12', ITERACOES_MINIMAS);
    const [, , sal, derivado] = bom.split('$');
    for (const ruim of [
      undefined,
      '',
      'uma-senha-longa-12',
      'pbkdf2$1000$abc',
      `bcrypt$1000$${sal}$${derivado}`,
      `pbkdf2$abc$${sal}$${derivado}`,
      `pbkdf2$999$${sal}$${derivado}`,
      `pbkdf2$100001$${sal}$${derivado}`,
      `pbkdf2$1000$!!!$${derivado}`,
      `pbkdf2$1000$${sal}$AAAA`,
      `${bom}$extra`,
    ]) {
      expect(hashValido(ruim), String(ruim)).toBe(false);
      expect(await conferirSenha('uma-senha-longa-12', ruim)).toBe(false);
    }
  });

  it('mede quanto leva um hash de 10.000 iterações (informativo; a calibração de verdade é na Cloudflare)', async () => {
    const hash = await gerarHashSenha('uma-senha-longa-12', ITERACOES_PADRAO);
    const inicio = performance.now();
    await conferirSenha('uma-senha-longa-12', hash);
    const ms = performance.now() - inicio;
    console.log(`PBKDF2 com ${ITERACOES_PADRAO} iterações em Node: ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(2000);
  });
});

describe('iguaisEmTempoConstante', () => {
  it('compara byte a byte e recusa tamanhos diferentes', () => {
    expect(iguaisEmTempoConstante(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
    expect(iguaisEmTempoConstante(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    expect(iguaisEmTempoConstante(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2]))).toBe(false);
    expect(iguaisEmTempoConstante(new Uint8Array(), new Uint8Array())).toBe(true);
  });
});

describe('erroDaSenhaNova', () => {
  it('exige pelo menos 12 caracteres (spec §13)', () => {
    expect(erroDaSenhaNova('onze-chars')).toBe('A senha precisa ter pelo menos 12 caracteres.');
    expect(erroDaSenhaNova('doze-chars-12')).toBeNull();
    expect(erroDaSenhaNova('')).not.toBeNull();
  });
});
