import { describe, expect, it } from 'vitest';
import { URL_LOCAL, urlAbsoluta, urlDoSite } from './url';

describe('urlDoSite', () => {
  it('usa SITE_URL, sem espaços e sem barra no fim', () => {
    expect(urlDoSite({ SITE_URL: 'https://catalogo-3yn.pages.dev/' })).toBe('https://catalogo-3yn.pages.dev');
    expect(urlDoSite({ SITE_URL: ' https://catalogo.pacce.com.br ' })).toBe('https://catalogo.pacce.com.br');
  });

  it('é obrigatória no build da Cloudflare', () => {
    expect(() => urlDoSite({ CF_PAGES: '1' })).toThrow(/SITE_URL/);
  });

  it('fora da Cloudflare, cai no servidor estático local', () => {
    expect(urlDoSite({})).toBe(URL_LOCAL);
    expect(URL_LOCAL).toBe('http://localhost:4173');
  });

  it('recusa endereço sem protocolo', () => {
    expect(() => urlDoSite({ SITE_URL: 'catalogo-3yn.pages.dev' })).toThrow(/SITE_URL inválida/);
    expect(() => urlDoSite({ SITE_URL: 'localhost:4173' })).toThrow(/SITE_URL inválida/);
  });
});

describe('urlAbsoluta', () => {
  it('junta o caminho ao endereço do site', () => {
    const env = { SITE_URL: 'https://catalogo-3yn.pages.dev' };
    expect(urlAbsoluta('/', env)).toBe('https://catalogo-3yn.pages.dev/');
    expect(urlAbsoluta('/p/coleira', env)).toBe('https://catalogo-3yn.pages.dev/p/coleira');
  });
});
