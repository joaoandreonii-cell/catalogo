import type { Dependencias } from './ambiente';
import { manipularBlob } from './blob';
import { manipularEstado } from './estado';
import { manipularHistorico } from './historico';
import { manipularLogin, manipularLogout } from './login';
import { manipularPublicar } from './publicar';
import { respostaDeErro, ErroApi } from './respostas';
import { manipularRestaurar } from './restaurar';

export type Tratador = (request: Request, deps: Dependencias) => Promise<Response>;
export type Rota = { metodo: 'GET' | 'POST'; tratar: Tratador };

/** As rotas da API (spec §10). Um arquivo em `functions/api/` por rota chama o tratador daqui. */
export const ROTAS = {
  login: { metodo: 'POST', tratar: manipularLogin },
  logout: { metodo: 'POST', tratar: manipularLogout },
  estado: { metodo: 'GET', tratar: manipularEstado },
  blob: { metodo: 'POST', tratar: manipularBlob },
  publicar: { metodo: 'POST', tratar: manipularPublicar },
  historico: { metodo: 'GET', tratar: manipularHistorico },
  restaurar: { metodo: 'POST', tratar: manipularRestaurar },
} as const satisfies Record<string, Rota>;

export type NomeDeRota = keyof typeof ROTAS;

/** Escolhe o tratador pelo caminho e pelo método. Usado pelo servidor local; na Cloudflare, o roteamento é o dos arquivos de `functions/`. */
export function tratarApi(request: Request, deps: Dependencias): Promise<Response> {
  const nome = /^\/api\/([a-z]+)\/?$/.exec(new URL(request.url).pathname)?.[1] ?? '';
  if (!Object.hasOwn(ROTAS, nome)) return Promise.resolve(respostaDeErro(new ErroApi(404, 'rota-inexistente', 'Rota inexistente.')));
  const rota: Rota = ROTAS[nome as NomeDeRota];
  if (request.method !== rota.metodo) {
    return Promise.resolve(respostaDeErro(new ErroApi(405, 'metodo-nao-permitido', 'Método não permitido.', {}, { allow: rota.metodo })));
  }
  return rota.tratar(request, deps);
}
