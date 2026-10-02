import type { Ambiente, Dependencias } from './ambiente';
import { hashValido } from './senha';
import { ErroApi } from './respostas';
import { sessaoValida } from './sessao';

/** CSRF (spec §13): em todo POST, o `Origin` precisa ser o próprio site. `SameSite=Strict` no cookie é a primeira barreira. */
export function exigirOrigem(request: Request): void {
  const origem = request.headers.get('origin');
  if (!origem || origem !== new URL(request.url).origin) {
    throw new ErroApi(403, 'origem-invalida', 'Requisição de outra origem.');
  }
}

/** Um POST de formulário simples (`text/plain` ou `multipart`) não passa pelo CORS, mas também não manda JSON. */
export function exigirJson(request: Request): void {
  const tipo = request.headers.get('content-type') ?? '';
  if (tipo.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ErroApi(415, 'tipo-invalido', 'Envie o corpo como application/json.');
  }
}

export async function exigirSessao(request: Request, deps: Dependencias): Promise<void> {
  const segredo = deps.env.SESSAO_SEGREDO;
  if (!segredo) throw erroDeConfiguracao(['SESSAO_SEGREDO']);
  if (!(await sessaoValida(request.headers.get('cookie'), segredo, deps.agora()))) {
    throw new ErroApi(401, 'nao-autenticado', 'Entre com a senha para continuar.');
  }
}

/** Diz o que falta configurar (só os nomes das variáveis, nunca os valores). */
export function erroDeConfiguracao(nomes: string[]): ErroApi {
  return new ErroApi(500, 'configuracao', `Falta configurar na Cloudflare: ${nomes.join(', ')}.`);
}

/** Confere que as variáveis existem e que o hash da senha tem o formato certo. */
export function exigirAmbiente(env: Ambiente, nomes: (keyof Ambiente)[]): void {
  const faltando: string[] = nomes.filter((nome) => !env[nome]);
  if (env.ADMIN_SENHA_HASH && nomes.includes('ADMIN_SENHA_HASH') && !hashValido(env.ADMIN_SENHA_HASH)) faltando.push('ADMIN_SENHA_HASH (formato inválido)');
  if (faltando.length > 0) throw erroDeConfiguracao(faltando);
}

export function ipDoCliente(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? 'desconhecido';
}
