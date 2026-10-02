import { describe, expect, it } from 'vitest';
import { ErroApi } from './respostas';
import { exigirAmbiente, exigirJson, exigirOrigem, exigirSessao, ipDoCliente } from './protecao';
import { criarAmbienteDeTeste, pedido } from './teste-api';
import { gerarHashSenha, ITERACOES_MINIMAS } from './senha';

function falha(fn: () => unknown): ErroApi {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ErroApi);
    return e as ErroApi;
  }
  throw new Error('não falhou');
}

describe('exigirOrigem', () => {
  it('aceita o Origin igual ao host do site', () => {
    expect(() => exigirOrigem(pedido('/api/publicar'))).not.toThrow();
  });

  it.each([
    ['de outro site', 'https://outro.test'],
    ['com outra porta', 'https://catalogo.test:8443'],
    ['em http', 'http://catalogo.test'],
    ['nulo (iframe, arquivo local)', 'null'],
    ['com subdomínio parecido', 'https://catalogo.test.evil.com'],
  ])('recusa Origin %s com 403', (_motivo, origem) => {
    const erro = falha(() => exigirOrigem(pedido('/api/publicar', { origem })));
    expect(erro.status).toBe(403);
    expect(erro.codigo).toBe('origem-invalida');
  });

  it('recusa POST sem Origin', () => {
    expect(falha(() => exigirOrigem(pedido('/api/publicar', { origem: null }))).status).toBe(403);
  });
});

describe('exigirJson', () => {
  it('aceita application/json, com ou sem charset e em qualquer caixa', () => {
    for (const tipo of ['application/json', 'application/json; charset=utf-8', 'Application/JSON']) {
      expect(() => exigirJson(pedido('/x', { tipo }))).not.toThrow();
    }
  });

  it.each(['text/plain', 'multipart/form-data; boundary=x', 'application/x-www-form-urlencoded', 'application/jsonp', null])(
    'recusa %s com 415',
    (tipo) => {
      const erro = falha(() => exigirJson(pedido('/x', { tipo })));
      expect(erro.status).toBe(415);
      expect(erro.codigo).toBe('tipo-invalido');
    },
  );
});

describe('exigirSessao', () => {
  it('deixa passar com o cookie de uma sessão aberta', async () => {
    const { deps, cookieAberto } = await criarAmbienteDeTeste();
    await expect(exigirSessao(pedido('/api/estado', { metodo: 'GET', cookie: await cookieAberto() }), deps)).resolves.toBeUndefined();
  });

  it('responde 401 sem cookie, com cookie adulterado e com a sessão vencida', async () => {
    const { deps, cookieAberto, avancar } = await criarAmbienteDeTeste();
    const cookie = await cookieAberto();
    for (const c of [undefined, `${cookie}x`, 'ra_sessao=1.abc']) {
      await expect(exigirSessao(pedido('/api/estado', { metodo: 'GET', cookie: c }), deps)).rejects.toMatchObject({ status: 401, codigo: 'nao-autenticado' });
    }
    avancar(8 * 24 * 3600 * 1000);
    await expect(exigirSessao(pedido('/api/estado', { metodo: 'GET', cookie }), deps)).rejects.toMatchObject({ status: 401 });
  });

  it('sem SESSAO_SEGREDO é erro de configuração (500), nunca "autenticado"', async () => {
    const { deps } = await criarAmbienteDeTeste({ SESSAO_SEGREDO: undefined });
    await expect(exigirSessao(pedido('/api/estado', { metodo: 'GET', cookie: 'ra_sessao=9999999999.x' }), deps)).rejects.toMatchObject({
      status: 500,
      codigo: 'configuracao',
    });
  });
});

describe('exigirAmbiente', () => {
  it('lista só os nomes do que falta, nunca os valores', async () => {
    const { deps } = await criarAmbienteDeTeste({ GITHUB_TOKEN: undefined, GITHUB_REPO: '' });
    const erro = falha(() => exigirAmbiente(deps.env, ['GITHUB_TOKEN', 'GITHUB_REPO', 'SESSAO_SEGREDO']));
    expect(erro.status).toBe(500);
    expect(erro.message).toBe('Falta configurar na Cloudflare: GITHUB_TOKEN, GITHUB_REPO.');
  });

  it('recusa um hash de senha mal formado', () => {
    const erro = falha(() => exigirAmbiente({ ADMIN_SENHA_HASH: 'senha-em-texto-puro' }, ['ADMIN_SENHA_HASH']));
    expect(erro.message).toBe('Falta configurar na Cloudflare: ADMIN_SENHA_HASH (formato inválido).');
    expect(erro.message).not.toContain('texto-puro');
  });

  it('aceita um hash bem formado', async () => {
    const ADMIN_SENHA_HASH = await gerarHashSenha('uma-senha-longa-12', ITERACOES_MINIMAS);
    expect(() => exigirAmbiente({ ADMIN_SENHA_HASH }, ['ADMIN_SENHA_HASH'])).not.toThrow();
  });
});

describe('ipDoCliente', () => {
  it('usa o cabeçalho que a Cloudflare preenche, ou um valor fixo quando não há', () => {
    expect(ipDoCliente(pedido('/x', { ip: '203.0.113.7' }))).toBe('203.0.113.7');
    expect(ipDoCliente(pedido('/x'))).toBe('desconhecido');
  });
});
