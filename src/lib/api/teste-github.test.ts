import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { arquivosDeConteudo, criarGithubFalso } from './teste-github';

const TOKEN = 'token-falso-so-para-testes';
const BASE = 'https://github.test/repos/loja/catalogo';
const cabecalhos = { authorization: `Bearer ${TOKEN}`, 'user-agent': 'teste', 'content-type': 'application/json' };

async function chamar(github: ReturnType<typeof criarGithubFalso>, metodo: string, caminho: string, corpo?: unknown, extras: Record<string, string> = {}) {
  const r = await github.fetch(`${BASE}${caminho}`, { method: metodo, headers: { ...cabecalhos, ...extras }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  return { status: r.status, corpo: (await r.json()) as Record<string, any> };
}

function novo() {
  let relogio = Date.UTC(2026, 9, 2, 12, 0, 0);
  return criarGithubFalso({ arquivos: { ...arquivosDeConteudo(conteudoExemplo()), 'src/app/page.tsx': 'codigo' }, agora: () => (relogio += 60_000) });
}

describe('GitHub falso', () => {
  it('começa com um commit com os arquivos dados, em árvores aninhadas', async () => {
    const github = novo();
    const { corpo: ref } = await chamar(github, 'GET', '/git/ref/heads/main');
    expect(ref.object.sha).toBe(github.cabeca());
    const { corpo: commit } = await chamar(github, 'GET', `/git/commits/${github.cabeca()}`);
    const { corpo: arvore } = await chamar(github, 'GET', `/git/trees/${commit.tree.sha}?recursive=1`);
    const caminhos = arvore.tree.map((e: { path: string }) => e.path);
    expect(caminhos).toContain('content/config.json');
    expect(caminhos).toContain('content/produtos/cinto-teste.json');
    expect(caminhos).toContain('src/app/page.tsx');
    expect(github.texto('content/config.json')).toContain('"Real Acessórios"');
  });

  it('exige o token e o User-Agent, como o GitHub de verdade', async () => {
    const github = novo();
    const semToken = await github.fetch(`${BASE}/git/ref/heads/main`, { headers: { 'user-agent': 'teste' } });
    expect(semToken.status).toBe(401);
    const semAgente = await github.fetch(`${BASE}/git/ref/heads/main`, { headers: { authorization: `Bearer ${TOKEN}` } });
    expect(semAgente.status).toBe(403);
    const tokenErrado = await github.fetch(`${BASE}/git/ref/heads/main`, { headers: { authorization: 'Bearer outro', 'user-agent': 'teste' } });
    expect(tokenErrado.status).toBe(401);
  });

  it('cria um commit com árvore baseada na atual: grava, troca e apaga arquivos', async () => {
    const github = novo();
    const antes = github.cabeca();
    const { corpo: c } = await chamar(github, 'GET', `/git/commits/${antes}`);
    const { corpo: blob } = await chamar(github, 'POST', '/git/blobs', { content: btoa('foto'), encoding: 'base64' });
    const { corpo: arvore } = await chamar(github, 'POST', '/git/trees', {
      base_tree: c.tree.sha,
      tree: [
        { path: 'content/produtos/novo.json', mode: '100644', type: 'blob', content: '{"id":"novo"}' },
        { path: 'content/fotos/novo-1a2b3c4d.jpg', mode: '100644', type: 'blob', sha: blob.sha },
        { path: 'content/config.json', mode: '100644', type: 'blob', content: '{}' },
        { path: 'content/linhas.json', mode: '100644', type: 'blob', sha: null },
      ],
    });
    const { corpo: commit } = await chamar(github, 'POST', '/git/commits', { message: 'Painel: teste', tree: arvore.sha, parents: [antes] });
    const { status } = await chamar(github, 'PATCH', '/git/refs/heads/main', { sha: commit.sha, force: false });
    expect(status).toBe(200);
    expect(github.cabeca()).toBe(commit.sha);
    expect(github.texto('content/produtos/novo.json')).toBe('{"id":"novo"}');
    expect(github.texto('content/config.json')).toBe('{}');
    expect(github.texto('content/linhas.json')).toBeUndefined();
    expect(new TextDecoder().decode(github.arquivos()['content/fotos/novo-1a2b3c4d.jpg'])).toBe('foto');
    expect(github.texto('src/app/page.tsx')).toBe('codigo');
    expect(github.texto('content/config.json', antes)).toContain('Real Acessórios');
  });

  it('troca a pasta content/ inteira por outra árvore (restaurar)', async () => {
    const github = novo();
    const primeiro = github.cabeca();
    github.commitExterno({ 'content/config.json': '{"mudou":true}', 'content/cores.json': null });
    const { corpo: raizPrimeiro } = await chamar(github, 'GET', `/git/commits/${primeiro}`);
    const { corpo: raiz } = await chamar(github, 'GET', `/git/trees/${raizPrimeiro.tree.sha}`);
    const conteudoAntigo = raiz.tree.find((e: { path: string }) => e.path === 'content');
    expect(conteudoAntigo.type).toBe('tree');
    const { corpo: atual } = await chamar(github, 'GET', `/git/commits/${github.cabeca()}`);
    const { corpo: arvore } = await chamar(github, 'POST', '/git/trees', {
      base_tree: atual.tree.sha,
      tree: [{ path: 'content', mode: '040000', type: 'tree', sha: conteudoAntigo.sha }],
    });
    const { corpo: commit } = await chamar(github, 'POST', '/git/commits', { message: 'volta', tree: arvore.sha, parents: [github.cabeca()] });
    await chamar(github, 'PATCH', '/git/refs/heads/main', { sha: commit.sha, force: false });
    expect(github.texto('content/config.json')).toContain('Real Acessórios');
    expect(github.texto('content/cores.json')).toBeDefined();
    expect(github.texto('src/app/page.tsx')).toBe('codigo');
  });

  it('recusa atualizar a ref sem fast-forward (422), e aceita com force', async () => {
    const github = novo();
    const base = github.cabeca();
    const { corpo: c } = await chamar(github, 'GET', `/git/commits/${base}`);
    github.commitExterno({ 'content/config.json': '{}' });
    const { corpo: commit } = await chamar(github, 'POST', '/git/commits', { message: 'meu', tree: c.tree.sha, parents: [base] });
    const recusado = await chamar(github, 'PATCH', '/git/refs/heads/main', { sha: commit.sha, force: false });
    expect(recusado.status).toBe(422);
    expect(recusado.corpo.message).toBe('Update is not a fast forward');
    expect((await chamar(github, 'PATCH', '/git/refs/heads/main', { sha: commit.sha, force: true })).status).toBe(200);
  });

  it('lista o histórico de uma pasta: só os commits que mudaram o caminho, do mais novo para o mais antigo', async () => {
    const github = novo();
    github.commitExterno({ 'src/app/page.tsx': 'outro codigo' }, 'só código');
    const alterado = github.commitExterno({ 'content/config.json': '{}' }, 'Painel: muda config');
    const { corpo } = await chamar(github, 'GET', '/commits?sha=main&path=content&per_page=20');
    expect(corpo.map((c: { sha: string }) => c.sha)).toEqual([alterado, github.historico()[2].sha]);
    expect(corpo[0].commit.message).toBe('Painel: muda config');
    expect(corpo[1].commit.message).toBe('Conteúdo inicial');
    expect((await chamar(github, 'GET', '/commits?sha=main&path=content&per_page=1')).corpo).toHaveLength(1);
  });

  it('responde à consulta GraphQL do estado com commit, árvore e os textos dos JSON', async () => {
    const github = novo();
    const r = await github.fetch('https://github.test/graphql', {
      method: 'POST',
      headers: cabecalhos,
      body: JSON.stringify({ query: 'q', variables: { dono: 'loja', nome: 'catalogo', ramo: 'refs/heads/main', conteudo: 'refs/heads/main:content', produtos: 'refs/heads/main:content/produtos' } }),
    });
    const { data } = (await r.json()) as { data: { repository: Record<string, any> } };
    expect(data.repository.ref.target.oid).toBe(github.cabeca());
    const nomes = data.repository.conteudo.entries.map((e: { name: string; type: string }) => `${e.name}:${e.type}`);
    expect(nomes).toEqual(expect.arrayContaining(['config.json:blob', 'produtos:tree', 'fotos:tree']));
    const produtos = data.repository.produtos.entries as { name: string; object: { text: string } }[];
    expect(produtos.map((e) => e.name)).toContain('cinto-teste.json');
    expect(JSON.parse(produtos[0].object.text).id).toBeTypeOf('string');
  });

  it('um commit externo e uma falha programada aparecem nas chamadas', async () => {
    const github = novo();
    github.falharProxima('GET', '/git/ref/heads/main', 503);
    expect((await chamar(github, 'GET', '/git/ref/heads/main')).status).toBe(503);
    expect((await chamar(github, 'GET', '/git/ref/heads/main')).status).toBe(200);
    expect(github.chamadas.map((c) => c.metodo)).toEqual(['GET', 'GET']);
  });

  it('rejeita blob que não é Base64 e árvore com blob que não existe', async () => {
    const github = novo();
    expect((await chamar(github, 'POST', '/git/blobs', { content: 'x' })).status).toBe(422);
    const { corpo: c } = await chamar(github, 'GET', `/git/commits/${github.cabeca()}`);
    const inexistente = await chamar(github, 'POST', '/git/trees', {
      base_tree: c.tree.sha,
      tree: [{ path: 'content/fotos/a-1.jpg', mode: '100644', type: 'blob', sha: 'f'.repeat(40) }],
    });
    expect(inexistente.status).toBe(422);
  });
});
