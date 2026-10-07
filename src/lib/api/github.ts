import type { Ambiente, FetchApi } from './ambiente';
import { erroDeConfiguracao } from './protecao';
import { ErroApi } from './respostas';

/**
 * Cliente mínimo da API do GitHub (spec §10): o estado numa consulta GraphQL e o resto pelo REST de "Git Data"
 * (blobs, árvores, commits e a ref da branch). O token só existe aqui, no servidor.
 */

export type ConfigGithub = { token: string; dono: string; nome: string; ramo: string; urlApi: string };

export function configGithub(env: Ambiente): ConfigGithub {
  const faltando: string[] = [];
  if (!env.GITHUB_TOKEN) faltando.push('GITHUB_TOKEN');
  const repo = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(env.GITHUB_REPO ?? '');
  if (!repo) faltando.push(env.GITHUB_REPO ? 'GITHUB_REPO (use dono/nome)' : 'GITHUB_REPO');
  const ramo = env.GITHUB_BRANCH || 'main';
  if (!/^[A-Za-z0-9._/-]+$/.test(ramo) || ramo.includes('..')) faltando.push('GITHUB_BRANCH (nome inválido)');
  const urlApi = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+/.test(urlApi)) faltando.push('GITHUB_API_URL (URL inválida)');
  if (faltando.length > 0 || !repo) throw erroDeConfiguracao(faltando);
  return { token: env.GITHUB_TOKEN!, dono: repo[1], nome: repo[2], ramo, urlApi };
}

export type TipoErroGithub =
  | 'autenticacao'
  | 'sem-permissao'
  | 'limite'
  | 'nao-encontrado'
  | 'branch-protegida'
  | 'indisponivel'
  | 'entrada-invalida'
  | 'resposta-invalida';

export class ErroGithub extends Error {
  constructor(
    readonly tipo: TipoErroGithub,
    readonly status: number,
    mensagem: string,
    /** O `message` que o GitHub devolveu, com o token trocado por `[token]` se ele aparecer. */
    readonly detalhe = '',
    /** A chamada que falhou, sem o dono e o nome do repositório (`PATCH git/refs/heads/main`). */
    readonly operacao = '',
  ) {
    super(mensagem);
    this.name = 'ErroGithub';
  }
}

/** O erro do GitHub que a pessoa da loja vai ver (spec §12). */
export function erroDeGithub(erro: ErroGithub): ErroApi {
  switch (erro.tipo) {
    case 'autenticacao':
      return new ErroApi(502, 'github-token', 'A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md).');
    case 'sem-permissao':
      return new ErroApi(
        502,
        'github-configuracao',
        'O token do GitHub não tem a permissão de que o painel precisa no repositório. Avise quem cuida do site: confira as permissões do token (passo 2.3 de docs/operacao.md).',
      );
    case 'limite':
      return new ErroApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.');
    case 'nao-encontrado':
      return new ErroApi(502, 'github-configuracao', 'Não encontramos o repositório ou a branch no GitHub. Confira GITHUB_REPO e GITHUB_BRANCH.');
    case 'branch-protegida':
      return new ErroApi(502, 'github-configuracao', 'A branch está protegida no GitHub e o painel não pode publicar nela. Libere o token nas regras da branch.');
    case 'indisponivel':
      return new ErroApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.');
    case 'entrada-invalida':
      return new ErroApi(400, 'foto-nao-enviada', 'Uma das fotos não chegou ao servidor. Envie as fotos de novo.');
    case 'resposta-invalida':
      return new ErroApi(502, 'github-resposta', 'O GitHub respondeu algo inesperado. Tente de novo.');
  }
}

/**
 * A linha que vai para o log das Pages Functions (a Cloudflare a mostra em tempo real): a chamada, o status, o tipo e o que o
 * GitHub disse, numa linha só e sem o token. É por ela que se calibram as mensagens com a conta de verdade.
 */
export function linhaDoErro(erro: ErroGithub): string {
  const onde = erro.operacao ? ` em ${erro.operacao}` : '';
  const status = erro.status === 0 ? 'sem resposta' : `HTTP ${erro.status}`;
  const detalhe = erro.detalhe.replace(/\s+/g, ' ').trim().slice(0, 300);
  return `Erro do GitHub${onde}: ${status} (${erro.tipo})${detalhe ? ` — ${detalhe}` : ''}`;
}

/** Roda chamadas ao GitHub e troca `ErroGithub` pelo erro da API que vai para o painel, deixando a linha do erro no log. */
export async function viaGithub<T>(chamadas: () => Promise<T>): Promise<T> {
  try {
    return await chamadas();
  } catch (e) {
    if (!(e instanceof ErroGithub)) throw e;
    console.error(linhaDoErro(e));
    throw erroDeGithub(e);
  }
}

export type EntradaArvore = {
  path: string;
  mode: '100644' | '040000';
  type: 'blob' | 'tree';
  /** `null` apaga o arquivo. */
  sha?: string | null;
  content?: string;
};

export type EstadoGithub = {
  commit: string;
  arvore: string;
  /** Texto dos JSON de `content/` e `content/produtos/`, por caminho (`content/config.json`). */
  textos: Record<string, string>;
};

export type CommitLido = { sha: string; arvore: string; mensagem: string; data: string };

export type ClienteGithub = {
  lerCabeca(): Promise<{ commit: string; arvore: string }>;
  lerEstado(): Promise<EstadoGithub>;
  /** Caminho → SHA do blob, de todos os arquivos de `content/` na árvore dada. */
  lerArquivos(arvore: string): Promise<Record<string, string>>;
  criarBlob(corpo: ReadableStream<Uint8Array>): Promise<string>;
  criarArvore(base: string, entradas: EntradaArvore[]): Promise<string>;
  criarCommit(mensagem: string, arvore: string, pai: string): Promise<string>;
  atualizarRamo(commit: string): Promise<'ok' | 'nao-fast-forward'>;
  lerCommit(sha: string): Promise<CommitLido>;
  /** SHA da pasta `content/` numa árvore raiz, ou `null` se ela não existe. */
  subarvoreDoConteudo(arvoreRaiz: string): Promise<string | null>;
  historicoDoConteudo(limite: number): Promise<{ sha: string; mensagem: string; data: string }[]>;
};

/** Uma consulta só traz o commit atual e o texto de todos os JSON (spec §10). Os nomes aqui e no GitHub falso devem bater. */
export const CONSULTA_ESTADO = `query Estado($dono: String!, $nome: String!, $ramo: String!, $conteudo: String!, $produtos: String!) {
  repository(owner: $dono, name: $nome) {
    ref(qualifiedName: $ramo) {
      target {
        oid
        ... on Commit { tree { oid } }
      }
    }
    conteudo: object(expression: $conteudo) {
      ... on Tree { entries { name type object { ... on Blob { text isTruncated } } } }
    }
    produtos: object(expression: $produtos) {
      ... on Tree { entries { name type object { ... on Blob { text isTruncated } } } }
    }
  }
}`;

type EntradaGraphql = { name: string; type: string; object: { text?: string | null; isTruncated?: boolean } | null };
type RespostaEstado = {
  data?: {
    repository: {
      ref: { target: { oid: string; tree?: { oid: string } } } | null;
      conteudo: { entries: EntradaGraphql[] } | null;
      produtos: { entries: EntradaGraphql[] } | null;
    } | null;
  };
  errors?: { type?: string; message?: string }[];
};

/** Uma resposta do GitHub que não tem o que o painel precisa: o motivo vai para o log junto com a chamada. */
const respostaInvalida = (status: number, motivo: string, operacao: string) => new ErroGithub('resposta-invalida', status, motivo, motivo, operacao);

/**
 * Os textos que o GitHub documenta para cada caso (calibrados na fase 6b): 401 "Bad credentials" é token vencido ou apagado;
 * 403 "Resource not accessible by personal access token" é token sem a permissão (por exemplo, *Contents* só de leitura).
 */
function classificar(status: number, mensagem: string, cabecalhos: Headers, operacao: string): ErroGithub {
  const texto = `GitHub respondeu ${status}`;
  // Num 403 de permissão, o GitHub diz quais permissões resolveriam (`contents=write`): vale ver isso no log.
  const aceitas = cabecalhos.get('x-accepted-github-permissions');
  const detalhe = aceitas ? `${mensagem} (permissões aceitas: ${aceitas})` : mensagem;
  const erro = (tipo: TipoErroGithub) => new ErroGithub(tipo, status, texto, detalhe, operacao);
  if (status === 401) return erro('autenticacao');
  if (status === 429) return erro('limite');
  if ((status === 403 || status === 422) && /protected branch|protected ref|required status check|branch protection|repository rule|through a pull request|approving review/i.test(mensagem)) {
    return erro('branch-protegida');
  }
  if (status === 403) {
    const esgotado = cabecalhos.get('x-ratelimit-remaining') === '0' || cabecalhos.has('retry-after') || /rate limit|abuse/i.test(mensagem);
    if (esgotado) return erro('limite');
    return erro(/not accessible by/i.test(mensagem) ? 'sem-permissao' : 'autenticacao');
  }
  if (status === 404) return erro('nao-encontrado');
  if (status === 422) return erro('entrada-invalida');
  if (status >= 500) return erro('indisponivel');
  return erro('resposta-invalida');
}

export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): ClienteGithub {
  const repo = `${config.urlApi}/repos/${config.dono}/${config.nome}`;
  const cabecalhosBase: Record<string, string> = {
    authorization: `Bearer ${config.token}`,
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    // O GitHub recusa chamadas sem User-Agent.
    'user-agent': 'catalogo-real-acessorios-painel',
  };

  /** A chamada sem o endereço da API, o dono, o nome do repositório e os parâmetros da URL: `PATCH git/refs/heads/main`. */
  const operacaoDe = (metodo: string, url: string) => `${metodo} ${url.split('?')[0].replace(`${repo}/`, '').replace(`${config.urlApi}/`, '')}`;
  /** O GitHub não repete o token nas mensagens, mas se um dia repetir, ele não sai daqui. */
  const semToken = (texto: string) => (config.token ? texto.split(config.token).join('[token]') : texto);

  async function pedir(metodo: string, url: string, corpo?: BodyInit | null, extras: Record<string, string> = {}): Promise<{ resposta: Response; texto: string }> {
    let resposta: Response;
    try {
      resposta = await buscar(url, { method: metodo, headers: { ...cabecalhosBase, ...extras }, body: corpo, ...(corpo && typeof corpo !== 'string' ? { duplex: 'half' as const } : {}) });
    } catch {
      throw new ErroGithub('indisponivel', 0, 'Sem resposta do GitHub', '', operacaoDe(metodo, url));
    }
    const texto = await resposta.text();
    return { resposta, texto };
  }

  /** O JSON de uma chamada, com o status e a operação (para o log, se o que veio não servir). */
  type Lido<T> = { status: number; dados: T; operacao: string };

  async function json<T>(metodo: string, url: string, corpo?: unknown, aceitar: number[] = []): Promise<Lido<T>> {
    const operacao = operacaoDe(metodo, url);
    const { resposta, texto } = await pedir(metodo, url, corpo === undefined ? undefined : JSON.stringify(corpo), corpo === undefined ? {} : { 'content-type': 'application/json' });
    if (!resposta.ok && !aceitar.includes(resposta.status)) {
      let mensagem = '';
      try {
        mensagem = (JSON.parse(texto) as { message?: string }).message ?? '';
      } catch {
        mensagem = '';
      }
      throw classificar(resposta.status, semToken(mensagem), resposta.headers, operacao);
    }
    try {
      return { status: resposta.status, dados: JSON.parse(texto) as T, operacao };
    } catch {
      throw respostaInvalida(resposta.status, 'Resposta que não é JSON', operacao);
    }
  }

  /** O SHA que veio numa resposta; `lido` diz de qual chamada, para o log. */
  const sha = (valor: unknown, lido: { status: number; operacao: string }): string => {
    if (typeof valor !== 'string' || !/^[0-9a-f]{40}$/.test(valor)) throw respostaInvalida(lido.status, 'SHA ausente na resposta', lido.operacao);
    return valor;
  };

  async function lerCommit(commit: string): Promise<CommitLido> {
    const lido = await json<{ tree?: { sha?: string }; message?: string; author?: { date?: string } }>('GET', `${repo}/git/commits/${commit}`);
    return { sha: commit, arvore: sha(lido.dados.tree?.sha, lido), mensagem: lido.dados.message ?? '', data: lido.dados.author?.date ?? '' };
  }

  return {
    async lerCabeca() {
      const ref = await json<{ object?: { sha?: string } }>('GET', `${repo}/git/ref/heads/${config.ramo}`);
      const commit = sha(ref.dados.object?.sha, ref);
      return { commit, arvore: (await lerCommit(commit)).arvore };
    },

    async lerEstado() {
      const variaveis = {
        dono: config.dono,
        nome: config.nome,
        ramo: `refs/heads/${config.ramo}`,
        conteudo: `refs/heads/${config.ramo}:content`,
        produtos: `refs/heads/${config.ramo}:content/produtos`,
      };
      const lido = await json<RespostaEstado>('POST', `${config.urlApi}/graphql`, { query: CONSULTA_ESTADO, variables: variaveis });
      const { dados } = lido;
      const repositorio = dados.data?.repository;
      if (dados.errors?.length || !repositorio?.ref) {
        // O GraphQL responde 200 com a lista de erros: `FORBIDDEN` é o token sem acesso; `NOT_FOUND`, o repositório ou a branch.
        const erros = dados.errors ?? [];
        const detalhe = semToken(erros.map((e) => [e.type, e.message].filter(Boolean).join(': ')).join('; '));
        const tipo = erros.some((e) => e.type === 'FORBIDDEN') ? 'sem-permissao' : 'nao-encontrado';
        throw new ErroGithub(tipo, lido.status, 'Repositório ou branch não encontrados', detalhe, lido.operacao);
      }
      if (!repositorio.conteudo) throw respostaInvalida(lido.status, 'A pasta content/ não existe na branch', lido.operacao);
      const textos: Record<string, string> = {};
      const juntar = (entradas: EntradaGraphql[] | undefined, pasta: string) => {
        for (const entrada of entradas ?? []) {
          if (entrada.type !== 'blob' || !entrada.name.endsWith('.json')) continue;
          if (entrada.object?.isTruncated || typeof entrada.object?.text !== 'string') {
            throw respostaInvalida(lido.status, `Arquivo grande demais ou binário: ${pasta}${entrada.name}`, lido.operacao);
          }
          textos[`${pasta}${entrada.name}`] = entrada.object.text;
        }
      };
      juntar(repositorio.conteudo.entries, 'content/');
      juntar(repositorio.produtos?.entries, 'content/produtos/');
      return { commit: sha(repositorio.ref.target.oid, lido), arvore: sha(repositorio.ref.target.tree?.oid, lido), textos };
    },

    async lerArquivos(arvore) {
      const lido = await json<{ tree?: { path: string; type: string; sha: string }[]; truncated?: boolean }>('GET', `${repo}/git/trees/${arvore}?recursive=1`);
      if (lido.dados.truncated || !Array.isArray(lido.dados.tree)) throw respostaInvalida(lido.status, 'Árvore incompleta', lido.operacao);
      const arquivos: Record<string, string> = {};
      for (const item of lido.dados.tree) {
        if (item.type === 'blob' && item.path.startsWith('content/')) arquivos[item.path] = sha(item.sha, lido);
      }
      return arquivos;
    },

    async criarBlob(corpo) {
      const operacao = operacaoDe('POST', `${repo}/git/blobs`);
      const { resposta, texto } = await pedir('POST', `${repo}/git/blobs`, corpo as unknown as BodyInit, { 'content-type': 'application/json' });
      if (!resposta.ok) throw classificar(resposta.status, semToken(texto), resposta.headers, operacao);
      let dados: { sha?: string };
      try {
        dados = JSON.parse(texto) as { sha?: string };
      } catch {
        throw respostaInvalida(resposta.status, 'Resposta que não é JSON', operacao);
      }
      return sha(dados.sha, { status: resposta.status, operacao });
    },

    async criarArvore(base, entradas) {
      const lido = await json<{ sha?: string }>('POST', `${repo}/git/trees`, { base_tree: base, tree: entradas });
      return sha(lido.dados.sha, lido);
    },

    async criarCommit(mensagem, arvore, pai) {
      const lido = await json<{ sha?: string }>('POST', `${repo}/git/commits`, { message: mensagem, tree: arvore, parents: [pai] });
      return sha(lido.dados.sha, lido);
    },

    async atualizarRamo(commit) {
      try {
        await json('PATCH', `${repo}/git/refs/heads/${config.ramo}`, { sha: commit, force: false });
        return 'ok';
      } catch (e) {
        // 422 "Update is not a fast forward": alguém commitou no meio da publicação.
        if (e instanceof ErroGithub && e.tipo === 'entrada-invalida') {
          if (/fast.?forward/i.test(e.detalhe)) return 'nao-fast-forward';
          // É no PATCH da ref que as regras da branch (revisão, verificações) agem: um 422 que não é fast-forward e não
          // é "objeto inexistente" (erro nosso) não tem nada a ver com fotos, e sim com a proteção da branch.
          if (!/does not exist/i.test(e.detalhe)) throw new ErroGithub('branch-protegida', e.status, e.message, e.detalhe, e.operacao);
        }
        throw e;
      }
    },

    lerCommit,

    async subarvoreDoConteudo(arvoreRaiz) {
      const lido = await json<{ tree?: { path: string; type: string; sha: string }[] }>('GET', `${repo}/git/trees/${arvoreRaiz}`);
      const entrada = lido.dados.tree?.find((e) => e.path === 'content' && e.type === 'tree');
      return entrada ? sha(entrada.sha, lido) : null;
    },

    async historicoDoConteudo(limite) {
      const lido = await json<{ sha: string; commit: { message: string; author?: { date?: string } } }[]>(
        'GET',
        `${repo}/commits?sha=${encodeURIComponent(config.ramo)}&path=content&per_page=${limite}`,
      );
      if (!Array.isArray(lido.dados)) throw respostaInvalida(lido.status, 'Lista de commits inválida', lido.operacao);
      return lido.dados.map((c) => ({ sha: sha(c.sha, lido), mensagem: c.commit.message, data: c.commit.author?.date ?? '' }));
    },
  };
}
