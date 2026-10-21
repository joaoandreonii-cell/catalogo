import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { legendaDaVariante, variantesDasFotos } from './variantes';

const cores = conteudoExemplo().cores;
const cintas: Grade = {
  principal: {
    nome: 'Cinta',
    tipo: 'texto',
    valores: [
      { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
      { id: 'couro', rotulo: 'Couro' },
    ],
  },
  secundario: null,
  indisponiveis: [],
};

describe('variantesDasFotos', () => {
  it('para cada foto, a variante que ela mostra (rótulo e REF do valor), ou null quando é do produto todo', () => {
    const produto = produtoExemplo({
      ref: null,
      grade: cintas,
      fotos: [
        { arquivo: 'cinto-11111111.jpg', alt: 'De frente', pontos: [], variante: 'polipropileno' },
        { arquivo: 'cinto-22222222.jpg', alt: 'Os dois', pontos: [] },
        { arquivo: 'cinto-33333333.jpg', alt: 'Couro', pontos: [], variante: 'couro' },
      ],
    });
    expect(variantesDasFotos(produto, cores)).toEqual([
      { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
      null,
      { id: 'couro', rotulo: 'Couro', ref: null },
    ]);
  });

  it('a variante de um eixo de cor tem o nome da paleta; um valor que não existe não vira legenda', () => {
    const grade: Grade = { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'azul' }] }, secundario: null, indisponiveis: [] };
    const fotos = [
      { arquivo: 'guia-11111111.jpg', alt: 'Azul', pontos: [], variante: 'azul' },
      { arquivo: 'guia-22222222.jpg', alt: 'Sumiu', pontos: [], variante: 'verde' },
    ];
    expect(variantesDasFotos(produtoExemplo({ grade, fotos }), cores)).toEqual([{ id: 'azul', rotulo: 'Azul', ref: null }, null]);
    expect(variantesDasFotos(produtoExemplo({ fotos }), cores)).toEqual([null, null]);
  });
});

describe('legendaDaVariante', () => {
  it('o nome e a REF, no formato da busca; sem REF, só o nome', () => {
    expect(legendaDaVariante({ id: 'couro', rotulo: 'Couro', ref: '1690' })).toBe('Couro · Ref. 1690');
    expect(legendaDaVariante({ id: 'couro', rotulo: 'Couro', ref: null })).toBe('Couro');
  });
});
