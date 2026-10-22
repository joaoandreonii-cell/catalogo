import { describe, expect, it } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import type { Grade, Produto } from '../conteudo/esquemas';
import { avisosDePdf, LIMITES_PDF } from './limites-pdf';

function comValores(n: number, medida = '2 × 40 cm'): Grade {
  return {
    principal: { nome: 'Tamanho', tipo: 'texto', valores: Array.from({ length: n }, (_, i) => ({ id: `n-${i + 1}`, rotulo: `Nº ${i + 1}`, medida })) },
    secundario: null,
    indisponiveis: [],
  };
}
const ficha = (n: number, valor = 'Couro') => Array.from({ length: n }, (_, i) => ({ rotulo: `Item ${i + 1}`, valor }));
const produto = (sobrescrever: Partial<Produto> = {}) => produtoExemplo({ ficha: ficha(3), grade: comValores(5), ...sobrescrever });
const campos = (p: Produto) => avisosDePdf(p).map((a) => a.campo);

describe('limites do PDF (uma página por produto, medidos na fase 7c)', () => {
  it('são os números medidos com o gerador de verdade', () => {
    expect(LIMITES_PDF).toEqual({ nome: 90, medida: 13, valorDaFicha: 88, itensDaFicha: 7, valoresNumaPagina: 18, valores: 60 });
  });

  it('um produto dentro dos limites não tem aviso', () => {
    expect(avisosDePdf(produto())).toEqual([]);
  });

  it('nome: 90 caracteres cabem em 2 linhas; 91 avisam', () => {
    expect(avisosDePdf(produto({ nome: 'a'.repeat(90) }))).toEqual([]);
    expect(avisosDePdf(produto({ nome: 'a'.repeat(91) }))).toEqual([
      { campo: 'nome', mensagem: 'O nome tem 91 caracteres. Acima de 90, ele vai para a 3ª linha no PDF e o produto pode ocupar 2 páginas.' },
    ]);
  });

  it('medida: 13 caracteres cabem numa linha da tabela; 14 avisam, citando a primeira e contando as outras', () => {
    expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(13)) }))).toEqual([]);
    expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(14)) }))).toEqual([
      { campo: 'grade', mensagem: `A medida "${'x'.repeat(14)}" tem 14 caracteres (e mais 4 valores com medida longa). Acima de 13, ela quebra a linha na tabela do PDF.` },
    ]);
  });

  it('valores: até 18 cabem na tabela da página; acima disso o produto passa de uma página', () => {
    expect(avisosDePdf(produto({ grade: comValores(18) }))).toEqual([]);
    expect(avisosDePdf(produto({ grade: comValores(19) }))).toEqual([
      { campo: 'grade', mensagem: 'São 19 valores no eixo principal. Acima de 18, o produto passa de uma página no PDF e continua na seguinte.' },
    ]);
  });

  it('mais de 60 valores: o PDF mostra os 60 primeiros (e esse é o único aviso de tamanho da tabela)', () => {
    expect(avisosDePdf(produto({ grade: comValores(64) }))).toEqual([
      { campo: 'grade', mensagem: 'São 64 valores no eixo principal. O PDF mostra os 60 primeiros e avisa "+ 4 valores no catálogo online"; o produto passa de uma página.' },
    ]);
  });

  it('valor da ficha: 88 caracteres cabem em 3 linhas; 89 avisam', () => {
    expect(avisosDePdf(produto({ ficha: ficha(3, 'x'.repeat(88)) }))).toEqual([]);
    expect(avisosDePdf(produto({ ficha: ficha(3, 'x'.repeat(89)) }))).toEqual([
      {
        campo: 'ficha',
        mensagem: `O valor de "Item 1" tem 89 caracteres (e mais 2 itens longos). Acima de 88, ele passa de 3 linhas na ficha do PDF e o produto pode ocupar 2 páginas.`,
      },
    ]);
  });

  it('itens da ficha: 7 cabem ao lado da foto; 8 avisam', () => {
    expect(avisosDePdf(produto({ ficha: ficha(7) }))).toEqual([]);
    expect(avisosDePdf(produto({ ficha: ficha(8) }))).toEqual([
      { campo: 'ficha', mensagem: 'São 8 itens de ficha técnica. Acima de 7, a ficha fica mais alta que a foto e o produto pode ocupar 2 páginas no PDF.' },
    ]);
  });

  it('produto sem grade só confere nome e ficha', () => {
    expect(avisosDePdf(produto({ grade: { principal: null, secundario: null, indisponiveis: [] } }))).toEqual([]);
    expect(campos(produto({ grade: { principal: null, secundario: null, indisponiveis: [] }, nome: 'a'.repeat(91), ficha: ficha(8) }))).toEqual(['nome', 'ficha']);
  });
});
