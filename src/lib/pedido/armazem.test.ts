// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { CHAVE_PEDIDO, criarArmazemPedido } from './armazem';
import { limparItens, pedidoVazio, salvarItem, type ItemPedido } from './pedido';

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const comItens = (...itens: ItemPedido[]) => JSON.stringify({ ...pedidoVazio(), itens });

/** Um localStorage em memória, com getItem/setItem espionáveis. */
function armazenamentoFalso(inicial: string | null = null) {
  const dados = new Map<string, string>();
  if (inicial !== null) dados.set(CHAVE_PEDIDO, inicial);
  return {
    dados,
    getItem: vi.fn((chave: string) => dados.get(chave) ?? null),
    setItem: vi.fn((chave: string, valor: string) => {
      dados.set(chave, valor);
    }),
  };
}

const comoStorage = (falso: ReturnType<typeof armazenamentoFalso>) => falso as unknown as Storage;

describe('criarArmazemPedido', () => {
  it('começa com o que está salvo e devolve sempre o mesmo objeto enquanto nada muda', () => {
    const local = armazenamentoFalso(comItens(coleira));
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const primeiro = armazem.obter();
    expect(primeiro.itens).toEqual([coleira]);
    expect(armazem.obter()).toBe(primeiro);
    expect(armazem.obterServidor()).toEqual(pedidoVazio());
    expect(armazem.obterServidor()).toBe(armazem.obterServidor());
    expect(armazem.persistente()).toBe(true);
  });

  it('atualizar grava o JSON com a versão e avisa quem assina', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!)).toEqual({ ...pedidoVazio(), itens: [coleira] });
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.obter().itens).toEqual([coleira]);
  });

  it('relê o armazenamento antes de gravar, para não apagar o que outra aba gravou', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter().itens).toEqual([]);
    local.dados.set(CHAVE_PEDIDO, comItens(cinto)); // outra aba, antes do evento "storage" chegar
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!).itens).toEqual([cinto, coleira]);
  });

  it('a mudança feita em outra aba chega pelo evento "storage"; outras chaves são ignoradas', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);
    armazem.obter();
    window.dispatchEvent(new StorageEvent('storage', { key: 'outra-chave' }));
    expect(ouvinte).not.toHaveBeenCalled();
    local.dados.set(CHAVE_PEDIDO, comItens(cinto));
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_PEDIDO }));
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.obter().itens).toEqual([cinto]);
    cancelar();
    local.dados.set(CHAVE_PEDIDO, comItens(coleira));
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_PEDIDO }));
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('transformação que não muda nada não grava nem avisa', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.obter();
    armazem.atualizar(limparItens);
    expect(local.setItem).not.toHaveBeenCalled();
    expect(ouvinte).not.toHaveBeenCalled();
  });

  it('JSON corrompido vira pedido vazio, e a próxima gravação conserta', () => {
    const local = armazenamentoFalso('{corrompido');
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter()).toEqual(pedidoVazio());
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!).itens).toEqual([cinto]);
  });

  it('sem localStorage (getItem lança, como no modo privado), funciona em memória e não é persistente', () => {
    const local = armazenamentoFalso();
    local.getItem.mockImplementation(() => {
      throw new DOMException('negado', 'SecurityError');
    });
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter()).toEqual(pedidoVazio());
    expect(armazem.persistente()).toBe(false);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(armazem.obter().itens).toEqual([coleira]);
    expect(local.setItem).not.toHaveBeenCalled();
  });

  it('acessar o localStorage lança: também cai para a memória', () => {
    const armazem = criarArmazemPedido(() => {
      throw new DOMException('negado', 'SecurityError');
    });
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(armazem.obter().itens).toEqual([cinto]);
    expect(armazem.persistente()).toBe(false);
  });

  it('cota cheia: o pedido continua em memória, avisa quem assina e deixa de ser persistente', () => {
    const local = armazenamentoFalso();
    local.setItem.mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(armazem.obter().itens).toEqual([coleira]);
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.persistente()).toBe(false);
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(armazem.obter().itens).toEqual([coleira, cinto]);
  });

  it('esquecer() volta a ler do armazenamento (só para testes)', () => {
    const local = armazenamentoFalso(comItens(coleira));
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter().itens).toEqual([coleira]);
    local.dados.set(CHAVE_PEDIDO, comItens(cinto));
    armazem.esquecer();
    expect(armazem.obter().itens).toEqual([cinto]);
  });
});
