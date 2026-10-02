import { deBase64Url, paraBase64Url } from './base64';

export const NOME_COOKIE = 'ra_sessao';
export const DURACAO_SESSAO_S = 7 * 24 * 60 * 60;

const atributos = (validadeS: number) => `Max-Age=${validadeS}; Path=/; HttpOnly; Secure; SameSite=Strict`;

function chaveHmac(segredo: string, usos: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, usos);
}

const mensagem = (expiraEm: number) => new TextEncoder().encode(`${NOME_COOKIE}:${expiraEm}`);

/** Valor do cabeçalho `Set-Cookie` que abre a sessão: `ra_sessao=<expiraEm>.<HMAC>`, por 7 dias (spec §13). */
export async function cookieDeSessao(segredo: string, agoraMs: number): Promise<string> {
  const expiraEm = Math.floor(agoraMs / 1000) + DURACAO_SESSAO_S;
  const assinatura = await crypto.subtle.sign('HMAC', await chaveHmac(segredo, ['sign']), mensagem(expiraEm));
  return `${NOME_COOKIE}=${expiraEm}.${paraBase64Url(new Uint8Array(assinatura))}; ${atributos(DURACAO_SESSAO_S)}`;
}

/** Valor do `Set-Cookie` que apaga a sessão. */
export function cookieDeSaida(): string {
  return `${NOME_COOKIE}=; ${atributos(0)}`;
}

function valorDoCookie(cabecalho: string | null): string | null {
  for (const parte of (cabecalho ?? '').split(';')) {
    const [nome, ...resto] = parte.trim().split('=');
    if (nome === NOME_COOKIE) return resto.join('=');
  }
  return null;
}

/** A sessão vale se o cookie existe, foi assinado com este segredo e ainda não expirou. */
export async function sessaoValida(cabecalhoCookie: string | null, segredo: string, agoraMs: number): Promise<boolean> {
  const valor = valorDoCookie(cabecalhoCookie);
  const partes = valor?.split('.') ?? [];
  if (partes.length !== 2 || !/^\d{1,12}$/.test(partes[0])) return false;
  const expiraEm = Number(partes[0]);
  const agoraS = Math.floor(agoraMs / 1000);
  if (expiraEm <= agoraS || expiraEm > agoraS + DURACAO_SESSAO_S) return false;
  const assinatura = deBase64Url(partes[1]);
  if (!assinatura) return false;
  // `verify` compara em tempo constante.
  return crypto.subtle.verify('HMAC', await chaveHmac(segredo, ['verify']), assinatura, mensagem(expiraEm));
}
