import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, PRECOS_VAZIOS, type Precos } from './esquema';
import { itensDePreco } from './itens';
import { atacadoMaiorQueLojista, comPreco, faltaPreco, podarPrecos, precoDe, textoDoAtacadoMaior } from './operacoes';

const precos: Precos = {
  precos: {
    'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 840 } },
    'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } },
  },
};

describe('precoDe e comPreco', () => {
  it('lê o preço de uma categoria; sem preço é undefined', () => {
    expect(precoDe(precos, 'coleira-teste', 'n-02', 'atacado')).toBe(690);
    expect(precoDe(precos, 'coleira-teste', 'n-03', 'atacado')).toBeUndefined();
    expect(precoDe(precos, 'bainha-teste', ITEM_UNICO, 'lojista')).toBeUndefined();
  });

  it('troca um preço sem mexer no original', () => {
    const novo = comPreco(precos, 'coleira-teste', 'n-03', 'atacado', 750);
    expect(novo.precos['coleira-teste']['n-03']).toEqual({ lojista: 840, atacado: 750 });
    expect(precos.precos['coleira-teste']['n-03']).toEqual({ lojista: 840 });
  });

  it('tirar o último preço de um item e de um produto tira o item e o produto do arquivo', () => {
    const semN03 = comPreco(precos, 'coleira-teste', 'n-03', 'lojista', null);
    expect(semN03.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 690 } });
    const semCinto = comPreco(comPreco(precos, 'cinto-teste', ITEM_UNICO, 'lojista', null), 'cinto-teste', ITEM_UNICO, 'atacado', null);
    expect('cinto-teste' in semCinto.precos).toBe(false);
  });

  it('o primeiro preço de um produto cria o produto e o item', () => {
    expect(comPreco(PRECOS_VAZIOS, 'bainha-teste', ITEM_UNICO, 'lojista', 4500)).toEqual({ precos: { 'bainha-teste': { [ITEM_UNICO]: { lojista: 4500 } } } });
  });
});

describe('podarPrecos', () => {
  it('tira o preço de produto excluído e de tamanho que saiu do eixo', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.filter((p) => p.id !== 'cinto-teste');
    c.produtos.find((p) => p.id === 'coleira-teste')!.grade.principal!.valores.splice(1, 1); // sai o Nº 03
    expect(podarPrecos(precos, c)).toEqual({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } });
  });

  it('arruma o arquivo na ordem do catálogo, com Lojista antes de Atacado', () => {
    const baguncado: Precos = { precos: { 'coleira-teste': { 'n-03': { atacado: 700, lojista: 840 }, 'n-02': { lojista: 780 } }, 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } } } };
    const podado = podarPrecos(baguncado, conteudoExemplo());
    expect(JSON.stringify(podado)).toBe(
      JSON.stringify({ precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900 } }, 'coleira-teste': { 'n-02': { lojista: 780 }, 'n-03': { lojista: 840, atacado: 700 } } } }),
    );
  });
});

describe('atacadoMaiorQueLojista', () => {
  const itens = itensDePreco(conteudoExemplo());
  const chaves = (p: Precos) => atacadoMaiorQueLojista(p, itens).map((i) => `${i.produtoId}/${i.chave}`);

  it('lista só os itens com o Atacado maior que o Lojista, na ordem da lista', () => {
    const p: Precos = {
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 9000 } },
        'coleira-teste': { 'n-02': { lojista: 780, atacado: 790 }, 'n-03': { lojista: 840, atacado: 700 } },
      },
    };
    expect(chaves(p)).toEqual(['cinto-teste/_', 'coleira-teste/n-02']);
  });

  it('preços iguais, o certo (Atacado menor) e item sem um dos dois preços não são avisados', () => {
    const p: Precos = {
      precos: {
        'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 8900 } },
        'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { atacado: 900 }, 'n-04': { lojista: 500 } },
      },
    };
    expect(chaves(p)).toEqual([]);
    expect(chaves(PRECOS_VAZIOS)).toEqual([]);
  });

  it('devolve o item da lista, com o nome e o rótulo, para a tela nomear', () => {
    const p: Precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 790 } } } };
    expect(atacadoMaiorQueLojista(p, itens)).toEqual([expect.objectContaining({ produto: 'Coleira Teste', rotulo: 'Nº 02' })]);
  });
});

describe('textoDoAtacadoMaior', () => {
  const itens = itensDePreco(conteudoExemplo());
  const nome = (produtoId: string, chave: string) => itens.find((i) => i.produtoId === produtoId && i.chave === chave)!;

  it('nomeia o produto e, se tem tamanho ou variante, o rótulo; um item fica no singular', () => {
    expect(textoDoAtacadoMaior([nome('coleira-teste', 'n-02')])).toBe('1 item está com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02.');
    expect(textoDoAtacadoMaior([nome('cinto-teste', ITEM_UNICO)])).toBe('1 item está com o preço de Atacado maior que o de Lojista: Cinto Teste.');
  });

  it('um produto inativo (que não aparece no site) é dito "inativo", para ninguém estranhar o aviso', () => {
    expect(textoDoAtacadoMaior([{ ...nome('cinto-teste', ITEM_UNICO), ativo: false }])).toBe('1 item está com o preço de Atacado maior que o de Lojista: Cinto Teste (inativo).');
    expect(textoDoAtacadoMaior([{ ...nome('coleira-teste', 'n-02'), ativo: false }, nome('cinto-teste', ITEM_UNICO)])).toBe(
      '2 itens estão com o preço de Atacado maior que o de Lojista: Coleira Teste, Nº 02 (inativo); Cinto Teste.',
    );
  });

  it('nomeia os 3 primeiros e conta os outros', () => {
    expect(textoDoAtacadoMaior(itens)).toBe(
      '5 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02 e mais 2.',
    );
    expect(textoDoAtacadoMaior(itens.slice(0, 3))).toBe('3 itens estão com o preço de Atacado maior que o de Lojista: Cinto Teste; Bainha Teste; Coleira Teste, Nº 02.');
  });
});

describe('faltaPreco', () => {
  it('falta quando alguma categoria está sem preço', () => {
    expect(faltaPreco(precos, 'coleira-teste', 'n-02')).toBe(false);
    expect(faltaPreco(precos, 'coleira-teste', 'n-03')).toBe(true);
    expect(faltaPreco(precos, 'coleira-teste', 'n-04')).toBe(true);
  });
});
