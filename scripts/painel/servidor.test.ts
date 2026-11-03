import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO } from '../../src/lib/clientes/teste-clientes';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../../src/lib/clientes/turnstile';
import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
import { arquivosDeConteudo } from '../../src/lib/api/teste-github';
import type { EstadoApi } from '../../src/lib/api/tipos';
import { iniciarServidorDoPainel, type ServidorDoPainel } from './servidor';

const SENHA = 'senha-de-teste-12345';
let raiz: string;
let servidor: ServidorDoPainel | null = null;

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'painel-'));
  fs.writeFileSync(path.join(raiz, 'index.html'), '<h1>site</h1>');
  fs.writeFileSync(path.join(raiz, 'versao.json'), '{"commit":"do-build-real"}');
  fs.mkdirSync(path.join(raiz, 'admin'));
  fs.writeFileSync(path.join(raiz, 'admin.html'), '<h1>painel</h1>');
});

afterEach(async () => {
  await servidor?.fechar();
  servidor = null;
  fs.rmSync(raiz, { recursive: true, force: true });
});

async function subir(extras: Partial<Parameters<typeof iniciarServidorDoPainel>[0]> = {}) {
  servidor = await iniciarServidorDoPainel({ raiz, porta: 0, senha: SENHA, arquivos: arquivosDeConteudo(conteudoExemplo()), ...extras });
  const url = servidor.url;
  const chamar = (caminho: string, init: RequestInit & { cookie?: string } = {}) => {
    const { cookie, ...resto } = init;
    return fetch(`${url}${caminho}`, { ...resto, headers: { origin: url, 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...resto.headers } });
  };
  const entrar = async () => {
    const r = await chamar('/api/login', { method: 'POST', body: JSON.stringify({ senha: SENHA }) });
    return (r.headers.getSetCookie()[0] ?? '').split(';')[0];
  };
  return { url, chamar, entrar, github: servidor.github };
}

describe('servidor local do painel', () => {
  it('serve o site estático, com o 404 do próprio servidor', async () => {
    const { url } = await subir();
    expect(await (await fetch(`${url}/`)).text()).toBe('<h1>site</h1>');
    expect(await (await fetch(`${url}/admin`)).text()).toBe('<h1>painel</h1>');
    expect((await fetch(`${url}/nao-existe`)).status).toBe(404);
  });

  it('só escuta no próprio computador', async () => {
    const { url } = await subir();
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('login → estado → publicar → histórico, pela rede, com o cookie de verdade', async () => {
    const { chamar, github } = await subir();
    expect((await chamar('/api/estado')).status).toBe(401);
    const errada = await chamar('/api/login', { method: 'POST', body: JSON.stringify({ senha: 'senha-errada-123' }) });
    expect(errada.status).toBe(401);

    const login = await chamar('/api/login', { method: 'POST', body: JSON.stringify({ senha: SENHA }) });
    expect(login.status).toBe(204);
    const setCookie = login.headers.getSetCookie()[0];
    expect(setCookie).toMatch(/^ra_sessao=\d+\.[A-Za-z0-9_-]+; Max-Age=604800; Path=\/; HttpOnly; Secure; SameSite=Strict$/);
    const cookie = setCookie.split(';')[0];

    const estado = (await (await chamar('/api/estado', { cookie })).json()) as EstadoApi;
    expect(estado.sha).toBe(github.cabeca());
    const publicar = await chamar('/api/publicar', {
      method: 'POST',
      cookie,
      body: JSON.stringify({
        mensagem: 'Painel: muda configurações',
        arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{"novo":true}', shaOriginal: estado.arquivos['content/config.json'] }],
      }),
    });
    expect(publicar.status).toBe(200);
    expect(github.texto('content/config.json')).toBe('{"novo":true}');
    const historico = (await (await chamar('/api/historico', { cookie })).json()) as { mensagem: string }[];
    expect(historico[0].mensagem).toBe('Painel: muda configurações');
  });

  it('repassa o corpo da foto em fluxo até o GitHub de mentira', async () => {
    const { chamar, entrar, github } = await subir();
    const cookie = await entrar();
    const r = await chamar('/api/blob', { method: 'POST', cookie, body: JSON.stringify({ content: btoa('foto de teste'), encoding: 'base64' }) });
    expect(r.status).toBe(200);
    expect((await r.json()).sha).toMatch(/^[0-9a-f]{40}$/);
    expect(github.chamadas.at(-1)).toMatchObject({ metodo: 'POST', corpo: { content: btoa('foto de teste') } });
  });

  it('o Origin de outro site é recusado também pela rede', async () => {
    const { chamar, entrar } = await subir();
    const cookie = await entrar();
    const r = await chamar('/api/publicar', { method: 'POST', cookie, headers: { origin: 'http://evil.test' }, body: '{}' });
    expect(r.status).toBe(403);
  });

  it('/versao.json é o do repositório de mentira (não o do build real) e só avança depois do atraso do build', async () => {
    const { url, chamar, entrar, github } = await subir({ atrasoDoBuildMs: 150 });
    const inicial = github.cabeca();
    expect(await (await fetch(`${url}/versao.json`)).json()).toMatchObject({ commit: inicial });
    const cookie = await entrar();
    const estado = (await (await chamar('/api/estado', { cookie })).json()) as EstadoApi;
    const r = await chamar('/api/publicar', {
      method: 'POST',
      cookie,
      body: JSON.stringify({ mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] }),
    });
    const { sha } = await r.json();
    expect((await (await fetch(`${url}/versao.json`)).json()).commit).toBe(inicial);
    await expect.poll(async () => (await (await fetch(`${url}/versao.json`)).json()).commit, { timeout: 3000 }).toBe(sha);
    expect((await fetch(`${url}/versao.json`)).headers.get('cache-control')).toBe('no-store');
  });

  it('as rotas /__teste ficam desligadas por padrão', async () => {
    const { url } = await subir();
    expect((await fetch(`${url}/__teste/arquivos`)).status).toBe(404);
  });

  it('/__teste/arquivo entrega os bytes de um arquivo do repositório, sem cache, e 404 para o que não existe', async () => {
    const { url, github } = await subir({ rotasDeTeste: true });
    const caminho = 'content/fotos/cinto-teste-11111111.jpg';
    const resposta = await fetch(`${url}/__teste/arquivo?caminho=${encodeURIComponent(caminho)}`);
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('cache-control')).toBe('no-store');
    expect([...new Uint8Array(await resposta.arrayBuffer())]).toEqual([...github.arquivos()[caminho]]);
    expect((await fetch(`${url}/__teste/arquivo?caminho=content/fotos/nao-existe.jpg`)).status).toBe(404);
    expect((await fetch(`${url}/__teste/arquivo`)).status).toBe(404);
  });

  it('/__teste/arquivo também fica desligada por padrão', async () => {
    const { url } = await subir();
    expect((await fetch(`${url}/__teste/arquivo?caminho=content/config.json`)).status).toBe(404);
  });

  it('com /__teste ligadas, mostram os arquivos e simulam um commit de outra pessoa', async () => {
    const { url, github } = await subir({ rotasDeTeste: true });
    const antes = (await (await fetch(`${url}/__teste/arquivos`)).json()) as { sha: string; arquivos: Record<string, string> };
    expect(antes.sha).toBe(github.cabeca());
    expect(antes.arquivos['content/config.json']).toContain('Pacce Coleiras');
    const r = await fetch(`${url}/__teste/commit-externo`, { method: 'POST', body: JSON.stringify({ alteracoes: { 'content/config.json': '{"externo":1}' }, mensagem: 'De fora' }) });
    expect((await r.json()).sha).toBe(github.cabeca());
    expect(github.texto('content/config.json')).toBe('{"externo":1}');
  });

  it('a tela Clientes funciona sem conta nenhuma: o banco e a caixa de saída dos e-mails são de mentira', async () => {
    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
    const cookie = await entrar();
    const pendente = await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: JSON.stringify(CLIENTE_VALIDO) });
    const { id } = (await pendente.json()) as { id: number };
    const aprovado = await chamar('/api/clientes/aprovar', { method: 'POST', cookie, body: JSON.stringify({ id, categoria: 'lojista' }) });
    expect((await aprovado.json()).email).toBe('enviado');
    const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { to: string[]; reply_to: string; text: string }[];
    expect(caixa.map((e) => [e.to, e.reply_to])).toEqual([[['compras@boavista.com.br'], 'pacce@pacce.com.br']]);
    expect(caixa[0].text).toContain(`${url}/entrar`);
    expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: '{}' })).status).toBe(400);
  });

  it('/__teste/pedido-do-cliente grava direto no banco um pedido do cliente, e a lista de clientes mostra a quantidade e o último', async () => {
    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
    const cookie = await entrar();
    const salvo = await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
    const { id } = (await salvo.json()).cliente as { id: number };
    const enviar = (corpo: unknown) => fetch(`${url}/__teste/pedido-do-cliente`, { method: 'POST', body: JSON.stringify(corpo) });
    const primeiro = await enviar({ clienteId: id, enviadoEm: Date.UTC(2026, 10, 3, 15, 0, 0) });
    expect([primeiro.status, await primeiro.json()]).toEqual([200, { numero: 1 }]);
    expect((await (await enviar({ clienteId: id, enviadoEm: Date.UTC(2026, 10, 5, 12, 0, 0) })).json()).numero).toBe(2);
    const lista = (await (await chamar('/api/clientes/lista', { cookie })).json()) as { pedidos: Record<string, { quantidade: number; ultimo: { numero: number; enviadoEm: string } }> };
    expect(lista.pedidos[String(id)]).toEqual({ quantidade: 2, ultimo: { numero: 2, enviadoEm: '2026-11-05T12:00:00.000Z' } });
    expect((await enviar({ clienteId: 'x' })).status).toBe(400);
  });

  it('/__teste/pedido-do-cliente recusa com 400 o que não faz sentido, em vez de usar "agora" em silêncio, dar 500 ou deixar a lista de clientes quebrada', async () => {
    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
    const cookie = await entrar();
    const salvo = await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
    const { id } = (await salvo.json()).cliente as { id: number };
    const enviar = (corpo: string) => fetch(`${url}/__teste/pedido-do-cliente`, { method: 'POST', body: corpo });
    const recusados = [
      'isto não é JSON',
      '',
      'null',
      '[]',
      JSON.stringify({ clienteId: id + 100 }),
      JSON.stringify({ clienteId: -1 }),
      JSON.stringify({ clienteId: 0 }),
      JSON.stringify({ clienteId: id, enviadoEm: '2026-01-01' }),
      JSON.stringify({ clienteId: id, enviadoEm: -5 }),
      JSON.stringify({ clienteId: id, enviadoEm: 1.5 }),
      JSON.stringify({ clienteId: id, enviadoEm: 1e300 }),
    ];
    for (const corpo of recusados) expect([corpo, (await enviar(corpo)).status]).toEqual([corpo, 400]);
    // Nada disso gravou pedido, e a lista de clientes continua inteira.
    const lista = await chamar('/api/clientes/lista', { cookie });
    expect(lista.status).toBe(200);
    expect(((await lista.json()) as { pedidos: Record<string, unknown> }).pedidos[String(id)]).toBeUndefined();
  });

  it('o cliente entra sem conta nenhuma: o Turnstile de mentira aceita o token da página de teste e o código cai na caixa de saída', async () => {
    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
    const cookie = await entrar();
    await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
    const pedido = await chamar('/api/cliente/codigo', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }) });
    expect(pedido.status).toBe(204);
    let codigo: string | undefined;
    for (let i = 0; i < 50 && !codigo; i++) {
      const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { subject: string }[];
      codigo = caixa.find((e) => e.subject.startsWith('Seu código de acesso'))?.subject.slice(-7).replace(' ', '');
      if (!codigo) await new Promise((resolver) => setTimeout(resolver, 20));
    }
    const entrada = await chamar('/api/cliente/entrar', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', codigo }) });
    expect([entrada.status, await entrada.json()]).toEqual([200, { nome: 'Boa Vista Agro' }]);
    expect(entrada.headers.getSetCookie()[0]).toMatch(/^pc_cliente=/);
  });

  it('os preços do cliente são os do content/precos.json de quando o servidor subiu, e sem o arquivo a resposta é vazia', async () => {
    const precos = JSON.stringify({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } });
    for (const [arquivos, esperado] of [
      [{ ...arquivosDeConteudo(conteudoExemplo()), 'content/precos.json': precos }, { 'coleira-teste': { 'n-02': 780 } }],
      [arquivosDeConteudo(conteudoExemplo()), {}],
    ] as const) {
      const { url, chamar, entrar } = await subir({ rotasDeTeste: true, arquivos });
      const cookie = await entrar();
      await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
      await chamar('/api/cliente/codigo', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }) });
      let codigo: string | undefined;
      for (let i = 0; i < 50 && !codigo; i++) {
        const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { subject: string }[];
        codigo = caixa.find((e) => e.subject.startsWith('Seu código de acesso'))?.subject.slice(-7).replace(' ', '');
        if (!codigo) await new Promise((resolver) => setTimeout(resolver, 20));
      }
      const entrada = await chamar('/api/cliente/entrar', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', codigo }) });
      const resposta = await chamar('/api/cliente/precos', { cookie: entrada.headers.getSetCookie()[0].split(';')[0] });
      expect([resposta.status, await resposta.json()]).toEqual([200, esperado]);
      await servidor?.fechar();
      servidor = null;
    }
  });

  it('a caixa de saída e o pedido pendente de teste ficam desligados por padrão', async () => {
    const { url } = await subir();
    expect((await fetch(`${url}/__teste/emails`)).status).toBe(404);
    expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: JSON.stringify(CLIENTE_VALIDO) })).status).toBe(404);
    expect((await fetch(`${url}/__teste/pedido-do-cliente`, { method: 'POST', body: JSON.stringify({ clienteId: 1 }) })).status).toBe(404);
  });
});
