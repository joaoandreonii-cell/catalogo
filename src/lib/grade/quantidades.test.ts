import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import {
  apenasValidas,
  definirQuantidade,
  lerQuantidade,
  linhaQueMudou,
  mesmasQuantidades,
  preencherLinha,
  totalDaColuna,
  totalDaLinha,
  totalDe,
} from './quantidades';
import { visaoDaGrade } from './visao';

const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

describe('lerQuantidade', () => {
  it('aceita só dígitos, sem zeros à esquerda, de 0 a 9999', () => {
    expect(lerQuantidade('')).toBe(0);
    expect(lerQuantidade('12')).toBe(12);
    expect(lerQuantidade('007')).toBe(7);
    expect(lerQuantidade('1.000')).toBe(1000);
    expect(lerQuantidade('-5')).toBe(5);
    expect(lerQuantidade('12a3')).toBe(123);
    expect(lerQuantidade('abc')).toBe(0);
    expect(lerQuantidade('9999')).toBe(9999);
    expect(lerQuantidade('10000')).toBe(9999);
    expect(lerQuantidade('99999999999999999999999')).toBe(9999);
  });
});

describe('definirQuantidade', () => {
  it('grava, limita a 9999 e tira a célula quando zera, sem alterar o original', () => {
    const vazio = {};
    const um = definirQuantidade(vazio, 'n-03|azul', 10);
    expect(um).toEqual({ 'n-03|azul': 10 });
    expect(vazio).toEqual({});
    expect(definirQuantidade(um, 'n-03|azul', 12000)).toEqual({ 'n-03|azul': 9999 });
    expect(definirQuantidade(um, 'n-03|azul', 0)).toEqual({});
    expect(definirQuantidade(um, 'n-03|azul', -3)).toEqual({});
  });
});

describe('totais', () => {
  const q = { 'n-02|preto': 3, 'n-03|preto': 10, 'n-03|azul': 6, 'n-04|azul': 1 };

  it('soma a grade, cada linha (valor principal) e cada coluna (valor secundário)', () => {
    expect(totalDe(q)).toBe(20);
    expect(totalDe({})).toBe(0);
    expect(totalDaLinha(visao, q, 'n-03')).toBe(16);
    expect(totalDaLinha(visao, q, 'n-02')).toBe(3);
    expect(totalDaColuna(visao, q, 'preto')).toBe(13);
    expect(totalDaColuna(visao, q, 'azul')).toBe(7);
    expect(totalDaLinha(visao, { 'n-03|preto': 1, 'n-03|sortidas': 4 }, 'n-03')).toBe(5);
    expect(totalDaColuna(visao, { 'n-02|sortidas': 2, 'n-04|sortidas': 3 }, 'sortidas')).toBe(5);
  });
});

describe('preencherLinha', () => {
  it('copia a quantidade para as cores disponíveis da linha, sem as Sortidas, e pula as indisponíveis', () => {
    expect(preencherLinha(visao, {}, 'n-02', 5)).toEqual({ 'n-02|preto': 5 });
    expect(preencherLinha(visao, { 'n-04|azul': 1 }, 'n-03', 7)).toEqual({ 'n-03|preto': 7, 'n-03|azul': 7, 'n-04|azul': 1 });
  });

  it('com 0, limpa a linha', () => {
    expect(preencherLinha(visao, { 'n-03|preto': 2, 'n-03|azul': 4, 'n-04|preto': 1 }, 'n-03', 0)).toEqual({ 'n-04|preto': 1 });
  });
});

describe('apenasValidas', () => {
  it('descarta células que a grade não tem mais', () => {
    expect(apenasValidas({ 'n-02|preto': 1, 'n-02|azul': 2, 'n-09|preto': 3 }, visao.celulas)).toEqual({ 'n-02|preto': 1 });
  });
});

describe('mesmasQuantidades', () => {
  it('compara célula a célula, sem depender da ordem', () => {
    expect(mesmasQuantidades({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(mesmasQuantidades({ a: 1 }, { a: 2 })).toBe(false);
    expect(mesmasQuantidades({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(mesmasQuantidades({}, {})).toBe(true);
  });
});

describe('linhaQueMudou', () => {
  it('o valor principal da linha em que o lojista mexeu (uma célula, ou a linha toda do Preencher linha)', () => {
    expect(linhaQueMudou({}, { 'n-03|azul': 2 })).toBe('n-03');
    expect(linhaQueMudou({ 'n-03|azul': 2, 'n-04|preto': 1 }, { 'n-03|azul': 5, 'n-04|preto': 1 })).toBe('n-03');
    expect(linhaQueMudou({}, { 'n-03|preto': 2, 'n-03|azul': 2 })).toBe('n-03');
    expect(linhaQueMudou({ couro: 3 }, {})).toBe('couro');
  });

  it('nenhuma mudança, mais de uma linha, ou o produto sem eixos: nenhuma linha', () => {
    expect(linhaQueMudou({ 'n-03|azul': 2 }, { 'n-03|azul': 2 })).toBeNull();
    expect(linhaQueMudou({ 'n-03|azul': 2, 'n-04|preto': 1 }, {})).toBeNull();
    expect(linhaQueMudou({}, { _: 4 })).toBeNull();
  });
});
