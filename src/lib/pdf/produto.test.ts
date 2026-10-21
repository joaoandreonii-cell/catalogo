import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { NOTA_CONSULTE_COMBINACOES, produtoPdf } from './produto';

const c = conteudoExemplo();

function gradeComTamanhos(n: number, comRef = true): Grade {
  return {
    principal: {
      nome: 'Tamanho',
      tipo: 'texto',
      valores: Array.from({ length: n }, (_, i) => ({
        id: `n-${i + 1}`,
        rotulo: `Nº ${String(i + 1).padStart(2, '0')}`,
        medida: `${20 + i} cm`,
        ...(comRef ? { ref: String(1000 + i) } : {}),
      })),
    },
    secundario: null,
    indisponiveis: [],
  };
}

describe('produtoPdf', () => {
  it('sem grade: REF geral, categoria, resumo, ficha e só a capa', () => {
    const cinto = produtoPdf(c.produtos[0], c);
    expect(cinto).toEqual({
      id: 'cinto-teste',
      nome: 'Cinto Teste',
      categoria: 'Cintos para Carpinteiro',
      rotuloRef: 'REF. 1727',
      resumo: 'Coleira de teste.',
      ficha: c.produtos[0].ficha,
      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' }],
      paginaInteira: false,
      grade: { medidas: null, valores: null, secundario: null, indisponiveis: null },
    });
  });

  it('resumo vazio: primeiro parágrafo da descrição, cortado em 180 caracteres no limite de uma palavra', () => {
    const p = produtoPdf(produtoExemplo({ resumo: '', descricao: `${'couro '.repeat(60).trim()}\n\nSegundo parágrafo.` }), c);
    expect(p.resumo.length).toBeLessThanOrEqual(180);
    expect(p.resumo).toMatch(/^couro couro .*couro…$/);
  });

  it('dois eixos: tabela de medidas, amostras de cor e a nota dos indisponíveis', () => {
    const coleira = produtoPdf(c.produtos[2], c);
    expect(coleira.rotuloRef).toBe('REFS. 1593 · 1594 · 1595');
    expect(coleira.grade.medidas).toEqual({
      nomeEixo: 'Tamanho',
      temRef: true,
      temMedida: true,
      blocos: [
        [
          { id: 'n-02', rotulo: 'Nº 02', ref: '1593', medida: '1,5 × 33 cm' },
          { id: 'n-03', rotulo: 'Nº 03', ref: '1594', medida: '1,5 × 36 cm' },
          { id: 'n-04', rotulo: 'Nº 04', ref: '1595', medida: '2 × 40 cm' },
        ],
      ],
      restantes: 0,
    });
    expect(coleira.grade.valores).toBeNull();
    expect(coleira.grade.secundario).toEqual({
      nome: 'Cor',
      tipo: 'cor',
      valores: [
        { rotulo: 'Preto', hex: '#1B1B1B' },
        { rotulo: 'Azul', hex: '#1447C4' },
      ],
      sortidas: true,
    });
    expect(coleira.grade.indisponiveis).toBe('Não disponível: Nº 02 Azul');
  });

  it('meia página: até 14 valores em 2 blocos de até 7 linhas', () => {
    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(13) }), c);
    expect(p.paginaInteira).toBe(false);
    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([7, 6]);
  });

  it('eixo principal sem medida nem ref: só a lista de valores', () => {
    const grade: Grade = {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"' }] },
      secundario: null,
      indisponiveis: [],
    };
    const bainha = produtoPdf(produtoExemplo({ grade }), c);
    expect(bainha.grade.medidas).toBeNull();
    expect(bainha.grade.valores).toEqual({
      nome: 'Tamanho do facão',
      tipo: 'texto',
      valores: [
        { rotulo: '10"', hex: null },
        { rotulo: '12"', hex: null },
      ],
      sortidas: false,
    });
  });

  it('a nota dos indisponíveis segue a ordem da grade e vira o convite ao catálogo quando não cabe numa linha', () => {
    const grade = gradeTamanhoCor();
    grade.indisponiveis = ['n-04|preto', 'n-02|azul'];
    expect(produtoPdf(produtoExemplo({ grade }), c).grade.indisponiveis).toBe('Não disponível: Nº 02 Azul, Nº 04 Preto');

    const muitas = gradeComTamanhos(12, false);
    muitas.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] };
    muitas.indisponiveis = muitas.principal!.valores.map((v) => `${v.id}|azul`);
    expect(produtoPdf(produtoExemplo({ grade: muitas }), c).grade.indisponiveis).toBe(NOTA_CONSULTE_COMBINACOES);
  });

  it('página inteira: ficha completa, até 2 fotos e a tabela em 2 blocos', () => {
    const fotos = ['a', 'b', 'c'].map((x) => ({ arquivo: `coleira-teste-${x.repeat(8)}.jpg`, alt: `Foto ${x}`, pontos: [] }));
    const ficha = Array.from({ length: 9 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'x' }));
    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(20), ficha, fotos }), c);
    expect(p.paginaInteira).toBe(true);
    expect(p.ficha).toHaveLength(9);
    expect(p.fotos.map((f) => f.alt)).toEqual(['Foto a', 'Foto b']);
    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([10, 10]);
    expect(p.grade.medidas?.restantes).toBe(0);
  });

  it('página inteira com mais de 60 valores: mostra 60 e conta o resto', () => {
    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(64) }), c);
    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([30, 30]);
    expect(p.grade.medidas?.restantes).toBe(4);
  });
});
