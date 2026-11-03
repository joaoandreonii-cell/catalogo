import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { prepararBanco } from './banco';
import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSituacao, obterCliente, type NovoCliente } from './clientes-no-banco';
import { gravarPedido } from './pedidos-no-banco';
import { ErroApi } from './respostas';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 9, 24, 15, 0, 0);

async function banco() {
  const db = criarD1Falso();
  await prepararBanco(db);
  return db;
}

const ativo = (mudanca: Partial<NovoCliente> = {}): NovoCliente => ({ dados: CLIENTE_VALIDO, situacao: 'ativo', categoria: 'lojista', emailConfirmado: false, agora: AGORA, ...mudanca });

async function erroDe(promessa: Promise<unknown>): Promise<ErroApi> {
  try {
    await promessa;
  } catch (e) {
    if (e instanceof ErroApi) return e;
    throw e;
  }
  throw new Error('não lançou');
}

describe('clientes no banco', () => {
  it('grava os dados normalizados e devolve o cliente como o painel recebe', async () => {
    const db = await banco();
    const cliente = await inserirCliente(db, ativo());
    expect(cliente).toEqual({
      id: 1,
      situacao: 'ativo',
      categoria: 'lojista',
      dados: { ...CLIENTE_VALIDO, email: 'compras@boavista.com.br', cnpj: '11222333000181', cep: '89665000' },
      emailConfirmado: false,
      criadoEm: '2026-10-24T15:00:00.000Z',
      alteradoEm: '2026-10-24T15:00:00.000Z',
    });
    expect(await obterCliente(db, 1)).toEqual(cliente);
    expect(await obterCliente(db, 2)).toBeNull();
  });

  it('lista na ordem de chegada; um pendente chega sem categoria', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    await inserirCliente(db, ativo({ dados: outroCliente(), situacao: 'pendente', categoria: null, emailConfirmado: true }));
    const lista = await listarClientes(db);
    expect(lista.map((c) => [c.id, c.situacao, c.categoria, c.emailConfirmado])).toEqual([
      [1, 'ativo', 'lojista', false],
      [2, 'pendente', null, true],
    ]);
  });

  it('e-mail já usado (em qualquer caixa e com espaços) dá 409 com o nome do outro cliente', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    const erro = await erroDe(inserirCliente(db, ativo({ dados: outroCliente({ email: ' COMPRAS@boavista.com.br' }) })));
    expect([erro.status, erro.codigo, erro.message]).toEqual([409, 'email-repetido', 'Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.']);
  });

  it('alterar troca os dados e a categoria; e-mail novo volta a não confirmado; e-mail de outro dá 409', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ emailConfirmado: true }));
    await inserirCliente(db, ativo({ dados: outroCliente() }));
    const mesmoEmail = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'atacado', AGORA + 1, AGORA);
    expect([mesmoEmail?.dados.cidade, mesmoEmail?.categoria, mesmoEmail?.emailConfirmado]).toEqual(['Joaçaba', 'atacado', true]);
    const outroEmail = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, email: 'novo@boavista.com.br' }, 'atacado', AGORA + 2, AGORA + 1);
    expect([outroEmail?.dados.email, outroEmail?.emailConfirmado]).toEqual(['novo@boavista.com.br', false]);
    const erro = await erroDe(alterarCliente(db, 1, outroCliente(), 'atacado', AGORA + 3, AGORA + 2));
    expect([erro.status, erro.message]).toEqual([409, 'Já existe um cliente com este e-mail: Pet Shop Exemplo Ltda.']);
    expect(await alterarCliente(db, 99, CLIENTE_VALIDO, 'lojista', AGORA, AGORA)).toBeNull();
  });

  it('alterar com a versão antiga (outra aba já mudou o cliente) não grava nada e devolve null; a versão sempre avança, mesmo com o relógio parado', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    const primeira = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, numero: '1' }, 'lojista', AGORA, AGORA);
    expect(primeira?.alteradoEm).toBe(new Date(AGORA + 1).toISOString());
    expect(await alterarCliente(db, 1, { ...CLIENTE_VALIDO, numero: '2' }, 'atacado', AGORA, AGORA)).toBeNull();
    expect((await obterCliente(db, 1))?.dados.numero).toBe('1');
    const bloqueado = await mudarSituacao(db, 1, 'ativo', 'bloqueado', null, AGORA);
    expect(bloqueado?.alteradoEm).toBe(new Date(AGORA + 2).toISOString());
  });

  it('alterar um pendente corrige os dados e continua sem categoria', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    const alterado = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, numero: '300' }, 'atacado', AGORA, AGORA);
    expect([alterado?.situacao, alterado?.categoria, alterado?.dados.numero]).toEqual(['pendente', null, '300']);
  });

  it('muda a situação só a partir da situação esperada, com a categoria junto quando vem', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    expect(await mudarSituacao(db, 1, 'ativo', 'bloqueado', null, AGORA)).toBeNull();
    const aprovado = await mudarSituacao(db, 1, 'pendente', 'ativo', 'atacado', AGORA);
    expect([aprovado?.situacao, aprovado?.categoria]).toEqual(['ativo', 'atacado']);
    const bloqueado = await mudarSituacao(db, 1, 'ativo', 'bloqueado', null, AGORA);
    expect([bloqueado?.situacao, bloqueado?.categoria]).toEqual(['bloqueado', 'atacado']);
    expect(await mudarSituacao(db, 1, 'pendente', 'ativo', 'lojista', AGORA)).toBeNull();
  });

  it('apagar tira o cliente na hora e diz se ele existia; com a situação, só apaga quem ainda está nela', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    expect(await apagarCliente(db, 1, 'pendente')).toBe(false);
    expect(await apagarCliente(db, 1)).toBe(true);
    expect(await apagarCliente(db, 1)).toBe(false);
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    expect(await apagarCliente(db, 2, 'pendente')).toBe(true);
    expect(await listarClientes(db)).toEqual([]);
  });

  it('apagar leva junto os pedidos do cliente (spec da fase 8, §7.9), e só os dele, mesmo sem o ON DELETE CASCADE', async () => {
    const db = await banco();
    // A exclusão é explícita: não depende de o banco fazer a cascata (o SQLite do Node faz; a fidelidade do D1 de verdade, não foi conferida).
    await db.prepare('PRAGMA foreign_keys = OFF').run();
    await inserirCliente(db, ativo());
    await inserirCliente(db, ativo({ dados: outroCliente() }));
    const copia = { versao: 1 as const, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia });
    await gravarPedido(db, { clienteId: 2, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia });
    // Recusar só apaga um pedido de cadastro pendente: um cliente ativo, e os pedidos dele, ficam.
    expect(await apagarCliente(db, 1, 'pendente')).toBe(false);
    expect(db.ler('SELECT cliente_id FROM pedidos ORDER BY cliente_id')).toEqual([{ cliente_id: 1 }, { cliente_id: 2 }]);
    expect(await apagarCliente(db, 1)).toBe(true);
    expect(db.ler('SELECT cliente_id FROM pedidos')).toEqual([{ cliente_id: 2 }]);
  });
});
