import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import {
  apagarSessao,
  clienteDaSessao,
  conferirCodigo,
  contarTentativas,
  DURACAO_DA_SESSAO_MS,
  faxinar,
  guardarCodigo,
  guardarSessao,
  iguaisEmTempoConstante,
  registrarTentativas,
  VALIDADE_DO_CODIGO_MS,
} from './acesso-no-banco';
import { prepararBanco } from './banco';
import { apagarCliente, inserirCliente, mudarSituacao } from './clientes-no-banco';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 9, 25, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';

async function comCliente(situacao: 'ativo' | 'pendente' = 'ativo') {
  const db = criarD1Falso();
  await prepararBanco(db);
  const cliente = await inserirCliente(db, { dados: CLIENTE_VALIDO, situacao, categoria: situacao === 'ativo' ? 'lojista' : null, emailConfirmado: false, agora: AGORA });
  return { db, cliente };
}

describe('sessões do cliente', () => {
  it('a sessão leva ao cliente ativo até vencer, 6 meses depois da entrada', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect((await clienteDaSessao(db, 'hash-1', AGORA + 1000))?.id).toBe(cliente.id);
    expect(await clienteDaSessao(db, 'hash-1', AGORA + DURACAO_DA_SESSAO_MS - 1)).not.toBeNull();
    expect(await clienteDaSessao(db, 'hash-1', AGORA + DURACAO_DA_SESSAO_MS)).toBeNull();
    expect(await clienteDaSessao(db, 'outro-hash', AGORA)).toBeNull();
    expect(DURACAO_DA_SESSAO_MS).toBe(183 * 24 * 60 * 60 * 1000);
  });

  it('bloquear o cliente apaga as sessões dele na hora; desbloquear não as traz de volta', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await mudarSituacao(db, cliente.id, 'ativo', 'bloqueado', null, AGORA);
    expect(db.ler('SELECT * FROM sessoes')).toEqual([]);
    await mudarSituacao(db, cliente.id, 'bloqueado', 'ativo', null, AGORA);
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).toBeNull();
  });

  it('bloquear sem sucesso (o cliente já mudou) não derruba ninguém', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect(await mudarSituacao(db, cliente.id, 'pendente', 'bloqueado', null, AGORA)).toBeNull();
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).not.toBeNull();
  });

  it('excluir o cliente apaga as sessões e os códigos dele junto', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'hmac', AGORA);
    expect(await apagarCliente(db, cliente.id)).toBe(true);
    expect([db.ler('SELECT * FROM sessoes'), db.ler('SELECT * FROM codigos')]).toEqual([[], []]);
  });

  it('excluir o cliente apaga também a contagem de códigos pedidos para o e-mail dele (a Política diz "tudo é apagado")', async () => {
    const { db, cliente } = await comCliente();
    await registrarTentativas(db, [`codigo-email:${EMAIL}`, 'codigo-email:outro@x.com.br', 'codigo-ip:1.2.3.4'], AGORA);
    expect(await apagarCliente(db, cliente.id, 'pendente')).toBe(false);
    expect(db.ler('SELECT * FROM tentativas')).toHaveLength(3);
    expect(await apagarCliente(db, cliente.id)).toBe(true);
    expect(db.ler<{ chave: string }>('SELECT chave FROM tentativas').map((t) => t.chave).sort()).toEqual(['codigo-email:outro@x.com.br', 'codigo-ip:1.2.3.4']);
  });

  it('recusar um pedido que já virou cliente não apaga nada dele', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'hmac', AGORA);
    expect(await apagarCliente(db, cliente.id, 'pendente')).toBe(false);
    expect([db.ler('SELECT * FROM sessoes').length, db.ler('SELECT * FROM codigos').length]).toEqual([1, 1]);
  });

  it('a sessão de um pedido pendente não leva a nada, e sair apaga a sessão', async () => {
    const { db, cliente } = await comCliente('pendente');
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).toBeNull();
    await apagarSessao(db, 'hash-1');
    expect(db.ler('SELECT * FROM sessoes')).toEqual([]);
  });
});

describe('a sessão só nasce para um cliente ativo', () => {
  it('se a loja bloqueou o cliente no meio da entrada, a sessão não é gravada (e não volta a valer no desbloqueio)', async () => {
    const { db, cliente } = await comCliente();
    await mudarSituacao(db, cliente.id, 'ativo', 'bloqueado', null, AGORA);
    expect(await guardarSessao(db, 'hash-1', cliente.id, AGORA)).toBe(false);
    expect(db.ler('SELECT * FROM sessoes')).toEqual([]);
    await mudarSituacao(db, cliente.id, 'bloqueado', 'ativo', 'lojista', AGORA + 1);
    expect(await clienteDaSessao(db, 'hash-1', AGORA + 2)).toBeNull();
  });

  it('para um cliente ativo, grava e diz que gravou', async () => {
    const { db, cliente } = await comCliente();
    expect(await guardarSessao(db, 'hash-1', cliente.id, AGORA)).toBe(true);
  });
});

describe('códigos por e-mail', () => {
  it('o certo vale uma vez só; um código novo invalida o anterior', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'velho', AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'novo', AGORA);
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'velho', AGORA)).toBe('errado');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'novo', AGORA)).toBe('certo');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'novo', AGORA)).toBe('inexistente');
  });

  it('a quinta tentativa errada esgota o código: nem o certo vale mais', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'certo', AGORA);
    const resultados = [];
    for (let i = 0; i < 5; i++) resultados.push(await conferirCodigo(db, EMAIL, 'entrar', 'errado', AGORA));
    expect(resultados).toEqual(['errado', 'errado', 'errado', 'errado', 'esgotado']);
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'certo', AGORA)).toBe('inexistente');
  });

  it('vale 30 minutos; e o código de entrar não serve para o cadastro', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'x', AGORA);
    expect(await conferirCodigo(db, EMAIL, 'cadastro', 'x', AGORA)).toBe('inexistente');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'x', AGORA + VALIDADE_DO_CODIGO_MS)).toBe('inexistente');
    expect(db.ler('SELECT * FROM codigos')).toEqual([]);
    expect(VALIDADE_DO_CODIGO_MS).toBe(30 * 60 * 1000);
  });

  it('a comparação não para no primeiro caractere diferente, e tamanhos diferentes nunca são iguais', () => {
    expect(iguaisEmTempoConstante('abc', 'abc')).toBe(true);
    expect(iguaisEmTempoConstante('abc', 'abd')).toBe(false);
    expect(iguaisEmTempoConstante('abc', 'ab')).toBe(false);
    expect(iguaisEmTempoConstante('', '')).toBe(true);
  });
});

describe('tentativas e faxina', () => {
  it('conta as tentativas de uma chave dentro da janela', async () => {
    const { db } = await comCliente();
    await registrarTentativas(db, ['codigo-ip:1.2.3.4', 'codigo-email:a@b.com'], AGORA);
    await registrarTentativas(db, ['codigo-ip:1.2.3.4'], AGORA + 1000);
    expect(await contarTentativas(db, 'codigo-ip:1.2.3.4', AGORA - 1)).toBe(2);
    expect(await contarTentativas(db, 'codigo-ip:1.2.3.4', AGORA)).toBe(1);
    expect(await contarTentativas(db, 'codigo-ip:9.9.9.9', 0)).toBe(0);
  });

  it('a faxina apaga códigos e sessões vencidos e tentativas de mais de um dia, e deixa o resto', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'velha', cliente.id, AGORA - DURACAO_DA_SESSAO_MS);
    await guardarSessao(db, 'nova', cliente.id, AGORA);
    await guardarCodigo(db, 'velho@x.com', 'entrar', 'x', AGORA - VALIDADE_DO_CODIGO_MS);
    await guardarCodigo(db, EMAIL, 'entrar', 'x', AGORA);
    await registrarTentativas(db, ['velha'], AGORA - 25 * 60 * 60 * 1000);
    await registrarTentativas(db, ['nova'], AGORA);
    await faxinar(db, AGORA);
    expect(db.ler<{ hash: string }>('SELECT hash FROM sessoes').map((s) => s.hash)).toEqual(['nova']);
    expect(db.ler<{ email: string }>('SELECT email FROM codigos').map((c) => c.email)).toEqual([EMAIL]);
    expect(db.ler<{ chave: string }>('SELECT chave FROM tentativas').map((t) => t.chave)).toEqual(['nova']);
  });
});

describe('códigos com pedidos ao mesmo tempo (o D1 de verdade leva alguns milissegundos por consulta)', () => {
  async function comLatencia() {
    const db = criarD1Falso({ latencia: true });
    await prepararBanco(db);
    return db;
  }

  it('palpites errados ao mesmo tempo contam todos: passadas as 5 tentativas, nem o certo vale', async () => {
    const db = await comLatencia();
    await guardarCodigo(db, EMAIL, 'entrar', 'certo', AGORA);
    const palpites = [...Array.from({ length: 30 }, () => 'errado'), 'certo'];
    const resultados = await Promise.all(palpites.map((p) => conferirCodigo(db, EMAIL, 'entrar', p, AGORA)));
    expect(resultados).not.toContain('certo');
    expect(resultados.filter((r) => r === 'errado').length).toBeLessThanOrEqual(4);
  });

  it('o mesmo código certo, enviado 3 vezes ao mesmo tempo, vale uma vez só', async () => {
    const db = await comLatencia();
    await guardarCodigo(db, EMAIL, 'entrar', 'certo', AGORA);
    const resultados = await Promise.all([1, 2, 3].map(() => conferirCodigo(db, EMAIL, 'entrar', 'certo', AGORA)));
    expect(resultados.filter((r) => r === 'certo')).toHaveLength(1);
  });
});
