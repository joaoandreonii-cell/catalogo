import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import type { Conteudo } from '../conteudo/esquemas';
import { serializarJson } from '../conteudo/escrever';
import { manipularEstado, montarConteudo } from './estado';
import { arquivosDoRepositorioDeTeste, criarAmbienteComGithub, pedido } from './teste-api';
import type { EstadoApi } from './tipos';

const pedirEstado = (cookie?: string) => pedido('/api/estado', { metodo: 'GET', cookie });

describe('GET /api/estado', () => {
  it('devolve o commit, o SHA de cada arquivo de content/ e o conteúdo, sem cache', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-store');
    const estado = (await r.json()) as EstadoApi;
    expect(estado.sha).toBe(github.cabeca());
    const exemplo = JSON.parse(JSON.stringify(conteudoExemplo())) as Conteudo;
    // Os produtos vêm na ordem dos nomes de arquivo, como o build os lê.
    exemplo.produtos.sort((a, b) => a.id.localeCompare(b.id));
    expect(estado.conteudo).toEqual(exemplo);
    expect(Object.keys(estado.arquivos).sort()).toEqual([
      'content/categorias.json',
      'content/config.json',
      'content/cores.json',
      'content/fotos/bainha-teste-22222222.jpg',
      'content/fotos/cinto-teste-11111111.jpg',
      'content/fotos/coleira-teste-0a1b2c3d.jpg',
      'content/linhas.json',
      'content/produtos/bainha-teste.json',
      'content/produtos/cinto-teste.json',
      'content/produtos/coleira-teste.json',
    ]);
  });

  it('usa só 2 chamadas ao GitHub: a consulta GraphQL e a árvore', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(github.chamadas.map((c) => `${c.metodo} ${c.caminho.split('?')[0]}`)).toEqual([
      'POST /graphql',
      expect.stringMatching(/^GET \/repos\/loja\/catalogo\/git\/trees\/[0-9a-f]{40}$/),
    ]);
  });

  it('o SHA de cada arquivo é o SHA de blob do git (o que /api/publicar compara)', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const estado = (await (await manipularEstado(pedirEstado(await cookieAberto()), deps)).json()) as EstadoApi;
    const bytes = new TextEncoder().encode(github.texto('content/config.json')!);
    const esperado = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    expect(estado.arquivos['content/config.json']).toBe(esperado);
  });

  it('sem sessão responde 401 e não fala com o GitHub', async () => {
    const { deps, github } = await criarAmbienteComGithub();
    for (const cookie of [undefined, 'ra_sessao=1.abc']) {
      const r = await manipularEstado(pedirEstado(cookie), deps);
      expect(r.status).toBe(401);
      expect((await r.json()).erro).toBe('nao-autenticado');
    }
    expect(github.chamadas).toEqual([]);
  });

  it('um JSON malformado no repositório vira 502 com o nome do arquivo (nunca um painel em branco)', async () => {
    const arquivos = arquivosDoRepositorioDeTeste();
    arquivos['content/produtos/coleira-teste.json'] = '{ "id": ';
    const { deps, cookieAberto } = await criarAmbienteComGithub(arquivos);
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ erro: 'conteudo-invalido', mensagem: 'content/produtos/coleira-teste.json não é um JSON válido.' });
  });

  it('um arquivo global que falta vira 502 com o nome do arquivo', async () => {
    const arquivos = arquivosDoRepositorioDeTeste();
    delete arquivos['content/cores.json'];
    const { deps, cookieAberto } = await criarAmbienteComGithub(arquivos);
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(502);
    expect((await r.json()).mensagem).toBe('content/cores.json não existe no repositório.');
  });

  it('com token vencido responde 502 "github-token" sem mostrar o token', async () => {
    const { deps, cookieAberto } = await criarAmbienteComGithub(undefined, { GITHUB_TOKEN: 'ghp_vencido_de_mentira' });
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(502);
    const texto = await r.text();
    expect(JSON.parse(texto).erro).toBe('github-token');
    expect(texto).not.toContain('ghp_vencido_de_mentira');
  });

  it('GitHub fora do ar responde 502 "github-indisponivel"', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    github.falharProxima('POST', '/graphql', 503);
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(502);
    expect((await r.json()).erro).toBe('github-indisponivel');
  });

  it('sem as variáveis do GitHub responde 500 "configuracao"', async () => {
    const { deps, cookieAberto } = await criarAmbienteComGithub(undefined, { GITHUB_REPO: undefined });
    const r = await manipularEstado(pedirEstado(await cookieAberto()), deps);
    expect(r.status).toBe(500);
    expect((await r.json()).mensagem).toBe('Falta configurar na Cloudflare: GITHUB_REPO.');
  });
});

describe('montarConteudo', () => {
  it('ordena os produtos pelo nome do arquivo e ignora o que não é de produtos/', () => {
    const c = conteudoExemplo();
    const textos: Record<string, string> = {
      'content/config.json': serializarJson(c.config),
      'content/linhas.json': serializarJson(c.linhas),
      'content/categorias.json': serializarJson(c.categorias),
      'content/cores.json': serializarJson(c.cores),
      'content/produtos/b.json': '{"id":"b"}',
      'content/produtos/a.json': '{"id":"a"}',
    };
    expect(montarConteudo(textos).produtos).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('traz content/precos.json quando ele existe; sem o arquivo, não há a chave', () => {
    const c = conteudoExemplo();
    const textos: Record<string, string> = {
      'content/config.json': serializarJson(c.config),
      'content/linhas.json': serializarJson(c.linhas),
      'content/categorias.json': serializarJson(c.categorias),
      'content/cores.json': serializarJson(c.cores),
    };
    expect(montarConteudo(textos).precos).toBeUndefined();
    const precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } };
    expect(montarConteudo({ ...textos, 'content/precos.json': serializarJson(precos) }).precos).toEqual(precos);
  });
});
