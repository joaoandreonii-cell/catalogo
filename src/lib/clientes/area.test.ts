import { describe, expect, it } from 'vitest';
import { caminhoDeVolta, chaveDoTurnstile } from './area';

describe('a área do cliente no site', () => {
  it('só fica ligada com a chave pública do Turnstile no build', () => {
    expect(chaveDoTurnstile({})).toBeNull();
    expect(chaveDoTurnstile({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: '  ' })).toBeNull();
    expect(chaveDoTurnstile({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: ' 0x4AAAA ' })).toBe('0x4AAAA');
  });

  it('depois de entrar, volta só para uma página do próprio site; o resto vai para Minha conta', () => {
    expect(caminhoDeVolta('/p/coleira?ref=12')).toBe('/p/coleira?ref=12');
    expect(caminhoDeVolta('/pedido')).toBe('/pedido');
    for (const voltar of [null, undefined, '', 'https://outro.site', '//outro.site', '/\\outro', '/admin', '/admin/clientes', '/entrar', '/cadastro?x=1', '/conta\n'])
      expect([voltar, caminhoDeVolta(voltar)]).toEqual([voltar, '/conta']);
  });
});
