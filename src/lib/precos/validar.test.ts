import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { esquemaPrecos, ITEM_UNICO } from './esquema';
import { validarPrecos } from './validar';

describe('esquemaPrecos', () => {
  it('aceita centavos inteiros positivos, por categoria', () => {
    expect(esquemaPrecos.safeParse({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } }, 'cinto-teste': { [ITEM_UNICO]: { lojista: 1 } } } }).success).toBe(true);
  });

  it.each([
    ['preço com fração de centavo', { 'coleira-teste': { 'n-02': { lojista: 7.8 } } }],
    ['preço zero', { 'coleira-teste': { 'n-02': { lojista: 0 } } }],
    ['preço negativo', { 'coleira-teste': { 'n-02': { lojista: -780 } } }],
    ['categoria desconhecida', { 'coleira-teste': { 'n-02': { varejo: 780 } } }],
    ['chave de item fora do formato', { 'coleira-teste': { 'Nº 02': { lojista: 780 } } }],
  ])('recusa %s', (_caso, precos) => {
    expect(esquemaPrecos.safeParse({ precos }).success).toBe(false);
  });

  it('recusa campo a mais na raiz', () => {
    expect(esquemaPrecos.safeParse({ precos: {}, categorias: [] }).success).toBe(false);
  });
});

describe('validarPrecos', () => {
  it('preços de itens que existem: nenhum problema (e item sem preço não é problema)', () => {
    expect(validarPrecos({ precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } }, conteudoExemplo())).toEqual([]);
  });

  it('preço de produto que não existe é erro', () => {
    expect(validarPrecos({ precos: { 'guia-teste': { [ITEM_UNICO]: { lojista: 780 } } } }, conteudoExemplo())).toEqual([
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' },
    ]);
  });

  it('preço de tamanho que não existe, ou o item único num produto com eixo, é erro', () => {
    expect(validarPrecos({ precos: { 'coleira-teste': { 'n-09': { lojista: 780 }, [ITEM_UNICO]: { lojista: 780 } } } }, conteudoExemplo())).toEqual([
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um item que não existe em Coleira Teste: n-09' },
      { nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um item que não existe em Coleira Teste: _' },
    ]);
  });
});
