import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serializarJson } from '../conteudo/escrever';
import type { Conteudo } from '../conteudo/esquemas';

/**
 * GitHub de mentira, em memória, só com o que a API do painel usa: ref, commits, árvores, blobs, histórico e a
 * consulta GraphQL do estado. Serve aos testes unitários e ao servidor local (`scripts/servir-painel.ts`).
 * Guarda objetos como o git: blobs, árvores aninhadas e commits, cada um com o seu SHA.
 */

type Entrada = { tipo: 'blob' | 'tree'; sha: string };
type Objeto =
  | { tipo: 'blob'; dados: Uint8Array }
  | { tipo: 'tree'; entradas: Record<string, Entrada> }
  | { tipo: 'commit'; arvore: string; pais: string[]; mensagem: string; data: string };

export type ChamadaGithub = { metodo: string; caminho: string; corpo: unknown };
export type ArquivosIniciais = Record<string, string | Uint8Array>;

export type GithubFalso = {
  /** Faz o papel do `fetch` da API do GitHub. */
  fetch: (entrada: string, init?: RequestInit) => Promise<Response>;
  chamadas: ChamadaGithub[];
  /** SHA do commit atual da branch. */
  cabeca(): string;
  /** Arquivos (caminho → bytes) de um commit; o atual por padrão. */
  arquivos(commit?: string): Record<string, Uint8Array>;
  texto(caminho: string, commit?: string): string | undefined;
  /** Um commit feito por outra pessoa, direto no repositório. */
  commitExterno(alteracoes: Record<string, string | null>, mensagem?: string): string;
  /** Roda `gancho` logo antes de atender uma chamada (ex.: um commit externo no meio da publicação). */
  antesDe(metodo: string, trecho: string, gancho: () => void, vezes?: number): void;
  /** Responde a próxima chamada que bater com o status dado, sem atendê-la. */
  falharProxima(metodo: string, trecho: string, status: number, corpo?: unknown, cabecalhos?: Record<string, string>): void;
  historico(): { sha: string; mensagem: string; data: string }[];
};

type Opcoes = {
  repo?: string;
  ramo?: string;
  token?: string;
  arquivos: ArquivosIniciais;
  agora?: () => number;
};

const sha1 = (texto: string | Uint8Array) => createHash('sha1').update(texto).digest('hex');
const bytesDeTexto = (texto: string) => new TextEncoder().encode(texto);

export function criarGithubFalso(opcoes: Opcoes): GithubFalso {
  const { repo = 'loja/catalogo', ramo = 'main', token = 'token-falso-so-para-testes', agora = () => Date.now() } = opcoes;
  const objetos = new Map<string, Objeto>();
  const chamadas: ChamadaGithub[] = [];
  const ganchos: { metodo: string; trecho: string; gancho: () => void; restam: number }[] = [];
  const falhas: { metodo: string; trecho: string; resposta: () => Response }[] = [];
  let cabeca = '';
  let sequencia = 0;

  const guardar = (objeto: Objeto): string => {
    const sha =
      objeto.tipo === 'blob'
        ? sha1(Buffer.concat([Buffer.from(`blob ${objeto.dados.length}\0`), Buffer.from(objeto.dados)]))
        : sha1(`${objeto.tipo} ${objeto.tipo === 'commit' ? (sequencia += 1) : ''} ${JSON.stringify(objeto)}`);
    objetos.set(sha, objeto);
    return sha;
  };
  const obter = <T extends Objeto['tipo']>(sha: string, tipo: T): Extract<Objeto, { tipo: T }> | undefined => {
    const objeto = objetos.get(sha);
    return objeto?.tipo === tipo ? (objeto as Extract<Objeto, { tipo: T }>) : undefined;
  };

  // Árvores como mapas aninhados, para editar caminhos e depois regravar de baixo para cima.
  type Nivel = Map<string, { tipo: 'blob'; sha: string } | { tipo: 'tree'; sha: string } | Nivel>;
  const carregar = (sha: string | null): Nivel => {
    const nivel: Nivel = new Map();
    const arvore = sha ? obter(sha, 'tree') : undefined;
    for (const [nome, entrada] of Object.entries(arvore?.entradas ?? {})) {
      nivel.set(nome, entrada.tipo === 'tree' ? carregar(entrada.sha) : { tipo: 'blob', sha: entrada.sha });
    }
    return nivel;
  };
  const regravar = (nivel: Nivel): string | null => {
    const entradas: Record<string, Entrada> = {};
    for (const [nome, item] of [...nivel].sort(([a], [b]) => a.localeCompare(b))) {
      if (item instanceof Map) {
        const sub = regravar(item);
        if (sub) entradas[nome] = { tipo: 'tree', sha: sub };
      } else {
        entradas[nome] = item;
      }
    }
    return Object.keys(entradas).length > 0 ? guardar({ tipo: 'tree', entradas }) : null;
  };
  const arvoreVazia = () => guardar({ tipo: 'tree', entradas: {} });
  const percorrer = (sha: string, prefixo = ''): Record<string, string> => {
    const lista: Record<string, string> = {};
    for (const [nome, entrada] of Object.entries(obter(sha, 'tree')?.entradas ?? {})) {
      if (entrada.tipo === 'tree') Object.assign(lista, percorrer(entrada.sha, `${prefixo}${nome}/`));
      else lista[`${prefixo}${nome}`] = entrada.sha;
    }
    return lista;
  };
  const construirArvore = (base: string | null, alteracoes: Record<string, { sha: string } | null>): string => {
    const raiz = carregar(base);
    for (const [caminho, valor] of Object.entries(alteracoes)) {
      const partes = caminho.split('/');
      let nivel = raiz;
      for (const parte of partes.slice(0, -1)) {
        let filho = nivel.get(parte);
        if (!(filho instanceof Map)) {
          filho = new Map();
          nivel.set(parte, filho);
        }
        nivel = filho;
      }
      const nome = partes[partes.length - 1];
      if (valor === null) nivel.delete(nome);
      else nivel.set(nome, { tipo: 'blob', sha: valor.sha });
    }
    return regravar(raiz) ?? arvoreVazia();
  };

  const commitar = (arvore: string, pais: string[], mensagem: string): string =>
    guardar({ tipo: 'commit', arvore, pais, mensagem, data: new Date(agora()).toISOString() });

  const iniciais: Record<string, { sha: string }> = {};
  for (const [caminho, conteudo] of Object.entries(opcoes.arquivos)) {
    iniciais[caminho] = { sha: guardar({ tipo: 'blob', dados: typeof conteudo === 'string' ? bytesDeTexto(conteudo) : conteudo }) };
  }
  cabeca = commitar(construirArvore(null, iniciais), [], 'Conteúdo inicial');

  const arquivosDoCommit = (commit: string) => {
    const arvore = obter(commit, 'commit')!.arvore;
    return Object.fromEntries(Object.entries(percorrer(arvore)).map(([caminho, sha]) => [caminho, obter(sha, 'blob')!.dados]));
  };

  const json = (corpo: unknown, status = 200, cabecalhos: Record<string, string> = {}) =>
    new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...cabecalhos } });
  const erro = (status: number, message: string) => json({ message, documentation_url: 'https://docs.github.com/rest' }, status);

  async function atender(entrada: string, init: RequestInit = {}): Promise<Response> {
    const url = new URL(entrada);
    const metodo = (init.method ?? 'GET').toUpperCase();
    const caminho = `${url.pathname}${url.search}`;

    // O corpo pode ser texto ou um fluxo (o proxy de fotos repassa o corpo sem ler).
    let bruto: Uint8Array = new Uint8Array();
    if (init.body) bruto = new Uint8Array(await new Response(init.body as BodyInit).arrayBuffer());
    let corpo: unknown = null;
    try {
      corpo = bruto.length > 0 ? JSON.parse(new TextDecoder().decode(bruto)) : null;
    } catch {
      corpo = null;
    }
    chamadas.push({ metodo, caminho, corpo });

    for (const g of ganchos) {
      if (g.restam > 0 && g.metodo === metodo && caminho.includes(g.trecho)) {
        g.restam -= 1;
        g.gancho();
      }
    }
    const falha = falhas.findIndex((f) => f.metodo === metodo && caminho.includes(f.trecho));
    if (falha >= 0) return falhas.splice(falha, 1)[0].resposta();

    const cabecalhos = new Headers(init.headers);
    if (!cabecalhos.get('user-agent')) return erro(403, 'Request forbidden by administrative rules. Please make sure your request has a User-Agent header.');
    const autorizacao = cabecalhos.get('authorization') ?? '';
    if (autorizacao !== `Bearer ${token}` && autorizacao !== `token ${token}`) return erro(401, 'Bad credentials');

    const base = `/repos/${repo}`;
    if (metodo === 'POST' && url.pathname === '/graphql') return graphql((corpo as { variables: Record<string, string> }).variables);
    if (!url.pathname.startsWith(`${base}/`)) return erro(404, 'Not Found');
    const resto = url.pathname.slice(base.length);
    const corpoObj = (corpo ?? {}) as Record<string, any>;

    if (metodo === 'GET' && resto === `/git/ref/heads/${ramo}`) {
      return json({ ref: `refs/heads/${ramo}`, object: { sha: cabeca, type: 'commit' } });
    }
    let achou = /^\/git\/commits\/([0-9a-f]{40})$/.exec(resto);
    if (metodo === 'GET' && achou) {
      const commit = obter(achou[1], 'commit');
      if (!commit) return erro(404, 'Not Found');
      return json({
        sha: achou[1],
        tree: { sha: commit.arvore },
        message: commit.mensagem,
        author: { date: commit.data },
        committer: { date: commit.data },
        parents: commit.pais.map((sha) => ({ sha })),
      });
    }
    achou = /^\/git\/trees\/([0-9a-f]{40})$/.exec(resto);
    if (metodo === 'GET' && achou) {
      const arvore = obter(achou[1], 'tree');
      if (!arvore) return erro(404, 'Not Found');
      if (url.searchParams.get('recursive')) {
        const lista = Object.entries(percorrer(achou[1])).map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha }));
        return json({ sha: achou[1], tree: lista, truncated: false });
      }
      const lista = Object.entries(arvore.entradas).map(([path, e]) => ({ path, mode: e.tipo === 'tree' ? '040000' : '100644', type: e.tipo, sha: e.sha }));
      return json({ sha: achou[1], tree: lista, truncated: false });
    }
    if (metodo === 'POST' && resto === '/git/blobs') {
      const base64Valido = typeof corpoObj.content === 'string' && corpoObj.content.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(corpoObj.content);
      if (corpoObj.encoding !== 'base64' || !base64Valido) return erro(422, 'Invalid request: content must be valid Base64');
      const dados = Uint8Array.from(Buffer.from(corpoObj.content, 'base64'));
      return json({ sha: guardar({ tipo: 'blob', dados }), url: '' }, 201);
    }
    if (metodo === 'POST' && resto === '/git/trees') {
      const base = typeof corpoObj.base_tree === 'string' ? corpoObj.base_tree : null;
      if (base && !obter(base, 'tree')) return erro(422, 'GitRPC::BadObjectState');
      const alteracoes: Record<string, { sha: string } | null> = {};
      const subarvores: Record<string, string> = {};
      for (const e of corpoObj.tree as Record<string, any>[]) {
        if (typeof e.path !== 'string' || !e.mode) return erro(422, 'Invalid tree entry');
        if (e.type === 'tree' && e.sha) {
          if (!obter(e.sha, 'tree')) return erro(422, 'GitRPC::BadObjectState');
          subarvores[e.path] = e.sha;
        } else if (e.sha === null) {
          alteracoes[e.path] = null;
        } else if (typeof e.content === 'string') {
          alteracoes[e.path] = { sha: guardar({ tipo: 'blob', dados: bytesDeTexto(e.content) }) };
        } else if (typeof e.sha === 'string') {
          if (!obter(e.sha, 'blob')) return erro(422, 'GitRPC::BadObjectState');
          alteracoes[e.path] = { sha: e.sha };
        } else {
          return erro(422, 'Invalid tree entry');
        }
      }
      let arvore = construirArvore(base, alteracoes);
      for (const [caminhoSub, sha] of Object.entries(subarvores)) {
        const raiz = carregar(arvore);
        const partes = caminhoSub.split('/');
        let nivel = raiz;
        for (const parte of partes.slice(0, -1)) {
          let filho = nivel.get(parte);
          if (!(filho instanceof Map)) {
            filho = new Map();
            nivel.set(parte, filho);
          }
          nivel = filho;
        }
        nivel.set(partes[partes.length - 1], carregar(sha));
        arvore = regravar(raiz) ?? arvoreVazia();
      }
      return json({ sha: arvore, tree: [] }, 201);
    }
    if (metodo === 'POST' && resto === '/git/commits') {
      if (!obter(corpoObj.tree, 'tree') || typeof corpoObj.message !== 'string') return erro(422, 'Invalid commit');
      const pais = (corpoObj.parents ?? []) as string[];
      if (pais.some((p) => !obter(p, 'commit'))) return erro(422, 'Invalid parent');
      return json({ sha: commitar(corpoObj.tree, pais, corpoObj.message) }, 201);
    }
    if (metodo === 'PATCH' && resto === `/git/refs/heads/${ramo}`) {
      const novo = corpoObj.sha as string;
      if (!obter(novo, 'commit')) return erro(422, 'Object does not exist');
      if (!corpoObj.force && !ehAncestral(cabeca, novo)) return erro(422, 'Update is not a fast forward');
      cabeca = novo;
      return json({ ref: `refs/heads/${ramo}`, object: { sha: cabeca, type: 'commit' } });
    }
    if (metodo === 'GET' && resto === '/commits') {
      const filtro = url.searchParams.get('path');
      const limite = Number(url.searchParams.get('per_page') ?? 30);
      const lista = historicoCompleto()
        .filter((c) => !filtro || mudouCaminho(c.sha, filtro))
        .slice(0, limite)
        .map((c) => ({ sha: c.sha, commit: { message: c.mensagem, author: { date: c.data }, committer: { date: c.data } } }));
      return json(lista);
    }
    return erro(404, 'Not Found');
  }

  function ehAncestral(possivelAncestral: string, commit: string): boolean {
    for (let atual: string | undefined = commit; atual; atual = obter(atual, 'commit')?.pais[0]) {
      if (atual === possivelAncestral) return true;
    }
    return false;
  }
  function historicoCompleto() {
    const lista: { sha: string; mensagem: string; data: string }[] = [];
    for (let atual: string | undefined = cabeca; atual; atual = obter(atual, 'commit')?.pais[0]) {
      const c = obter(atual, 'commit')!;
      lista.push({ sha: atual, mensagem: c.mensagem, data: c.data });
    }
    return lista;
  }
  /** O commit mudou algo sob `caminho` em relação ao pai? */
  function mudouCaminho(commit: string, caminho: string): boolean {
    const c = obter(commit, 'commit')!;
    const pega = (arvore: string | undefined) =>
      Object.entries(arvore ? percorrer(arvore) : {})
        .filter(([p]) => p === caminho || p.startsWith(`${caminho}/`))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([p, s]) => `${p}=${s}`)
        .join('\n');
    return pega(c.arvore) !== pega(c.pais[0] ? obter(c.pais[0], 'commit')?.arvore : undefined);
  }

  /** A consulta do estado (ver `github.ts`): ref, árvore do commit e o texto dos JSON de `content/` e `content/produtos/`. */
  function graphql(variaveis: Record<string, string>): Response {
    const commit = obter(cabeca, 'commit')!;
    const subarvore = (expressao: string) => {
      const [, caminho] = expressao.split(':');
      let sha: string | undefined = commit.arvore;
      for (const parte of caminho.split('/').filter(Boolean)) {
        const entrada: Entrada | undefined = obter(sha!, 'tree')?.entradas[parte];
        sha = entrada?.tipo === 'tree' ? entrada.sha : undefined;
        if (!sha) return null;
      }
      return {
        entries: Object.entries(obter(sha!, 'tree')!.entradas).map(([name, e]) => ({
          name,
          type: e.tipo,
          object: e.tipo === 'blob' ? { text: new TextDecoder().decode(obter(e.sha, 'blob')!.dados), isTruncated: false } : {},
        })),
      };
    };
    return json({
      data: {
        repository: {
          ref: { target: { oid: cabeca, tree: { oid: commit.arvore } } },
          conteudo: subarvore(variaveis.conteudo),
          produtos: subarvore(variaveis.produtos),
        },
      },
    });
  }

  return {
    fetch: atender,
    chamadas,
    cabeca: () => cabeca,
    arquivos: (commit = cabeca) => arquivosDoCommit(commit),
    texto: (caminho, commit = cabeca) => {
      const dados = arquivosDoCommit(commit)[caminho];
      return dados ? new TextDecoder().decode(dados) : undefined;
    },
    commitExterno(alteracoes, mensagem = 'Alteração feita direto no repositório') {
      const mudancas: Record<string, { sha: string } | null> = {};
      for (const [caminho, texto] of Object.entries(alteracoes)) {
        mudancas[caminho] = texto === null ? null : { sha: guardar({ tipo: 'blob', dados: bytesDeTexto(texto) }) };
      }
      cabeca = commitar(construirArvore(obter(cabeca, 'commit')!.arvore, mudancas), [cabeca], mensagem);
      return cabeca;
    },
    antesDe(metodo, trecho, gancho, vezes = 1) {
      ganchos.push({ metodo, trecho, gancho, restam: vezes });
    },
    falharProxima(metodo, trecho, status, corpo = { message: 'Falha simulada' }, cabecalhos = {}) {
      falhas.push({ metodo, trecho, resposta: () => json(corpo, status, cabecalhos) });
    },
    historico: historicoCompleto,
  };
}

/** Os arquivos de `content/` de um conteúdo em memória, como estariam no repositório (fotos com bytes de mentira). */
export function arquivosDeConteudo(conteudo: Conteudo): ArquivosIniciais {
  const arquivos: ArquivosIniciais = {
    'content/config.json': serializarJson(conteudo.config),
    'content/linhas.json': serializarJson(conteudo.linhas),
    'content/categorias.json': serializarJson(conteudo.categorias),
    'content/cores.json': serializarJson(conteudo.cores),
  };
  for (const produto of conteudo.produtos) {
    arquivos[`content/produtos/${produto.id}.json`] = serializarJson(produto);
    for (const foto of produto.fotos) arquivos[`content/fotos/${foto.arquivo}`] = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  }
  return arquivos;
}

/** Os arquivos reais de uma pasta `content/` do disco (o servidor local parte do conteúdo do projeto). */
export function arquivosDoDisco(dir: string): ArquivosIniciais {
  const arquivos: ArquivosIniciais = {};
  const percorrer = (pasta: string, prefixo: string) => {
    for (const entrada of fs.readdirSync(pasta, { withFileTypes: true })) {
      const caminho = path.join(pasta, entrada.name);
      if (entrada.isDirectory()) percorrer(caminho, `${prefixo}${entrada.name}/`);
      else arquivos[`${prefixo}${entrada.name}`] = entrada.name.endsWith('.json') ? fs.readFileSync(caminho, 'utf8') : new Uint8Array(fs.readFileSync(caminho));
    }
  };
  percorrer(dir, 'content/');
  return arquivos;
}
