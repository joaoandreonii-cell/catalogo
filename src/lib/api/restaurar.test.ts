import { describe, expect, it } from 'vitest';
import { manipularHistorico } from './historico';
import { manipularRestaurar, mensagemDaRestauracao } from './restaurar';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { ItemHistorico } from './tipos';

type Ambiente = Awaited<ReturnType<typeof criarAmbienteComGithub>>;

async function restaurar(amb: Ambiente, corpo: unknown, sobrescrever: Parameters<typeof pedido>[1] = {}) {
  return manipularRestaurar(pedido('/api/restaurar', { corpo, cookie: await amb.cookieAberto(), ...sobrescrever }), amb.deps);
}

/** Três publicações do painel depois do conteúdo inicial. Devolve o SHA de cada uma, da mais antiga para a mais nova. */
function publicacoes(amb: Ambiente) {
  const { github, avancar } = amb;
  const inicial = github.cabeca();
  avancar(3_600_000);
  const um = github.commitExterno({ 'content/config.json': '{"versao":1}', 'content/fotos/nova-1a2b3c4d.jpg': 'foto' }, 'Painel: primeira');
  avancar(3_600_000);
  const dois = github.commitExterno({ 'content/config.json': '{"versao":2}', 'content/cores.json': '[]' }, 'Painel: segunda');
  avancar(3_600_000);
  const tres = github.commitExterno({ 'content/produtos/bainha-teste.json': null, 'src/app/page.tsx': 'codigo novo' }, 'Painel: terceira');
  return { inicial, um, dois, tres };
}

describe('POST /api/restaurar', () => {
  it('cria um commit novo com content/ igual ao da versão escolhida, sem tocar no código', async () => {
    const amb = await criarAmbienteComGithub();
    const { inicial, tres } = publicacoes(amb);
    const r = await restaurar(amb, { sha: inicial });
    expect(r.status).toBe(200);
    const { sha } = await r.json();
    expect(sha).toBe(amb.github.cabeca());
    expect(sha).not.toBe(inicial);
    for (const caminho of Object.keys(amb.github.arquivos(inicial)).filter((c) => c.startsWith('content/'))) {
      expect(amb.github.texto(caminho), caminho).toBe(amb.github.texto(caminho, inicial));
    }
    expect(Object.keys(amb.github.arquivos()).filter((c) => c.startsWith('content/')).sort()).toEqual(
      Object.keys(amb.github.arquivos(inicial)).filter((c) => c.startsWith('content/')).sort(),
    );
    expect(amb.github.texto('src/app/page.tsx')).toBe('codigo novo');
    expect(amb.github.historico()[1].sha).toBe(tres);
  });

  it('as fotos publicadas depois da versão escolhida saem; as que ela tinha voltam', async () => {
    const amb = await criarAmbienteComGithub();
    const { um } = publicacoes(amb);
    await restaurar(amb, { sha: um });
    expect(amb.github.texto('content/fotos/nova-1a2b3c4d.jpg')).toBe('foto');
    expect(amb.github.texto('content/produtos/bainha-teste.json')).toBeDefined();
    expect(amb.github.texto('content/cores.json')).not.toBe('[]');
    expect(amb.github.texto('content/config.json')).toBe('{"versao":1}');
  });

  it('a mensagem diz de que dia e hora (no horário da loja) é a versão e o começo do SHA', async () => {
    const amb = await criarAmbienteComGithub();
    const { um } = publicacoes(amb);
    await restaurar(amb, { sha: um });
    expect(amb.github.historico()[0].mensagem).toBe(`Painel: volta o catálogo para a versão de 02/10/2026 13:00 (${um.slice(0, 7)})`);
  });

  it('"Desfazer a última publicação" é voltar para a penúltima', async () => {
    const amb = await criarAmbienteComGithub();
    const { dois } = publicacoes(amb);
    await restaurar(amb, { sha: dois });
    expect(amb.github.texto('content/produtos/bainha-teste.json')).toBeDefined();
    expect(amb.github.texto('content/config.json')).toBe('{"versao":2}');
  });

  it('a própria restauração aparece no histórico como publicação do painel e pode ser desfeita', async () => {
    const amb = await criarAmbienteComGithub();
    const { dois, tres } = publicacoes(amb);
    await restaurar(amb, { sha: dois });
    const itens = (await (await manipularHistorico(pedido('/api/historico', { metodo: 'GET', cookie: await amb.cookieAberto() }), amb.deps)).json()) as ItemHistorico[];
    expect(itens[0]).toMatchObject({ origem: 'painel' });
    expect(itens[0].mensagem).toMatch(/^Painel: volta o catálogo para a versão de /);
    await restaurar(amb, { sha: tres });
    expect(amb.github.texto('content/produtos/bainha-teste.json')).toBeUndefined();
  });

  it('voltar para o que já está no ar não cria commit vazio', async () => {
    const amb = await criarAmbienteComGithub();
    const { tres } = publicacoes(amb);
    amb.github.chamadas.length = 0;
    const r = await restaurar(amb, { sha: tres });
    expect(r.status).toBe(200);
    expect((await r.json()).sha).toBe(tres);
    expect(amb.github.cabeca()).toBe(tres);
    expect(amb.github.chamadas.some((c) => c.metodo !== 'GET')).toBe(false);
  });

  it('um commit só de código, que não mexeu em content/, não está na lista de versões: 404', async () => {
    const amb = await criarAmbienteComGithub();
    publicacoes(amb);
    const soCodigo = amb.github.commitExterno({ 'src/app/page.tsx': 'x' }, 'Muda o código');
    const r = await restaurar(amb, { sha: soCodigo });
    expect([r.status, (await r.json()).erro]).toEqual([404, 'versao-desconhecida']);
  });

  it('um SHA qualquer, ou uma publicação mais velha que as últimas 20, também dá 404', async () => {
    const amb = await criarAmbienteComGithub();
    const inicial = amb.github.cabeca();
    for (let i = 0; i < 22; i += 1) amb.github.commitExterno({ 'content/config.json': `{"n":${i}}` }, `Painel: ${i}`);
    for (const sha of ['f'.repeat(40), inicial]) {
      const r = await restaurar(amb, { sha });
      expect([r.status, (await r.json()).erro]).toEqual([404, 'versao-desconhecida']);
    }
    expect(amb.github.chamadas.some((c) => c.metodo === 'POST')).toBe(false);
  });

  it('refaz quando alguém commita no meio e restaura sobre o commit mais novo', async () => {
    const amb = await criarAmbienteComGithub();
    const { inicial } = publicacoes(amb);
    amb.github.antesDe('PATCH', '/git/refs/heads/main', () => amb.github.commitExterno({ 'src/app/page.tsx': 'mais novo' }, 'Muda o código de novo'));
    const r = await restaurar(amb, { sha: inicial });
    expect(r.status).toBe(200);
    expect(amb.github.texto('src/app/page.tsx')).toBe('mais novo');
    expect(amb.github.texto('content/config.json')).toBe(amb.github.texto('content/config.json', inicial));
  });

  it('recusa pedido sem SHA, com SHA mal formado, com corpo que não é JSON, Origin de outro site, sem sessão e sem JSON', async () => {
    const amb = await criarAmbienteComGithub();
    const { inicial } = publicacoes(amb);
    amb.github.chamadas.length = 0;
    for (const corpo of [{}, { sha: 5 }, { sha: 'abc' }, { sha: inicial.toUpperCase() }, null]) {
      expect((await restaurar(amb, corpo)).status, JSON.stringify(corpo)).toBe(400);
    }
    expect((await restaurar(amb, '{ não é json')).status).toBe(400);
    expect((await restaurar(amb, { sha: inicial }, { origem: 'https://evil.test' })).status).toBe(403);
    expect((await manipularRestaurar(pedido('/api/restaurar', { corpo: { sha: inicial } }), amb.deps)).status).toBe(401);
    expect((await restaurar(amb, JSON.stringify({ sha: inicial }), { tipo: 'text/plain' })).status).toBe(415);
    expect(amb.github.chamadas).toEqual([]);
  });

  it('erros do GitHub viram erros da API', async () => {
    const amb = await criarAmbienteComGithub();
    const { inicial } = publicacoes(amb);
    amb.github.falharProxima('GET', '/commits', 502);
    const r = await restaurar(amb, { sha: inicial });
    expect([r.status, (await r.json()).erro]).toEqual([502, 'github-indisponivel']);
  });
});

describe('mensagemDaRestauracao', () => {
  it('sem data legível, só o SHA', () => {
    expect(mensagemDaRestauracao('abcdef1234', 'lixo')).toBe('Painel: volta o catálogo para a versão (abcdef1)');
  });

  it('data na virada do dia usa o horário de Brasília', () => {
    expect(mensagemDaRestauracao('abcdef1234', '2026-10-02T02:30:00Z')).toBe('Painel: volta o catálogo para a versão de 01/10/2026 23:30 (abcdef1)');
  });
});
