import config from '../../../content/config.json';
import precosDoDeploy from '../../../content/precos.json';
import type { ProdutoIndice } from '../conteudo/indice';
import type { CategoriaDePreco } from '../precos/categorias';
import { catalogoDoDeploy } from './catalogo-do-deploy';

/** Armazém chave-valor no formato do Workers KV (só o que a API usa). */
export interface ArmazemChaveValor {
  get(chave: string): Promise<string | null>;
  put(chave: string, valor: string, opcoes?: { expiration?: number; expirationTtl?: number }): Promise<void>;
  delete(chave: string): Promise<void>;
}

/** Um valor que o D1 aceita num `bind`. `undefined` não vale: o D1 de verdade recusa com `D1_TYPE_ERROR`. */
export type ValorD1 = string | number | boolean | null;

/** O resultado de um comando do D1 (só o que a API usa). Num `SELECT`, `results` traz as linhas; numa gravação, vem vazio. */
export type ResultadoD1<T = Record<string, unknown>> = { success: boolean; results: T[]; meta: { changes: number; last_row_id: number } };

/** Um comando preparado do D1 (só o que a API usa). */
export interface ComandoD1 {
  bind(...valores: ValorD1[]): ComandoD1;
  /** A primeira linha, ou `null` quando não há nenhuma. */
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<ResultadoD1<T>>;
  run(): Promise<ResultadoD1>;
}

/** O banco D1 da Cloudflare (spec da fase 8, §7.1), só com o que a API usa. `batch` roda os comandos numa transação só. */
export interface BancoD1 {
  prepare(sql: string): ComandoD1;
  batch(comandos: ComandoD1[]): Promise<ResultadoD1[]>;
}

/** Os arquivos estáticos do próprio deploy (`env.ASSETS` das Pages Functions): só o `fetch`. */
export interface ArquivosDoDeploy {
  fetch(entrada: string | Request): Promise<Response>;
}

/** Segredos e ligações configurados na Cloudflare (spec §13). Nada disso entra no repositório. */
export type Ambiente = {
  /** Os arquivos do deploy, entregues pelo Pages a toda Function sem configurar nada (fase 8c: o `/catalogo.json`). */
  ASSETS?: ArquivosDoDeploy;
  ADMIN_SENHA_HASH?: string;
  SESSAO_SEGREDO?: string;
  GITHUB_TOKEN?: string;
  /** `dono/nome` */
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
  GITHUB_API_URL?: string;
  LIMITES?: ArmazemChaveValor;
  /** O banco dos clientes (fase 8b), ligado só em Produção: nas prévias, a área do cliente responde que falta configurar. */
  DB?: BancoD1;
  /** A chave da API do Resend, que manda os e-mails dos clientes. Sem ela, os e-mails não saem e o painel avisa. */
  RESEND_API_KEY?: string;
  /** 32 bytes aleatórios (fase 8b2): a chave do HMAC que guarda os códigos de 6 números sem guardar o número. */
  CLIENTE_SEGREDO?: string;
  /** A chave secreta do Turnstile, que confere a verificação contra robôs das telas que mandam e-mail (fase 8b2). */
  TURNSTILE_SECRET?: string;
};

/** O que a API sabe da loja (Configurações do painel): o nome e os contatos que os e-mails dos clientes mostram. */
export type LojaDaApi = { nome: string; email: string; whatsapp: string };

/** O `precos` do `content/precos.json`: `{ produto: { valor do eixo principal ou "_": { lojista?, atacado? } } }`, em centavos. */
export type TabelaDePrecos = Record<string, Record<string, Partial<Record<CategoriaDePreco, number>>>>;

export type FetchApi = (entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;

/** Tudo o que os tratadores da API pedem de fora, para os testes trocarem relógio, espera e rede. */
export type Dependencias = {
  env: Ambiente;
  loja: LojaDaApi;
  /** Os preços das duas categorias (fase 8b3). Só `GET /api/cliente/precos` os lê, e só devolve os da categoria de quem pede. */
  precos: TabelaDePrecos;
  /** Os produtos ativos do catálogo (fase 8c): o pedido que o cliente manda é conferido contra eles. Falha se não consegue ler. */
  catalogo: () => Promise<readonly ProdutoIndice[]>;
  fetch: FetchApi;
  /** Milissegundos desde 1970. */
  agora: () => number;
  esperar: (ms: number) => Promise<void>;
  /**
   * Termina uma tarefa depois da resposta (o `waitUntil` da Cloudflare): o e-mail do código de entrar sai assim, para o tempo
   * da resposta não dizer se o e-mail tem cadastro.
   */
  adiar: (tarefa: Promise<unknown>) => void;
};

/** O que a Cloudflare entrega a cada Pages Function (só o que a API usa). */
export type ContextoPages = { request: Request; env: Ambiente; waitUntil?: (tarefa: Promise<unknown>) => void };

export function dependenciasPadrao(env: Ambiente, waitUntil?: (tarefa: Promise<unknown>) => void): Dependencias {
  return {
    adiar: (tarefa) => (waitUntil ? waitUntil(tarefa) : void tarefa.catch(() => {})),
    env,
    // O deploy empacota o `content/config.json` junto com as Functions: uma mudança em Configurações chega aqui no deploy seguinte.
    loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
    // O mesmo vale para os preços: o deploy empacota o `content/precos.json`, e um preço publicado no painel chega aqui no deploy seguinte.
    precos: precosDoDeploy.precos,
    // O catálogo é o `/catalogo.json` que o build publicou junto com estas Functions.
    catalogo: catalogoDoDeploy(env),
    // Uma seta, e não `fetch` solto: nos Workers, chamar `deps.fetch(...)` com `this` trocado dá "Illegal invocation".
    fetch: (entrada, init) => fetch(entrada, init),
    agora: () => Date.now(),
    esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  };
}
