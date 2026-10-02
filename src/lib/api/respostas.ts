import type { CodigoErro, CorpoErro } from './tipos';

const CABECALHOS_JSON = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

export function respostaJson(corpo: unknown, status = 200, cabecalhos: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { ...CABECALHOS_JSON, ...cabecalhos } });
}

export function respostaVazia(status = 204, cabecalhos: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...cabecalhos } });
}

/** Erro previsto: vira uma resposta JSON `{ erro, mensagem }` com o status certo. */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: CodigoErro,
    mensagem: string,
    readonly extras: { conflitos?: string[] } = {},
    readonly cabecalhos: Record<string, string> = {},
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }
}

export function respostaDeErro(erro: ErroApi): Response {
  const corpo: CorpoErro = { erro: erro.codigo, mensagem: erro.message, ...erro.extras };
  return respostaJson(corpo, erro.status, erro.cabecalhos);
}

/** Roda um tratador: `ErroApi` vira a resposta dele; qualquer outra falha vira 500 sem vazar detalhes. */
export async function comTratamento(tratador: () => Promise<Response>): Promise<Response> {
  try {
    return await tratador();
  } catch (e) {
    if (e instanceof ErroApi) return respostaDeErro(e);
    console.error(`Falha inesperada na API: ${e instanceof Error ? e.name : typeof e}`);
    return respostaDeErro(new ErroApi(500, 'interno', 'Algo deu errado no servidor. Tente de novo.'));
  }
}
