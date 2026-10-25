import type { Dependencias } from './ambiente';

export const URL_DO_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ESPERA_MAXIMA_MS = 10_000;

/**
 * Confere na Cloudflare o token do Turnstile que a página mandou (spec da fase 8, §7.1): só as telas que mandam e-mail pedem.
 * Token ausente ou estranho nem vai para a rede. Sem resposta da Cloudflare, dá "não", e o registro de erro leva só o motivo.
 */
export async function conferirTurnstile(deps: Dependencias, token: unknown, ip: string): Promise<boolean> {
  const segredo = deps.env.TURNSTILE_SECRET;
  if (!segredo || typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    const resposta = await deps.fetch(URL_DO_TURNSTILE, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: segredo, response: token, remoteip: ip }).toString(),
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    });
    if (!resposta.ok) {
      console.error(`Turnstile: a Cloudflare respondeu ${resposta.status}.`);
      return false;
    }
    return ((await resposta.json()) as { success?: unknown }).success === true;
  } catch (e) {
    console.error(`Turnstile: ${e instanceof Error ? e.name : typeof e}.`);
    return false;
  }
}
