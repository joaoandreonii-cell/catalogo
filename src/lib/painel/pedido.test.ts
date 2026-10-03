import { describe, expect, it } from 'vitest';
import { validarPedido } from '../api/publicar';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { serializarJson } from '../conteudo/serializar';
import { descricaoDoItem, mensagemAutomatica, montarPedido } from './pedido';
import { caminhoDaFoto, caminhoDoProduto, definirGlobal, definirProduto, excluirProduto, guardarFoto, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

const base = baseDeConteudo();
const vazio = rascunhoVazio(base, new Date('2026-10-03T12:00:00Z'));
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = base.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
const nova = { arquivo: 'guia-reforcada-1a2b3c4d.jpg', alt: 'Guia', pontos: [] };
const SHA_FOTO = 'e'.repeat(40);

describe('mensagemAutomatica (spec §9.5)', () => {
  it('altera um produto', () => {
    expect(mensagemAutomatica(base, definirProduto(vazio, base, { ...coleira, nome: 'Coleira Dupla' }))).toBe('Painel: altera Coleira Dupla');
  });

  it('o exemplo do spec: altera um, cria outro e conta o resto', () => {
    let r = definirProduto(vazio, base, { ...coleira, nome: 'Coleira Dupla de Polipropileno' });
    r = definirProduto(guardarFoto(r, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    expect(mensagemAutomatica(base, r)).toBe('Painel: altera Coleira Dupla de Polipropileno; cria Guia Reforçada (+1 alteração)');
  });

  it('exclui, e conta as fotos órfãs no "+N"', () => {
    const r = excluirProduto(vazio, base, 'bainha-teste');
    expect(mensagemAutomatica(base, r)).toBe('Painel: exclui Bainha Teste (+1 alteração)');
  });

  it('cita só 3 nomes e conta os outros', () => {
    const conteudo = conteudoExemplo();
    conteudo.produtos.push(produtoExemplo({ id: 'p4', nome: 'Quarto', ref: '4', fotos: [{ arquivo: 'p4-aaaaaaaa.jpg', alt: 'p4', pontos: [] }] }));
    const b = baseDeConteudo(conteudo);
    let r = rascunhoVazio(b);
    for (const p of b.conteudo.produtos) r = definirProduto(r, b, { ...p, resumo: 'Mudou.' });
    expect(mensagemAutomatica(b, r)).toBe('Painel: altera Bainha Teste, Cinto Teste, Coleira Teste (+1 alteração)');
  });

  it('arquivos globais aparecem pelo nome', () => {
    const r = definirGlobal(vazio, base, 'cores', []);
    expect(mensagemAutomatica(base, r)).toBe('Painel: altera Cores');
  });

  it('o servidor aceita a mensagem (começa com "Painel:" e cabe nos 300 caracteres)', () => {
    const r = definirProduto(vazio, base, { ...coleira, nome: 'x'.repeat(100) });
    expect(mensagemAutomatica(base, r).length).toBeLessThanOrEqual(300);
    expect(mensagemAutomatica(base, r).startsWith('Painel: ')).toBe(true);
  });
});

describe('montarPedido', () => {
  it('um produto alterado leva o texto serializado e o SHA que o painel viu', () => {
    const alterado = { ...coleira, nome: 'Coleira Dupla' };
    const pedido = montarPedido(base, definirProduto(vazio, base, alterado), {});
    expect(pedido.arquivos).toEqual([
      { caminho: caminhoDoProduto('coleira-teste'), acao: 'gravar', texto: serializarJson(alterado), shaOriginal: base.arquivos[caminhoDoProduto('coleira-teste')] },
    ]);
    expect(pedido.mensagem).toBe('Painel: altera Coleira Dupla');
  });

  it('produto novo: shaOriginal null; foto nova: o blobSha do envio; foto órfã e produto excluído: apagar com o SHA publicado', () => {
    let r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    r = excluirProduto(r, base, 'bainha-teste');
    const pedido = montarPedido(base, r, { [nova.arquivo]: SHA_FOTO });
    expect(pedido.arquivos.map((a) => [a.caminho, a.acao, a.shaOriginal ? 'sha' : null, a.blobSha ? 'blob' : a.texto ? 'texto' : '-'])).toEqual([
      [caminhoDoProduto('guia-reforcada'), 'gravar', null, 'texto'],
      [caminhoDoProduto('bainha-teste'), 'apagar', 'sha', '-'],
      [caminhoDaFoto(nova.arquivo), 'gravar', null, 'blob'],
      [caminhoDaFoto('bainha-teste-22222222.jpg'), 'apagar', 'sha', '-'],
    ]);
    expect(pedido.arquivos.find((a) => a.blobSha)?.blobSha).toBe(SHA_FOTO);
    expect(pedido.arquivos.find((a) => a.caminho === caminhoDaFoto('bainha-teste-22222222.jpg'))?.shaOriginal).toBe(base.arquivos[caminhoDaFoto('bainha-teste-22222222.jpg')]);
  });

  it('arquivo global: o texto do que está no rascunho', () => {
    const cores = [...base.conteudo.cores, { id: 'verde', nome: 'Verde', hex: '#15803D' }];
    const pedido = montarPedido(base, definirGlobal(vazio, base, 'cores', cores), {});
    expect(pedido.arquivos).toEqual([{ caminho: 'content/cores.json', acao: 'gravar', texto: serializarJson(cores), shaOriginal: base.arquivos['content/cores.json'] }]);
  });

  it('falta o envio de uma foto: erro claro, nunca um pedido sem ela', () => {
    const r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, { ...cinto, fotos: [...cinto.fotos, nova] });
    expect(() => montarPedido(base, r, {})).toThrowError('A foto guia-reforcada-1a2b3c4d.jpg ainda não foi enviada.');
  });

  it('o servidor da 5a aceita o pedido que o painel monta', () => {
    let r = definirProduto(guardarFoto(vazio, nova.arquivo, new Blob(['x'])), base, produtoExemplo({ id: 'guia-reforcada', nome: 'Guia Reforçada', fotos: [nova] }));
    r = excluirProduto(definirGlobal(r, base, 'cores', []), base, 'bainha-teste');
    const pedido = montarPedido(base, r, { [nova.arquivo]: SHA_FOTO });
    expect(() => validarPedido(pedido)).not.toThrow();
  });
});

describe('descricaoDoItem', () => {
  it('uma frase para cada tipo de item', () => {
    const base = { caminho: 'x', novo: false };
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'gravar', rotulo: 'Coleira' })).toBe('Altera o produto Coleira');
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'gravar', rotulo: 'Guia', novo: true })).toBe('Cria o produto Guia');
    expect(descricaoDoItem({ ...base, tipo: 'produto', acao: 'apagar', rotulo: 'Bainha' })).toBe('Exclui o produto Bainha');
    expect(descricaoDoItem({ ...base, tipo: 'global', acao: 'gravar', rotulo: 'Cores' })).toBe('Altera Cores');
    expect(descricaoDoItem({ ...base, tipo: 'foto', acao: 'gravar', rotulo: 'a-1.jpg', novo: true })).toBe('Envia a foto a-1.jpg');
    expect(descricaoDoItem({ ...base, tipo: 'foto', acao: 'apagar', rotulo: 'a-1.jpg' })).toBe('Apaga a foto a-1.jpg');
  });
});
