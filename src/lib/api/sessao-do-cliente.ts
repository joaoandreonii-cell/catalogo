import { DURACAO_DA_SESSAO_MS, clienteDaSessao } from './acesso-no-banco';
import { hashDoToken } from './acesso';
import type { BancoD1, Dependencias } from './ambiente';
import { ErroApi } from './respostas';
import type { ClienteDoPainel } from './tipos';

/**
 * O cookie do cliente (spec da fase 8, §7.4), separado do `ra_sessao` do painel: um não serve no lugar do outro. Vai só para
 * `/api`, porque as páginas são estáticas e só as chamadas que elas fazem à API precisam dele.
 */
export const NOME_DO_COOKIE_DO_CLIENTE = 'pc_cliente';
const DURACAO_S = DURACAO_DA_SESSAO_MS / 1000;

const atributos = (validadeS: number) => `Max-Age=${validadeS}; Path=/api; HttpOnly; Secure; SameSite=Strict`;

export function cookieDoCliente(token: string): string {
  return `${NOME_DO_COOKIE_DO_CLIENTE}=${token}; ${atributos(DURACAO_S)}`;
}

export function cookieDeSaidaDoCliente(): string {
  return `${NOME_DO_COOKIE_DO_CLIENTE}=; ${atributos(0)}`;
}

/** O token do cookie, se tiver a forma de um (43 caracteres de Base64 de URL); qualquer outra coisa é `null`. */
export function tokenDoCookie(cabecalho: string | null): string | null {
  for (const parte of (cabecalho ?? '').split(';')) {
    const [nome, ...resto] = parte.trim().split('=');
    if (nome === NOME_DO_COOKIE_DO_CLIENTE) {
      const valor = resto.join('=');
      return /^[A-Za-z0-9_-]{43}$/.test(valor) ? valor : null;
    }
  }
  return null;
}

export const semSessaoDoCliente = () => new ErroApi(401, 'nao-autenticado', 'Entre com o seu e-mail para continuar.');

/** O cliente da sessão, ativo e com a sessão em dia, consultado no banco a cada chamada; senão, 401. */
export async function exigirSessaoDoCliente(request: Request, deps: Dependencias, db: BancoD1): Promise<{ cliente: ClienteDoPainel; hash: string }> {
  const token = tokenDoCookie(request.headers.get('cookie'));
  if (!token) throw semSessaoDoCliente();
  const hash = await hashDoToken(token);
  const cliente = await clienteDaSessao(db, hash, deps.agora());
  if (!cliente) throw semSessaoDoCliente();
  return { cliente, hash };
}
