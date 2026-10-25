import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import { criarAmbienteComGithub, criarAmbienteDeTeste } from './teste-api';
import { conferirTurnstile, URL_DO_TURNSTILE } from './turnstile';

describe('conferirTurnstile', () => {
  afterEach(() => vi.restoreAllMocks());

  it('pergunta à Cloudflare com o segredo, o token e o IP, e aceita só o "success: true"', async () => {
    const corpos: string[] = [];
    const amb = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 'segredo' }, async (url, init) => {
      expect(url).toBe(URL_DO_TURNSTILE);
      corpos.push(String(init?.body));
      return Response.json({ success: corpos.length === 1 });
    });
    expect(await conferirTurnstile(amb.deps, 'token-1', '1.2.3.4')).toBe(true);
    expect(await conferirTurnstile(amb.deps, 'token-2', '1.2.3.4')).toBe(false);
    expect(Object.fromEntries(new URLSearchParams(corpos[0]))).toEqual({ secret: 'segredo', response: 'token-1', remoteip: '1.2.3.4' });
  });

  it('sem segredo, sem token ou com token estranho, diz "não" sem ir à rede', async () => {
    const rede = vi.fn();
    const comSegredo = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 'segredo' }, rede);
    for (const token of [undefined, '', 42, 'x'.repeat(2049)]) expect(await conferirTurnstile(comSegredo.deps, token, '1.2.3.4')).toBe(false);
    const semSegredo = await criarAmbienteDeTeste({}, rede);
    expect(await conferirTurnstile(semSegredo.deps, 'token', '1.2.3.4')).toBe(false);
    expect(rede).not.toHaveBeenCalled();
  });

  it('com a Cloudflare fora do ar, diz "não" e o registro de erro leva só o motivo', async () => {
    const erros = vi.spyOn(console, 'error').mockImplementation(() => {});
    const caiu = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 's' }, () => Promise.reject(new TypeError('fetch failed')));
    expect(await conferirTurnstile(caiu.deps, 'token', '1.2.3.4')).toBe(false);
    const recusou = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 's' }, async () => new Response('erro', { status: 500 }));
    expect(await conferirTurnstile(recusou.deps, 'token', '1.2.3.4')).toBe(false);
    expect(erros.mock.calls.map((c) => String(c[0]))).toEqual(['Turnstile: TypeError.', 'Turnstile: a Cloudflare respondeu 500.']);
  });

  it('o Turnstile de mentira dos testes aceita só o token da página de teste', async () => {
    const { deps, turnstile } = await criarAmbienteComGithub();
    expect(await conferirTurnstile(deps, TOKEN_DO_TURNSTILE_DE_TESTE, '1.2.3.4')).toBe(true);
    expect(await conferirTurnstile(deps, 'outro', '1.2.3.4')).toBe(false);
    expect(turnstile.verificacoes()).toBe(2);
  });
});
