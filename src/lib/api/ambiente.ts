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

/** Segredos e ligações configurados na Cloudflare (spec §13). Nada disso entra no repositório. */
export type Ambiente = {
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
};

export type FetchApi = (entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;

/** Tudo o que os tratadores da API pedem de fora, para os testes trocarem relógio, espera e rede. */
export type Dependencias = {
  env: Ambiente;
  fetch: FetchApi;
  /** Milissegundos desde 1970. */
  agora: () => number;
  esperar: (ms: number) => Promise<void>;
};

/** O que a Cloudflare entrega a cada Pages Function (só o que a API usa). */
export type ContextoPages = { request: Request; env: Ambiente };

export function dependenciasPadrao(env: Ambiente): Dependencias {
  return {
    env,
    // Uma seta, e não `fetch` solto: nos Workers, chamar `deps.fetch(...)` com `this` trocado dá "Illegal invocation".
    fetch: (entrada, init) => fetch(entrada, init),
    agora: () => Date.now(),
    esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  };
}
