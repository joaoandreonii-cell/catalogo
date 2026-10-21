import { describe, expect, it } from 'vitest';
import { gradeTamanhoCor } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { chavesValidas } from './celulas';
import { gradeComSortidas, ID_SORTIDAS, listrasDeCores, temSortidas } from './sortidas';

describe('gradeComSortidas', () => {
  it('põe "Sortidas" no fim do eixo de cor secundário, sem mudar a grade gravada', () => {
    const grade = gradeTamanhoCor();
    const comSortidas = gradeComSortidas(grade);
    expect(comSortidas.secundario?.valores.map((v) => v.id)).toEqual(['preto', 'azul', ID_SORTIDAS]);
    expect(chavesValidas(comSortidas)).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
    expect(grade.secundario?.valores).toHaveLength(2);
  });

  it('a célula de Sortidas de um tamanho só fica indisponível quando nenhuma cor desse tamanho está disponível', () => {
    const grade = gradeTamanhoCor();
    grade.indisponiveis = ['n-02|azul', 'n-04|preto', 'n-04|azul'];
    const comSortidas = gradeComSortidas(grade);
    expect(comSortidas.indisponiveis).toEqual(['n-02|azul', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
    expect(chavesValidas(comSortidas)).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas']);
  });

  it('com o eixo principal de cor, "Sortidas" vira a última linha', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] }, secundario: null, indisponiveis: [] };
    expect(chavesValidas(gradeComSortidas(grade))).toEqual(['preto', 'azul', 'sortidas']);
  });

  it('com uma cor só, ou sem eixo de cor, a grade fica como está', () => {
    const umaCor = gradeTamanhoCor();
    umaCor.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] };
    umaCor.indisponiveis = [];
    expect(temSortidas(umaCor.secundario)).toBe(false);
    expect(gradeComSortidas(umaCor)).toBe(umaCor);
    const semCor: Grade = { principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'p', rotulo: 'P' }] }, secundario: null, indisponiveis: [] };
    expect(gradeComSortidas(semCor)).toBe(semCor);
  });
});

describe('listrasDeCores', () => {
  it('faixas diagonais do mesmo tamanho, uma por cor, na ordem do eixo', () => {
    expect(listrasDeCores(['#1B1B1B', '#1447C4'])).toBe('linear-gradient(135deg, #1B1B1B 0% 50%, #1447C4 50% 100%)');
    expect(listrasDeCores(['#000000', '#FFFFFF', '#FF0000'])).toBe(
      'linear-gradient(135deg, #000000 0% 33.33%, #FFFFFF 33.33% 66.67%, #FF0000 66.67% 100%)',
    );
  });
});
