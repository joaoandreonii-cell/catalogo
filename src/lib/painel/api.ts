import type { CodigoErro, CorpoErro, EstadoApi, ItemHistorico, PedidoPublicar, RespostaSha } from '../api/tipos';

/** Os códigos da API, mais dois que nascem no navegador: `rede` (sem resposta) e `resposta` (algo que não é da API). */
export type CodigoDoCliente = CodigoErro | 'rede' | 'resposta';

/** Um erro da API do painel, já com a mensagem em português que a tela mostra como está. */
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: CodigoDoCliente,
    mensagem: string,
    /** Só no 409 de `/api/publicar`. */
    readonly conflitos: string[] = [],
    /** Segundos até poder tentar de novo (`Retry-After` do 429). */
    readonly esperarS: number | null = null,
  ) {
    super(mensagem);
    this.name = 'ErroDaApi';
  }

  /** A sessão acabou (e não foi uma senha errada): a tela volta para `/admin/entrar` e o rascunho fica guardado. */
  get sessaoExpirada(): boolean {
    return this.status === 401 && this.codigo === 'nao-autenticado';
  }

  /** Sem internet ou erro do servidor: vale oferecer "Tentar de novo". */
  get repetivel(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

export type VersaoNoAr = { commit: string | null; geradoEm: string };

export type ClienteApi = {
  login(senha: string): Promise<void>;
  logout(): Promise<void>;
  estado(): Promise<EstadoApi>;
  /** Envia uma foto já reduzida, em Base64, e devolve o SHA do blob no GitHub. */
  enviarFoto(base64: string): Promise<string>;
  publicar(pedido: PedidoPublicar): Promise<string>;
  historico(): Promise<ItemHistorico[]>;
  restaurar(sha: string): Promise<string>;
  /** O `/versao.json` do site publicado: o commit que está no ar. */
  versao(): Promise<VersaoNoAr>;
};

export type Buscar = (entrada: string, init?: RequestInit) => Promise<Response>;

const MENSAGEM_REDE = 'Sem conexão com o servidor. Confira a internet e tente de novo.';
const MENSAGEM_RESPOSTA = 'O servidor respondeu algo inesperado. Tente de novo.';

/**
 * Faz o pedido e transforma a recusa num `ErroDaApi` com a mensagem do servidor. A API da tela Clientes e a do site também usam.
 * `keepalive` deixa o pedido terminar mesmo que a página seja fechada ou o celular troque de aplicativo (o corpo vai até 64 KB).
 */
export async function pedirNaApi(buscar: Buscar, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown, opcoes: { keepalive?: boolean } = {}): Promise<Response> {
  const init: RequestInit = { method: metodo, credentials: 'same-origin', cache: 'no-store' };
  if (opcoes.keepalive) init.keepalive = true;
  if (corpo !== undefined) {
    init.headers = { 'content-type': 'application/json' };
    init.body = JSON.stringify(corpo);
  }
  let resposta: Response;
  try {
    resposta = await buscar(caminho, init);
  } catch {
    throw new ErroDaApi(0, 'rede', MENSAGEM_REDE);
  }
  if (resposta.ok) return resposta;
  let erro: Partial<CorpoErro> = {};
  try {
    erro = (await resposta.json()) as Partial<CorpoErro>;
  } catch {
    erro = {};
  }
  const esperar = Number(resposta.headers.get('retry-after'));
  throw new ErroDaApi(
    resposta.status,
    erro.erro ?? 'resposta',
    erro.mensagem ?? MENSAGEM_RESPOSTA,
    Array.isArray(erro.conflitos) ? erro.conflitos : [],
    Number.isFinite(esperar) && esperar > 0 ? esperar : null,
  );
}

export async function lerJsonDaApi<T>(resposta: Response): Promise<T> {
  try {
    return (await resposta.json()) as T;
  } catch {
    throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
  }
}

export function criarClienteApi(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ClienteApi {
  const pedir = (metodo: 'GET' | 'POST', caminho: string, corpo?: unknown) => pedirNaApi(buscar, metodo, caminho, corpo);
  const lerJson = lerJsonDaApi;

  const sha = async (resposta: Response): Promise<string> => {
    const { sha: valor } = await lerJson<Partial<RespostaSha>>(resposta);
    if (typeof valor !== 'string') throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
    return valor;
  };

  return {
    async login(senha) {
      await pedir('POST', '/api/login', { senha });
    },
    async logout() {
      await pedir('POST', '/api/logout');
    },
    async estado() {
      return lerJson<EstadoApi>(await pedir('GET', '/api/estado'));
    },
    async enviarFoto(base64) {
      return sha(await pedir('POST', '/api/blob', { content: base64, encoding: 'base64' }));
    },
    async publicar(pedido) {
      return sha(await pedir('POST', '/api/publicar', pedido));
    },
    async historico() {
      return lerJson<ItemHistorico[]>(await pedir('GET', '/api/historico'));
    },
    async restaurar(alvo) {
      return sha(await pedir('POST', '/api/restaurar', { sha: alvo }));
    },
    async versao() {
      return lerJson<VersaoNoAr>(await pedir('GET', `/versao.json?t=${Date.now()}`));
    },
  };
}
