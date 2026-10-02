import { describe, expect, it } from 'vitest';
import { manipularBlob } from './blob';
import { manipularEstado } from './estado';
import {
  detectarConflitos,
  entradasDaArvore,
  LIMITE_ARQUIVOS,
  LIMITE_MENSAGEM,
  LIMITE_TEXTO_JSON,
  manipularPublicar,
  mensagemDoCommit,
  validarPedido,
} from './publicar';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { ArquivoPublicacao, EstadoApi } from './tipos';

type Ambiente = Awaited<ReturnType<typeof criarAmbienteComGithub>>;

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);

async function estadoAtual(amb: Ambiente): Promise<EstadoApi> {
  const r = await manipularEstado(pedido('/api/estado', { metodo: 'GET', cookie: await amb.cookieAberto() }), amb.deps);
  return (await r.json()) as EstadoApi;
}

async function publicar(amb: Ambiente, corpo: unknown, sobrescrever: Parameters<typeof pedido>[1] = {}) {
  return manipularPublicar(pedido('/api/publicar', { corpo, cookie: await amb.cookieAberto(), ...sobrescrever }), amb.deps);
}

async function enviarFoto(amb: Ambiente, bytes: number[]): Promise<string> {
  const corpo = JSON.stringify({ content: btoa(String.fromCharCode(...bytes)), encoding: 'base64' });
  const r = await manipularBlob(pedido('/api/blob', { corpo, cookie: await amb.cookieAberto() }), amb.deps);
  return (await r.json()).sha;
}

const texto = (valor: unknown) => `${JSON.stringify(valor, null, 2)}\n`;

describe('POST /api/publicar', () => {
  it('um commit com tudo: grava JSON, entra com a foto já enviada, troca e apaga, e não toca no resto', async () => {
    const amb = await criarAmbienteComGithub();
    const { github } = amb;
    const antes = await estadoAtual(amb);
    const blobSha = await enviarFoto(amb, [0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
    github.chamadas.length = 0;

    const r = await publicar(amb, {
      mensagem: 'Painel: cria Guia Reforçada; altera Coleira Teste (+2 alterações)',
      arquivos: [
        { caminho: 'content/produtos/guia-reforcada.json', acao: 'gravar', texto: texto({ id: 'guia-reforcada' }), shaOriginal: null },
        { caminho: 'content/fotos/guia-reforcada-1a2b3c4d.jpg', acao: 'gravar', blobSha, shaOriginal: null },
        { caminho: 'content/produtos/coleira-teste.json', acao: 'gravar', texto: texto({ id: 'coleira-teste', nome: 'Novo nome' }), shaOriginal: antes.arquivos['content/produtos/coleira-teste.json'] },
        { caminho: 'content/produtos/bainha-teste.json', acao: 'apagar', shaOriginal: antes.arquivos['content/produtos/bainha-teste.json'] },
      ],
    });

    expect(r.status).toBe(200);
    const { sha } = await r.json();
    expect(sha).toBe(github.cabeca());
    expect(github.texto('content/produtos/guia-reforcada.json')).toBe(texto({ id: 'guia-reforcada' }));
    expect(github.texto('content/produtos/coleira-teste.json')).toContain('Novo nome');
    expect(github.texto('content/produtos/bainha-teste.json')).toBeUndefined();
    expect(Array.from(github.arquivos()['content/fotos/guia-reforcada-1a2b3c4d.jpg'])).toEqual([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
    expect(github.texto('src/app/page.tsx')).toBe('codigo');
    expect(github.texto('content/config.json')).toBe(github.texto('content/config.json', github.historico().at(-1)!.sha));
    expect(github.historico()[0].mensagem).toBe('Painel: cria Guia Reforçada; altera Coleira Teste (+2 alterações)');
  });

  it('o commit novo tem como pai o commit que estava no ar', async () => {
    const amb = await criarAmbienteComGithub();
    const antes = amb.github.cabeca();
    const estado = await estadoAtual(amb);
    await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
    expect(amb.github.historico().map((c) => c.sha)).toContain(antes);
    expect(amb.github.historico()[1].sha).toBe(antes);
  });

  it('gasta 6 chamadas ao GitHub: ref, commit, árvore, nova árvore, commit e ref (spec §10)', async () => {
    const amb = await criarAmbienteComGithub();
    const estado = await estadoAtual(amb);
    amb.github.chamadas.length = 0;
    await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
    expect(amb.github.chamadas.map((c) => `${c.metodo} ${c.caminho.replace(/[0-9a-f]{40}/g, '<sha>').split('?')[0]}`)).toEqual([
      'GET /repos/loja/catalogo/git/ref/heads/main',
      'GET /repos/loja/catalogo/git/commits/<sha>',
      'GET /repos/loja/catalogo/git/trees/<sha>',
      'POST /repos/loja/catalogo/git/trees',
      'POST /repos/loja/catalogo/git/commits',
      'PATCH /repos/loja/catalogo/git/refs/heads/main',
    ]);
  });

  it('ajusta a mensagem: "Painel:" na frente e uma só vez', async () => {
    const amb = await criarAmbienteComGithub();
    const estado = await estadoAtual(amb);
    const arquivo = (shaOriginal: string): ArquivoPublicacao => ({ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal });
    await publicar(amb, { mensagem: 'altera as configurações', arquivos: [arquivo(estado.arquivos['content/config.json'])] });
    expect(amb.github.historico()[0].mensagem).toBe('Painel: altera as configurações');
    const novo = await estadoAtual(amb);
    await publicar(amb, { mensagem: 'Painel: de novo', arquivos: [{ ...arquivo(novo.arquivos['content/config.json']), texto: '[]' }] });
    expect(amb.github.historico()[0].mensagem).toBe('Painel: de novo');
  });

  describe('concorrência por arquivo (409)', () => {
    it('um arquivo mudou por fora: 409 com a lista, nada é gravado e a branch fica onde estava', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      const externo = amb.github.commitExterno({ 'content/produtos/coleira-teste.json': '{"mudou":"por fora"}' });
      amb.github.chamadas.length = 0;
      const r = await publicar(amb, {
        mensagem: 'x',
        arquivos: [
          { caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] },
          { caminho: 'content/produtos/coleira-teste.json', acao: 'gravar', texto: '{"meu":true}', shaOriginal: estado.arquivos['content/produtos/coleira-teste.json'] },
        ],
      });
      expect(r.status).toBe(409);
      expect(await r.json()).toMatchObject({ erro: 'conflito', conflitos: ['content/produtos/coleira-teste.json'] });
      expect(amb.github.cabeca()).toBe(externo);
      expect(amb.github.chamadas.some((c) => c.metodo === 'POST')).toBe(false);
    });

    it('arquivo novo que alguém já criou com o mesmo nome conflita (shaOriginal null)', async () => {
      const amb = await criarAmbienteComGithub();
      amb.github.commitExterno({ 'content/produtos/guia.json': '{}' });
      const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/produtos/guia.json', acao: 'gravar', texto: '{"a":1}', shaOriginal: null }] });
      expect(r.status).toBe(409);
      expect((await r.json()).conflitos).toEqual(['content/produtos/guia.json']);
    });

    it('apagar um arquivo que já foi apagado ou alterado por fora conflita', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      amb.github.commitExterno({ 'content/produtos/bainha-teste.json': null, 'content/produtos/coleira-teste.json': '{"outro":1}' });
      const r = await publicar(amb, {
        mensagem: 'x',
        arquivos: [
          { caminho: 'content/produtos/bainha-teste.json', acao: 'apagar', shaOriginal: estado.arquivos['content/produtos/bainha-teste.json'] },
          { caminho: 'content/produtos/coleira-teste.json', acao: 'apagar', shaOriginal: estado.arquivos['content/produtos/coleira-teste.json'] },
        ],
      });
      expect(r.status).toBe(409);
      expect((await r.json()).conflitos).toEqual(['content/produtos/bainha-teste.json', 'content/produtos/coleira-teste.json']);
    });

    it('commits por fora em OUTROS arquivos não atrapalham (a concorrência é por arquivo)', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      amb.github.commitExterno({ 'content/cores.json': '[]', 'src/app/page.tsx': 'outro codigo' });
      const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
      expect(r.status).toBe(200);
      expect(amb.github.texto('content/cores.json')).toBe('[]');
      expect(amb.github.texto('content/config.json')).toBe('{}');
    });
  });

  describe('o repositório muda no meio da publicação', () => {
    it('refaz desde o começo quando a ref não avança (fast-forward) e mantém o commit de quem chegou primeiro', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      amb.github.antesDe('PATCH', '/git/refs/heads/main', () => amb.github.commitExterno({ 'content/cores.json': '[]' }, 'Painel: outra pessoa'));
      amb.github.chamadas.length = 0;
      const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
      expect(r.status).toBe(200);
      expect(amb.github.texto('content/cores.json')).toBe('[]');
      expect(amb.github.texto('content/config.json')).toBe('{}');
      expect(amb.github.chamadas.filter((c) => c.metodo === 'PATCH')).toHaveLength(2);
    });

    it('na repetição, um conflito de arquivo que só apareceu agora vira 409', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      amb.github.antesDe('PATCH', '/git/refs/heads/main', () => amb.github.commitExterno({ 'content/config.json': '{"por":"fora"}' }));
      const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
      expect(r.status).toBe(409);
      expect(amb.github.texto('content/config.json')).toBe('{"por":"fora"}');
    });

    it('desiste depois de 2 repetições (3 tentativas) com 503, sem perder o commit dos outros', async () => {
      const amb = await criarAmbienteComGithub();
      const estado = await estadoAtual(amb);
      amb.github.antesDe('PATCH', '/git/refs/heads/main', () => amb.github.commitExterno({ 'content/cores.json': `[${Math.random()}]` }), 3);
      const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
      expect(r.status).toBe(503);
      expect((await r.json()).erro).toBe('repositorio-ocupado');
      expect(amb.github.chamadas.filter((c) => c.metodo === 'PATCH')).toHaveLength(3);
      expect(amb.github.texto('content/config.json')).not.toBe('{}');
    });
  });

  describe('pedidos inválidos (400), todos recusados antes de falar com o GitHub', () => {
    const ok = { caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: SHA_A };
    it.each<[string, unknown, number, string]>([
      ['corpo que não é objeto', [], 400, 'pedido-invalido'],
      ['sem mensagem', { arquivos: [ok] }, 400, 'pedido-invalido'],
      ['mensagem em branco', { mensagem: '   ', arquivos: [ok] }, 400, 'pedido-invalido'],
      ['sem arquivos', { mensagem: 'x', arquivos: [] }, 400, 'pedido-invalido'],
      ['arquivos que não é lista', { mensagem: 'x', arquivos: 'content/config.json' }, 400, 'pedido-invalido'],
      ['arquivo que não é objeto', { mensagem: 'x', arquivos: [7] }, 400, 'pedido-invalido'],
      ['caminho fora de content/', { mensagem: 'x', arquivos: [{ ...ok, caminho: 'src/app/page.tsx' }] }, 400, 'caminho-invalido'],
      ['caminho com ..', { mensagem: 'x', arquivos: [{ ...ok, caminho: 'content/../package.json' }] }, 400, 'caminho-invalido'],
      ['caminho que não é texto', { mensagem: 'x', arquivos: [{ ...ok, caminho: 5 }] }, 400, 'caminho-invalido'],
      ['arquivo repetido', { mensagem: 'x', arquivos: [ok, ok] }, 400, 'pedido-invalido'],
      ['ação desconhecida', { mensagem: 'x', arquivos: [{ ...ok, acao: 'renomear' }] }, 400, 'pedido-invalido'],
      ['shaOriginal que não é SHA', { mensagem: 'x', arquivos: [{ ...ok, shaOriginal: 'abc' }] }, 400, 'pedido-invalido'],
      ['shaOriginal ausente', { mensagem: 'x', arquivos: [{ caminho: ok.caminho, acao: 'gravar', texto: '{}' }] }, 400, 'pedido-invalido'],
      ['JSON malformado', { mensagem: 'x', arquivos: [{ ...ok, texto: '{ "a": ' }] }, 400, 'json-invalido'],
      ['JSON sem texto', { mensagem: 'x', arquivos: [{ caminho: ok.caminho, acao: 'gravar', shaOriginal: SHA_A }] }, 400, 'pedido-invalido'],
      ['JSON com blobSha', { mensagem: 'x', arquivos: [{ ...ok, blobSha: SHA_B }] }, 400, 'pedido-invalido'],
      ['foto sem blobSha', { mensagem: 'x', arquivos: [{ caminho: 'content/fotos/a-1.jpg', acao: 'gravar', shaOriginal: null }] }, 400, 'pedido-invalido'],
      ['foto com blobSha que não é SHA', { mensagem: 'x', arquivos: [{ caminho: 'content/fotos/a-1.jpg', acao: 'gravar', blobSha: 'xyz', shaOriginal: null }] }, 400, 'pedido-invalido'],
      ['foto com texto', { mensagem: 'x', arquivos: [{ caminho: 'content/fotos/a-1.jpg', acao: 'gravar', texto: 'oi', blobSha: SHA_B, shaOriginal: null }] }, 400, 'pedido-invalido'],
      ['apagar sem shaOriginal', { mensagem: 'x', arquivos: [{ caminho: 'content/produtos/a.json', acao: 'apagar', shaOriginal: null }] }, 400, 'pedido-invalido'],
      ['apagar com texto', { mensagem: 'x', arquivos: [{ caminho: 'content/produtos/a.json', acao: 'apagar', texto: '{}', shaOriginal: SHA_A }] }, 400, 'pedido-invalido'],
      ['apagar um arquivo global', { mensagem: 'x', arquivos: [{ caminho: 'content/cores.json', acao: 'apagar', shaOriginal: SHA_A }] }, 400, 'caminho-invalido'],
      ['arquivos demais', { mensagem: 'x', arquivos: Array.from({ length: LIMITE_ARQUIVOS + 1 }, (_, i) => ({ ...ok, caminho: `content/produtos/p-${i}.json` })) }, 413, 'muito-grande'],
      ['JSON grande demais', { mensagem: 'x', arquivos: [{ ...ok, texto: JSON.stringify({ a: 'x'.repeat(LIMITE_TEXTO_JSON) }) }] }, 413, 'muito-grande'],
    ])('%s', async (_motivo, corpo, status, codigo) => {
      const amb = await criarAmbienteComGithub();
      const r = await publicar(amb, corpo);
      expect([r.status, (await r.json()).erro]).toEqual([status, codigo]);
      expect(amb.github.chamadas).toEqual([]);
    });

    it('o texto JSON conta em bytes: acentos pesam mais que letras', () => {
      const acentos = '"' + 'é'.repeat(LIMITE_TEXTO_JSON / 2 + 1) + '"';
      expect(() => validarPedido({ mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: acentos, shaOriginal: SHA_A }] })).toThrowError(/grande demais/);
    });

    it('um corpo que não é JSON responde 400 "json-invalido"; grande demais, 413', async () => {
      const amb = await criarAmbienteComGithub();
      expect((await publicar(amb, '{ não é json')).status).toBe(400);
      expect((await publicar(amb, 'x'.repeat(2 * 1024 * 1024))).status).toBe(413);
    });
  });

  it('recusa Origin de outro site (403), sem sessão (401) e sem JSON (415), sem falar com o GitHub', async () => {
    const amb = await criarAmbienteComGithub();
    const corpo = { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: SHA_A }] };
    expect((await publicar(amb, corpo, { origem: 'https://evil.test' })).status).toBe(403);
    expect((await publicar(amb, corpo, { origem: null })).status).toBe(403);
    expect((await manipularPublicar(pedido('/api/publicar', { corpo }), amb.deps)).status).toBe(401);
    expect((await publicar(amb, JSON.stringify(corpo), { tipo: 'text/plain' })).status).toBe(415);
    expect(amb.github.chamadas).toEqual([]);
  });

  it('uma foto que nunca foi enviada (blobSha que o GitHub não conhece) vira 400 "foto-nao-enviada"', async () => {
    const amb = await criarAmbienteComGithub();
    const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/fotos/a-1.jpg', acao: 'gravar', blobSha: SHA_B, shaOriginal: null }] });
    expect([r.status, (await r.json()).erro]).toEqual([400, 'foto-nao-enviada']);
  });

  it.each([
    [422, 'Changes must be made through a pull request.'],
    [422, 'Cannot update this protected ref.'],
    [422, 'At least 1 approving review is required by reviewers with write access.'],
    [403, 'Protected branch update failed for refs/heads/main.'],
  ])('branch protegida no PATCH da ref (%i "%s") vira 502 "github-configuracao" falando de proteção, nunca "foto não enviada"', async (status, message) => {
    const amb = await criarAmbienteComGithub();
    const antes = amb.github.cabeca();
    const estado = await estadoAtual(amb);
    amb.github.falharProxima('PATCH', '/git/refs/heads/main', status, { message });
    const r = await publicar(amb, { mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] });
    const corpo = await r.json();
    expect([r.status, corpo.erro]).toEqual([502, 'github-configuracao']);
    expect(corpo.mensagem).toContain('protegida');
    expect(amb.github.cabeca()).toBe(antes);
  });

  it('erros do GitHub viram erros da API, sem mexer na branch', async () => {
    const amb = await criarAmbienteComGithub();
    const antes = amb.github.cabeca();
    const arquivos = [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: SHA_A }];
    amb.github.falharProxima('GET', '/git/ref/heads/main', 401);
    expect((await (await publicar(amb, { mensagem: 'x', arquivos })).json()).erro).toBe('github-token');
    amb.github.falharProxima('GET', '/git/ref/heads/main', 500);
    expect((await (await publicar(amb, { mensagem: 'x', arquivos })).json()).erro).toBe('github-indisponivel');
    expect(amb.github.cabeca()).toBe(antes);
  });
});

describe('mensagemDoCommit', () => {
  it('põe "Painel:" na frente, uma vez só', () => {
    expect(mensagemDoCommit('cria Guia')).toBe('Painel: cria Guia');
    expect(mensagemDoCommit('Painel: cria Guia')).toBe('Painel: cria Guia');
    expect(mensagemDoCommit('  espaços  ')).toBe('Painel: espaços');
  });

  it('troca caracteres de controle por espaço e mantém quebras de linha', () => {
    expect(mensagemDoCommit('linha 1\r\nlinha 2\u0000\u0007fim')).toBe('Painel: linha 1\nlinha 2  fim');
  });

  it(`corta em ${LIMITE_MENSAGEM} caracteres sem quebrar emoji ao meio`, () => {
    const longa = mensagemDoCommit('🐕'.repeat(500));
    expect([...longa]).toHaveLength(LIMITE_MENSAGEM);
    expect(longa.endsWith('…')).toBe(true);
    expect(longa).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])/);
  });
});

describe('detectarConflitos e entradasDaArvore', () => {
  const arquivos: ArquivoPublicacao[] = [
    { caminho: 'content/a.json', acao: 'gravar', texto: '{}', shaOriginal: SHA_A },
    { caminho: 'content/produtos/novo.json', acao: 'gravar', texto: '{}', shaOriginal: null },
    { caminho: 'content/fotos/f-1.jpg', acao: 'gravar', blobSha: SHA_B, shaOriginal: null },
    { caminho: 'content/produtos/velho.json', acao: 'apagar', shaOriginal: SHA_B },
  ];

  it('conflito é o SHA atual diferente do original; ausente conta como null', () => {
    expect(detectarConflitos(arquivos, { 'content/a.json': SHA_A, 'content/produtos/velho.json': SHA_B })).toEqual([]);
    expect(detectarConflitos(arquivos, { 'content/a.json': SHA_B, 'content/produtos/velho.json': SHA_B, 'content/produtos/novo.json': SHA_A })).toEqual([
      'content/a.json',
      'content/produtos/novo.json',
    ]);
    expect(detectarConflitos(arquivos, {})).toEqual(['content/a.json', 'content/produtos/velho.json']);
  });

  it('monta as entradas da árvore: texto dos JSON, sha das fotos e sha null para apagar', () => {
    expect(entradasDaArvore(arquivos)).toEqual([
      { path: 'content/a.json', mode: '100644', type: 'blob', content: '{}' },
      { path: 'content/produtos/novo.json', mode: '100644', type: 'blob', content: '{}' },
      { path: 'content/fotos/f-1.jpg', mode: '100644', type: 'blob', sha: SHA_B },
      { path: 'content/produtos/velho.json', mode: '100644', type: 'blob', sha: null },
    ]);
  });
});
