import { paraBase64Url } from './base64';

/**
 * Os segredos do acesso do cliente (spec da fase 8, §7.3, §7.4 e §7.9): o código de 6 números, que fica guardado só como
 * HMAC (com o `CLIENTE_SEGREDO`), e o token da sessão, que fica guardado só como hash. Só `crypto.subtle`: roda nos Workers.
 */

const UM_MILHAO = 1_000_000;
/** O maior múltiplo de um milhão que cabe em 32 bits: sorteios acima dele são descartados, para nenhum código sair mais que outro. */
const LIMITE_SEM_VIES = 2 ** 32 - (2 ** 32 % UM_MILHAO);

/** Um código de 6 números, de "000000" a "999999". */
export function sortearCodigo(): string {
  const numero = new Uint32Array(1);
  do crypto.getRandomValues(numero);
  while (numero[0] >= LIMITE_SEM_VIES);
  return String(numero[0] % UM_MILHAO).padStart(6, '0');
}

/** "482913" → "482 913", como no assunto do e-mail. */
export function formatarCodigo(codigo: string): string {
  return `${codigo.slice(0, 3)} ${codigo.slice(3)}`;
}

/** O código como a pessoa digitou ou colou ("482 913", "482-913"): só os 6 números, ou `null`. */
export function lerCodigoDigitado(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length > 20) return null;
  const numeros = valor.replace(/[\s.-]/g, '');
  return /^\d{6}$/.test(numeros) ? numeros : null;
}

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** O HMAC do código, amarrado ao e-mail e à finalidade: o mesmo número não vale para outro e-mail nem para outra tela. */
export async function hmacDoCodigo(segredo: string, finalidade: string, email: string, codigo: string): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(`${finalidade}:${email}:${codigo}`)));
}

/** O token da sessão: 32 bytes aleatórios, em Base64 de URL (vai no cookie). */
export function novoTokenDeSessao(): string {
  return paraBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/** O banco guarda só o hash do token: quem lê o banco não consegue entrar como o cliente. */
export async function hashDoToken(token: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}
