import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../pedido/copia';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { gravarPedido, listarPedidos, obterPedido, pedidosDosClientes, PEDIDOS_POR_PAGINA } from './pedidos-no-banco';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);

/** Um banco com dois clientes ativos (ids 1 e 2). */
async function banco() {
  const db = criarD1Falso();
  await prepararBanco(db);
  for (const dados of [CLIENTE_VALIDO, outroCliente()]) {
    await inserirCliente(db, { dados, situacao: 'ativo', categoria: 'lojista', emailConfirmado: true, agora: AGORA });
  }
  return db;
}

/** Uma cópia mínima: o banco só lê dela as unidades e o total, e guarda o resto como texto. */
const copia = (unidades: number, centavos: number | null = unidades * 100, observacoes = ''): CopiaDoPedido => ({
  versao: VERSAO_DA_COPIA,
  itens: [],
  unidades,
  total: { centavos, semPreco: centavos === null },
  observacoes,
});

describe('pedidos no banco', () => {
  it('grava a cópia e dá o número da loja inteira: 1, 2, 3, de qualquer cliente', async () => {
    const db = await banco();
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10) })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 2, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia: copia(5) })).toBe(2);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'cccccccccccccccc', enviadoEm: AGORA, copia: copia(7) })).toBe(3);
  });

  it('o mesmo identificador do mesmo cliente grava por cima, com o mesmo número, e o pedido seguinte não pula número', async () => {
    const db = await banco();
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10, 1000, 'primeira') })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA + 60_000, copia: copia(10, 1200, 'segunda') })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia: copia(3) })).toBe(2);
    const pedido = await obterPedido(db, 1, 1);
    expect(pedido?.copia.observacoes).toBe('segunda');
    expect(pedido?.enviadoEm).toBe(new Date(AGORA + 60_000).toISOString());
    expect(db.ler('SELECT numero FROM pedidos')).toHaveLength(2);
  });

  it('o mesmo identificador de outro cliente é outro pedido', async () => {
    const db = await banco();
    const a = await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(1) });
    const b = await gravarPedido(db, { clienteId: 2, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(2) });
    expect([a, b]).toEqual([1, 2]);
  });

  it('o mesmo pedido enviado duas vezes ao mesmo tempo (com a latência do banco de verdade) fica num pedido só', async () => {
    const db = criarD1Falso({ latencia: true });
    await prepararBanco(db);
    await inserirCliente(db, { dados: CLIENTE_VALIDO, situacao: 'ativo', categoria: 'lojista', emailConfirmado: true, agora: AGORA });
    const envio = (conexao = db.outraConexao()) => gravarPedido(conexao, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(4) });
    const numeros = await Promise.all([envio(), envio(), envio()]);
    expect(numeros).toEqual([1, 1, 1]);
    expect(db.ler('SELECT numero FROM pedidos')).toHaveLength(1);
  });

  it('lista só os pedidos do cliente, do mais novo para o mais antigo, 20 por página', async () => {
    const db = await banco();
    for (let i = 1; i <= 45; i++) await gravarPedido(db, { clienteId: i % 5 === 0 ? 2 : 1, identificador: `pedido-${String(i).padStart(10, '0')}`, enviadoEm: AGORA + i * 1000, copia: copia(i) });
    // 9 dos 45 são do cliente 2 (os múltiplos de 5): sobram 36 do cliente 1.
    const primeira = await listarPedidos(db, 1, 1);
    expect([primeira.pagina, primeira.paginas, primeira.total, primeira.pedidos.length]).toEqual([1, 2, 36, PEDIDOS_POR_PAGINA]);
    expect(primeira.pedidos[0]).toEqual({ numero: 44, enviadoEm: new Date(AGORA + 44_000).toISOString(), unidades: 44, total: { centavos: 4400, semPreco: false } });
    const segunda = await listarPedidos(db, 1, 2);
    expect([segunda.pagina, segunda.pedidos.length, segunda.pedidos.at(-1)?.numero]).toEqual([2, 16, 1]);
    expect([...primeira.pedidos, ...segunda.pedidos].map((p) => p.numero)).toEqual([...Array(45).keys()].map((i) => 45 - i).filter((n) => n % 5 !== 0));
  });

  it('uma página que não existe devolve a mais próxima, e quem não tem pedido recebe a lista vazia', async () => {
    const db = await banco();
    for (let i = 1; i <= 21; i++) await gravarPedido(db, { clienteId: 1, identificador: `pedido-${String(i).padStart(10, '0')}`, enviadoEm: AGORA, copia: copia(1) });
    expect((await listarPedidos(db, 1, 99)).pagina).toBe(2);
    expect((await listarPedidos(db, 1, 0)).pagina).toBe(1);
    expect(await listarPedidos(db, 2, 1)).toEqual({ pedidos: [], pagina: 1, paginas: 1, total: 0 });
  });

  it('o resumo de um pedido sem preço nenhum traz total nulo e "sob consulta"', async () => {
    const db = await banco();
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(3, null) });
    expect((await listarPedidos(db, 1, 1)).pedidos[0].total).toEqual({ centavos: null, semPreco: true });
  });

  it('o detalhe devolve a cópia ao dono e nada a outro cliente nem a um número que não existe', async () => {
    const db = await banco();
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10, 1000, 'obs') });
    expect(await obterPedido(db, 1, 1)).toEqual({ numero: 1, enviadoEm: new Date(AGORA).toISOString(), copia: copia(10, 1000, 'obs') });
    expect(await obterPedido(db, 2, 1)).toBeNull();
    expect(await obterPedido(db, 1, 2)).toBeNull();
  });

  it('para o painel: quantos pedidos cada cliente tem e o último (maior número); quem nunca pediu fica de fora', async () => {
    const db = await banco();
    expect(await pedidosDosClientes(db)).toEqual({});
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(1) });
    await gravarPedido(db, { clienteId: 1, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA + 1000, copia: copia(1) });
    expect(await pedidosDosClientes(db)).toEqual({ '1': { quantidade: 2, ultimo: { numero: 2, enviadoEm: new Date(AGORA + 1000).toISOString() } } });
    await gravarPedido(db, { clienteId: 2, identificador: 'cccccccccccccccc', enviadoEm: AGORA + 2000, copia: copia(1) });
    expect(Object.keys(await pedidosDosClientes(db))).toEqual(['1', '2']);
  });
});
