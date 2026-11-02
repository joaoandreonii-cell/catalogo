import { describe, expect, it } from 'vitest';
import { outroCliente } from '../clientes/teste-clientes';
import { mudarSituacao } from './clientes-no-banco';
import { precosDaCategoria } from './precos-do-cliente';
import { PRECOS_DE_TESTE } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';

describe('precosDaCategoria', () => {
  it('devolve só os centavos da categoria, sem o nome dela, e some o item e o produto que não têm preço nela', () => {
    expect(precosDaCategoria(PRECOS_DE_TESTE, 'lojista')).toEqual({
      'coleira-teste': { 'n-02': 780, 'n-03': 820 },
      'cinto-teste': { _: 8900 },
    });
    expect(precosDaCategoria(PRECOS_DE_TESTE, 'atacado')).toEqual({ 'coleira-teste': { 'n-02': 690 }, 'cinto-teste': { _: 7900 } });
    expect(precosDaCategoria({ 'so-lojista': { _: { lojista: 100 } } }, 'atacado')).toEqual({});
  });

  it('não confia no arquivo: valor que não é inteiro maior que zero, categoria estranha e forma errada são ignorados', () => {
    const sujo = {
      a: { x: { lojista: 0, atacado: 50 }, y: { lojista: -3 }, z: { lojista: 1.5 }, w: { lojista: '9' }, v: null, u: { lojista: 100 } },
      b: null,
      c: 'texto',
    };
    expect(precosDaCategoria(sujo, 'lojista')).toEqual({ a: { u: 100 } });
    expect(precosDaCategoria(sujo, 'atacado')).toEqual({ a: { x: 50 } });
    expect(precosDaCategoria(null, 'lojista')).toEqual({});
    expect(precosDaCategoria([1, 2], 'lojista')).toEqual({});
  });
});

describe('GET /api/cliente/precos', () => {
  it('sem cookie, ou com um cookie que não é de sessão, é 401 e nem toca o banco (nem com o banco desligado)', async () => {
    const amb = await criarAmbienteDoCliente({ DB: undefined });
    const sem = await amb.chamar('precos');
    expect([sem.status, sem.corpo.erro]).toEqual([401, 'nao-autenticado']);
    const forma = `pc_cliente=${'a'.repeat(43)}`;
    const comBanco = await criarAmbienteDoCliente();
    const falso = await comBanco.chamar('precos', undefined, { cookie: forma });
    expect([falso.status, falso.corpo.erro]).toEqual([401, 'nao-autenticado']);
    // O cookie do painel não abre os preços do cliente.
    const doPainel = await comBanco.chamar('precos', undefined, { cookie: await comBanco.cookieAberto() });
    expect(doPainel.status).toBe(401);
  });

  it('o Lojista recebe os preços de Lojista, e a resposta não diz a categoria nem guarda cópia no cache', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('precos');
    expect([r.status, r.corpo]).toEqual([200, { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } }]);
    expect(r.cabecalhos.get('cache-control')).toBe('private, no-store');
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('o Atacado recebe os de Atacado, e mudar a categoria vale na próxima carga', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar('ativo', outroCliente({ email: EMAIL }), 'atacado');
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).corpo).toEqual({ 'coleira-teste': { 'n-02': 690 }, 'cinto-teste': { _: 7900 } });
    await amb.banco.prepare('UPDATE clientes SET categoria = ? WHERE id = ?').bind('lojista', cliente.id).run();
    expect((await amb.chamar('precos')).corpo).toEqual({ 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } });
  });

  it('bloquear o cliente derruba a sessão: os preços voltam a ser 401', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).status).toBe(200);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('precos');
    expect([r.status, r.corpo.erro]).toEqual([401, 'nao-autenticado']);
  });

  it('sem preços publicados, a resposta é um objeto vazio (tudo "sob consulta")', async () => {
    const amb = await criarAmbienteDoCliente();
    amb.deps.precos = {};
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).corpo).toEqual({});
  });

  it('só aceita GET', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('precos', {});
    expect([r.status, r.cabecalhos.get('allow')]).toEqual([405, 'GET']);
  });
});
