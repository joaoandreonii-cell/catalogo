import { afterEach, describe, expect, it, vi } from 'vitest';
import { manipularLogin, manipularLogout } from './login';
import { sessaoValida } from './sessao';
import { criarAmbienteDeTeste, pedido, SEGREDO_DE_TESTE, SENHA_DE_TESTE } from './teste-api';

const IP = '203.0.113.7';
const entrar = (senha: unknown, ip = IP) => pedido('/api/login', { corpo: { senha }, ip });

describe('POST /api/login', () => {
  it('com a senha certa responde 204 e abre uma sessão de 7 dias', async () => {
    const { deps } = await criarAmbienteDeTeste();
    const r = await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(r.status).toBe(204);
    const cookie = r.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(await sessaoValida(cookie.split(';')[0], SEGREDO_DE_TESTE, deps.agora())).toBe(true);
  });

  it('com a senha errada responde 401 "Senha incorreta" depois de 1 segundo, sem cookie', async () => {
    const { deps, esperas } = await criarAmbienteDeTeste();
    const r = await manipularLogin(entrar('senha-errada-123'), deps);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ erro: 'senha-incorreta', mensagem: 'Senha incorreta.' });
    expect(r.headers.get('set-cookie')).toBeNull();
    expect(esperas).toEqual([1000]);
  });

  it('a senha certa não espera nada', async () => {
    const { deps, esperas } = await criarAmbienteDeTeste();
    await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(esperas).toEqual([]);
  });

  it('depois de 5 falhas do mesmo IP responde 429, até com a senha certa, avisando em quanto tempo tentar', async () => {
    const { deps } = await criarAmbienteDeTeste();
    for (let i = 0; i < 5; i += 1) expect((await manipularLogin(entrar('senha-errada-123'), deps)).status).toBe(401);
    const r = await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(r.status).toBe(429);
    const corpo = await r.json();
    expect(corpo.erro).toBe('limite-de-tentativas');
    expect(corpo.mensagem).toMatch(/^Muitas tentativas\. Tente novamente em 1[0-5] minutos\.$/);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(r.headers.get('set-cookie')).toBeNull();
  });

  it('outro IP não é afetado, e depois de 15 minutos o bloqueio acaba', async () => {
    const { deps, avancar } = await criarAmbienteDeTeste();
    for (let i = 0; i < 5; i += 1) await manipularLogin(entrar('senha-errada-123'), deps);
    expect((await manipularLogin(entrar(SENHA_DE_TESTE, '198.51.100.9'), deps)).status).toBe(204);
    avancar(15 * 60 * 1000);
    expect((await manipularLogin(entrar(SENHA_DE_TESTE), deps)).status).toBe(204);
  });

  it('um login certo zera as falhas anteriores', async () => {
    const { deps } = await criarAmbienteDeTeste();
    for (let i = 0; i < 4; i += 1) await manipularLogin(entrar('senha-errada-123'), deps);
    await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    for (let i = 0; i < 4; i += 1) expect((await manipularLogin(entrar('senha-errada-123'), deps)).status).toBe(401);
  });

  it('só as falhas gravam no KV (limite de 1.000 gravações por dia)', async () => {
    const { deps, kv } = await criarAmbienteDeTeste();
    await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(kv.gravacoes()).toBe(0);
    await manipularLogin(entrar('senha-errada-123'), deps);
    expect(kv.gravacoes()).toBe(1);
  });

  it('recusa Origin de outro site (403), corpo que não é JSON (415) e JSON sem senha (400)', async () => {
    const { deps } = await criarAmbienteDeTeste();
    expect((await manipularLogin(pedido('/api/login', { corpo: { senha: SENHA_DE_TESTE }, origem: 'https://evil.test' }), deps)).status).toBe(403);
    expect((await manipularLogin(pedido('/api/login', { corpo: `senha=${SENHA_DE_TESTE}`, tipo: 'application/x-www-form-urlencoded' }), deps)).status).toBe(415);
    expect((await manipularLogin(pedido('/api/login', { corpo: '{não é json' }), deps)).status).toBe(400);
    for (const senha of [undefined, null, 123, '', 'x'.repeat(257)]) {
      const r = await manipularLogin(entrar(senha), deps);
      expect(r.status, JSON.stringify(senha)).toBe(400);
    }
    expect((await manipularLogin(pedido('/api/login', { corpo: 'x'.repeat(5000) }), deps)).status).toBe(413);
  });

  it('pedidos malformados não contam como tentativa de senha', async () => {
    const { deps, kv } = await criarAmbienteDeTeste();
    await manipularLogin(pedido('/api/login', { corpo: '{não é json', ip: IP }), deps);
    expect(kv.gravacoes()).toBe(0);
  });

  it('sem os segredos configurados responde 500 dizendo só o que falta', async () => {
    const { deps } = await criarAmbienteDeTeste({ LIMITES: undefined, SESSAO_SEGREDO: undefined });
    const r = await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(r.status).toBe(500);
    expect((await r.json()).mensagem).toBe('Falta configurar na Cloudflare: SESSAO_SEGREDO, LIMITES.');
  });
});

describe('POST /api/login com o KV falhando (por exemplo, estourou as 1.000 gravações do dia)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('senha errada continua dando 401 depois de 1 segundo, e o log não mostra o motivo do KV', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, esperas, kv } = await criarAmbienteDeTeste();
    deps.env.LIMITES = { ...kv, put: async () => Promise.reject(new Error('KV PUT failed: limit exceeded token-secreto')) };
    const r = await manipularLogin(entrar('senha-errada-123'), deps);
    expect(r.status).toBe(401);
    expect((await r.json()).erro).toBe('senha-incorreta');
    expect(esperas).toEqual([1000]);
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain('token-secreto');
  });

  it('senha certa continua entrando mesmo se não der para limpar as falhas', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, kv } = await criarAmbienteDeTeste();
    await manipularLogin(entrar('senha-errada-123'), deps);
    deps.env.LIMITES = { ...kv, delete: async () => Promise.reject(new Error('KV DELETE failed')) };
    const r = await manipularLogin(entrar(SENHA_DE_TESTE), deps);
    expect(r.status).toBe(204);
    expect(r.headers.get('set-cookie')).toContain('ra_sessao=');
  });
});

describe('POST /api/logout', () => {
  it('apaga o cookie, com ou sem sessão', async () => {
    const { deps, cookieAberto } = await criarAmbienteDeTeste();
    for (const cookie of [await cookieAberto(), undefined]) {
      const r = await manipularLogout(pedido('/api/logout', { cookie }), deps);
      expect(r.status).toBe(204);
      expect(r.headers.get('set-cookie')).toContain('Max-Age=0');
    }
  });

  it('recusa Origin de outro site', async () => {
    const { deps } = await criarAmbienteDeTeste();
    expect((await manipularLogout(pedido('/api/logout', { origem: 'https://evil.test' }), deps)).status).toBe(403);
  });
});
