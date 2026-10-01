export const URL_LOCAL = 'http://localhost:4173';

type Ambiente = Record<string, string | undefined>;

/**
 * Endereço público do site (spec §5.4), sem barra no fim. `SITE_URL` é obrigatória no build da
 * Cloudflare (`CF_PAGES=1`). Fora dela, o padrão é o servidor estático local usado nos testes.
 */
export function urlDoSite(env: Ambiente = process.env): string {
  const valor = env.SITE_URL?.trim();
  if (!valor) {
    if (env.CF_PAGES === '1') {
      throw new Error('Defina a variável de build SITE_URL (ex.: https://realacessorios.pages.dev). Ela é obrigatória no build da Cloudflare.');
    }
    return URL_LOCAL;
  }
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    throw new Error(`SITE_URL inválida: ${valor}. Use o endereço completo, com https://.`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`SITE_URL inválida: ${valor}. Use o endereço completo, com https://.`);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

/** URL absoluta de um caminho do site ("/" vira "https://…/"). */
export function urlAbsoluta(caminho: string, env?: Ambiente): string {
  const base = urlDoSite(env);
  return caminho === '/' ? `${base}/` : `${base}${caminho}`;
}
