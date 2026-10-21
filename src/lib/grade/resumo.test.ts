import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { faixaReferencias, resumoGrade, rotuloValor } from './resumo';

const cores = conteudoExemplo().cores;
const semGrade: Grade = { principal: null, secundario: null, indisponiveis: [] };

/** Um eixo "Tamanho" com N valores, cada um com a sua ref (Nº 02 = 1593, Nº 03 = 1594…). */
function gradeComTamanhos(quantidade: number): Grade {
  const valores = Array.from({ length: quantidade }, (_, i) => ({
    id: `n-0${i + 2}`,
    rotulo: `Nº 0${i + 2}`,
    ref: String(1593 + i),
  }));
  return { principal: { nome: 'Tamanho', tipo: 'texto', valores }, secundario: null, indisponiveis: [] };
}

describe('faixaReferencias', () => {
  it('até 3 refs nas variações, lista todas separadas por ponto médio, na ordem dos valores', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }))).toBe('REFS. 1593 · 1594 · 1595');
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeComTamanhos(2) }))).toBe('REFS. 1593 · 1594');
  });

  it('com mais de 3 refs, mostra a faixa da primeira à última', () => {
    expect(faixaReferencias(produtoExemplo({ ref: null, grade: gradeComTamanhos(4) }))).toBe('REFS. 1593–1596');
  });

  it('uma ref repetida em duas variações conta uma vez só', () => {
    const grade = gradeComTamanhos(3);
    grade.principal!.valores[2].ref = '1593';
    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REFS. 1593 · 1594');
  });

  it('dá prioridade às refs das variações sobre a ref geral', () => {
    expect(faixaReferencias(produtoExemplo({ ref: '9999', grade: gradeTamanhoCor() }))).toBe('REFS. 1593 · 1594 · 1595');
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
    expect(rotuloValor(grade.secundario!, { id: 'sortidas' }, cores)).toBe('Sortidas');
    expect(rotuloValor(grade.principal!, grade.principal!.valores[0], cores)).toBe('Nº 02');
  });
});

describe('resumoGrade', () => {
  it('resume tamanho × cor: até 3 tamanhos em lista com ponto médio, e as amostras', () => {
    expect(resumoGrade(gradeTamanhoCor(), cores)).toEqual({
      nomePrincipal: 'Tamanho',
      principal: 'Nº 02 · Nº 03 · Nº 04',
      cores,
      secundarioTexto: null,
      sortidas: true,
    });
  });

  it('com mais de 3 valores, mostra a faixa do primeiro ao último', () => {
    expect(resumoGrade(gradeComTamanhos(4), cores)).toMatchObject({ principal: 'Nº 02 a Nº 05' });
  });

  it('as variantes de cinta aparecem pelo nome (Cinta: Polipropileno · Couro)', () => {
    const grade: Grade = {
      principal: {
        nome: 'Cinta',
        tipo: 'texto',
        valores: [
          { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
          { id: 'couro', rotulo: 'Couro', ref: '1690' },
        ],
      },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Cinta', principal: 'Polipropileno · Couro' });
    expect(faixaReferencias(produtoExemplo({ ref: null, grade }))).toBe('REFS. 1727 · 1690');
  });

  it('mantém caracteres especiais dos rótulos (polegadas)', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '20', rotulo: '20"' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toMatchObject({ nomePrincipal: 'Tamanho do facão', principal: '10" · 20"' });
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
      sortidas: false,
    });
  });

  it('mostra só amostras quando o eixo principal é de cor; com uma cor só, não há sortidas', () => {
    const grade: Grade = {
      principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }] },
      secundario: null,
      indisponiveis: [],
    };
    expect(resumoGrade(grade, cores)).toEqual({ nomePrincipal: 'Cor', principal: null, cores: [cores[0]], secundarioTexto: null, sortidas: false });
    const duas: Grade = { ...grade, principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] } };
    expect(resumoGrade(duas, cores)).toMatchObject({ cores, sortidas: true });
  });
});
