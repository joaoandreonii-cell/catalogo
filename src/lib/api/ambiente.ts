/** Armazém chave-valor no formato do Workers KV (só o que a API usa). */
export interface ArmazemChaveValor {
  get(chave: string): Promise<string | null>;
  put(chave: string, valor: string, opcoes?: { expiration?: number; expirationTtl?: number }): Promise<void>;
  delete(chave: string): Promise<void>;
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
