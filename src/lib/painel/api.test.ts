import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { criarClienteApi, ErroDaApi } from './api';
import { criarServidorDeTeste } from './teste-painel';

async function falha(promessa: Promise<unknown>): Promise<ErroDaApi> {
  try {
    await promessa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErroDaApi);
    return e as ErroDaApi;
  }
  throw new Error('não falhou');
}

describe('cliente da API do painel, contra a API de verdade', () => {
  it('sem sessão, o estado dá 401 "sessão expirada"; com a senha certa, abre e devolve o estado', async () => {
    const s = await criarServidorDeTeste();
    const erro = await falha(s.api.estado());
    expect([erro.status, erro.codigo, erro.sessaoExpirada, erro.repetivel]).toEqual([401, 'nao-autenticado', true, false]);

    await s.entrar();
    const estado = await s.api.estado();
    expect(estado.sha).toBe(s.github.cabeca());
    expect(estado.arquivos['content/config.json']).toMatch(/^[0-9a-f]{40}$/);
    expect(estado.conteudo.produtos).toHaveLength(3);
  });

  it('senha errada é 401 "senha-incorreta" e não conta como sessão expirada', async () => {
    const s = await criarServidorDeTeste();
    const erro = await falha(criarClienteApi(s.buscar).login('senha-errada-123'));
    expect([erro.status, erro.codigo, erro.sessaoExpirada]).toEqual([401, 'senha-incorreta', false]);
    expect(erro.message).toBe('Senha incorreta.');
  });

  it('o limite de tentativas traz o tempo de espera', async () => {
    const s = await criarServidorDeTeste();
    for (let i = 0; i < 5; i += 1) await falha(s.api.login('senha-errada-123'));
    const erro = await falha(s.api.login('senha-errada-123'));
    expect([erro.status, erro.codigo]).toEqual([429, 'limite-de-tentativas']);
    expect(erro.esperarS).toBeGreaterThan(0);
  });

  it('o logout encerra a sessão', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    await s.api.logout();
    expect((await falha(s.api.estado())).sessaoExpirada).toBe(true);
  });

  it('envia uma foto e publica com ela, devolvendo os SHAs', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const estado = await s.api.estado();
    const blobSha = await s.api.enviarFoto(btoa('bytes de uma foto'));
    expect(blobSha).toMatch(/^[0-9a-f]{40}$/);
    const sha = await s.api.publicar({
      mensagem: 'Painel: cria Guia',
      arquivos: [
        { caminho: 'content/fotos/guia-1a2b3c4d.jpg', acao: 'gravar', blobSha, shaOriginal: null },
        { caminho: 'content/config.json', acao: 'gravar', texto: serializarJson({ ...conteudoExemplo().config, catalogo: { ...conteudoExemplo().config.catalogo, edicao: '2027' } }), shaOriginal: estado.arquivos['content/config.json'] },
      ],
    });
    expect(sha).toBe(s.github.cabeca());
    expect(s.github.texto('content/config.json')).toContain('2027');
    expect((await s.api.historico())[0]).toMatchObject({ sha, origem: 'painel', mensagem: 'Painel: cria Guia' });
  });

  it('o 409 traz a lista de conflitos', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const estado = await s.api.estado();
    s.github.commitExterno({ 'content/config.json': '{"por":"fora"}' });
    const erro = await falha(s.api.publicar({ mensagem: 'x', arquivos: [{ caminho: 'content/config.json', acao: 'gravar', texto: '{}', shaOriginal: estado.arquivos['content/config.json'] }] }));
    expect([erro.status, erro.codigo, erro.conflitos]).toEqual([409, 'conflito', ['content/config.json']]);
  });

  it('restaura uma versão e devolve o SHA do commit novo', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const inicial = s.github.cabeca();
    s.github.commitExterno({ 'content/config.json': '{"muda":1}' }, 'Painel: muda');
    const sha = await s.api.restaurar(inicial);
    expect(sha).toBe(s.github.cabeca());
    expect(s.github.texto('content/config.json')).toContain('Real Acessórios');
  });

  it('lê o versao.json do site publicado', async () => {
    const s = await criarServidorDeTeste();
    s.versaoNoAr.commit = 'a'.repeat(40);
    expect((await s.api.versao()).commit).toBe('a'.repeat(40));
  });
});

describe('erros que não vêm da API', () => {
  it('sem rede: status 0, código "rede", vale tentar de novo', async () => {
    const api = criarClienteApi(() => Promise.reject(new TypeError('Failed to fetch')));
    const erro = await falha(api.estado());
    expect([erro.status, erro.codigo, erro.repetivel]).toEqual([0, 'rede', true]);
    expect(erro.message).toBe('Sem conexão com o servidor. Confira a internet e tente de novo.');
  });

  it('um 502 em HTML (a Cloudflare no meio) vira "resposta", e vale tentar de novo', async () => {
    const api = criarClienteApi(async () => new Response('<html>Bad gateway</html>', { status: 502 }));
    const erro = await falha(api.publicar({ mensagem: 'x', arquivos: [] }));
    expect([erro.status, erro.codigo, erro.repetivel]).toEqual([502, 'resposta', true]);
    expect(erro.message).toBe('O servidor respondeu algo inesperado. Tente de novo.');
  });

  it('um 200 que não é JSON também é "resposta"', async () => {
    const api = criarClienteApi(async () => new Response('ok', { status: 200 }));
    expect((await falha(api.estado())).codigo).toBe('resposta');
    expect((await falha(api.publicar({ mensagem: 'x', arquivos: [] }))).codigo).toBe('resposta');
    expect((await falha(api.historico())).codigo).toBe('resposta');
  });

  it('um publicar que responde 200 sem "sha" não é aceito', async () => {
    const api = criarClienteApi(async () => Response.json({ outro: 1 }));
    expect((await falha(api.publicar({ mensagem: 'x', arquivos: [] }))).codigo).toBe('resposta');
  });

  it('erros da API com a mensagem em português chegam como estão, e 4xx não é repetível', async () => {
    const api = criarClienteApi(async () => Response.json({ erro: 'foto-nao-enviada', mensagem: 'Uma das fotos não chegou ao servidor.' }, { status: 400 }));
    const erro = await falha(api.enviarFoto('x'));
    expect([erro.status, erro.codigo, erro.message, erro.repetivel]).toEqual([400, 'foto-nao-enviada', 'Uma das fotos não chegou ao servidor.', false]);
  });

  it('o logout sai sem corpo e sem Content-Type; o resto manda JSON', async () => {
    const vistos: { caminho: string; metodo?: string; corpo: unknown; tipo: string | null }[] = [];
    const api = criarClienteApi(async (caminho, init) => {
      vistos.push({ caminho, metodo: init?.method, corpo: init?.body, tipo: new Headers(init?.headers).get('content-type') });
      return caminho === '/api/logout' ? new Response(null, { status: 204 }) : Response.json({ sha: 'a'.repeat(40) });
    });
    await api.logout();
    await api.restaurar('b'.repeat(40));
    expect(vistos).toEqual([
      { caminho: '/api/logout', metodo: 'POST', corpo: undefined, tipo: null },
      { caminho: '/api/restaurar', metodo: 'POST', corpo: JSON.stringify({ sha: 'b'.repeat(40) }), tipo: 'application/json' },
    ]);
  });
});
