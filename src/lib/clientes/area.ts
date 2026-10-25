/**
 * A chave pública do Turnstile, lida no build (spec da fase 8, §7.12). É ela que liga a área do cliente no site: sem ela, o
 * cabeçalho não tem "Entrar", e as páginas da área dizem que ela ainda não está disponível. O João a cadastra por último, depois do
 * banco, dos segredos e do Resend (`docs/operacao.md`, seção 11).
 */
export function chaveDoTurnstile(env: Record<string, string | undefined> = { NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY }): string | null {
  return env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
}

export const areaDoClienteLigada = (): boolean => chaveDoTurnstile() !== null;

/**
 * Para onde voltar depois de entrar (`?voltar=`): só um caminho do próprio site, fora do painel e das telas de entrar e de
 * cadastro. Qualquer outra coisa leva a "Minha conta".
 */
export function caminhoDeVolta(voltar: string | null | undefined): string {
  if (typeof voltar !== 'string' || !voltar.startsWith('/') || voltar.startsWith('//')) return '/conta';
  if (/[\\\u0000-\u001f]/.test(voltar) || /^\/(?:admin|entrar|cadastro)(?:[/?#]|$)/.test(voltar)) return '/conta';
  return voltar;
}
