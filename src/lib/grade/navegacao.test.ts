import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import { moverNaPlanilha } from './navegacao';
import { visaoDaGrade } from './visao';

const { cores } = conteudoExemplo();
const pequena = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), cores);

// a | x  y  z
// b | x  ▨  z     (b|y indisponível)
// c | x  y  z
const tresPorTres = visaoDaGrade(
  produtoExemplo({
    grade: {
      principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'a', rotulo: 'A' }, { id: 'b', rotulo: 'B' }, { id: 'c', rotulo: 'C' }] },
      secundario: { nome: 'Modelo', tipo: 'texto', valores: [{ id: 'x', rotulo: 'X' }, { id: 'y', rotulo: 'Y' }, { id: 'z', rotulo: 'Z' }] },
      indisponiveis: ['b|y'],
    },
  }),
  cores,
);

describe('moverNaPlanilha', () => {
  it('anda uma célula em cada direção', () => {
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'direita')).toBe('n-03|azul');
    expect(moverNaPlanilha(pequena, 'n-03|azul', 'esquerda')).toBe('n-03|preto');
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'baixo')).toBe('n-04|preto');
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'cima')).toBe('n-02|preto');
  });

  it('pula células indisponíveis', () => {
    expect(moverNaPlanilha(tresPorTres, 'a|y', 'baixo')).toBe('c|y');
    expect(moverNaPlanilha(tresPorTres, 'c|y', 'cima')).toBe('a|y');
    expect(moverNaPlanilha(tresPorTres, 'b|x', 'direita')).toBe('b|z');
    expect(moverNaPlanilha(tresPorTres, 'b|z', 'esquerda')).toBe('b|x');
    // Na coleira, à direita de "Nº 02, Preto" vem a indisponível e depois as Sortidas.
    expect(moverNaPlanilha(pequena, 'n-02|preto', 'direita')).toBe('n-02|sortidas');
  });

  it('para na borda, mesmo quando só há células indisponíveis até ela', () => {
    expect(moverNaPlanilha(pequena, 'n-04|sortidas', 'direita')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-03|azul', 'cima')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-04|preto', 'baixo')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-02|preto', 'esquerda')).toBeNull();
  });

  it('ignora chave que não está na grade', () => {
    expect(moverNaPlanilha(pequena, 'n-09|preto', 'baixo')).toBeNull();
  });
});
