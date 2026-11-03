import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROTAS, tratarApi } from './roteador';
import { criarAmbienteComGithub, pedido } from './teste-api';

/** As rotas que existem justamente para quem ainda não tem sessão (ou para sair dela). */
const ROTAS_SEM_SESSAO = ['login', 'logout', 'cliente/codigo', 'cliente/entrar', 'cliente/sair', 'cliente/cadastro'];

describe('roteador da API', () => {
  it('tem as 7 rotas do spec §10, as 6 da tela Clientes e as do cliente no site, com o método de cada uma', () => {
    expect(Object.fromEntries(Object.entries(ROTAS).map(([nome, rota]) => [nome, rota.metodo]))).toEqual({
      login: 'POST',
      logout: 'POST',
      estado: 'GET',
      blob: 'POST',
      publicar: 'POST',
      historico: 'GET',
      restaurar: 'POST',
      'clientes/lista': 'GET',
      'clientes/salvar': 'POST',
      'clientes/aprovar': 'POST',
      'clientes/recusar': 'POST',
      'clientes/bloquear': 'POST',
      'clientes/excluir': 'POST',
      'cliente/codigo': 'POST',
      'cliente/entrar': 'POST',
      'cliente/sair': 'POST',
      'cliente/cadastro': 'POST',
      'cliente/conta': 'GET',
      'cliente/dados': 'POST',
      'cliente/precos': 'GET',
      'cliente/pedidos': 'POST',
      'cliente/historico': 'GET',
      'cliente/pedido': 'GET',
      'cliente/excluir': 'POST',
    });
  });

  it('despacha as rotas com pasta (clientes/…), e uma pasta sem rota dá 404', async () => {
    const amb = await criarAmbienteComGithub();
    const cookie = await amb.cookieAberto();
    const r = await tratarApi(pedido('/api/clientes/lista/', { metodo: 'GET', cookie }), amb.deps);
    expect([r.status, (await r.json()).clientes]).toEqual([200, []]);
    for (const caminho of ['/api/clientes', '/api/clientes/nada', '/api/estado/lista', '/api/clientes/lista/x']) {
      expect([caminho, (await tratarApi(pedido(caminho, { metodo: 'GET', cookie }), amb.deps)).status]).toEqual([caminho, 404]);
    }
  });

  it('despacha pelo caminho e pelo método (com ou sem barra no fim)', async () => {
    const amb = await criarAmbienteComGithub();
    const cookie = await amb.cookieAberto();
    for (const caminho of ['/api/estado', '/api/estado/']) {
      const r = await tratarApi(pedido(caminho, { metodo: 'GET', cookie }), amb.deps);
      expect(r.status).toBe(200);
      expect((await r.json()).sha).toBe(amb.github.cabeca());
    }
    expect((await tratarApi(pedido('/api/logout', { cookie }), amb.deps)).status).toBe(204);
  });

  it('rota desconhecida dá 404, inclusive nomes que existem em Object.prototype', async () => {
    const amb = await criarAmbienteComGithub();
    for (const caminho of ['/api/nada', '/api/', '/api', '/api/constructor', '/api/__proto__', '/api/toString', '/api/estado/x', '/outra/estado']) {
      const r = await tratarApi(pedido(caminho, { metodo: 'GET' }), amb.deps);
      expect([caminho, r.status, (await r.json()).erro]).toEqual([caminho, 404, 'rota-inexistente']);
    }
  });

  it('método errado dá 405 e diz qual vale', async () => {
    const amb = await criarAmbienteComGithub();
    const get = await tratarApi(pedido('/api/publicar', { metodo: 'GET' }), amb.deps);
    expect([get.status, get.headers.get('allow')]).toEqual([405, 'POST']);
    const post = await tratarApi(pedido('/api/estado', { metodo: 'POST', corpo: {} }), amb.deps);
    expect([post.status, post.headers.get('allow')]).toEqual([405, 'GET']);
    expect((await tratarApi(pedido('/api/estado', { metodo: 'DELETE' }), amb.deps)).status).toBe(405);
  });

  it('toda rota, menos as de entrar e sair (do painel e do cliente), responde 401 sem sessão', async () => {
    const amb = await criarAmbienteComGithub();
    for (const [nome, rota] of Object.entries(ROTAS).filter(([nome]) => !ROTAS_SEM_SESSAO.includes(nome))) {
      const r = await tratarApi(pedido(`/api/${nome}`, { metodo: rota.metodo, corpo: rota.metodo === 'POST' ? {} : undefined }), amb.deps);
      expect([nome, r.status]).toEqual([nome, 401]);
    }
    expect(amb.github.chamadas).toEqual([]);
  });
});

describe('adaptadores de functions/api', () => {
  const dir = path.join(process.cwd(), 'functions', 'api');
  const arquivos = (fs.readdirSync(dir, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.ts'));

  it('há um arquivo por rota, e só um', () => {
    expect(arquivos.map((a) => a.replace(/\.ts$/, '')).sort()).toEqual(Object.keys(ROTAS).sort());
  });

  it.each(Object.entries(ROTAS))('%s exporta só onRequest%s e chama o tratador certo', async (nome, rota) => {
    const modulo = (await import(/* @vite-ignore */ path.join(dir, `${nome}.ts`))) as Record<string, unknown>;
    const esperado = rota.metodo === 'GET' ? 'onRequestGet' : 'onRequestPost';
    expect(Object.keys(modulo)).toEqual([esperado]);
    const amb = await criarAmbienteComGithub();
    const contexto = { request: pedido(`/api/${nome}`, { metodo: rota.metodo, corpo: rota.metodo === 'POST' ? {} : undefined }), env: amb.deps.env };
    const resposta = await (modulo[esperado] as (c: typeof contexto) => Promise<Response>)(contexto);
    expect(resposta).toBeInstanceOf(Response);
    expect(resposta.status).not.toBe(404);
    expect(resposta.status).not.toBe(405);
  });
});
