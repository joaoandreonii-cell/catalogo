import { describe, expect, it } from 'vitest';
import { cookieDeSaida, cookieDeSessao, DURACAO_SESSAO_S, NOME_COOKIE, sessaoValida } from './sessao';

const SEGREDO = 'segredo-de-sessao-so-para-testes-0123456789';
const AGORA = Date.UTC(2026, 9, 2, 15, 0, 0);

const soOCookie = (setCookie: string) => setCookie.split(';')[0];

describe('cookie de sessão', () => {
  it('é HttpOnly, Secure, SameSite=Strict, Path=/ e dura 7 dias (spec §13)', async () => {
    const cookie = await cookieDeSessao(SEGREDO, AGORA);
    expect(cookie).toMatch(/^ra_sessao=\d+\.[A-Za-z0-9_-]+; /);
    for (const atributo of ['Max-Age=604800', 'Path=/', 'HttpOnly', 'Secure', 'SameSite=Strict']) expect(cookie).toContain(atributo);
    expect(DURACAO_SESSAO_S).toBe(604_800);
  });

  it('o valor é <expiraEm>.<HMAC> e expira 7 dias depois de agora', async () => {
    const valor = soOCookie(await cookieDeSessao(SEGREDO, AGORA)).slice(`${NOME_COOKIE}=`.length);
    const [expiraEm] = valor.split('.');
    expect(Number(expiraEm)).toBe(Math.floor(AGORA / 1000) + DURACAO_SESSAO_S);
  });

  it('o cookie de saída zera a validade', () => {
    const saida = cookieDeSaida();
    expect(saida).toMatch(/^ra_sessao=; /);
    expect(saida).toContain('Max-Age=0');
    expect(saida).toContain('HttpOnly');
  });
});

describe('sessaoValida', () => {
  it('vale logo depois de aberta e quase no fim dos 7 dias', async () => {
    const cookie = soOCookie(await cookieDeSessao(SEGREDO, AGORA));
    expect(await sessaoValida(cookie, SEGREDO, AGORA)).toBe(true);
    expect(await sessaoValida(cookie, SEGREDO, AGORA + (DURACAO_SESSAO_S - 5) * 1000)).toBe(true);
  });

  it('vence ao completar os 7 dias', async () => {
    const cookie = soOCookie(await cookieDeSessao(SEGREDO, AGORA));
    expect(await sessaoValida(cookie, SEGREDO, AGORA + DURACAO_SESSAO_S * 1000)).toBe(false);
    expect(await sessaoValida(cookie, SEGREDO, AGORA + (DURACAO_SESSAO_S + 1) * 1000)).toBe(false);
  });

  it('acha o cookie no meio de outros', async () => {
    const cookie = soOCookie(await cookieDeSessao(SEGREDO, AGORA));
    expect(await sessaoValida(`a=1; ${cookie}; b=2`, SEGREDO, AGORA)).toBe(true);
  });

  it('recusa sem cabeçalho, vazio ou com outro cookie', async () => {
    expect(await sessaoValida(null, SEGREDO, AGORA)).toBe(false);
    expect(await sessaoValida('', SEGREDO, AGORA)).toBe(false);
    expect(await sessaoValida('outro=1.2', SEGREDO, AGORA)).toBe(false);
  });

  it('recusa assinatura de outro segredo', async () => {
    const cookie = soOCookie(await cookieDeSessao('outro-segredo-de-teste-9876543210', AGORA));
    expect(await sessaoValida(cookie, SEGREDO, AGORA)).toBe(false);
  });

  it('recusa quem altera a data de expiração mantendo a assinatura', async () => {
    const cookie = soOCookie(await cookieDeSessao(SEGREDO, AGORA));
    const [, assinatura] = cookie.slice(`${NOME_COOKIE}=`.length).split('.');
    const maisLonge = Math.floor(AGORA / 1000) + DURACAO_SESSAO_S - 60;
    expect(await sessaoValida(`${NOME_COOKIE}=${maisLonge}.${assinatura}`, SEGREDO, AGORA)).toBe(false);
  });

  it('recusa expiração além dos 7 dias, mesmo assinada com o segredo certo', async () => {
    const cookie = soOCookie(await cookieDeSessao(SEGREDO, AGORA + 30 * 24 * 3600 * 1000));
    expect(await sessaoValida(cookie, SEGREDO, AGORA)).toBe(false);
  });

  it.each([
    ['sem assinatura', 'ra_sessao=1999999999'],
    ['assinatura vazia', 'ra_sessao=1999999999.'],
    ['expiração não numérica', 'ra_sessao=abc.def'],
    ['expiração negativa', 'ra_sessao=-5.def'],
    ['partes demais', 'ra_sessao=1.2.3'],
    ['Base64 inválido', 'ra_sessao=1999999999.@@@'],
    ['expiração enorme', 'ra_sessao=99999999999999999999.def'],
  ])('recusa cookie malformado: %s', async (_motivo, cookie) => {
    expect(await sessaoValida(cookie, SEGREDO, AGORA)).toBe(false);
  });
});
