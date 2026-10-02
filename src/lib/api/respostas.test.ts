import { afterEach, describe, expect, it, vi } from 'vitest';
import { comTratamento, ErroApi, respostaDeErro, respostaJson, respostaVazia } from './respostas';

afterEach(() => vi.restoreAllMocks());

describe('respostas da API', () => {
  it('respostaJson devolve JSON UTF-8 que nunca vai para o cache', async () => {
    const r = respostaJson({ sha: 'abc' });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await r.json()).toEqual({ sha: 'abc' });
  });

  it('respostaVazia é um 204 sem corpo, também sem cache', async () => {
    const r = respostaVazia(204, { 'set-cookie': 'a=b' });
    expect(r.status).toBe(204);
    expect(r.headers.get('set-cookie')).toBe('a=b');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await r.text()).toBe('');
  });

  it('um ErroApi vira { erro, mensagem } com o status e os cabeçalhos dele', async () => {
    const r = respostaDeErro(new ErroApi(429, 'limite-de-tentativas', 'Tente depois.', {}, { 'retry-after': '60' }));
    expect(r.status).toBe(429);
    expect(r.headers.get('retry-after')).toBe('60');
    expect(await r.json()).toEqual({ erro: 'limite-de-tentativas', mensagem: 'Tente depois.' });
  });

  it('o 409 leva a lista de conflitos', async () => {
    const r = respostaDeErro(new ErroApi(409, 'conflito', 'Mudou.', { conflitos: ['content/config.json'] }));
    expect(await r.json()).toEqual({ erro: 'conflito', mensagem: 'Mudou.', conflitos: ['content/config.json'] });
  });

  it('comTratamento devolve a resposta do tratador', async () => {
    expect((await comTratamento(async () => respostaJson({ ok: true }))).status).toBe(200);
  });

  it('comTratamento transforma ErroApi em resposta', async () => {
    const r = await comTratamento(async () => {
      throw new ErroApi(401, 'nao-autenticado', 'Entre.');
    });
    expect(r.status).toBe(401);
  });

  it('comTratamento esconde falhas inesperadas: 500 genérico, e o log só traz o tipo do erro', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await comTratamento(async () => {
      throw new Error('token ghp_segredo vazou');
    });
    expect(r.status).toBe(500);
    const corpo = await r.json();
    expect(corpo.erro).toBe('interno');
    expect(JSON.stringify(corpo)).not.toContain('ghp_segredo');
    expect(JSON.stringify(log.mock.calls)).not.toContain('ghp_segredo');
  });
});
