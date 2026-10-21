import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import { formaDaGrade, visaoDaGrade } from './visao';

const { cores } = conteudoExemplo();

describe('visaoDaGrade', () => {
  it('dois eixos: rótulos, medidas, refs, hex das cores, Sortidas no fim das cores e só as células disponíveis', () => {
    const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), cores);
    expect(visao.produtoId).toBe('coleira-teste');
    expect(visao.nome).toBe('Coleira Teste');
    expect(visao.forma).toBe('dois-eixos');
    expect(visao.principal).toEqual({
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593', hex: null, foto: null },
        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594', hex: null, foto: null },
        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595', hex: null, foto: null },
      ],
    });
    expect(visao.secundario).toEqual({
      nome: 'Cor',
      tipo: 'cor',
      valores: [
        { id: 'preto', rotulo: 'Preto', medida: null, ref: null, hex: '#1B1B1B', foto: null },
        { id: 'azul', rotulo: 'Azul', medida: null, ref: null, hex: '#1447C4', foto: null },
        { id: 'sortidas', rotulo: 'Sortidas', medida: null, ref: null, hex: null, foto: null },
      ],
    });
    expect(visao.celulas).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
  });

  it('um eixo e sem eixos', () => {
    const umEixo = gradeTamanhoCor();
    umEixo.secundario = null;
    umEixo.indisponiveis = [];
    const visao = visaoDaGrade(produtoExemplo({ grade: umEixo }), cores);
    expect(visao.forma).toBe('um-eixo');
    expect(visao.secundario).toBeNull();
    expect(visao.celulas).toEqual(['n-02', 'n-03', 'n-04']);

    const semEixos = visaoDaGrade(produtoExemplo(), cores);
    expect(semEixos.forma).toBe('sem-eixos');
    expect(semEixos.principal).toBeNull();
    expect(semEixos.celulas).toEqual(['_']);
  });

  it('cada valor do eixo principal leva a foto ligada a ele (a primeira, se houver mais de uma)', () => {
    const fotos = [
      { arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Capa', pontos: [] },
      { arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
      { arquivo: 'coleira-teste-22222222.jpg', alt: 'Nº 03 de lado', pontos: [], variante: 'n-03' },
    ];
    const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor(), fotos }), cores);
    expect(visao.principal?.valores.map((v) => v.foto)).toEqual([null, 'coleira-teste-11111111.jpg', null]);
    expect(visao.secundario?.valores.map((v) => v.foto)).toEqual([null, null, null]);
  });

  it('cor que não está na paleta fica sem hex e com o id como rótulo', () => {
    const grade = gradeTamanhoCor();
    grade.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'laranja' }] };
    grade.indisponiveis = [];
    expect(visaoDaGrade(produtoExemplo({ grade }), cores).secundario?.valores).toEqual([
      { id: 'laranja', rotulo: 'laranja', medida: null, ref: null, hex: null, foto: null },
    ]);
  });
});

describe('formaDaGrade', () => {
  it('depende só dos eixos preenchidos', () => {
    expect(formaDaGrade({ principal: null, secundario: null, indisponiveis: [] })).toBe('sem-eixos');
    expect(formaDaGrade(gradeTamanhoCor())).toBe('dois-eixos');
  });
});
