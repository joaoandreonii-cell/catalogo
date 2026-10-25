import { URL_DO_RESEND } from './email';

/** Um e-mail como chegou ao Resend de mentira (o corpo JSON da API dele). */
export type EmailNoResend = { from: string; to: string[]; reply_to: string; subject: string; text: string; html: string };

export type ResendFalso = {
  /** Faz o papel do `fetch` para a API do Resend. */
  fetch: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** A caixa de saída: os e-mails aceitos, na ordem. */
  enviados(): EmailNoResend[];
  /** As próximas `n` chamadas respondem 429, como o Resend no limite do dia. */
  recusarAsProximas(n: number): void;
};

/** O Resend de mentira (testes e painel local): confere a chave e guarda os e-mails numa caixa de saída em memória. */
export function criarResendFalso(chave: string): ResendFalso {
  const enviados: EmailNoResend[] = [];
  let recusar = 0;
  return {
    async fetch(entrada, init) {
      if (entrada !== URL_DO_RESEND || init?.method !== 'POST') throw new Error(`Resend de mentira: chamada inesperada ${init?.method} ${entrada}`);
      if (new Headers(init.headers).get('authorization') !== `Bearer ${chave}`) return Response.json({ name: 'validation_error' }, { status: 401 });
      if (recusar > 0) {
        recusar -= 1;
        return Response.json({ name: 'daily_quota_exceeded' }, { status: 429 });
      }
      enviados.push(JSON.parse(String(init.body)) as EmailNoResend);
      return Response.json({ id: `email-${enviados.length}` });
    },
    enviados: () => [...enviados],
    recusarAsProximas: (n) => {
      recusar = n;
    },
  };
}
