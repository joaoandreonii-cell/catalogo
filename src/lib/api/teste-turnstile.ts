import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import { URL_DO_TURNSTILE } from './turnstile';

export type TurnstileFalso = {
  /** Faz o papel do `fetch` para a verificação do Turnstile. */
  fetch: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** Quantas verificações chegaram. */
  verificacoes(): number;
};

/** O Turnstile de mentira (testes e painel local): com o segredo certo, aceita só o token de mentira da página de teste. */
export function criarTurnstileFalso(segredo: string): TurnstileFalso {
  let verificacoes = 0;
  return {
    async fetch(entrada, init) {
      if (entrada !== URL_DO_TURNSTILE || init?.method !== 'POST') throw new Error(`Turnstile de mentira: chamada inesperada ${init?.method} ${entrada}`);
      verificacoes += 1;
      const campos = new URLSearchParams(String(init.body));
      const certo = campos.get('secret') === segredo && campos.get('response') === TOKEN_DO_TURNSTILE_DE_TESTE;
      return Response.json(certo ? { success: true } : { success: false, 'error-codes': ['invalid-input-response'] });
    },
    verificacoes: () => verificacoes,
  };
}
