import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { buscar } from './buscar';

/** Exemplo com uma ficha própria no cinto: "Cromo" e "Para bainha". */
function indice() {
  const c = conteudoExemplo();
  c.produtos[0] = {
    ...c.produtos[0],
    ficha: [
      { rotulo: 'Couro', valor: 'Cromo' },
      { rotulo: 'Encaixe', valor: 'Para bainha' },
    ],
  };
  return gerarCatalogo(c, '2026-10-01T12:00:00.000Z').produtos;
}

const hrefs = (consulta: string, limite?: number) => buscar(indice(), consulta, limite).map((r) => r.href);

describe('buscar', () => {
  it('acha pelo nome sem ligar para acentos, maiúsculas e espaços nas pontas', () => {
    expect(hrefs('  CÍNTO ')).toEqual(['/p/cinto-teste']);
  });

  it('acha pela categoria, pela linha e pelos valores da ficha', () => {
    expect(hrefs('facão')).toEqual(['/p/bainha-teste']);
    expect(hrefs('PET')).toEqual(['/p/coleira-teste']);
    expect(hrefs('cromo')).toEqual(['/p/cinto-teste']);
  });

  it('acha pelo nome de uma variante do eixo principal (o que o cartão mostra: "Cinta: Polipropileno · Couro")', () => {
    const c = conteudoExemplo();
    c.produtos[0] = {
      ...c.produtos[0],
      ref: null,
      grade: {
        principal: {
          nome: 'Cinta',
          tipo: 'texto',
          valores: [
            { id: 'polipropileno-com-fecho-cor-pinhao', rotulo: 'Polipropileno com fecho, cor pinhão', ref: '1549' },
            { id: 'couro', rotulo: 'Couro', ref: '1548' },
          ],
        },
        secundario: null,
        indisponiveis: [],
      },
    };
    const produtos = gerarCatalogo(c, '2026-10-01T12:00:00.000Z').produtos;
    expect(buscar(produtos, 'PINHÃO').map((r) => r.href)).toEqual(['/p/cinto-teste']);
    expect(buscar(produtos, 'fecho cor').map((r) => r.href)).toEqual(['/p/cinto-teste']);
    expect(buscar(produtos, 'polipropileno cinto').map((r) => r.href)).toEqual(['/p/cinto-teste']);
  });

  it('põe quem casa pelo nome antes de quem casa só pela ficha', () => {
    expect(hrefs('bainha')).toEqual(['/p/bainha-teste', '/p/cinto-teste']);
  });

  it('exige todos os termos', () => {
    expect(hrefs('cinto cromo')).toEqual(['/p/cinto-teste']);
    expect(hrefs('cinto pet')).toEqual([]);
  });

  it('referência geral exata leva ao produto', () => {
    expect(buscar(indice(), '1727')).toEqual([expect.objectContaining({ href: '/p/cinto-teste', variacao: null })]);
  });

  it('referência de variação vira resultado da variação, com rótulo e ?ref=', () => {
    expect(buscar(indice(), '1594')).toEqual([
      expect.objectContaining({ href: '/p/coleira-teste?ref=1594', variacao: { rotulo: 'Nº 03', ref: '1594' } }),
    ]);
  });

  it('o começo de uma referência lista as variações na ordem do eixo', () => {
    expect(hrefs('159')).toEqual(['/p/coleira-teste?ref=1593', '/p/coleira-teste?ref=1594', '/p/coleira-teste?ref=1595']);
  });

  it('combina nome e referência de variação', () => {
    expect(hrefs('coleira 1595')).toEqual(['/p/coleira-teste?ref=1595']);
    expect(hrefs('cinto 1595')).toEqual([]);
  });

  it('consulta vazia ou só com espaços não devolve nada', () => {
    expect(hrefs('')).toEqual([]);
    expect(hrefs('   ')).toEqual([]);
  });

  it('respeita o limite de resultados', () => {
    expect(hrefs('159', 2)).toEqual(['/p/coleira-teste?ref=1593', '/p/coleira-teste?ref=1594']);
  });
});
