import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { ITEM_UNICO, type Precos } from './esquema';
import { itensDePreco } from './itens';
import { colarNaColuna, filtrarItens } from './operacoes';

const itens = itensDePreco(conteudoExemplo());
const precos: Precos = { precos: { 'cinto-teste': { [ITEM_UNICO]: { lojista: 8900, atacado: 7900 } }, 'coleira-teste': { 'n-02': { lojista: 780 } } } };
const chaves = (lista: { produtoId: string; chave: string }[]) => lista.map((i) => `${i.produtoId}/${i.chave}`);

describe('filtrarItens', () => {
  it('sem busca e sem filtro, a lista inteira', () => {
    expect(filtrarItens(itens, '', false, precos)).toHaveLength(5);
  });

  it('acha pelo nome do produto, sem acento nem maiúscula', () => {
    expect(chaves(filtrarItens(itens, 'COLEIRA', false, precos))).toEqual(['coleira-teste/n-02', 'coleira-teste/n-03', 'coleira-teste/n-04']);
  });

  it('acha pela REF do item (a do tamanho ou a geral)', () => {
    expect(chaves(filtrarItens(itens, '1594', false, precos))).toEqual(['coleira-teste/n-03']);
    expect(chaves(filtrarItens(itens, ' 1727 ', false, precos))).toEqual(['cinto-teste/_']);
  });

  it('acha uma REF com letras e hífen, sem importar maiúscula nem o que se digita antes ou depois', () => {
    const comLetras = [{ ...itens[0], ref: 'PC-105' }];
    for (const busca of ['PC-105', 'pc-105', 'PC', ' pc-1 ']) expect(filtrarItens(comLetras, busca, false, precos), busca).toHaveLength(1);
  });

  it('"Só sem preço" deixa os itens sem preço em alguma categoria', () => {
    expect(chaves(filtrarItens(itens, '', true, precos))).toEqual(['bainha-teste/_', 'coleira-teste/n-02', 'coleira-teste/n-03', 'coleira-teste/n-04']);
  });
});

describe('colarNaColuna', () => {
  it('preenche o campo e os de baixo, na mesma categoria; null limpa', () => {
    const { precos: novos, colados, sobraram } = colarNaColuna(precos, itens, 2, 'atacado', [690, null, 800]);
    expect([colados, sobraram]).toEqual([3, 0]);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 780, atacado: 690 }, 'n-04': { atacado: 800 } });
  });

  it('o que passa do fim da lista sobra', () => {
    const { colados, sobraram } = colarNaColuna(precos, itens, 3, 'lojista', [1, 2, 3, 4]);
    expect([colados, sobraram]).toEqual([2, 2]);
  });

  it('segue a lista que está na tela (já filtrada), e não a do catálogo', () => {
    const naTela = filtrarItens(itens, 'coleira', false, precos);
    const { precos: novos } = colarNaColuna(precos, naTela, 0, 'lojista', [700, 710, 720]);
    expect(novos.precos['coleira-teste']).toEqual({ 'n-02': { lojista: 700 }, 'n-03': { lojista: 710 }, 'n-04': { lojista: 720 } });
    expect(novos.precos['cinto-teste']).toEqual(precos.precos['cinto-teste']);
  });
});
