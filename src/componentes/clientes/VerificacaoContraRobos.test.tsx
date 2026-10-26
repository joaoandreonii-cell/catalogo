// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_TURNSTILE_DE_TESTE, TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

afterEach(() => {
  document.head.querySelectorAll('script').forEach((s) => s.remove());
  delete window.turnstile;
});

describe('VerificacaoContraRobos', () => {
  it('com a chave de teste, entrega o token de teste na hora e não carrega nada da Cloudflare', () => {
    const aoMudar = vi.fn();
    const { container } = render(<VerificacaoContraRobos chave={CHAVE_DO_TURNSTILE_DE_TESTE} aoMudar={aoMudar} />);
    expect(aoMudar).toHaveBeenCalledWith(TOKEN_DO_TURNSTILE_DE_TESTE);
    expect(container).toBeEmptyDOMElement();
    expect(document.head.querySelector('script')).toBeNull();
  });

  // Este fica antes do que carrega o script com sucesso: o módulo guarda a promessa do script que já carregou.
  it('se o script não carrega (bloqueador de anúncios, rede), a tela diz o que fazer em vez de esperar para sempre', async () => {
    const aoMudar = vi.fn();
    render(<VerificacaoContraRobos chave="0x4AAAA" aoMudar={aoMudar} />);
    document.head.querySelector('script')!.onerror?.(new Event('error'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar a verificação contra robôs. Desligue o bloqueador de anúncios para este site, recarregue a página ou fale com a loja pelo WhatsApp.');
    expect(aoMudar).toHaveBeenCalledWith(null);
  });

  it('com a chave de verdade, carrega o script do Turnstile e desenha o widget, que entrega o token, em português', async () => {
    const aoMudar = vi.fn();
    const render_ = vi.fn((_alvo: HTMLElement, opcoes: Record<string, unknown>) => {
      (opcoes.callback as (t: string) => void)('token-de-verdade');
      return 'widget-1';
    });
    const { unmount } = render(<VerificacaoContraRobos chave="0x4AAAA" aoMudar={aoMudar} />);
    const script = document.head.querySelector('script')!;
    expect(script.src).toBe('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    const remover = vi.fn();
    window.turnstile = { render: render_, remove: remover };
    script.onload?.(new Event('load'));
    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalledWith('token-de-verdade'));
    expect(render_.mock.calls[0][1]).toMatchObject({ sitekey: '0x4AAAA', language: 'pt-br' });
    unmount();
    expect(remover).toHaveBeenCalledWith('widget-1');
  });
});
