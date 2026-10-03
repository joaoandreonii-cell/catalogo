import { expect, test } from '@playwright/test';
import { esquemaProduto, type Produto } from '../../src/lib/conteudo/esquemas';
import { serializarJson } from '../../src/lib/conteudo/escrever';
import { cabecalhosDe, commitExterno, conteudoDe, entrar, estado, historico, postar, repositorio, SENHA_DO_PAINEL } from './apoio';

// Todos os testes mexem no mesmo repositório de mentira, então rodam um depois do outro.
test.describe.configure({ mode: 'serial' });
test.describe('API do painel (servidor local com GitHub simulado)', () => {
  test('sem sessão, nada abre; com a senha errada, 401; com a certa, o cookie e o estado do catálogo', async ({ request }) => {
    const ip = '10.0.0.1';
    expect((await request.get('/api/estado')).status()).toBe(401);
    expect((await request.get('/api/historico')).status()).toBe(401);

    const errada = await request.post('/api/login', { data: { senha: 'senha-errada-123' }, headers: cabecalhosDe(ip) });
    expect(errada.status()).toBe(401);
    expect(await errada.json()).toEqual({ erro: 'senha-incorreta', mensagem: 'Senha incorreta.' });

    const cookie = await entrar(request, ip);
    const e = await estado(request, cookie);
    expect(e.sha).toMatch(/^[0-9a-f]{40}$/);
    expect(conteudoDe(e).produtos.length).toBeGreaterThan(10);
    expect(Object.keys(e.arquivos)).toContain('content/config.json');
    expect(Object.keys(e.arquivos).some((c) => c.startsWith('content/fotos/'))).toBe(true);

    const saida = await postar(request, '/api/logout', cookie, {}, ip);
    expect(saida.status()).toBe(204);
  });

  test('a rede recusa Origin de outro site, corpo que não é JSON e caminho fora de content/', async ({ request }) => {
    const ip = '10.0.0.2';
    const cookie = await entrar(request, ip);
    const corpo = { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: null }] };
    const deOutroSite = await request.post('/api/publicar', { data: corpo, headers: { cookie, origin: 'https://evil.test' } });
    expect(deOutroSite.status()).toBe(403);
    const semJson = await request.post('/api/publicar', { data: 'mensagem=x', headers: cabecalhosDe(ip, { cookie, 'content-type': 'text/plain' }) });
    expect(semJson.status()).toBe(415);
    const foraDeContent = await postar(request, '/api/publicar', cookie, { mensagem: 'x', arquivos: [{ caminho: 'package.json', acao: 'gravar', texto: '{}', shaOriginal: null }] }, ip);
    expect(foraDeContent.status()).toBe(400);
    expect((await foraDeContent.json()).erro).toBe('caminho-invalido');
  });

  test('foto, produto novo e uma edição vão num commit só; o histórico mostra; "voltar" desfaz', async ({ request }) => {
    const ip = '10.0.0.3';
    const cookie = await entrar(request, ip);
    const antes = await estado(request, cookie);
    const modelo = conteudoDe(antes).produtos[0];
    const arquivoFoto = 'produto-do-teste-e2e-1a2b3c4d.jpg';

    const blob = await postar(request, '/api/blob', cookie, { content: Buffer.from('bytes de uma foto de teste').toString('base64'), encoding: 'base64' }, ip);
    expect(blob.status()).toBe(200);
    const { sha: blobSha } = await blob.json();

    const novo: Produto = { ...modelo, id: 'produto-do-teste-e2e', nome: 'Produto do teste e2e', ordem: 999, fotos: [{ arquivo: arquivoFoto, alt: 'Foto de teste', pontos: [] }] };
    expect(esquemaProduto.safeParse(novo).success).toBe(true);
    const config = { ...conteudoDe(antes).config, catalogo: { ...conteudoDe(antes).config.catalogo, edicao: '2027' } };

    const publicado = await postar(
      request,
      '/api/publicar',
      cookie,
      {
        mensagem: 'Painel: cria Produto do teste e2e; altera as configurações',
        arquivos: [
          { caminho: `content/fotos/${arquivoFoto}`, acao: 'gravar', blobSha, shaOriginal: null },
          { caminho: 'content/produtos/produto-do-teste-e2e.json', acao: 'gravar', texto: serializarJson(novo), shaOriginal: null },
          { caminho: 'content/config.json', acao: 'gravar', texto: serializarJson(config), shaOriginal: antes.arquivos['content/config.json'] },
        ],
      },
      ip,
    );
    expect(publicado.status()).toBe(200);
    const { sha } = await publicado.json();

    const depois = await repositorio(request);
    expect(depois.sha).toBe(sha);
    expect(JSON.parse(depois.arquivos['content/produtos/produto-do-teste-e2e.json'])).toMatchObject({ id: 'produto-do-teste-e2e', nome: 'Produto do teste e2e' });
    expect(JSON.parse(depois.arquivos['content/config.json']).catalogo.edicao).toBe('2027');
    expect(depois.arquivos[`content/fotos/${arquivoFoto}`]).toBe('bytes de uma foto de teste');
    expect(depois.historico[0].mensagem).toBe('Painel: cria Produto do teste e2e; altera as configurações');

    const lista = await historico(request, cookie);
    expect(lista[0]).toMatchObject({ sha, origem: 'painel', mensagem: 'Painel: cria Produto do teste e2e; altera as configurações' });

    const volta = await postar(request, '/api/restaurar', cookie, { sha: antes.sha }, ip);
    expect(volta.status()).toBe(200);
    const restaurado = await repositorio(request);
    expect(restaurado.arquivos['content/produtos/produto-do-teste-e2e.json']).toBeUndefined();
    expect(restaurado.arquivos[`content/fotos/${arquivoFoto}`]).toBeUndefined();
    expect(JSON.parse(restaurado.arquivos['content/config.json']).catalogo.edicao).toBe(conteudoDe(antes).config.catalogo.edicao);
    expect((await historico(request, cookie))[0].mensagem).toMatch(/^Painel: volta o catálogo para a versão de \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(/);
  });

  test('um arquivo alterado por fora no meio do trabalho vira 409 com a lista, e nada é gravado', async ({ request }) => {
    const ip = '10.0.0.4';
    const cookie = await entrar(request, ip);
    const antes = await estado(request, cookie);
    const [a, b] = conteudoDe(antes).produtos;
    const externo = await commitExterno(request, { [`content/produtos/${a.id}.json`]: serializarJson({ ...a, nome: 'Mudado por outra pessoa' }) }, 'Ajuste direto no repositório');

    const r = await postar(
      request,
      '/api/publicar',
      cookie,
      {
        mensagem: 'Painel: altera dois produtos',
        arquivos: [
          { caminho: `content/produtos/${a.id}.json`, acao: 'gravar', texto: serializarJson({ ...a, nome: 'Meu nome' }), shaOriginal: antes.arquivos[`content/produtos/${a.id}.json`] },
          { caminho: `content/produtos/${b.id}.json`, acao: 'gravar', texto: serializarJson({ ...b, nome: 'Meu outro nome' }), shaOriginal: antes.arquivos[`content/produtos/${b.id}.json`] },
        ],
      },
      ip,
    );
    expect(r.status()).toBe(409);
    expect(await r.json()).toMatchObject({ erro: 'conflito', conflitos: [`content/produtos/${a.id}.json`] });
    const depois = await repositorio(request);
    expect(depois.sha).toBe(externo);
    expect(JSON.parse(depois.arquivos[`content/produtos/${a.id}.json`]).nome).toBe('Mudado por outra pessoa');
    expect(JSON.parse(depois.arquivos[`content/produtos/${b.id}.json`]).nome).toBe(b.nome);
  });

  test('/versao.json do servidor local mostra o commit novo só depois do "build"', async ({ request }) => {
    const ip = '10.0.0.5';
    const cookie = await entrar(request, ip);
    const antes = await estado(request, cookie);
    const r = await postar(request, '/api/publicar', cookie, { mensagem: 'Painel: muda a edição', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: serializarJson({ ...conteudoDe(antes).config, catalogo: { ...conteudoDe(antes).config.catalogo, edicao: '2028' } }), shaOriginal: antes.arquivos['content/config.json'] }] }, ip);
    const { sha } = await r.json();
    const versao = async () => ((await (await request.get('/versao.json')).json()) as { commit: string }).commit;
    await expect.poll(versao, { timeout: 5000 }).toBe(sha);
    expect((await request.get('/versao.json')).headers()['cache-control']).toBe('no-store');
  });

  test('no Chromium, o cookie Secure de 127.0.0.1 abre a sessão e a API aceita o mesmo navegador', async ({ page, context }) => {
    await page.goto('/versao.json');
    const login = await page.evaluate(async (senha) => (await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha }) })).status, SENHA_DO_PAINEL);
    expect(login).toBe(204);
    // `cookies(url)` esconde cookies Secure de uma URL http: pede todos e procura pelo nome.
    const cookie = (await context.cookies()).find((c) => c.name === 'ra_sessao');
    expect(cookie).toMatchObject({ domain: '127.0.0.1', httpOnly: true, secure: true, sameSite: 'Strict', path: '/' });
    expect(await page.evaluate(async () => (await fetch('/api/estado')).status)).toBe(200);
    expect(await page.evaluate(async () => (await fetch('/api/logout', { method: 'POST' })).status)).toBe(204);
    expect(await page.evaluate(async () => (await fetch('/api/estado')).status)).toBe(401);
  });

  test('depois de 5 senhas erradas do mesmo IP, a sexta recebe 429 (mesmo com a senha certa)', async ({ request }) => {
    const ip = '10.0.0.6';
    for (let i = 0; i < 5; i += 1) {
      expect((await request.post('/api/login', { data: { senha: `errada-numero-${i}` }, headers: cabecalhosDe(ip) })).status()).toBe(401);
    }
    const bloqueada = await request.post('/api/login', { data: { senha: SENHA_DO_PAINEL }, headers: cabecalhosDe(ip) });
    expect(bloqueada.status()).toBe(429);
    expect((await bloqueada.json()).mensagem).toMatch(/^Muitas tentativas\. Tente novamente em \d+ minutos\.$/);
    expect(Number(bloqueada.headers()['retry-after'])).toBeGreaterThan(0);
    expect((await request.post('/api/login', { data: { senha: SENHA_DO_PAINEL }, headers: cabecalhosDe('10.0.0.7') })).status()).toBe(204);
  });
});
