import { describe, expect, it } from 'vitest';
import type { PrecosDoCliente } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { copiarPedido, itensDaCopia, VERSAO_DA_COPIA, type CopiaDoPedido } from './copia';
import type { ItemPedido } from './pedido';
import { resumirItem } from './resumo';
import { valorizarPedido } from './valores';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z').produtos;

// O Nº 04 não tem preço ("sob consulta"); o Nº 99 não existe na grade e a cópia o deixa de fora.
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2, 'n-99|preto': 3 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const PRECOS: PrecosDoCliente = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };

/** O que o servidor faz: resume os itens contra o catálogo, valoriza com os preços do cliente e copia. */
function copiaDe(itens: ItemPedido[], observacoes = ''): CopiaDoPedido {
  const resumos = itens.flatMap((item) => {
    const produto = produtos.find((p) => p.id === item.produtoId);
    const resumo = produto && resumirItem(item, produto);
    return resumo ? [resumo] : [];
  });
  const { itens: valorizados, total } = valorizarPedido(resumos, PRECOS);
  return copiarPedido({ itens, valorizados, total, observacoes });
}

describe('a cópia de um pedido', () => {
  it('guarda nomes, rótulos, REFs, quantidades por célula, preço unitário, subtotais, total e observações', () => {
    const copia = copiaDe([coleira, cinto], 'entregar na terça');
    expect(copia.versao).toBe(VERSAO_DA_COPIA);
    expect(copia.observacoes).toBe('entregar na terça');
    expect(copia.unidades).toBe(23);
    // Nº 02 (10 × R$ 7,80) e Nº 03 (5 × R$ 8,20) têm preço; o Nº 04 fica "sob consulta" e fora da soma.
    expect(copia.total).toEqual({ centavos: 65300, semPreco: true });
    const [daColeira, doCinto] = copia.itens;
    expect([daColeira.produtoId, daColeira.nome, daColeira.ref, daColeira.semEixos, daColeira.unidades]).toEqual(['coleira-teste', 'Coleira Teste', null, false, 17]);
    expect(daColeira.subtotal).toEqual({ centavos: 11900, semPreco: true });
    expect(daColeira.linhas.map((l) => [l.linha.rotulo, l.linha.ref, l.linha.celulas.map((c) => `${c.rotulo} ${c.quantidade}`), l.linha.quantidade, l.unitario, l.valor])).toEqual([
      ['Nº 02', '1593', ['Preto 10'], 10, 780, 7800],
      ['Nº 03', '1594', ['Azul 5'], 5, 820, 4100],
      ['Nº 04', '1595', ['Azul 2'], 2, null, null],
    ]);
    expect([doCinto.produtoId, doCinto.ref, doCinto.semEixos, doCinto.quantidades, doCinto.subtotal]).toEqual(['cinto-teste', '1727', true, { _: 6 }, { centavos: 53400, semPreco: false }]);
  });

  it('as quantidades por célula são só as que valem no catálogo (é com elas que "Repetir" monta o pedido)', () => {
    const [daColeira] = copiaDe([coleira]).itens;
    expect(daColeira.quantidades).toEqual({ 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 });
  });

  it('um pedido sem nenhum preço não tem total em reais', () => {
    const copia = copiaDe([{ ...coleira, quantidades: { 'n-04|azul': 2 } }]);
    expect(copia.total).toEqual({ centavos: null, semPreco: true });
  });

  it('vira texto e volta igual (é assim que o banco a guarda), e nunca diz a categoria do cliente', () => {
    const copia = copiaDe([coleira, cinto]);
    const texto = JSON.stringify(copia);
    expect(JSON.parse(texto)).toEqual(copia);
    expect(texto).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('itensDaCopia devolve os itens como o pedido em montagem os guarda', () => {
    expect(itensDaCopia(copiaDe([coleira, cinto]))).toEqual([
      { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } },
      { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } },
    ]);
  });
});
