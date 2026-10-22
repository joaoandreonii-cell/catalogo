import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { NOTA_CONSULTE_COMBINACOES, produtoPdf } from './produto';

const c = conteudoExemplo();
const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };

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

describe('produtoPdf (uma página por produto, spec da 7c §4.2)', () => {
  it('sem grade: REF geral, categoria, resumo, ficha, só a capa e o endereço do produto no site', () => {
    const cinto = produtoPdf(c.produtos[0], c, ENV);
    expect(cinto).toEqual({
      id: 'cinto-teste',
      nome: 'Cinto Teste',
      categoria: 'Cintos para Carpinteiro',
      rotuloRef: 'REF. 1727',
      resumo: 'Coleira de teste.',
      ficha: c.produtos[0].ficha,
      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', legenda: null }],
      grade: { medidas: null, valores: null, secundario: null, indisponiveis: null },
      url: 'https://catalogo-3yn.pages.dev/p/cinto-teste',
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

  it('até 5 valores a tabela fica num bloco; acima disso, em 2 blocos lado a lado', () => {
    const blocos = (n: number) => produtoPdf(produtoExemplo({ grade: gradeComTamanhos(n) }), c).grade.medidas?.blocos.map((b) => b.length);
    expect(blocos(5)).toEqual([5]);
    expect(blocos(6)).toEqual([3, 3]);
    expect(blocos(13)).toEqual([7, 6]);
    expect(blocos(60)).toEqual([30, 30]);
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

  it('a nota dos indisponíveis segue a ordem da grade e vira o convite ao catálogo quando passa de 2 linhas (160 caracteres)', () => {
    const grade = gradeTamanhoCor();
    grade.indisponiveis = ['n-04|preto', 'n-02|azul'];
    expect(produtoPdf(produtoExemplo({ grade }), c).grade.indisponiveis).toBe('Não disponível: Nº 02 Azul, Nº 04 Preto');

    const semAzul = (n: number) => {
      const g = gradeComTamanhos(n, false);
      g.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] };
      g.indisponiveis = g.principal!.valores.map((v) => `${v.id}|azul`);
      return produtoPdf(produtoExemplo({ grade: g }), c).grade.indisponiveis;
    };
    expect(semAzul(12)).toHaveLength(158); // "Não disponível: Nº 01 Azul, ..., Nº 12 Azul"
    expect(semAzul(13)).toBe(NOTA_CONSULTE_COMBINACOES);
  });

  it('a ficha vem inteira e a foto é só a de capa', () => {
    const fotos = ['a', 'b', 'c'].map((x) => ({ arquivo: `coleira-teste-${x.repeat(8)}.jpg`, alt: `Foto ${x}`, pontos: [] }));
    const ficha = Array.from({ length: 9 }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor: 'x' }));
    const p = produtoPdf(produtoExemplo({ ficha, fotos }), c);
    expect(p.ficha).toHaveLength(9);
    expect(p.fotos).toEqual([{ arquivo: 'coleira-teste-aaaaaaaa.jpg', alt: 'Foto a', legenda: null }]);
  });

  it('mais de 60 valores: mostra os 60 primeiros em 2 blocos e conta o resto', () => {
    const p = produtoPdf(produtoExemplo({ grade: gradeComTamanhos(64) }), c);
    expect(p.grade.medidas?.blocos.map((b) => b.length)).toEqual([30, 30]);
    expect(p.grade.medidas?.restantes).toBe(4);
  });
});

describe('fotos das variantes no PDF (spec da 7c §4.2)', () => {
  /** Um eixo "Cinta" com n valores, cada um com a sua REF e sem medida. */
  function cintas(n: number): Grade {
    const nomes = ['Polipropileno', 'Couro', 'Lona', 'Nylon'];
    return {
      principal: { nome: 'Cinta', tipo: 'texto', valores: nomes.slice(0, n).map((rotulo, i) => ({ id: rotulo.toLowerCase(), rotulo, ref: String(1700 + i) })) },
      secundario: null,
      indisponiveis: [],
    };
  }
  const foto = (letra: string, variante?: string) => ({ arquivo: `cinto-${letra.repeat(8)}.jpg`, alt: `Foto ${letra}`, pontos: [], ...(variante ? { variante } : {}) });

  it('com 2 variantes fotografadas ou mais, a primeira foto de cada uma, com o nome e a REF; sem tabela quando todas têm foto', () => {
    const fotos = [foto('a'), foto('b', 'polipropileno'), foto('c', 'couro'), foto('d', 'couro')];
    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(2), fotos }), c);
    expect(p.fotos).toEqual([
      { arquivo: 'cinto-bbbbbbbb.jpg', alt: 'Foto b', legenda: { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1700' } },
      { arquivo: 'cinto-cccccccc.jpg', alt: 'Foto c', legenda: { id: 'couro', rotulo: 'Couro', ref: '1701' } },
    ]);
    expect(p.grade.medidas).toBeNull();
    expect(p.grade.valores).toBeNull();
  });

  it('com todas as variantes fotografadas e alguma com medida, a tabela continua: a legenda só mostra o nome e a REF', () => {
    const grade = cintas(2);
    grade.principal!.valores = grade.principal!.valores.map((v, i) => ({ ...v, medida: ['4 cm', '3,5 cm'][i] }));
    const p = produtoPdf(produtoExemplo({ ref: null, grade, fotos: [foto('b', 'polipropileno'), foto('c', 'couro')] }), c);
    expect(p.fotos.map((f) => f.legenda?.id)).toEqual(['polipropileno', 'couro']);
    expect(p.grade.medidas?.blocos.flat().map((linha) => linha.medida)).toEqual(['4 cm', '3,5 cm']);
  });

  it('com o eixo principal de cor todo fotografado, a lista de cores continua: as Sortidas não têm foto nem legenda', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'preto' }, { id: 'azul' }] }, secundario: null, indisponiveis: [] };
    const p = produtoExemplo({ ref: null, grade, fotos: [foto('b', 'preto'), foto('c', 'azul')] });
    const pdf = produtoPdf(p, c);
    expect(pdf.fotos.map((f) => f.legenda?.id)).toEqual(['preto', 'azul']);
    expect(pdf.grade.valores?.sortidas).toBe(true);
  });

  it('com uma variante sem foto, a tabela continua, com todas as linhas', () => {
    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(3), fotos: [foto('b', 'polipropileno'), foto('c', 'couro')] }), c);
    expect(p.fotos.map((f) => f.legenda?.id)).toEqual(['polipropileno', 'couro']);
    expect(p.grade.medidas?.blocos.map((bloco) => bloco.map((linha) => linha.id))).toEqual([['polipropileno', 'couro', 'lona']]);
  });

  it('só uma variante fotografada: fica a foto de capa, sem legenda', () => {
    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(2), fotos: [foto('a'), foto('b', 'polipropileno')] }), c);
    expect(p.fotos).toEqual([{ arquivo: 'cinto-aaaaaaaa.jpg', alt: 'Foto a', legenda: null }]);
    expect(p.grade.medidas).not.toBeNull();
  });

  it('mais de 3 variantes fotografadas: as 3 primeiras fotos, e a tabela mostra a que ficou de fora', () => {
    const fotos = [foto('a', 'polipropileno'), foto('b', 'couro'), foto('c', 'lona'), foto('d', 'nylon')];
    const p = produtoPdf(produtoExemplo({ ref: null, grade: cintas(4), fotos }), c);
    expect(p.fotos.map((f) => f.legenda?.rotulo)).toEqual(['Polipropileno', 'Couro', 'Lona']);
    expect(p.grade.medidas?.blocos.flat().map((linha) => linha.id)).toEqual(['polipropileno', 'couro', 'lona', 'nylon']);
  });
});
