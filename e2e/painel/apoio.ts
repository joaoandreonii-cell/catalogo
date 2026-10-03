import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { EstadoApi, ItemHistorico } from '../../src/lib/api/tipos';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';

/** Valores de mentira do servidor local do painel (`npm run painel:local`), usados só nos testes. */
export const SENHA_DO_PAINEL = 'senha-de-teste-do-painel';
export const URL_DO_PAINEL = 'http://127.0.0.1:4175';
/** Um segundo servidor local só para os testes das telas (e2e/painel/telas): o repositório de mentira deles não se mistura com o da API. */
export const URL_DAS_TELAS = 'http://127.0.0.1:4176';

type ArquivosDoSimulador = { sha: string; arquivos: Record<string, string>; historico: { sha: string; mensagem: string }[] };

/** Cada teste usa um IP próprio no limite de tentativas, para um não bloquear o outro. */
export function cabecalhosDe(ip: string, extras: Record<string, string> = {}) {
  return { origin: URL_DO_PAINEL, 'cf-connecting-ip': ip, ...extras };
}

export async function entrar(request: APIRequestContext, ip: string): Promise<string> {
  const r = await request.post('/api/login', { data: { senha: SENHA_DO_PAINEL }, headers: cabecalhosDe(ip) });
  expect(r.status()).toBe(204);
  return (r.headersArray().find((h) => h.name.toLowerCase() === 'set-cookie')?.value ?? '').split(';')[0];
}

export async function estado(request: APIRequestContext, cookie: string): Promise<EstadoApi> {
  const r = await request.get('/api/estado', { headers: { cookie } });
  expect(r.status()).toBe(200);
  return (await r.json()) as EstadoApi;
}

export async function postar(request: APIRequestContext, caminho: string, cookie: string, dados: unknown, ip: string): Promise<APIResponse> {
  return request.post(caminho, { data: dados, headers: cabecalhosDe(ip, { cookie }) });
}

export async function historico(request: APIRequestContext, cookie: string): Promise<ItemHistorico[]> {
  const r = await request.get('/api/historico', { headers: { cookie } });
  expect(r.status()).toBe(200);
  return (await r.json()) as ItemHistorico[];
}

/** O que há no repositório de mentira agora. */
export async function repositorio(request: APIRequestContext): Promise<ArquivosDoSimulador> {
  return (await (await request.get('/__teste/arquivos')).json()) as ArquivosDoSimulador;
}

export async function commitExterno(request: APIRequestContext, alteracoes: Record<string, string | null>, mensagem: string): Promise<string> {
  const r = await request.post('/__teste/commit-externo', { data: { alteracoes, mensagem } });
  return (await r.json()).sha;
}

/** O conteúdo de um `/api/estado` do repositório simulado, que é válido: pode ser tratado como `Conteudo`. */
export function conteudoDe(e: EstadoApi): Conteudo {
  return e.conteudo as Conteudo;
}
