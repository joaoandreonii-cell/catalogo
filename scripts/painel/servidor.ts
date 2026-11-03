import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ProdutoIndice } from '../../src/lib/conteudo/indice';
import { lerDadosDoCliente } from '../../src/lib/clientes/dados';
import type { Ambiente, Dependencias } from '../../src/lib/api/ambiente';
import { prepararBanco } from '../../src/lib/api/banco';
import { inserirCliente, obterCliente } from '../../src/lib/api/clientes-no-banco';
import { URL_DO_RESEND } from '../../src/lib/api/email';
import { gravarPedido } from '../../src/lib/api/pedidos-no-banco';
import { tratarApi } from '../../src/lib/api/roteador';
import { gerarHashSenha, ITERACOES_MINIMAS } from '../../src/lib/api/senha';
import { criarD1Falso } from '../../src/lib/api/teste-d1';
import { criarResendFalso, type ResendFalso } from '../../src/lib/api/teste-email';
import { criarKvFalso } from '../../src/lib/api/teste-kv';
import { criarGithubFalso, type ArquivosIniciais, type GithubFalso } from '../../src/lib/api/teste-github';
import { criarTurnstileFalso } from '../../src/lib/api/teste-turnstile';
import { URL_DO_TURNSTILE } from '../../src/lib/api/turnstile';
import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../../src/lib/pedido/copia';
import { servirEstatico } from '../servidor/estatico';

export type OpcoesDoServidor = {
  /** Pasta do site estático (`out/`). */
  raiz: string;
  /** 0 escolhe uma porta livre. */
  porta: number;
  senha: string;
  /** Os arquivos de `content/` do repositório de mentira. */
  arquivos: ArquivosIniciais;
  /** Quanto o "build" demora para colocar uma publicação no ar em `/versao.json`. */
  atrasoDoBuildMs?: number;
  /**
   * Liga `/__teste/*`: ver o que há no repositório de mentira, baixar um arquivo dele, simular um commit de outra pessoa, ler
   * a caixa de saída dos e-mails, criar um pedido de cadastro pendente (como se tivesse vindo do site) e gravar um pedido de um
   * cliente (como se ele o tivesse mandado pelo WhatsApp).
   */
  rotasDeTeste?: boolean;
};

export type ServidorDoPainel = { url: string; github: GithubFalso; resend: ResendFalso; fechar: () => Promise<void> };

const TOKEN = 'token-falso-do-servidor-local';
const CHAVE_DO_RESEND = 'chave-falsa-do-servidor-local';
const SEGREDO_DO_TURNSTILE = 'segredo-falso-do-turnstile-local';

/**
 * A API de verdade (`src/lib/api`) atrás de um servidor Node, com o GitHub, o KV, o D1 e o Resend de mentira (os e-mails
 * ficam numa caixa de saída em memória). Serve `out/` e simula o build em `/versao.json`.
 */
export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise<ServidorDoPainel> {
  const { atrasoDoBuildMs = 0, rotasDeTeste = false } = opcoes;
  const github = criarGithubFalso({ arquivos: opcoes.arquivos, token: TOKEN });
  const resend = criarResendFalso(CHAVE_DO_RESEND);
  const banco = criarD1Falso();
  const turnstile = criarTurnstileFalso(SEGREDO_DO_TURNSTILE);
  const env: Ambiente = {
    ADMIN_SENHA_HASH: await gerarHashSenha(opcoes.senha, ITERACOES_MINIMAS),
    SESSAO_SEGREDO: randomBytes(32).toString('base64'),
    GITHUB_TOKEN: TOKEN,
    GITHUB_REPO: 'loja/catalogo',
    GITHUB_BRANCH: 'main',
    GITHUB_API_URL: 'https://github.invalid',
    LIMITES: criarKvFalso(),
    DB: banco,
    RESEND_API_KEY: CHAVE_DO_RESEND,
    CLIENTE_SEGREDO: randomBytes(32).toString('base64'),
    TURNSTILE_SECRET: SEGREDO_DO_TURNSTILE,
  };
  const config = JSON.parse(String(opcoes.arquivos['content/config.json'])) as { loja: Dependencias['loja'] };
  // Como no deploy: os preços são os do `content/precos.json` de quando o servidor subiu (publicar pelo painel não os muda aqui).
  const precos = opcoes.arquivos['content/precos.json']
    ? (JSON.parse(String(opcoes.arquivos['content/precos.json'])) as { precos: Dependencias['precos'] }).precos
    : {};
  const deps: Dependencias = {
    env,
    loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
    precos,
    // Como no deploy: o catálogo é o `catalogo.json` do `out/` que o servidor serve.
    catalogo: async () => (JSON.parse(fs.readFileSync(path.join(opcoes.raiz, 'catalogo.json'), 'utf8')) as { produtos: ProdutoIndice[] }).produtos,
    fetch: (url, init) => {
      if (url === URL_DO_RESEND) return resend.fetch(url, init);
      if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
      return github.fetch(url, init);
    },
    agora: () => Date.now(),
    esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
    adiar: (tarefa) => void tarefa.catch((e: unknown) => console.error('Falha numa tarefa adiada:', e instanceof Error ? e.message : e)),
  };

  let pedidosDeTeste = 0;

  // O "build": quando a branch avança, `/versao.json` passa a mostrar o commit novo depois do atraso.
  let versaoNoAr = { commit: github.cabeca(), geradoEm: new Date().toISOString() };
  let ultimaCabeca = github.cabeca();
  const acompanharBuild = () => {
    if (github.cabeca() === ultimaCabeca) return;
    ultimaCabeca = github.cabeca();
    const commit = ultimaCabeca;
    setTimeout(() => {
      versaoNoAr = { commit, geradoEm: new Date().toISOString() };
    }, atrasoDoBuildMs);
  };

  const paraRequisicao = (req: http.IncomingMessage): Request => {
    const cabecalhos = new Headers();
    for (const [nome, valor] of Object.entries(req.headers)) if (valor !== undefined) cabecalhos.set(nome, Array.isArray(valor) ? valor.join(', ') : valor);
    const temCorpo = req.method !== 'GET' && req.method !== 'HEAD';
    return new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: cabecalhos,
      ...(temCorpo ? { body: Readable.toWeb(req) as ReadableStream<Uint8Array>, duplex: 'half' } : {}),
    } as RequestInit);
  };

  const responder = async (res: http.ServerResponse, resposta: Response) => {
    const cabecalhos: Record<string, string | string[]> = {};
    resposta.headers.forEach((valor, nome) => {
      if (nome !== 'set-cookie') cabecalhos[nome] = valor;
    });
    const cookies = resposta.headers.getSetCookie();
    if (cookies.length > 0) cabecalhos['set-cookie'] = cookies;
    res.writeHead(resposta.status, cabecalhos);
    res.end(Buffer.from(await resposta.arrayBuffer()));
  };

  const json = (res: http.ServerResponse, corpo: unknown, status = 200) =>
    responder(res, new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }));

  const servidor = http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      if (pathname === '/versao.json') return await json(res, versaoNoAr);
      if (pathname.startsWith('/api/')) {
        await responder(res, await tratarApi(paraRequisicao(req), deps));
        acompanharBuild();
        return;
      }
      if (rotasDeTeste && pathname === '/__teste/arquivos') {
        const texto = (dados: Uint8Array) => (dados.length < 4096 ? new TextDecoder().decode(dados) : `[${dados.length} bytes]`);
        return await json(res, {
          sha: github.cabeca(),
          arquivos: Object.fromEntries(Object.entries(github.arquivos()).map(([caminho, dados]) => [caminho, texto(dados)])),
          historico: github.historico(),
        });
      }
      if (rotasDeTeste && pathname === '/__teste/arquivo') {
        // Os bytes de um arquivo do repositório de mentira, como estão na branch agora (para o teste abrir a foto publicada).
        const dados = github.arquivos()[new URL(req.url ?? '/', 'http://localhost').searchParams.get('caminho') ?? ''];
        if (!dados) return void res.writeHead(404).end();
        return void res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' }).end(Buffer.from(dados));
      }
      if (rotasDeTeste && pathname === '/__teste/commit-externo' && req.method === 'POST') {
        const corpo = (await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).json()) as { alteracoes: Record<string, string | null>; mensagem?: string };
        const sha = github.commitExterno(corpo.alteracoes, corpo.mensagem);
        acompanharBuild();
        return await json(res, { sha });
      }
      if (rotasDeTeste && pathname === '/__teste/emails') return await json(res, resend.enviados());
      if (rotasDeTeste && pathname === '/__teste/cliente-pendente' && req.method === 'POST') {
        // Um pedido de cadastro como o do site (fase 8b2), com o e-mail já confirmado: vai direto para o banco.
        const dados = lerDadosDoCliente(await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).json());
        if (!dados) return await json(res, { erro: 'dados inválidos' }, 400);
        await prepararBanco(banco);
        const cliente = await inserirCliente(banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: Date.now() });
        return await json(res, { id: cliente.id });
      }
      if (rotasDeTeste && pathname === '/__teste/pedido-do-cliente' && req.method === 'POST') {
        // Um pedido que o cliente mandou pelo site (fase 8c), gravado direto no banco: as capturas da tela Clientes mostram o "Último pedido".
        const texto = await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).text();
        let corpo: { clienteId?: unknown; enviadoEm?: unknown } | null = null;
        try {
          const lido: unknown = JSON.parse(texto);
          if (typeof lido === 'object' && lido !== null && !Array.isArray(lido)) corpo = lido;
        } catch {
          // fica null: 400 abaixo
        }
        if (corpo === null) return await json(res, { erro: 'o corpo tem de ser um objeto JSON' }, 400);
        if (typeof corpo.clienteId !== 'number' || !Number.isSafeInteger(corpo.clienteId) || corpo.clienteId < 1) return await json(res, { erro: 'clienteId inválido' }, 400);
        // `enviadoEm` fora do que uma data aceita (texto, negativo, quebrado, absurdo) vira 400, e não "agora" em silêncio nem uma lista de clientes que quebra.
        if (corpo.enviadoEm !== undefined && (typeof corpo.enviadoEm !== 'number' || !Number.isSafeInteger(corpo.enviadoEm) || corpo.enviadoEm < 1 || Number.isNaN(new Date(corpo.enviadoEm).getTime())))
          return await json(res, { erro: 'enviadoEm inválido' }, 400);
        const enviadoEm = corpo.enviadoEm ?? Date.now();
        await prepararBanco(banco);
        if ((await obterCliente(banco, corpo.clienteId)) === null) return await json(res, { erro: 'cliente inexistente' }, 400);
        const copia: CopiaDoPedido = { versao: VERSAO_DA_COPIA, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
        const numero = await gravarPedido(banco, { clienteId: corpo.clienteId, identificador: `pedido-de-teste-${++pedidosDeTeste}-${enviadoEm}`, enviadoEm, copia });
        return await json(res, { numero });
      }
      servirEstatico(opcoes.raiz, req, res);
    } catch (e) {
      console.error('Falha no servidor local:', e instanceof Error ? e.message : e);
      res.writeHead(500).end();
    }
  });

  await new Promise<void>((resolver) => servidor.listen(opcoes.porta, '127.0.0.1', resolver));
  const { port } = servidor.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    github,
    resend,
    fechar: () =>
      new Promise((resolver) => {
        servidor.closeAllConnections();
        servidor.close(() => resolver());
      }),
  };
}
