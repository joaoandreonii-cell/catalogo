import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { faixaReferencias, resumoGrade, rotuloValor } from './resumo';

const cores = conteudoExemplo().cores;
const semGrade: Grade = { principal: null, secundario: null, indisponiveis: [] };

describe('faixaReferencias', () => {
  it('mostra a faixa das refs das variações, na ordem dos valores', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
  });

  it('dá prioridade às refs das variações sobre a ref geral', () => {
    expect(faixaReferencias(produtoExemplo({ ref: '9999', grade: gradeTamanhoCor() }))).toBe('REFS. 1593–1595');
  });

  it('mostra REF. única quando só uma variação tem ref', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores = [{ id: 'n-02', rotulo: 'Nº 02', ref: '1593' }, { id: 'n-03', rotulo: 'Nº 03' }];
    grade.indisponiveis = [];
    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REF. 1593');
  });

  it('usa a ref geral quando as variações não têm ref', () => {
    expect(faixaReferencias(produtoExemplo({ ref: '1690', grade: semGrade }))).toBe('REF. 1690');
  });

  it('devolve null quando não há nenhuma ref', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: semGrade }))).toBeNull();
  });
});

describe('rotuloValor', () => {
  it('usa o nome da paleta para cores e o rótulo para textos', () => {
    const grade = gradeTamanhoCor();
    expect(rotuloValor(grade.secundario!, { id: 'azul' }, cores)).toBe('Azul');
    expect(rotuloValor(grade.principal!, grade.principal!.valores[0], cores)).toBe('Nº 02');
  });
});

describe('resumoGrade', () => {
  it('resume tamanho × cor como faixa de tamanhos + amostras', () => {
    expect(resumoGrade(gradeTamanhoCor(), cores)).toEqual({
      nomePrincipal: 'Tamanho',
      principal: 'Nº 02 a Nº 04',
      cores,
      secundarioTexto: null,
    });
  });

  it('mantém caracteres especiais dos rótulos (polegadas)', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Tamanho do facão', principal: '10" a 20"' });
  });

  it('lista o eixo secundário de texto separado por ponto médio', () => {
    const grade: Grade = {
      principal: { nome: 'Lado', tipo: 'texto', valores: [{ id: 'direita', rotulo: 'Direita' }] },
      secundario: { nome: 'Modelo', tipo: 'texto', valores: [{ id: 'tradicional', rotulo: 'Tradicional' }, { id: 'matao', rotulo: 'Matão' }] },
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toEqual({
      nomePrincipal: 'Lado',
      principal: 'Direita',
      cores: [],
      secundarioTexto: 'Tradicional · Matão',
    });
  });

  it('mostra só amostras quando o eixo principal é de cor', () => {
    const grade: Grade = {
      principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toEqual({ nomePrincipal: 'Cor', principal: null, cores: [cores[0]], secundarioTexto: null });
  });
});
