import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import type { FetchApi } from './ambiente';
import { configGithub, criarClienteGithub, ErroGithub, erroDeGithub, linhaDoErro, viaGithub, type ConfigGithub } from './github';
import { ErroApi } from './respostas';
import { arquivosDeConteudo, criarGithubFalso } from './teste-github';

const CONFIG: ConfigGithub = { token: 'token-falso-so-para-testes', dono: 'loja', nome: 'catalogo', ramo: 'main', urlApi: 'https://github.test' };

function criar(sobrescrever: Partial<ConfigGithub> = {}) {
  const github = criarGithubFalso({ arquivos: { ...arquivosDeConteudo(conteudoExemplo()), 'src/app/page.tsx': 'codigo' } });
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  const buscar: FetchApi = (url, init) => {
    pedidos.push({ url, init });
    return github.fetch(url, init);
  };
  return { github, pedidos, cliente: criarClienteGithub({ ...CONFIG, ...sobrescrever }, buscar) };
}

function falhaComStatus(status: number, corpo: unknown = { message: 'x' }, cabecalhos: Record<string, string> = {}): FetchApi {
  return async () => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json', ...cabecalhos } });
}

describe('configGithub', () => {
  it('usa main e api.github.com quando não há branch nem URL', () => {
    expect(configGithub({ GITHUB_TOKEN: 't', GITHUB_REPO: 'loja/catalogo' })).toEqual({
      token: 't',
      dono: 'loja',
      nome: 'catalogo',
      ramo: 'main',
      urlApi: 'https://api.github.com',
    });
  });

  it('aceita branch com barra e tira a barra final da URL da API', () => {
    const c = configGithub({ GITHUB_TOKEN: 't', GITHUB_REPO: 'a.b/c_d-e', GITHUB_BRANCH: 'release/2026', GITHUB_API_URL: 'http://127.0.0.1:9/' });
    expect(c).toMatchObject({ dono: 'a.b', nome: 'c_d-e', ramo: 'release/2026', urlApi: 'http://127.0.0.1:9' });
  });

  it.each([
    [{ GITHUB_REPO: 'loja/catalogo' }, 'GITHUB_TOKEN'],
    [{ GITHUB_TOKEN: 't' }, 'GITHUB_REPO'],
    [{ GITHUB_TOKEN: 't', GITHUB_REPO: 'sem-barra' }, 'GITHUB_REPO (use dono/nome)'],
    [{ GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b/c' }, 'GITHUB_REPO (use dono/nome)'],
    [{ GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b', GITHUB_BRANCH: 'main..x' }, 'GITHUB_BRANCH (nome inválido)'],
    [{ GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b', GITHUB_BRANCH: 'a b' }, 'GITHUB_BRANCH (nome inválido)'],
    [{ GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b', GITHUB_API_URL: 'ftp://x' }, 'GITHUB_API_URL (URL inválida)'],
  ])('configuração inválida %# aponta %s', (env, nome) => {
    expect(() => configGithub(env)).toThrowError(new RegExp(nome.replace(/[()]/g, '\\$&')));
    try {
      configGithub(env);
    } catch (e) {
      expect(e).toBeInstanceOf(ErroApi);
      expect((e as ErroApi).status).toBe(500);
    }
  });
});

describe('cliente do GitHub', () => {
  it('manda o token, o User-Agent e a versão da API em toda chamada', async () => {
    const { cliente, pedidos } = criar();
    await cliente.lerCabeca();
    expect(pedidos.length).toBeGreaterThan(0);
    for (const { init } of pedidos) {
      const h = new Headers(init?.headers);
      expect(h.get('authorization')).toBe('Bearer token-falso-so-para-testes');
      expect(h.get('user-agent')).toBeTruthy();
      expect(h.get('x-github-api-version')).toBe('2022-11-28');
      expect(h.get('accept')).toBe('application/vnd.github+json');
    }
  });

  it('lerCabeca devolve o commit atual e a árvore dele (2 chamadas)', async () => {
    const { cliente, github, pedidos } = criar();
    const cabeca = await cliente.lerCabeca();
    expect(cabeca.commit).toBe(github.cabeca());
    expect(cabeca.arvore).toMatch(/^[0-9a-f]{40}$/);
    expect(pedidos).toHaveLength(2);
  });

  it('lerArquivos devolve só o que está em content/, com o SHA de cada blob', async () => {
    const { cliente } = criar();
    const { arvore } = await cliente.lerCabeca();
    const arquivos = await cliente.lerArquivos(arvore);
    expect(Object.keys(arquivos)).toEqual(expect.arrayContaining(['content/config.json', 'content/produtos/cinto-teste.json', 'content/fotos/cinto-teste-11111111.jpg']));
    expect(Object.keys(arquivos).filter((c) => !c.startsWith('content/'))).toEqual([]);
    for (const sha of Object.values(arquivos)) expect(sha).toMatch(/^[0-9a-f]{40}$/);
  });

  it('lerEstado traz o commit, a árvore e o texto dos JSON de content/ e de content/produtos/, numa só consulta', async () => {
    const { cliente, github, pedidos } = criar();
    const estado = await cliente.lerEstado();
    expect(estado.commit).toBe(github.cabeca());
    expect(Object.keys(estado.textos).sort()).toEqual([
      'content/categorias.json',
      'content/config.json',
      'content/cores.json',
      'content/linhas.json',
      'content/produtos/bainha-teste.json',
      'content/produtos/cinto-teste.json',
      'content/produtos/coleira-teste.json',
    ]);
    expect(estado.textos['content/config.json']).toBe(github.texto('content/config.json'));
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].url).toBe('https://github.test/graphql');
    const enviado = JSON.parse(String(pedidos[0].init?.body));
    expect(enviado.variables).toEqual({
      dono: 'loja',
      nome: 'catalogo',
      ramo: 'refs/heads/main',
      conteudo: 'refs/heads/main:content',
      produtos: 'refs/heads/main:content/produtos',
    });
  });

  it('lerEstado falha com clareza se o repositório, a branch ou a pasta content/ não existem', async () => {
    const semRepo = criarClienteGithub(CONFIG, falhaComStatus(200, { data: { repository: null } }));
    await expect(semRepo.lerEstado()).rejects.toMatchObject({ tipo: 'nao-encontrado' });
    const comErros = criarClienteGithub(CONFIG, falhaComStatus(200, { errors: [{ message: 'Could not resolve' }] }));
    await expect(comErros.lerEstado()).rejects.toMatchObject({ tipo: 'nao-encontrado' });
    const semConteudo = criarClienteGithub(CONFIG, falhaComStatus(200, { data: { repository: { ref: { target: { oid: 'a'.repeat(40), tree: { oid: 'b'.repeat(40) } } }, conteudo: null, produtos: null } } }));
    await expect(semConteudo.lerEstado()).rejects.toMatchObject({ tipo: 'resposta-invalida' });
  });

  it('lerEstado recusa um JSON truncado pelo GitHub em vez de entregar texto cortado', async () => {
    const entrada = { name: 'config.json', type: 'blob', object: { text: '{"a":', isTruncated: true } };
    const cliente = criarClienteGithub(CONFIG, falhaComStatus(200, { data: { repository: { ref: { target: { oid: 'a'.repeat(40), tree: { oid: 'b'.repeat(40) } } }, conteudo: { entries: [entrada] }, produtos: { entries: [] } } } }));
    await expect(cliente.lerEstado()).rejects.toMatchObject({ tipo: 'resposta-invalida' });
  });

  it('criarBlob repassa o fluxo ao GitHub sem ler o corpo e devolve o SHA', async () => {
    const { cliente, pedidos, github } = criar();
    const corpo = JSON.stringify({ content: btoa('conteudo da foto'), encoding: 'base64' });
    const fluxo = new Response(corpo).body!;
    const sha = await cliente.criarBlob(fluxo);
    expect(sha).toMatch(/^[0-9a-f]{40}$/);
    const init = pedidos[0].init as RequestInit & { duplex?: string };
    expect(init.body).toBe(fluxo);
    expect(init.duplex).toBe('half');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(github.chamadas[0].corpo).toEqual({ content: btoa('conteudo da foto'), encoding: 'base64' });
  });

  it('criarArvore, criarCommit e atualizarRamo publicam um commit novo', async () => {
    const { cliente, github } = criar();
    const { commit, arvore } = await cliente.lerCabeca();
    const nova = await cliente.criarArvore(arvore, [{ path: 'content/config.json', mode: '100644', type: 'blob', content: '{}' }]);
    const novoCommit = await cliente.criarCommit('Painel: teste', nova, commit);
    expect(await cliente.atualizarRamo(novoCommit)).toBe('ok');
    expect(github.cabeca()).toBe(novoCommit);
    expect(github.texto('content/config.json')).toBe('{}');
  });

  it('atualizarRamo avisa "nao-fast-forward" quando alguém commitou no meio, e não esconde outros 422', async () => {
    const { cliente, github } = criar();
    const { commit, arvore } = await cliente.lerCabeca();
    const meu = await cliente.criarCommit('Painel: meu', arvore, commit);
    github.commitExterno({ 'content/config.json': '{}' });
    expect(await cliente.atualizarRamo(meu)).toBe('nao-fast-forward');
    await expect(cliente.atualizarRamo('f'.repeat(40))).rejects.toMatchObject({ tipo: 'entrada-invalida' });
  });

  it('atualizarRamo trata um 422 que não é fast-forward como branch protegida (é no PATCH da ref que as regras da branch agem)', async () => {
    const { cliente, github } = criar();
    const { commit, arvore } = await cliente.lerCabeca();
    const meu = await cliente.criarCommit('Painel: meu', arvore, commit);
    github.falharProxima('PATCH', '/git/refs/heads/main', 422, { message: 'Changes must be made through a pull request.' });
    await expect(cliente.atualizarRamo(meu)).rejects.toMatchObject({ tipo: 'branch-protegida' });
  });

  it('lerCommit, subarvoreDoConteudo e historicoDoConteudo', async () => {
    const { cliente, github } = criar();
    const alterado = github.commitExterno({ 'content/config.json': '{}' }, 'Painel: muda\n\ncorpo');
    const commit = await cliente.lerCommit(alterado);
    expect(commit.mensagem).toBe('Painel: muda\n\ncorpo');
    expect(commit.data).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(await cliente.subarvoreDoConteudo(commit.arvore)).toMatch(/^[0-9a-f]{40}$/);
    const historico = await cliente.historicoDoConteudo(20);
    expect(historico.map((c) => c.mensagem)).toEqual(['Painel: muda\n\ncorpo', 'Conteúdo inicial']);
  });

  it('subarvoreDoConteudo é null quando a árvore não tem content/', async () => {
    const github = criarGithubFalso({ arquivos: { 'README.md': 'oi' } });
    const cliente = criarClienteGithub(CONFIG, github.fetch);
    const { arvore } = await cliente.lerCabeca();
    expect(await cliente.subarvoreDoConteudo(arvore)).toBeNull();
  });
});

describe('erros do GitHub', () => {
  const lerCabeca = (buscar: FetchApi) => criarClienteGithub(CONFIG, buscar).lerCabeca();

  it.each([
    [401, {}, 'autenticacao', 502, 'github-token'],
    [403, {}, 'autenticacao', 502, 'github-token'],
    [403, { 'x-ratelimit-remaining': '0' }, 'limite', 503, 'github-limite'],
    [403, { 'retry-after': '30' }, 'limite', 503, 'github-limite'],
    [429, {}, 'limite', 503, 'github-limite'],
    [404, {}, 'nao-encontrado', 502, 'github-configuracao'],
    [500, {}, 'indisponivel', 502, 'github-indisponivel'],
    [503, {}, 'indisponivel', 502, 'github-indisponivel'],
    [418, {}, 'resposta-invalida', 502, 'github-resposta'],
  ])('status %i %j vira %s e depois %i %s', async (status, cabecalhos, tipo, statusApi, codigo) => {
    const erro = await lerCabeca(falhaComStatus(status, { message: 'x' }, cabecalhos)).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroGithub);
    expect(erro.tipo).toBe(tipo);
    const traduzido = erroDeGithub(erro);
    expect([traduzido.status, traduzido.codigo]).toEqual([statusApi, codigo]);
  });

  it.each([
    [403, 'Protected branch update failed for refs/heads/main.'],
    [422, 'Protected branch update failed for refs/heads/main. 2 of 2 required status checks are expected.'],
    [422, 'Repository rule violations found'],
  ])('%i "%s" é branch protegida, e não "token expirado" nem "foto não enviada"', async (status, message) => {
    const erro = await lerCabeca(falhaComStatus(status, { message })).catch((e) => e);
    expect(erro.tipo).toBe('branch-protegida');
    const traduzido = erroDeGithub(erro);
    expect([traduzido.status, traduzido.codigo]).toEqual([502, 'github-configuracao']);
    expect(traduzido.message).toContain('protegida');
  });

  it('403 com a mensagem de limite de requisições conta como limite', async () => {
    const erro = await lerCabeca(falhaComStatus(403, { message: 'API rate limit exceeded for user' })).catch((e) => e);
    expect(erro.tipo).toBe('limite');
  });

  it.each(['Resource not accessible by personal access token', 'Resource not accessible by integration'])(
    '403 "%s" é token sem a permissão (Contents só de leitura, por exemplo), e não "token expirado"',
    async (message) => {
      const erro = await lerCabeca(falhaComStatus(403, { message })).catch((e) => e);
      expect(erro.tipo).toBe('sem-permissao');
      const traduzido = erroDeGithub(erro);
      expect([traduzido.status, traduzido.codigo]).toEqual([502, 'github-configuracao']);
      expect(traduzido.message).toBe(
        'O token do GitHub não tem a permissão de que o painel precisa no repositório. Avise quem cuida do site: confira as permissões do token (passo 2.3 de docs/operacao.md).',
      );
    },
  );

  it('lerEstado: o erro FORBIDDEN do GraphQL é token sem permissão; NOT_FOUND e os sem tipo, repositório não encontrado', async () => {
    const consulta = (errors: unknown[]) => criarClienteGithub(CONFIG, falhaComStatus(200, { data: { repository: null }, errors })).lerEstado();
    await expect(consulta([{ type: 'FORBIDDEN', message: 'Resource not accessible by personal access token' }])).rejects.toMatchObject({ tipo: 'sem-permissao' });
    await expect(consulta([{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'loja/catalogo'." }])).rejects.toMatchObject({ tipo: 'nao-encontrado' });
    await expect(consulta([{ message: 'Something went wrong' }])).rejects.toMatchObject({ tipo: 'nao-encontrado' });
  });

  it('falha de rede vira "indisponivel"', async () => {
    const erro = await lerCabeca(() => Promise.reject(new TypeError('fetch failed'))).catch((e) => e);
    expect(erro).toMatchObject({ tipo: 'indisponivel' });
  });

  it('resposta que não é JSON vira "resposta-invalida"', async () => {
    const erro = await lerCabeca(async () => new Response('<html>erro</html>', { status: 200 })).catch((e) => e);
    expect(erro).toMatchObject({ tipo: 'resposta-invalida' });
  });

  it('SHA que não é SHA vira "resposta-invalida"', async () => {
    const erro = await lerCabeca(falhaComStatus(200, { object: { sha: 'abc' } })).catch((e) => e);
    expect(erro).toMatchObject({ tipo: 'resposta-invalida' });
  });

  it('nenhuma mensagem de erro carrega o token', async () => {
    const buscar = falhaComStatus(401, { message: 'Bad credentials token-falso-so-para-testes' });
    const erro = await lerCabeca(buscar).catch((e) => e);
    expect(JSON.stringify([erro.message, erroDeGithub(erro).message])).not.toContain('token-falso');
  });

  it('as mensagens para a pessoa da loja estão em português e dizem o que fazer', () => {
    expect(erroDeGithub(new ErroGithub('autenticacao', 401, 'x')).message).toBe(
      'A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md).',
    );
    expect(erroDeGithub(new ErroGithub('indisponivel', 500, 'x')).message).toContain('Tente de novo');
    expect(erroDeGithub(new ErroGithub('entrada-invalida', 422, 'x')).codigo).toBe('foto-nao-enviada');
  });

  it('viaGithub troca ErroGithub por ErroApi e deixa passar o resto', async () => {
    await expect(viaGithub(async () => Promise.reject(new ErroGithub('limite', 429, 'x')))).rejects.toMatchObject({ status: 503, codigo: 'github-limite' });
    await expect(viaGithub(async () => Promise.reject(new RangeError('outro')))).rejects.toBeInstanceOf(RangeError);
    await expect(viaGithub(async () => 7)).resolves.toBe(7);
  });
});

describe('o log dos erros do GitHub (o que a Cloudflare mostra em tempo real, para calibrar as mensagens)', () => {
  /** Roda as chamadas como a API roda (por `viaGithub`) e devolve o que foi para o log. */
  async function logDe(chamadas: () => Promise<unknown>): Promise<string[]> {
    const espiao = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await viaGithub(chamadas).catch(() => {});
      return espiao.mock.calls.map((argumentos) => argumentos.join(' '));
    } finally {
      espiao.mockRestore();
    }
  }

  it('uma linha com a operação, o status, o tipo e o que o GitHub disse', async () => {
    const cliente = criarClienteGithub(CONFIG, falhaComStatus(422, { message: 'Changes must be made through a pull request.' }));
    expect(await logDe(() => cliente.atualizarRamo('a'.repeat(40)))).toEqual([
      'Erro do GitHub em PATCH git/refs/heads/main: HTTP 422 (branch-protegida) — Changes must be made through a pull request.',
    ]);
  });

  it('a operação sai sem o dono, o nome do repositório e os parâmetros da URL', async () => {
    const cliente = criarClienteGithub(CONFIG, falhaComStatus(404, { message: 'Not Found' }));
    expect(await logDe(() => cliente.historicoDoConteudo(20))).toEqual(['Erro do GitHub em GET commits: HTTP 404 (nao-encontrado) — Not Found']);
    expect(await logDe(() => cliente.lerEstado())).toEqual(['Erro do GitHub em POST graphql: HTTP 404 (nao-encontrado) — Not Found']);
  });

  it('o token nunca vai para o log, nem quando o GitHub o repete na mensagem', async () => {
    const cliente = criarClienteGithub(CONFIG, falhaComStatus(401, { message: 'Bad credentials token-falso-so-para-testes' }));
    const log = await logDe(() => cliente.lerCabeca());
    expect(log).toEqual(['Erro do GitHub em GET git/ref/heads/main: HTTP 401 (autenticacao) — Bad credentials [token]']);
    expect(log.join('\n')).not.toContain('token-falso');
  });

  it('sem resposta (rede), a mensagem diz isso; e o que não é do GitHub não vai para este log', async () => {
    const semRede = criarClienteGithub(CONFIG, () => Promise.reject(new TypeError('fetch failed')));
    expect(await logDe(() => semRede.lerCabeca())).toEqual(['Erro do GitHub em GET git/ref/heads/main: sem resposta (indisponivel)']);
    expect(await logDe(() => Promise.reject(new RangeError('outro')))).toEqual([]);
  });

  it('o 403 de permissão leva as permissões que o GitHub aceitaria (X-Accepted-GitHub-Permissions)', async () => {
    const cliente = criarClienteGithub(
      CONFIG,
      falhaComStatus(403, { message: 'Resource not accessible by personal access token' }, { 'x-accepted-github-permissions': 'contents=write' }),
    );
    expect(await logDe(() => cliente.criarCommit('x', 'a'.repeat(40), 'b'.repeat(40)))).toEqual([
      'Erro do GitHub em POST git/commits: HTTP 403 (sem-permissao) — Resource not accessible by personal access token (permissões aceitas: contents=write)',
    ]);
  });

  it('os erros do GraphQL vão para o log com o tipo e a mensagem de cada um', async () => {
    const cliente = criarClienteGithub(
      CONFIG,
      falhaComStatus(200, { data: { repository: null }, errors: [{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'loja/catalogo'." }] }),
    );
    expect(await logDe(() => cliente.lerEstado())).toEqual([
      "Erro do GitHub em POST graphql: HTTP 200 (nao-encontrado) — NOT_FOUND: Could not resolve to a Repository with the name 'loja/catalogo'.",
    ]);
  });

  it.each<[string, FetchApi, (c: ReturnType<typeof criarClienteGithub>) => Promise<unknown>, string]>([
    ['resposta que não é JSON', async () => new Response('<html>erro</html>', { status: 200 }), (c) => c.lerCabeca(), 'Erro do GitHub em GET git/ref/heads/main: HTTP 200 (resposta-invalida) — Resposta que não é JSON'],
    ['SHA que não é SHA', falhaComStatus(200, { object: { sha: 'abc' } }), (c) => c.lerCabeca(), 'Erro do GitHub em GET git/ref/heads/main: HTTP 200 (resposta-invalida) — SHA ausente na resposta'],
    ['blob sem SHA', falhaComStatus(201, { url: 'x' }), (c) => c.criarBlob(new Response('{}').body!), 'Erro do GitHub em POST git/blobs: HTTP 201 (resposta-invalida) — SHA ausente na resposta'],
    ['blob que não é JSON', async () => new Response('ok', { status: 201 }), (c) => c.criarBlob(new Response('{}').body!), 'Erro do GitHub em POST git/blobs: HTTP 201 (resposta-invalida) — Resposta que não é JSON'],
    ['árvore truncada', falhaComStatus(200, { tree: [], truncated: true }), (c) => c.lerArquivos('a'.repeat(40)), `Erro do GitHub em GET git/trees/${'a'.repeat(40)}: HTTP 200 (resposta-invalida) — Árvore incompleta`],
    ['histórico que não é lista', falhaComStatus(200, { message: 'x' }), (c) => c.historicoDoConteudo(20), 'Erro do GitHub em GET commits: HTTP 200 (resposta-invalida) — Lista de commits inválida'],
    [
      'a pasta content/ que falta na branch',
      falhaComStatus(200, { data: { repository: { ref: { target: { oid: 'a'.repeat(40), tree: { oid: 'b'.repeat(40) } } }, conteudo: null, produtos: null } } }),
      (c) => c.lerEstado(),
      'Erro do GitHub em POST graphql: HTTP 200 (resposta-invalida) — A pasta content/ não existe na branch',
    ],
  ])('%s: a linha diz a operação e o motivo', async (_caso, buscar, chamar, linha) => {
    expect(await logDe(() => chamar(criarClienteGithub(CONFIG, buscar)))).toEqual([linha]);
  });

  it('a mensagem do GitHub vai numa linha só, cortada em 300 caracteres', () => {
    const linha = linhaDoErro(new ErroGithub('entrada-invalida', 422, 'x', `primeira\nsegunda ${'y'.repeat(400)}`, 'POST git/trees'));
    expect(linha).toMatch(/^Erro do GitHub em POST git\/trees: HTTP 422 \(entrada-invalida\) — primeira segunda y+$/);
    expect(linha.length).toBe('Erro do GitHub em POST git/trees: HTTP 422 (entrada-invalida) — '.length + 300);
  });
});
