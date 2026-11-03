import { createHash } from 'node:crypto';
import type { ClienteDoPainel, EstadoApi } from '../api/tipos';
import type { ArquivosIniciais } from '../api/teste-github';
import type { DadosDoCliente } from '../clientes/dados';
import type { Conteudo } from '../conteudo/esquemas';
import { conteudoExemplo } from '../conteudo/exemplo';
import type { Precos } from '../precos/esquema';
import { prepararBanco } from '../api/banco';
import { inserirCliente } from '../api/clientes-no-banco';
import { gravarPedido } from '../api/pedidos-no-banco';
import { tratarApi } from '../api/roteador';
import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../pedido/copia';
import { criarAmbienteComGithub, ORIGEM_DE_TESTE, SENHA_DE_TESTE } from '../api/teste-api';
import type { Ambiente } from '../api/ambiente';
import { criarClienteApi, type ClienteApi } from './api';
import { criarApiDeClientes, type ApiDeClientes } from './api-clientes';
import { lerBase, type Base } from './base';

export { SENHA_DE_TESTE };

type AmbienteComGithub = Awaited<ReturnType<typeof criarAmbienteComGithub>>;

export type ServidorDeTeste = AmbienteComGithub & {
  /** O `fetch` do navegador: fala com a API de verdade (`tratarApi`) sobre o GitHub simulado, com o cookie de sessão guardado. */
  buscar: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** Um cliente da API ligado a `buscar`. */
  api: ClienteApi;
  /** A API da tela Clientes ligada a `buscar` (o banco é o D1 de mentira do ambiente). */
  clientes: ApiDeClientes;
  /** Grava direto no banco um pedido de cadastro pendente, como se tivesse vindo do site (fase 8b2). */
  pedidoDeCadastro(dados: DadosDoCliente): Promise<ClienteDoPainel>;
  /** Grava direto no banco um pedido do cliente, como se ele o tivesse mandado pelo site (fase 8c); devolve o número. */
  pedidoDoCliente(clienteId: number, enviadoEm?: number): Promise<number>;
  /** O commit que o `/versao.json` mostra (começa igual à cabeça do repositório; os testes o mudam para simular o build). */
  versaoNoAr: { commit: string | null };
  /** O cookie de sessão que o "navegador" guardou, ou `''`. */
  cookie(): string;
  /** Faz o login com a senha de teste. */
  entrar(): Promise<void>;
};

/** Um navegador e um servidor de mentira ligados: só para os testes do painel (pode usar o Node). */
export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras: Partial<Ambiente> = {}): Promise<ServidorDeTeste> {
  const ambiente = await criarAmbienteComGithub(arquivos, extras);
  let cookie = '';
  let pedidosGravados = 0;
  const versaoNoAr: { commit: string | null } = { commit: ambiente.github.cabeca() };
  const buscar: ServidorDeTeste['buscar'] = async (entrada, init) => {
    const url = new URL(entrada, ORIGEM_DE_TESTE);
    if (url.pathname === '/versao.json') return Response.json({ commit: versaoNoAr.commit, geradoEm: new Date(ambiente.deps.agora()).toISOString() });
    const cabecalhos = new Headers(init?.headers);
    cabecalhos.set('origin', ORIGEM_DE_TESTE);
    if (cookie) cabecalhos.set('cookie', cookie);
    const resposta = await tratarApi(new Request(url, { method: init?.method, headers: cabecalhos, body: init?.body }), ambiente.deps);
    const definido = resposta.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('ra_sessao=;') ? '' : definido.split(';')[0];
    return resposta;
  };
  const api = criarClienteApi(buscar);
  return {
    ...ambiente,
    buscar,
    api,
    clientes: criarApiDeClientes(buscar),
    async pedidoDeCadastro(dados) {
      await prepararBanco(ambiente.banco);
      return inserirCliente(ambiente.banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: ambiente.deps.agora() });
    },
    async pedidoDoCliente(clienteId, enviadoEm = ambiente.deps.agora()) {
      await prepararBanco(ambiente.banco);
      const copia: CopiaDoPedido = { versao: VERSAO_DA_COPIA, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
      return gravarPedido(ambiente.banco, { clienteId, identificador: `pedido-de-teste-${++pedidosGravados}-${enviadoEm}`, enviadoEm, copia });
    },
    versaoNoAr,
    cookie: () => cookie,
    entrar: () => api.login(SENHA_DE_TESTE),
  };
}

const shaDeMentira = (texto: string) => createHash('sha1').update(texto).digest('hex');

/**
 * Um `EstadoApi` montado à mão a partir de um conteúdo (SHAs de mentira, um por arquivo), para os testes que não precisam de
 * servidor. Com `precos`, o repositório também tem `content/precos.json`.
 */
export function estadoDeConteudo(conteudo: Conteudo, sha = 'a'.repeat(40), precos?: Precos): EstadoApi {
  const arquivos: Record<string, string> = {};
  for (const caminho of ['config', 'linhas', 'categorias', 'cores']) arquivos[`content/${caminho}.json`] = shaDeMentira(caminho);
  if (precos) arquivos['content/precos.json'] = shaDeMentira('precos');
  for (const produto of conteudo.produtos) {
    arquivos[`content/produtos/${produto.id}.json`] = shaDeMentira(`produto:${produto.id}`);
    for (const foto of produto.fotos) arquivos[`content/fotos/${foto.arquivo}`] = shaDeMentira(`foto:${foto.arquivo}`);
  }
  for (const linha of conteudo.linhas) if (linha.fotoAbertura) arquivos[`content/fotos/${linha.fotoAbertura}`] = shaDeMentira(`foto:${linha.fotoAbertura}`);
  return {
    sha,
    arquivos,
    conteudo: {
      config: conteudo.config,
      linhas: conteudo.linhas,
      categorias: conteudo.categorias,
      cores: conteudo.cores,
      // Na ordem dos nomes de arquivo, como a API monta (`montarConteudo`).
      produtos: [...conteudo.produtos].sort((a, b) => (`${a.id}.json` < `${b.id}.json` ? -1 : 1)),
      ...(precos ? { precos } : {}),
    },
  };
}

/** A `Base` do conteúdo de exemplo (ou de outro conteúdo, com ou sem preços), já validada. */
export function baseDeConteudo(conteudo: Conteudo = conteudoExemplo(), sha = 'a'.repeat(40), precos?: Precos): Base {
  const { base, problemas } = lerBase(estadoDeConteudo(conteudo, sha, precos));
  if (!base) throw new Error(`Conteúdo de teste inválido: ${JSON.stringify(problemas)}`);
  return base;
}

/**
 * O catálogo publicado depois de alguém mexer nele: o conteúdo (e, com `precos`, os preços) muda, e cada arquivo alterado
 * ou removido ganha (ou perde) o SHA.
 */
export function evoluirBase(
  base: Base,
  {
    mudar = () => {},
    precos = base.precos,
    alterados = [],
    removidos = [],
    sha = 'b'.repeat(40),
  }: { mudar?: (c: Conteudo) => void; precos?: Precos; alterados?: string[]; removidos?: string[]; sha?: string },
): Base {
  const conteudo: Conteudo = JSON.parse(JSON.stringify(base.conteudo));
  mudar(conteudo);
  const arquivos = { ...base.arquivos };
  for (const caminho of alterados) arquivos[caminho] = shaDeMentira(`novo:${caminho}:${sha}`);
  for (const caminho of removidos) delete arquivos[caminho];
  return { sha, arquivos, conteudo, precos };
}
