import { describe, expect, it } from 'vitest';
import type { PrecosDoCliente } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { ITEM_UNICO } from '../precos/esquema';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { resumirPedido } from './resumo';
import { chaveDoPreco, precoDoValor, somar, textoDaConta, textoDoTotal, valorDaGrade, valorizarItem, valorizarPedido } from './valores';

/** Catálogo de exemplo com as três formas: cinto sem eixos, bainha com um eixo (10" e 12") e coleira com dois (Nº × cor). */
function produtos() {
  const conteudo = conteudoExemplo();
  conteudo.produtos[1] = {
    ...conteudo.produtos[1],
    grade: {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"', ref: '2312' }] },
      secundario: null,
      indisponiveis: [],
    },
  };
  return gerarCatalogo(conteudo, '2026-10-01T12:00:00.000Z').produtos;
}

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|preto': 10, 'n-03|azul': 5, 'n-04|azul': 6 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const bainha: ItemPedido = { produtoId: 'bainha-teste', nome: 'Bainha Teste', quantidades: { '10': 4, '12': 2 } };
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens });

// O Nº 04 da coleira não tem preço: "sob consulta".
const PRECOS: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 }, 'bainha-teste': { '10': 1500, '12': 1800 } };

describe('a chave do preço', () => {
  it('é o id do valor do eixo principal de texto; sem eixos ou com o principal de cor, é a chave única', () => {
    expect(chaveDoPreco({ tipo: 'texto' }, 'n-03')).toBe('n-03');
    expect(chaveDoPreco({ tipo: 'cor' }, 'preto')).toBe('_');
    expect(chaveDoPreco({ tipo: 'cor' }, 'sortidas')).toBe('_');
    expect(chaveDoPreco(null, '_')).toBe('_');
    // A mesma chave única que o painel grava (spec §6.1): o site não importa lib/precos, então o teste amarra as duas.
    expect(chaveDoPreco(null, '_')).toBe(ITEM_UNICO);
  });

  it('precoDoValor devolve null sem preço, com preço inválido ou sem a tabela do produto', () => {
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 820 })).toBe(820);
    expect(precoDoValor({ tipo: 'texto' }, 'n-04', { 'n-03': 820 })).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', undefined)).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'constructor', {})).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 0 })).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 1.5 })).toBeNull();
  });
});

describe('valorizarPedido', () => {
  it('multiplica a quantidade de cada linha pelo preço do tamanho, e soma os itens e o pedido', () => {
    const itens = resumirPedido(comItens(coleira, cinto, bainha), produtos());
    const { itens: valorizados, total } = valorizarPedido(itens, PRECOS);
    const [vColeira, vCinto, vBainha] = valorizados;
    // Nº 03 tem preço (15 un. × R$ 8,20); o Nº 04 não tem e fica de fora da soma.
    expect(vColeira.linhas.map((l) => [l.linha.chave, l.linha.quantidade, l.unitario, l.valor])).toEqual([
      ['n-03', 15, 820, 12300],
      ['n-04', 6, null, null],
    ]);
    expect(vColeira.total).toEqual({ centavos: 12300, semPreco: true });
    expect(vCinto.linhas.map((l) => [l.linha.chave, l.unitario, l.valor])).toEqual([['_', 8900, 53400]]);
    expect(vCinto.total).toEqual({ centavos: 53400, semPreco: false });
    expect(vBainha.linhas.map((l) => l.valor)).toEqual([6000, 3600]);
    expect(total).toEqual({ centavos: 75300, semPreco: true });
  });

  it('um produto sem nenhum preço fica todo "sob consulta"; o pedido sem preço nenhum não tem total em reais', () => {
    const itens = resumirPedido(comItens(coleira), produtos());
    const { itens: [item], total } = valorizarPedido(itens, {});
    expect(item.total).toEqual({ centavos: null, semPreco: true });
    expect(total).toEqual({ centavos: null, semPreco: true });
    expect(textoDoTotal(total)).toBe('sob consulta');
  });

  it('as Sortidas usam o preço da linha (o tamanho), e uma cor a mais não muda o preço', () => {
    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
    const [resumo] = resumirPedido(comItens(sortidas), produtos());
    expect(valorizarItem(resumo, PRECOS['coleira-teste']).total).toEqual({ centavos: 30 * 820, semPreco: false });
  });

  it('o preço da tabela de outro produto não entra', () => {
    const [resumo] = resumirPedido(comItens(cinto), produtos());
    expect(valorizarItem(resumo, PRECOS['coleira-teste']).total).toEqual({ centavos: null, semPreco: true });
  });
});

describe('os textos dos valores', () => {
  const [item] = valorizarPedido(resumirPedido(comItens(coleira), produtos()), PRECOS).itens;

  it('"15 × R$ 8,20 = R$ 123,00" na página e "15 un. × …" na mensagem; sem preço, "preço sob consulta"', () => {
    expect(textoDaConta(item.linhas[0], false)).toBe('15 × R$ 8,20 = R$ 123,00');
    expect(textoDaConta(item.linhas[0], true)).toBe('15 un. × R$ 8,20 = R$ 123,00');
    expect(textoDaConta(item.linhas[1], false)).toBe('6 un. · preço sob consulta');
    expect(textoDaConta(item.linhas[1], true)).toBe('6 un. · preço sob consulta');
  });

  it('o total diz "+ itens sob consulta" quando falta preço e "sob consulta" quando não há nenhum', () => {
    expect(textoDoTotal({ centavos: 31040, semPreco: false })).toBe('R$ 310,40');
    expect(textoDoTotal({ centavos: 14400, semPreco: true })).toBe('R$ 144,00 + itens sob consulta');
    expect(textoDoTotal({ centavos: null, semPreco: true })).toBe('sob consulta');
    expect(somar([])).toEqual({ centavos: null, semPreco: false });
    expect(somar([{ centavos: 100, semPreco: false }, { centavos: null, semPreco: true }])).toEqual({ centavos: 100, semPreco: true });
  });
});

describe('valorDaGrade (a página do produto)', () => {
  const texto = { principal: { tipo: 'texto' as const } };

  it('soma quantidade × preço do tamanho por célula, ignorando a cor, e marca o que ficou sem preço', () => {
    const precos = { 'n-02': 780, 'n-03': 820 };
    expect(valorDaGrade(texto, { 'n-02|preto': 10, 'n-02|azul': 5, 'n-03|preto': 1 }, precos)).toEqual({ centavos: 15 * 780 + 820, semPreco: false });
    expect(valorDaGrade(texto, { 'n-02|preto': 2, 'n-04|preto': 3 }, precos)).toEqual({ centavos: 1560, semPreco: true });
    expect(valorDaGrade(texto, { 'n-04|preto': 3 }, precos)).toEqual({ centavos: null, semPreco: true });
    expect(valorDaGrade(texto, {}, precos)).toEqual({ centavos: null, semPreco: false });
  });

  it('sem eixos e com o eixo principal de cor, o preço é um só', () => {
    expect(valorDaGrade({ principal: null }, { _: 6 }, { _: 8900 })).toEqual({ centavos: 53400, semPreco: false });
    expect(valorDaGrade({ principal: { tipo: 'cor' } }, { preto: 2, azul: 3, sortidas: 5 }, { _: 1000 })).toEqual({ centavos: 10000, semPreco: false });
  });
});
