import { describe, expect, it } from 'vitest';
import { produtoExemplo } from '../conteudo/exemplo';
import type { Grade, Produto } from '../conteudo/esquemas';
import { AJUDA_PAGINA_INTEIRA, avisosDePdf, LIMITES_PDF, maximoDeItensDeFicha } from './limites-pdf';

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

describe('limites do PDF (medidos na fase 5a)', () => {
  it('são os números medidos com o gerador de verdade', () => {
    expect(LIMITES_PDF).toEqual({ nome: 86, medida: 18, medidaComMuitosValores: 15, valorDaFicha: 59, valorDaFichaPaginaInteira: 128, valores: 60 });
  });

  it('um produto dentro dos limites não tem aviso', () => {
    expect(avisosDePdf(produto())).toEqual([]);
  });

  it('o texto de ajuda diz quando o produto vai sozinho para a página inteira', () => {
    expect(AJUDA_PAGINA_INTEIRA).toBe('O produto já vai para a página inteira do PDF com mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica.');
  });

  describe('nome', () => {
    it('86 caracteres cabem; 87 avisam', () => {
      expect(avisosDePdf(produto({ nome: 'a'.repeat(86) }))).toEqual([]);
      expect(avisosDePdf(produto({ nome: 'a'.repeat(87) }))).toEqual([{ campo: 'nome', mensagem: 'O nome tem 87 caracteres. Acima de 86, o PDF pode estourar a página.' }]);
    });
  });

  describe('medida', () => {
    it('18 caracteres cabem; 19 avisam, citando a primeira e contando as outras', () => {
      expect(avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(18)) }))).toEqual([]);
      const [aviso] = avisosDePdf(produto({ grade: comValores(5, 'x'.repeat(19)) }));
      expect(aviso.campo).toBe('grade');
      expect(aviso.mensagem).toBe(`A medida "${'x'.repeat(19)}" tem 19 caracteres (e mais 4 valores com medida longa). Acima de 18, a tabela do PDF pode estourar a página.`);
    });

    it('na página inteira com mais de 40 valores o limite cai para 15', () => {
      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(15)) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(2), grade: comValores(41, 'x'.repeat(16)) }))).toEqual(['grade']);
      expect(avisosDePdf(produto({ ficha: ficha(2), grade: comValores(30, 'x'.repeat(18)), pdfPaginaInteira: true }))).toEqual([]);
    });
  });

  describe('ficha técnica', () => {
    it('na meia página, 59 caracteres cabem e 60 avisam', () => {
      expect(avisosDePdf(produto({ ficha: ficha(6, 'x'.repeat(59)) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(6, 'x'.repeat(60)) }))).toEqual(['ficha']);
    });

    it('na página inteira o limite do valor sobe para 128', () => {
      expect(avisosDePdf(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(128)) }))).toEqual([]);
      expect(campos(produto({ pdfPaginaInteira: true, ficha: ficha(8, 'x'.repeat(129)) }))).toEqual(['ficha']);
    });

    it('mais de 6 itens leva o produto para a página inteira, onde o limite do valor é outro', () => {
      expect(avisosDePdf(produto({ ficha: ficha(7, 'x'.repeat(100)) }))).toEqual([]);
    });

    it('quantos itens cabem depende do tamanho da tabela: 20, 15, 12 ou 6', () => {
      expect([5, 14, 15, 30, 31, 40, 41, 60].map(maximoDeItensDeFicha)).toEqual([20, 20, 15, 15, 12, 12, 6, 6]);
      expect(avisosDePdf(produto({ ficha: ficha(6), grade: comValores(60) }))).toEqual([]);
      const [aviso] = avisosDePdf(produto({ ficha: ficha(7), grade: comValores(60) }));
      expect(aviso).toEqual({ campo: 'ficha', mensagem: 'Com 60 valores na grade, cabem até 6 itens de ficha técnica no PDF (são 7).' });
      expect(avisosDePdf(produto({ ficha: ficha(12), grade: comValores(40) }))).toEqual([]);
      expect(campos(produto({ ficha: ficha(13), grade: comValores(40) }))).toEqual(['ficha']);
    });
  });

  it('mais de 60 valores: o PDF mostra os 60 primeiros', () => {
    const [aviso] = avisosDePdf(produto({ ficha: ficha(2), grade: comValores(64) }));
    expect(aviso).toEqual({ campo: 'grade', mensagem: 'São 64 valores no eixo principal. O PDF mostra os 60 primeiros e avisa "+ 4 valores no catálogo online".' });
  });

  it('produto sem grade só confere nome e ficha', () => {
    expect(avisosDePdf(produto({ grade: { principal: null, secundario: null, indisponiveis: [] } }))).toEqual([]);
  });
});
