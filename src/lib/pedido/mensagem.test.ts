import { describe, expect, it } from 'vitest';
import type { PrecosDoCliente } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { lojistaVazio, type DadosLojista } from './lojista';
import { dataHora, montarMensagem, montarMensagemDoCliente } from './mensagem';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { resumirPedido, textoLinha } from './resumo';
import { valorizarPedido } from './valores';
import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from './whatsapp';

/** Catálogo de exemplo com as três formas: cinto sem eixos, bainha com um eixo e coleira com dois. */
function produtos() {
  const conteudo = conteudoExemplo();
  conteudo.produtos[1] = {
    ...conteudo.produtos[1],
    grade: {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"', ref: '2312' }] },
      secundario: null,
      indisponiveis: [],
    },
  };
  return gerarCatalogo(conteudo, '2026-10-01T12:00:00.000Z').produtos;
}

const coleira: ItemPedido = {
  produtoId: 'coleira-teste',
  nome: 'Coleira Teste',
  // Fora da ordem dos eixos de propósito: a mensagem segue a ordem da grade.
  quantidades: { 'n-04|azul': 6, 'n-03|azul': 5, 'n-03|preto': 10 },
};
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const bainha: ItemPedido = { produtoId: 'bainha-teste', nome: 'Bainha Teste', quantidades: { '12': 2, '10': 4 } };

const lojista: DadosLojista = {
  loja: ' Pet Shop Exemplo Ltda ',
  cnpj: '11222333000181',
  cidade: 'Chapecó',
  uf: 'SC',
  comprador: 'Maria',
  observacoes: 'entregar junto com o pedido anterior',
};
const agora = new Date(2026, 9, 1, 14, 32);
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens });

describe('resumirPedido', () => {
  it('agrupa por valor principal na ordem dos eixos, com a ref da variação', () => {
    const [resumo] = resumirPedido(comItens(coleira), produtos());
    expect(resumo.total).toBe(21);
    expect(resumo.semEixos).toBe(false);
    expect(resumo.linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 10 · Azul 5', 'Nº 04 (Ref. 1595): Azul 6']);
  });

  it('as cores sortidas entram como mais uma cor da linha: "Preto 10 · Sortidas 20"', () => {
    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
    const [resumo] = resumirPedido(comItens(sortidas), produtos());
    expect(resumo.linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 10 · Sortidas 20']);
  });

  it('um eixo mostra "N un." por valor; sem eixos, "Quantidade"', () => {
    const [bainhaResumo, cintoResumo] = resumirPedido(comItens(bainha, cinto), produtos());
    expect(bainhaResumo.linhas.map(textoLinha)).toEqual(['10": 4 un.', '12" (Ref. 2312): 2 un.']);
    expect(cintoResumo.linhas.map(textoLinha)).toEqual(['Quantidade: 6 un.']);
    expect(cintoResumo.semEixos).toBe(true);
  });

  it('ignora produto que o catálogo não tem e células inválidas', () => {
    const fantasma: ItemPedido = { produtoId: 'nao-existe', nome: 'Fantasma', quantidades: { _: 1 } };
    const comInvalida: ItemPedido = { ...coleira, quantidades: { 'n-02|azul': 3, 'n-03|preto': 1 } };
    const resumos = resumirPedido(comItens(fantasma, comInvalida), produtos());
    expect(resumos).toHaveLength(1);
    expect(resumos[0].linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 1']);
  });
});

describe('montarMensagem', () => {
  it('segue o formato do spec: cabeçalho, produtos numerados, subtotais, total e observações', () => {
    const itens = resumirPedido(comItens(coleira, cinto, bainha), produtos());
    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista, itens, agora })).toBe(
      [
        '*PEDIDO · Pacce Coleiras*',
        'Gerado em 01/10/2026 14:32 pelo catálogo online',
        'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
        'Cidade: Chapecó/SC · Contato: Maria',
        '',
        '*1) Coleira Teste*',
        'Nº 03 (Ref. 1594): Preto 10 · Azul 5',
        'Nº 04 (Ref. 1595): Azul 6',
        'Subtotal: 21 un.',
        '',
        '*2) Cinto Teste* (Ref. 1727)',
        'Quantidade: 6 un.',
        '',
        '*3) Bainha Teste* (Ref. 23)',
        '10": 4 un.',
        '12" (Ref. 2312): 2 un.',
        'Subtotal: 6 un.',
        '',
        '*Total: 33 un. em 3 produtos*',
        'Obs.: entregar junto com o pedido anterior',
      ].join('\n'),
    );
  });

  it('sem CNPJ e sem observações, essas partes não aparecem; 1 produto no singular', () => {
    const itens = resumirPedido(comItens(cinto), produtos());
    const semOpcionais = { ...lojista, cnpj: '  ', observacoes: '   ' };
    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: semOpcionais, itens, agora })).toBe(
      [
        '*PEDIDO · Pacce Coleiras*',
        'Gerado em 01/10/2026 14:32 pelo catálogo online',
        'Loja: Pet Shop Exemplo Ltda',
        'Cidade: Chapecó/SC · Contato: Maria',
        '',
        '*1) Cinto Teste* (Ref. 1727)',
        'Quantidade: 6 un.',
        '',
        '*Total: 6 un. em 1 produto*',
      ].join('\n'),
    );
  });

  it('formata o CNPJ alfanumérico', () => {
    const itens = resumirPedido(comItens(cinto), produtos());
    const texto = montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: { ...lojista, cnpj: '12abc34501de35' }, itens, agora });
    expect(texto).toContain('Loja: Pet Shop Exemplo Ltda · CNPJ 12.ABC.345/01DE-35');
  });

  it('não quebra com lojista vazio', () => {
    expect(montarMensagem({ nomeLoja: 'Pacce Coleiras', lojista: lojistaVazio(), itens: [], agora })).toContain(
      '*Total: 0 un. em 0 produtos*',
    );
  });
});

describe('dataHora', () => {
  it('usa dois dígitos no dia, no mês, na hora e nos minutos', () => {
    expect(dataHora(new Date(2027, 0, 5, 8, 7))).toBe('05/01/2027 08:07');
  });
});

describe('WhatsApp', () => {
  it('monta o link do wa.me com e sem texto, codificando a mensagem', () => {
    expect(linkWhatsApp('554935552636')).toBe('https://wa.me/554935552636');
    expect(linkWhatsApp('554935552636', '*PEDIDO · Real*\nNº 05: 4 un.')).toBe(
      'https://wa.me/554935552636?text=*PEDIDO%20%C2%B7%20Real*%0AN%C2%BA%2005%3A%204%20un.',
    );
  });

  it('o limite inicial é 3.000 caracteres, contando o texto sem codificar', () => {
    expect(LIMITE_MENSAGEM_WHATSAPP).toBe(3000);
    expect(cabeNoLink('a'.repeat(3000))).toBe(true);
    expect(cabeNoLink('a'.repeat(3001))).toBe(false);
  });
});

describe('montarMensagemDoCliente', () => {
  const conta = { razaoSocial: 'Pet Shop Exemplo Ltda', nomeFantasia: 'Pet Exemplo', cnpj: '11222333000181', cidade: 'Chapecó', uf: 'SC', contato: 'Maria Souza' };
  // O Nº 04 da coleira fica sem preço.
  const precos: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 }, 'bainha-teste': { '10': 1500, '12': 1800 } };
  const mensagem = (itens: ItemPedido[], tabela = precos, extras: Partial<Parameters<typeof montarMensagemDoCliente>[0]> = {}) => {
    const valorizado = valorizarPedido(resumirPedido(comItens(...itens), produtos()), tabela);
    return montarMensagemDoCliente({ nomeLoja: 'Pacce Coleiras', conta, observacoes: 'entregar junto com o pedido anterior', itens: valorizado.itens, total: valorizado.total, agora, ...extras });
  };

  it('traz os dados da conta, o valor de cada linha, o subtotal de cada produto e o total em reais', () => {
    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
    expect(mensagem([sortidas, cinto, bainha])).toBe(
      [
        '*PEDIDO · Pacce Coleiras*',
        'Gerado em 01/10/2026 14:32 pelo catálogo online',
        'Loja: Pet Shop Exemplo Ltda (Pet Exemplo) · CNPJ 11.222.333/0001-81',
        'Cidade: Chapecó/SC · Contato: Maria Souza',
        '',
        '*1) Coleira Teste*',
        'Nº 03 (Ref. 1594): Preto 10 · Sortidas 20',
        '  30 un. × R$ 8,20 = R$ 246,00',
        'Subtotal: 30 un. · R$ 246,00',
        '',
        '*2) Cinto Teste* (Ref. 1727)',
        'Quantidade: 6 un. × R$ 89,00 = R$ 534,00',
        '',
        '*3) Bainha Teste* (Ref. 23)',
        '10": 4 un. × R$ 15,00 = R$ 60,00',
        '12" (Ref. 2312): 2 un. × R$ 18,00 = R$ 36,00',
        'Subtotal: 6 un. · R$ 96,00',
        '',
        '*Total: 42 un. em 3 produtos · R$ 876,00*',
        'Obs.: entregar junto com o pedido anterior',
      ].join('\n'),
    );
  });

  it('item sem preço diz "preço sob consulta", e o total "+ itens sob consulta"', () => {
    const texto = mensagem([coleira, cinto]);
    expect(texto).toContain(
      ['Nº 03 (Ref. 1594): Preto 10 · Azul 5', '  15 un. × R$ 8,20 = R$ 123,00', 'Nº 04 (Ref. 1595): Azul 6', '  6 un. · preço sob consulta', 'Subtotal: 21 un. · R$ 123,00 + itens sob consulta'].join('\n'),
    );
    expect(texto).toContain('*Total: 27 un. em 2 produtos · R$ 657,00 + itens sob consulta*');
    expect(mensagem([coleira], {})).toContain('*Total: 21 un. em 1 produto · sob consulta*');
    expect(mensagem([bainha], { 'bainha-teste': { '10': 1500 } })).toContain('12" (Ref. 2312): 2 un. · preço sob consulta');
  });

  it('sem nome fantasia, CNPJ e observações, essas partes não aparecem; nunca diz a categoria', () => {
    const texto = mensagem([cinto], precos, { conta: { ...conta, nomeFantasia: ' ', cnpj: '' }, observacoes: '  ' });
    expect(texto).toContain('Loja: Pet Shop Exemplo Ltda\n');
    expect(texto).not.toMatch(/CNPJ|Obs\.|lojista|atacado|categoria/i);
  });
});
