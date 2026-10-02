import { describe, expect, it } from 'vitest';
import {
  definirLojista,
  itemDoPedido,
  lerPedidoSalvo,
  limparItens,
  pedidoVazio,
  removerItem,
  salvarItem,
  totalDoItem,
  totalDoPedido,
  type ItemPedido,
  type Pedido,
} from './pedido';

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-04|preto': 5 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const lojista = { loja: 'Pet Shop', cnpj: '', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria', observacoes: '' };

const salvo = (dados: unknown) => JSON.stringify(dados);

describe('lerPedidoSalvo', () => {
  it('lê o pedido gravado', () => {
    const pedido: Pedido = { versao: 1, itens: [coleira, cinto], lojista };
    expect(lerPedidoSalvo(salvo(pedido))).toEqual(pedido);
  });

  it('sem nada salvo, JSON inválido, outra versão ou formato estranho viram pedido vazio', () => {
    for (const texto of [null, '', '{', '[]', 'null', '42', salvo({ versao: 2, itens: [coleira], lojista })]) {
      expect(lerPedidoSalvo(texto)).toEqual(pedidoVazio());
    }
  });

  it('descarta quantidades fora de 1 a 9999, não inteiras ou que não são número', () => {
    const quantidades = { a: 0, b: -1, c: 1.5, d: 10000, e: '3', f: null, g: 9999, h: 1 };
    const pedido = lerPedidoSalvo(salvo({ versao: 1, itens: [{ produtoId: 'p', nome: 'P', quantidades }], lojista }));
    expect(pedido.itens[0].quantidades).toEqual({ g: 9999, h: 1 });
  });

  it('descarta item sem produto, sem nenhuma quantidade válida ou repetido, e usa o id quando falta o nome', () => {
    const itens = [
      { nome: 'Sem id', quantidades: { _: 1 } },
      { produtoId: 'vazio', nome: 'Vazio', quantidades: { _: 0 } },
      { produtoId: 'cinto-teste', quantidades: { _: 6 } },
      { produtoId: 'cinto-teste', nome: 'Repetido', quantidades: { _: 9 } },
      'texto',
    ];
    expect(lerPedidoSalvo(salvo({ versao: 1, itens, lojista })).itens).toEqual([
      { produtoId: 'cinto-teste', nome: 'cinto-teste', quantidades: { _: 6 } },
    ]);
  });

  it('lê só campos de texto do lojista e corta as observações em 500 caracteres', () => {
    const pedido = lerPedidoSalvo(salvo({ versao: 1, itens: 'x', lojista: { loja: 42, cidade: 'Chapecó', observacoes: 'a'.repeat(600) } }));
    expect(pedido.itens).toEqual([]);
    expect(pedido.lojista).toEqual({ loja: '', cnpj: '', cidade: 'Chapecó', uf: '', comprador: '', observacoes: 'a'.repeat(500) });
  });
});

describe('salvarItem', () => {
  it('põe o produto no fim do pedido', () => {
    const pedido = salvarItem(salvarItem(pedidoVazio(), coleira), cinto);
    expect(pedido.itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
  });

  it('atualizar mantém o lugar do produto', () => {
    const antes = salvarItem(salvarItem(pedidoVazio(), coleira), cinto);
    const depois = salvarItem(antes, { ...coleira, quantidades: { 'n-03|azul': 1 } });
    expect(depois.itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
    expect(itemDoPedido(depois, 'coleira-teste')?.quantidades).toEqual({ 'n-03|azul': 1 });
  });

  it('com total 0, tira o produto do pedido', () => {
    const pedido = salvarItem(salvarItem(pedidoVazio(), coleira), { ...coleira, quantidades: {} });
    expect(pedido.itens).toEqual([]);
  });

  it('descarta quantidades inválidas ao gravar', () => {
    const pedido = salvarItem(pedidoVazio(), { ...cinto, quantidades: { _: 6, x: 0, y: 1.5 } });
    expect(pedido.itens[0].quantidades).toEqual({ _: 6 });
  });
});

describe('remover, limpar e lojista', () => {
  const cheio = { ...salvarItem(salvarItem(pedidoVazio(), coleira), cinto), lojista };

  it('removerItem tira só aquele produto; produto ausente devolve o mesmo pedido', () => {
    expect(removerItem(cheio, 'coleira-teste').itens).toEqual([cinto]);
    expect(removerItem(cheio, 'nao-existe')).toBe(cheio);
  });

  it('limparItens tira os produtos e mantém os dados do lojista', () => {
    expect(limparItens(cheio)).toEqual({ versao: 1, itens: [], lojista });
    const vazio = pedidoVazio();
    expect(limparItens(vazio)).toBe(vazio);
  });

  it('definirLojista troca só os campos informados', () => {
    expect(definirLojista(cheio, { cidade: 'Joaçaba' }).lojista).toEqual({ ...lojista, cidade: 'Joaçaba' });
  });

  it('totais do item e do pedido', () => {
    expect(totalDoItem(coleira)).toBe(15);
    expect(totalDoPedido(cheio)).toBe(21);
  });
});
