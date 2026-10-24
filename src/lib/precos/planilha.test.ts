import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, type Precos } from './esquema';
import { aplicarMudancas, codigoDoItem, descreverMudanca, importarPlanilha, nomeDaPlanilha, planilhaDePrecos, type Importacao } from './planilha';
import type { Celula } from './xlsx';

const PRECOS: Precos = {
  precos: {
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
  },
};
const TITULOS = ['Linha', 'Produto', 'Tamanho ou variante', 'Medida', 'REF', 'Lojista', 'Atacado', 'Código (não altere)'];

/** A planilha como o painel exporta (título + linhas), para os testes mexerem nela antes de importar. */
function exportada(): Celula[][] {
  const p = planilhaDePrecos(conteudoExemplo(), PRECOS);
  return [p.colunas.map((c) => c.titulo), ...p.linhas.map((l) => [...l])];
}
const pronta = (r: Importacao) => {
  if (r.tipo !== 'pronta') throw new Error(`esperava pronta: ${JSON.stringify(r)}`);
  return r;
};
const linhaDo = (planilha: Celula[][], codigo: string) => planilha.find((l) => l[7] === codigo)!;

describe('planilhaDePrecos', () => {
  it('as colunas, um item por linha na ordem da tela, e o preço em reais (vazio sem preço)', () => {
    const p = planilhaDePrecos(conteudoExemplo(), PRECOS);
    expect(p.aba).toBe('Preços');
    expect(p.colunas.map((c) => c.titulo)).toEqual(TITULOS);
    expect(p.colunas.filter((c) => c.dinheiro).map((c) => c.titulo)).toEqual(['Lojista', 'Atacado']);
    expect(p.linhas).toEqual([
      ['Linha Profissional', 'Cinto Teste', null, null, '1727', 89, 79, 'cinto-teste/_'],
      ['Linha Profissional', 'Bainha Teste', null, null, '23', null, null, 'bainha-teste/_'],
      ['Linha Pet', 'Coleira Teste', 'Nº 02', '1,5 × 33 cm', '1593', 7.8, 6.9, 'coleira-teste/n-02'],
      ['Linha Pet', 'Coleira Teste', 'Nº 03', '1,5 × 36 cm', '1594', 8.2, null, 'coleira-teste/n-03'],
      ['Linha Pet', 'Coleira Teste', 'Nº 04', '2 × 40 cm', '1595', null, null, 'coleira-teste/n-04'],
    ]);
  });

  it('o produto inativo leva "(inativo)" no nome', () => {
    const c = conteudoExemplo();
    c.produtos.find((p) => p.id === 'bainha-teste')!.ativo = false;
    expect(planilhaDePrecos(c, PRECOS).linhas.at(-1)?.[1]).toBe('Bainha Teste (inativo)');
  });
});

describe('nomeDaPlanilha e codigoDoItem', () => {
  it('o nome do arquivo leva a data do dia', () => {
    expect(nomeDaPlanilha(new Date(2026, 9, 4, 23, 59))).toBe('precos-pacce-2026-10-04.xlsx');
  });

  it('o código junta o produto e a chave do item', () => {
    expect(codigoDoItem({ produtoId: 'coleira-teste', chave: 'n-02' })).toBe('coleira-teste/n-02');
  });
});

describe('importarPlanilha', () => {
  it('ida e volta sem mexer: nenhuma mudança, e os iguais contados por item e categoria', () => {
    expect(importarPlanilha(exportada(), conteudoExemplo(), PRECOS)).toEqual({ tipo: 'pronta', mudancas: [], iguais: 10, avisos: [] });
  });

  it('lê número (inclusive com casa decimal longa), texto em reais e célula vazia (tira o preço)', () => {
    const planilha = exportada();
    linhaDo(planilha, 'coleira-teste/n-02')[5] = 8.4;
    linhaDo(planilha, 'coleira-teste/n-02')[6] = 7.8000000000000007;
    linhaDo(planilha, 'coleira-teste/n-03')[6] = 'R$ 7,90';
    linhaDo(planilha, 'cinto-teste/_')[6] = null;
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas.map(descreverMudanca)).toEqual([
      'Cinto Teste, Atacado: 79,00 → sem preço',
      'Coleira Teste, Nº 02, Lojista: 7,80 → 8,40',
      'Coleira Teste, Nº 02, Atacado: 6,90 → 7,80',
      'Coleira Teste, Nº 03, Atacado: sem preço → 7,90',
    ]);
    expect(r.iguais).toBe(6);
    expect(aplicarMudancas(PRECOS, r.mudancas)).toEqual({
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } },
        'coleira-teste': { 'n-02': { lojista: 840, atacado: 780 }, 'n-03': { lojista: 820, atacado: 790 } },
      },
    });
  });

  it('acha as colunas pelo título, em qualquer ordem, e ignora as outras', () => {
    const planilha: Celula[][] = [
      ['codigo', 'Observação', 'ATACADO (R$)', 'Lojista'],
      ['coleira-teste/n-04', 'novo', '5,00', 6],
    ];
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas.map(descreverMudanca)).toEqual(['Coleira Teste, Nº 04, Lojista: sem preço → 6,00', 'Coleira Teste, Nº 04, Atacado: sem preço → 5,00']);
    expect(r.avisos).toEqual(['4 itens do catálogo não estão na planilha e ficam como estão.']);
  });

  it('linha com código que não existe mais é ignorada com aviso; linha toda vazia é pulada', () => {
    const planilha = exportada();
    planilha.push([null, null, null, null, null, null, null, null], ['', 'Guia', null, null, null, 9, null, 'guia-teste/_']);
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas).toEqual([]);
    expect(r.avisos).toEqual(['Linha 8: o código guia-teste/_ não existe mais no catálogo (produto ou tamanho excluído). A linha foi ignorada.']);
  });

  it('o código vale com outra caixa e com espaços nas pontas (colado de outro sistema), e a repetição também é achada assim', () => {
    const planilha: Celula[][] = [
      ['Código', 'Lojista', 'Atacado'],
      [' Coleira-Teste/N-03 ', 9, 1],
    ];
    const r = pronta(importarPlanilha(planilha, conteudoExemplo(), PRECOS));
    expect(r.mudancas.map(descreverMudanca)).toEqual(['Coleira Teste, Nº 03, Lojista: 8,20 → 9,00', 'Coleira Teste, Nº 03, Atacado: sem preço → 1,00']);
    expect(r.avisos).toEqual(['4 itens do catálogo não estão na planilha e ficam como estão.']);

    const repetida = importarPlanilha([...planilha, ['coleira-teste/n-03', 9, 1]], conteudoExemplo(), PRECOS);
    expect(repetida).toEqual({ tipo: 'erros', erros: ['Linha 3: o código coleira-teste/n-03 já apareceu na linha 2.'] });
  });

  it('VERDADEIRO ou FALSO numa célula de preço é erro, e não o preço R$ 1,00', () => {
    const planilha = exportada();
    linhaDo(planilha, 'coleira-teste/n-02')[5] = 'VERDADEIRO';
    expect(importarPlanilha(planilha, conteudoExemplo(), PRECOS)).toEqual({ tipo: 'erros', erros: ['Linha 4, coluna Lojista: “VERDADEIRO” não é um preço.'] });
  });

  it('faltando colunas: erro dizendo quais, e que planilha usar', () => {
    expect(importarPlanilha([['Produto', 'Preço']], conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: ['Faltam as colunas Lojista, Atacado e Código na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.'],
    });
    expect(importarPlanilha([['Lojista', 'Código']], conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: ['Falta a coluna Atacado na primeira linha. Use a planilha que o painel baixa em “Baixar planilha (Excel)”.'],
    });
  });

  it('valor que não é preço, zero, código repetido e preço sem código: erros com a linha e a coluna, e nada é aplicado', () => {
    const planilha = exportada();
    linhaDo(planilha, 'coleira-teste/n-02')[5] = 'oito';
    linhaDo(planilha, 'coleira-teste/n-03')[6] = 0;
    planilha.push(['', '', null, null, null, 1, 1, 'cinto-teste/_'], ['', 'sem código', null, null, null, 7, null, null]);
    expect(importarPlanilha(planilha, conteudoExemplo(), PRECOS)).toEqual({
      tipo: 'erros',
      erros: [
        'Linha 4, coluna Lojista: “oito” não é um preço.',
        'Linha 5, coluna Atacado: “0” não é um preço.',
        'Linha 7: o código cinto-teste/_ já apareceu na linha 2.',
        'Linha 8: falta o código do item (coluna Código).',
      ],
    });
  });
});
