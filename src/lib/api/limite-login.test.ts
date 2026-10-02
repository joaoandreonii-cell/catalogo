import { describe, expect, it } from 'vitest';
import { consultarLimite, JANELA_S, limparFalhas, MAXIMO_DE_FALHAS, registrarFalha } from './limite-login';
import { criarKvFalso } from './teste-kv';

const AGORA = Date.UTC(2026, 9, 2, 15, 0, 0);
const IP = '203.0.113.7';

describe('limite de tentativas de login', () => {
  it('são 5 falhas em 15 minutos', () => {
    expect(MAXIMO_DE_FALHAS).toBe(5);
    expect(JANELA_S).toBe(900);
  });

  it('não bloqueia até a quinta falha, e bloqueia depois dela', async () => {
    const kv = criarKvFalso(() => AGORA);
    for (let i = 1; i <= 4; i += 1) {
      await registrarFalha(kv, IP, AGORA);
      expect((await consultarLimite(kv, IP, AGORA)).bloqueado, `após ${i} falhas`).toBe(false);
    }
    await registrarFalha(kv, IP, AGORA);
    expect(await consultarLimite(kv, IP, AGORA)).toEqual({ bloqueado: true, restanteS: 900 });
  });

  it('a janela conta desde a primeira falha e não se estende com as seguintes', async () => {
    let agora = AGORA;
    const kv = criarKvFalso(() => agora);
    await registrarFalha(kv, IP, agora);
    agora += 300_000;
    for (let i = 0; i < 4; i += 1) await registrarFalha(kv, IP, agora);
    expect(await consultarLimite(kv, IP, agora)).toEqual({ bloqueado: true, restanteS: 600 });
    agora = AGORA + 899_000;
    expect((await consultarLimite(kv, IP, agora)).restanteS).toBe(1);
    agora = AGORA + 900_000;
    expect((await consultarLimite(kv, IP, agora)).bloqueado).toBe(false);
  });

  it('uma falha perto do fim da janela não quebra a regra de 60 segundos do KV', async () => {
    let agora = AGORA;
    const kv = criarKvFalso(() => agora);
    await registrarFalha(kv, IP, agora);
    agora = AGORA + 880_000; // faltam 20 s
    await expect(registrarFalha(kv, IP, agora)).resolves.toBeUndefined();
  });

  it('cada IP tem a sua contagem', async () => {
    const kv = criarKvFalso(() => AGORA);
    for (let i = 0; i < 5; i += 1) await registrarFalha(kv, IP, AGORA);
    expect((await consultarLimite(kv, IP, AGORA)).bloqueado).toBe(true);
    expect((await consultarLimite(kv, '198.51.100.9', AGORA)).bloqueado).toBe(false);
  });

  it('login certo zera as falhas, mas não grava nada se não havia falhas', async () => {
    const kv = criarKvFalso(() => AGORA);
    await limparFalhas(kv, IP, AGORA);
    expect(kv.gravacoes()).toBe(0);
    await registrarFalha(kv, IP, AGORA);
    await limparFalhas(kv, IP, AGORA);
    expect(kv.chaves()).toEqual([]);
  });

  it('um valor estranho no KV não trava o login', async () => {
    const kv = criarKvFalso(() => AGORA);
    await kv.put('login:203.0.113.7', 'isto não é JSON', { expiration: AGORA / 1000 + 600 });
    expect(await consultarLimite(kv, IP, AGORA)).toEqual({ bloqueado: false, restanteS: 0 });
  });
});
