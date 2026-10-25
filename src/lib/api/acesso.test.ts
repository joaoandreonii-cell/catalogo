import { describe, expect, it, vi } from 'vitest';
import { formatarCodigo, hashDoToken, hmacDoCodigo, lerCodigoDigitado, novoTokenDeSessao, sortearCodigo } from './acesso';

describe('o código de 6 números', () => {
  it('sai sempre com 6 números, com os zeros da frente', () => {
    for (let i = 0; i < 200; i++) expect(sortearCodigo()).toMatch(/^\d{6}$/);
    const sorteio = vi.spyOn(crypto, 'getRandomValues').mockImplementation((alvo) => {
      (alvo as Uint32Array)[0] = 42;
      return alvo;
    });
    expect(sortearCodigo()).toBe('000042');
    sorteio.mockRestore();
  });

  it('descarta o sorteio que daria viés (acima do último milhão inteiro de 32 bits) e sorteia de novo', () => {
    const valores = [2 ** 32 - 1, 7];
    const sorteio = vi.spyOn(crypto, 'getRandomValues').mockImplementation((alvo) => {
      (alvo as Uint32Array)[0] = valores.shift()!;
      return alvo;
    });
    expect(sortearCodigo()).toBe('000007');
    expect(sorteio).toHaveBeenCalledTimes(2);
    sorteio.mockRestore();
  });

  it('aparece como "482 913" e é lido do jeito que a pessoa digita ou cola', () => {
    expect(formatarCodigo('482913')).toBe('482 913');
    for (const digitado of ['482913', '482 913', ' 482-913 ', '482.913']) expect(lerCodigoDigitado(digitado)).toBe('482913');
    for (const errado of ['48291', '4829134', 'abcdef', '', 482913, null, '4'.repeat(30)]) expect(lerCodigoDigitado(errado)).toBeNull();
  });

  it('o HMAC depende do segredo, da finalidade, do e-mail e do número', async () => {
    const base = await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123456');
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123456')).toBe(base);
    for (const outro of [
      await hmacDoCodigo('outro', 'entrar', 'a@b.com', '123456'),
      await hmacDoCodigo('segredo', 'cadastro', 'a@b.com', '123456'),
      await hmacDoCodigo('segredo', 'entrar', 'c@d.com', '123456'),
      await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123457'),
    ])
      expect(outro).not.toBe(base);
  });
});

describe('o token da sessão', () => {
  it('tem 32 bytes aleatórios em Base64 de URL, e o banco guarda só o hash', async () => {
    const token = novoTokenDeSessao();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(novoTokenDeSessao()).not.toBe(token);
    const hash = await hashDoToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(await hashDoToken(token)).toBe(hash);
  });
});
