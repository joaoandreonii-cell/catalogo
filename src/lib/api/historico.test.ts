import { describe, expect, it } from 'vitest';
import { LIMITE_HISTORICO, manipularHistorico, origemDoCommit } from './historico';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { ItemHistorico } from './tipos';

const pedirHistorico = (cookie?: string) => pedido('/api/historico', { metodo: 'GET', cookie });

describe('GET /api/historico', () => {
  it('lista as publicações que mexeram em content/, da mais nova para a mais antiga, com a origem', async () => {
    const { deps, github, cookieAberto, avancar } = await criarAmbienteComGithub();
    avancar(60_000);
    github.commitExterno({ 'src/app/page.tsx': 'só código' }, 'Muda o código');
    avancar(60_000);
    const doPainel = github.commitExterno({ 'content/config.json': '{}' }, 'Painel: altera as configurações\n\ndetalhe longo');
    avancar(60_000);
    const dePessoa = github.commitExterno({ 'content/cores.json': '[]' }, 'Ajuste manual das cores');
    const r = await manipularHistorico(pedirHistorico(await cookieAberto()), deps);
    expect(r.status).toBe(200);
    const itens = (await r.json()) as ItemHistorico[];
    expect(itens.map((i) => [i.sha, i.mensagem, i.origem])).toEqual([
      [dePessoa, 'Ajuste manual das cores', 'outra'],
      [doPainel, 'Painel: altera as configurações', 'painel'],
      [github.historico().at(-1)!.sha, 'Conteúdo inicial', 'outra'],
    ]);
    for (const item of itens) expect(item.data).toMatch(/^2026-10-02T/);
  });

  it('traz no máximo 20 publicações', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    for (let i = 0; i < 24; i += 1) github.commitExterno({ 'content/config.json': `{"n":${i}}` }, `Painel: muda ${i}`);
    const itens = (await (await manipularHistorico(pedirHistorico(await cookieAberto()), deps)).json()) as ItemHistorico[];
    expect(LIMITE_HISTORICO).toBe(20);
    expect(itens).toHaveLength(20);
    expect(itens[0].mensagem).toBe('Painel: muda 23');
  });

  it('sem sessão responde 401', async () => {
    const { deps, github } = await criarAmbienteComGithub();
    expect((await manipularHistorico(pedirHistorico(), deps)).status).toBe(401);
    expect(github.chamadas).toEqual([]);
  });

  it('erro do GitHub vira erro da API', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    github.falharProxima('GET', '/commits', 403, { message: 'API rate limit exceeded' });
    const r = await manipularHistorico(pedirHistorico(await cookieAberto()), deps);
    expect([r.status, (await r.json()).erro]).toEqual([503, 'github-limite']);
  });
});

describe('origemDoCommit', () => {
  it('só "Painel:" no começo conta como painel', () => {
    expect(origemDoCommit('Painel: cria Coleira')).toBe('painel');
    expect(origemDoCommit('painel: cria')).toBe('outra');
    expect(origemDoCommit('Fix: ajuste no Painel: x')).toBe('outra');
  });
});
