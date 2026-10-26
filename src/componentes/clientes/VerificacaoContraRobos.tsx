'use client';

import { useEffect, useRef, useState } from 'react';
import { CHAVE_DO_TURNSTILE_DE_TESTE, TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';

type Turnstile = {
  render: (alvo: HTMLElement, opcoes: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregando: Promise<Turnstile> | null = null;

/** O script do Turnstile, carregado uma vez e só nas páginas que mandam e-mail (spec da fase 8, §7.1). */
function carregarTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  carregando ??= new Promise((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolver(window.turnstile) : rejeitar(new Error('Turnstile não carregou')));
    script.onerror = () => {
      carregando = null;
      rejeitar(new Error('Turnstile não carregou'));
    };
    document.head.append(script);
  });
  return carregando;
}

type Props = {
  chave: string;
  /** O token, quando a verificação passa; `null` quando vence ou dá erro (o botão de enviar espera um token novo). */
  aoMudar: (token: string | null) => void;
};

/**
 * A verificação contra robôs (Turnstile). Cada token vale uma vez: depois de um envio, a página monta o componente de novo
 * (com outra `key`) para ganhar outro. Com a chave de teste, nada é carregado e o token de teste chega na hora.
 */
export function VerificacaoContraRobos({ chave, aoMudar }: Props) {
  const alvo = useRef<HTMLDivElement>(null);
  const [semScript, setSemScript] = useState(false);
  const aoMudarAtual = useRef(aoMudar);
  aoMudarAtual.current = aoMudar;

  useEffect(() => {
    if (chave === CHAVE_DO_TURNSTILE_DE_TESTE) {
      aoMudarAtual.current(TOKEN_DO_TURNSTILE_DE_TESTE);
      return;
    }
    let id: string | null = null;
    let ativo = true;
    carregarTurnstile().then(
      (turnstile) => {
        if (!ativo || !alvo.current) return;
        id = turnstile.render(alvo.current, {
          sitekey: chave,
          language: 'pt-br',
          callback: (token: string) => aoMudarAtual.current(token),
          'expired-callback': () => aoMudarAtual.current(null),
          'error-callback': () => aoMudarAtual.current(null),
        });
      },
      () => {
        if (!ativo) return;
        setSemScript(true);
        aoMudarAtual.current(null);
      },
    );
    return () => {
      ativo = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [chave]);

  if (chave === CHAVE_DO_TURNSTILE_DE_TESTE) return null;
  return (
    <>
      <div ref={alvo} className="min-h-[65px]" />
      {semScript && (
        <p role="alert" className="text-sm text-erro">
          Não foi possível carregar a verificação contra robôs. Desligue o bloqueador de anúncios para este site, recarregue a página ou fale com a loja pelo WhatsApp.
        </p>
      )}
    </>
  );
}
