import type { Dependencias } from './ambiente';
import { manipularBlob } from './blob';
import {
  manipularConta,
  manipularEntrar,
  manipularExcluirConta,
  manipularPedirCadastro,
  manipularPedirCodigo,
  manipularPrecos,
  manipularSairDoCliente,
  manipularSalvarDados,
} from './cliente';
import {
  manipularAprovarCliente,
  manipularBloquearCliente,
  manipularExcluirCliente,
  manipularListaDeClientes,
  manipularRecusarCliente,
  manipularSalvarCliente,
} from './clientes';
import { manipularEstado } from './estado';
import { manipularHistorico } from './historico';
import { manipularLogin, manipularLogout } from './login';
import { manipularGravarPedido, manipularHistoricoDePedidos, manipularPedidoDoHistorico } from './pedidos-do-cliente';
import { manipularPublicar } from './publicar';
import { respostaDeErro, ErroApi } from './respostas';
import { manipularRestaurar } from './restaurar';

export type Tratador = (request: Request, deps: Dependencias) => Promise<Response>;
export type Rota = { metodo: 'GET' | 'POST'; tratar: Tratador };

/**
 * As rotas da API (spec §10). Um arquivo em `functions/api/` por rota chama o tratador daqui: `clientes/lista` fica em
 * `functions/api/clientes/lista.ts`. As de `clientes/` servem a tela Clientes do painel (spec da fase 8, §7.5); as de `cliente/`, o
 * cliente no site (fase 8b2), com a sessão dele e não a do painel.
 */
export const ROTAS = {
  login: { metodo: 'POST', tratar: manipularLogin },
  logout: { metodo: 'POST', tratar: manipularLogout },
  estado: { metodo: 'GET', tratar: manipularEstado },
  blob: { metodo: 'POST', tratar: manipularBlob },
  publicar: { metodo: 'POST', tratar: manipularPublicar },
  historico: { metodo: 'GET', tratar: manipularHistorico },
  restaurar: { metodo: 'POST', tratar: manipularRestaurar },
  'clientes/lista': { metodo: 'GET', tratar: manipularListaDeClientes },
  'clientes/salvar': { metodo: 'POST', tratar: manipularSalvarCliente },
  'clientes/aprovar': { metodo: 'POST', tratar: manipularAprovarCliente },
  'clientes/recusar': { metodo: 'POST', tratar: manipularRecusarCliente },
  'clientes/bloquear': { metodo: 'POST', tratar: manipularBloquearCliente },
  'clientes/excluir': { metodo: 'POST', tratar: manipularExcluirCliente },
  'cliente/codigo': { metodo: 'POST', tratar: manipularPedirCodigo },
  'cliente/entrar': { metodo: 'POST', tratar: manipularEntrar },
  'cliente/sair': { metodo: 'POST', tratar: manipularSairDoCliente },
  'cliente/cadastro': { metodo: 'POST', tratar: manipularPedirCadastro },
  'cliente/conta': { metodo: 'GET', tratar: manipularConta },
  'cliente/dados': { metodo: 'POST', tratar: manipularSalvarDados },
  'cliente/precos': { metodo: 'GET', tratar: manipularPrecos },
  'cliente/pedidos': { metodo: 'POST', tratar: manipularGravarPedido },
  'cliente/historico': { metodo: 'GET', tratar: manipularHistoricoDePedidos },
  'cliente/pedido': { metodo: 'GET', tratar: manipularPedidoDoHistorico },
  'cliente/excluir': { metodo: 'POST', tratar: manipularExcluirConta },
} as const satisfies Record<string, Rota>;

export type NomeDeRota = keyof typeof ROTAS;

/** Escolhe o tratador pelo caminho e pelo método. Usado pelo servidor local; na Cloudflare, o roteamento é o dos arquivos de `functions/`. */
export function tratarApi(request: Request, deps: Dependencias): Promise<Response> {
  const nome = /^\/api\/([a-z]+(?:\/[a-z]+)?)\/?$/.exec(new URL(request.url).pathname)?.[1] ?? '';
  if (!Object.hasOwn(ROTAS, nome)) return Promise.resolve(respostaDeErro(new ErroApi(404, 'rota-inexistente', 'Rota inexistente.')));
  const rota: Rota = ROTAS[nome as NomeDeRota];
  if (request.method !== rota.metodo) {
    return Promise.resolve(respostaDeErro(new ErroApi(405, 'metodo-nao-permitido', 'Método não permitido.', {}, { allow: rota.metodo })));
  }
  return rota.tratar(request, deps);
}
