import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import type { Ambiente, Dependencias, LojaDaApi, TabelaDePrecos } from './ambiente';
import { URL_DO_RESEND } from './email';
import { ITERACOES_MINIMAS, gerarHashSenha } from './senha';
import { cookieDeSessao } from './sessao';
import { criarD1Falso, type D1Falso } from './teste-d1';
import { criarResendFalso, type ResendFalso } from './teste-email';
import { arquivosDeConteudo, criarGithubFalso, type ArquivosIniciais, type GithubFalso } from './teste-github';
import { criarKvFalso, type KvFalso } from './teste-kv';
import { criarTurnstileFalso, type TurnstileFalso } from './teste-turnstile';
import { URL_DO_TURNSTILE } from './turnstile';

/** Valores de mentira, só para os testes e para o servidor local. Nenhum é segredo de verdade. */
export const ORIGEM_DE_TESTE = 'https://catalogo.test';
export const SENHA_DE_TESTE = 'senha-de-teste-12345';
export const SEGREDO_DE_TESTE = 'segredo-de-sessao-so-para-testes-0123456789';
export const TOKEN_DE_TESTE = 'token-falso-so-para-testes';
export const REPO_DE_TESTE = 'loja/catalogo';
export const INSTANTE_INICIAL = Date.UTC(2026, 9, 2, 15, 0, 0);
export const LOJA_DE_TESTE: LojaDaApi = { nome: 'Loja de Teste', email: 'loja@loja.test', whatsapp: '554935552636' };
/** Os preços de mentira dos testes: o Nº 03 da coleira só tem preço de Lojista, e o cinto (sem eixos) tem os dois. */
export const PRECOS_DE_TESTE: TabelaDePrecos = {
  'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
  'cinto-teste': { _: { lojista: 8900, atacado: 7900 } },
};
export const CHAVE_DO_RESEND_DE_TESTE = 'chave-do-resend-so-para-testes';
export const SEGREDO_DO_CLIENTE_DE_TESTE = 'segredo-dos-codigos-so-para-testes-0123456789';
export const SEGREDO_DO_TURNSTILE_DE_TESTE = 'segredo-do-turnstile-so-para-testes';

export type AmbienteDeTeste = {
  deps: Dependencias;
  kv: KvFalso;
  /** Esperas pedidas por `esperar` (o relógio avança junto, sem esperar de verdade). */
  esperas: number[];
  avancar: (ms: number) => void;
  /** Espera as tarefas que a API deixou para depois da resposta (o e-mail do código de entrar). */
  terminarAdiadas: () => Promise<void>;
  /** Valor do `Cookie` de uma sessão aberta agora. */
  cookieAberto: () => Promise<string>;
};

export async function criarAmbienteDeTeste(
  extras: Partial<Ambiente> = {},
  rede: Dependencias['fetch'] = () => Promise.reject(new Error('sem rede nos testes')),
): Promise<AmbienteDeTeste> {
  let agora = INSTANTE_INICIAL;
  const esperas: number[] = [];
  const kv = criarKvFalso(() => agora);
  const env: Ambiente = {
    ADMIN_SENHA_HASH: await gerarHashSenha(SENHA_DE_TESTE, ITERACOES_MINIMAS),
    SESSAO_SEGREDO: SEGREDO_DE_TESTE,
    GITHUB_TOKEN: TOKEN_DE_TESTE,
    GITHUB_REPO: REPO_DE_TESTE,
    GITHUB_BRANCH: 'main',
    GITHUB_API_URL: 'https://github.test',
    LIMITES: kv,
    ...extras,
  };
  const adiadas: Promise<unknown>[] = [];
  const deps: Dependencias = {
    env,
    loja: LOJA_DE_TESTE,
    precos: PRECOS_DE_TESTE,
    // O catálogo de exemplo: os mesmos três produtos de `PRECOS_DE_TESTE` (a coleira Nº × cor e os dois cintos).
    catalogo: async () => gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z').produtos,
    fetch: rede,
    agora: () => agora,
    esperar: async (ms) => {
      esperas.push(ms);
      agora += ms;
    },
    adiar: (tarefa) => void adiadas.push(tarefa),
  };
  return {
    deps,
    kv,
    esperas,
    terminarAdiadas: async () => {
      await Promise.all(adiadas.splice(0));
    },
    avancar: (ms) => {
      agora += ms;
    },
    cookieAberto: async () => (await cookieDeSessao(SEGREDO_DE_TESTE, agora)).split(';')[0],
  };
}

type OpcoesDePedido = {
  metodo?: string;
  /** Objeto (vira JSON) ou texto (vai como está). */
  corpo?: unknown;
  cookie?: string;
  origem?: string | null;
  tipo?: string | null;
  ip?: string;
};

/** Monta a `Request` que o navegador mandaria: Origin e Content-Type certos, a não ser que o teste mude. */
export function pedido(caminho: string, opcoes: OpcoesDePedido = {}): Request {
  const { metodo = 'POST', corpo, cookie, origem = ORIGEM_DE_TESTE, tipo = 'application/json', ip } = opcoes;
  const cabecalhos: Record<string, string> = {};
  if (origem !== null) cabecalhos.origin = origem;
  if (tipo !== null) cabecalhos['content-type'] = tipo;
  if (cookie) cabecalhos.cookie = cookie;
  if (ip) cabecalhos['cf-connecting-ip'] = ip;
  const temCorpo = metodo !== 'GET' && corpo !== undefined;
  return new Request(`${ORIGEM_DE_TESTE}${caminho}`, {
    method: metodo,
    headers: cabecalhos,
    body: temCorpo ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined,
  });
}

/** Os arquivos do repositório de teste: o `content/` de exemplo e um arquivo de código, que a API nunca pode tocar. */
export function arquivosDoRepositorioDeTeste(): ArquivosIniciais {
  return { ...arquivosDeConteudo(conteudoExemplo()), 'src/app/page.tsx': 'codigo' };
}

/**
 * Ambiente de teste ligado a um GitHub, a um Resend e a um Turnstile falsos, que fazem o papel da rede, e a um D1 em memória
 * (o banco dos clientes). `extras` com `DB: undefined`, `RESEND_API_KEY: undefined` etc. simula o que ainda não foi configurado.
 */
export async function criarAmbienteComGithub(
  arquivos: ArquivosIniciais = arquivosDoRepositorioDeTeste(),
  extras: Partial<Ambiente> = {},
): Promise<AmbienteDeTeste & { github: GithubFalso; banco: D1Falso; resend: ResendFalso; turnstile: TurnstileFalso }> {
  let github!: GithubFalso;
  const banco = criarD1Falso();
  const resend = criarResendFalso(CHAVE_DO_RESEND_DE_TESTE);
  const turnstile = criarTurnstileFalso(SEGREDO_DO_TURNSTILE_DE_TESTE);
  const env: Partial<Ambiente> = {
    DB: banco,
    RESEND_API_KEY: CHAVE_DO_RESEND_DE_TESTE,
    CLIENTE_SEGREDO: SEGREDO_DO_CLIENTE_DE_TESTE,
    TURNSTILE_SECRET: SEGREDO_DO_TURNSTILE_DE_TESTE,
    ...extras,
  };
  const ambiente = await criarAmbienteDeTeste(env, (url, init) => {
    if (url === URL_DO_RESEND) return resend.fetch(url, init);
    if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
    return github.fetch(url, init);
  });
  github = criarGithubFalso({ arquivos, agora: ambiente.deps.agora });
  return { ...ambiente, github, banco, resend, turnstile };
}
