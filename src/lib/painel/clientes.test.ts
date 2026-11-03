import { describe, expect, it } from 'vitest';
import type { ClienteDoPainel } from '../api/tipos';
import { normalizarDadosDoCliente } from '../clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes, textoDoEmail, textoDoUltimoPedido, textoDosPedidos } from './clientes';

let proximo = 1;
function cliente(mudanca: Partial<ClienteDoPainel> = {}, dados = CLIENTE_VALIDO): ClienteDoPainel {
  return { id: proximo++, situacao: 'ativo', categoria: 'lojista', dados: normalizarDadosDoCliente(dados), emailConfirmado: true, criadoEm: '2026-10-24T15:00:00.000Z', alteradoEm: '2026-10-24T15:00:00.000Z', ...mudanca };
}

describe('tela Clientes: lista, busca e avisos', () => {
  const boaVista = cliente();
  const petShop = cliente({ situacao: 'bloqueado' }, outroCliente());
  const acougue = cliente({}, outroCliente({ razaoSocial: 'Açougue Central', email: 'acougue@central.com.br', cnpj: '12.ABC.345/01DE-35' }));
  const pedido2 = cliente({ id: 20, situacao: 'pendente', categoria: null }, outroCliente({ email: 'b@b.com' }));
  const pedido1 = cliente({ id: 10, situacao: 'pendente', categoria: null }, outroCliente({ email: 'a@a.com' }));
  const todos = [boaVista, petShop, acougue, pedido2, pedido1];

  it('os pendentes vêm à parte, do mais antigo para o mais novo', () => {
    expect(pedidosPendentes(todos).map((c) => c.id)).toEqual([10, 20]);
  });

  it('a lista tem ativos e bloqueados, em ordem alfabética', () => {
    expect(clientesDaLista(todos, '').map((c) => c.dados.razaoSocial)).toEqual(['Açougue Central', 'Agropecuária Boa Vista Ltda', 'Pet Shop Exemplo Ltda']);
  });

  it('a busca acha por nome sem acento, nome fantasia, e-mail e CNPJ com ou sem pontuação', () => {
    const achados = (busca: string) => clientesDaLista(todos, busca).map((c) => c.dados.razaoSocial);
    expect(achados('acougue')).toEqual(['Açougue Central']);
    expect(achados('BOA VISTA agro')).toEqual(['Agropecuária Boa Vista Ltda']);
    expect(achados('petexemplo')).toEqual(['Pet Shop Exemplo Ltda']);
    expect(achados('11.222.333')).toEqual(['Agropecuária Boa Vista Ltda']);
    expect(achados('12abc')).toEqual(['Açougue Central']);
    expect(achados('ninguém')).toEqual([]);
  });

  it('avisa o CNPJ repetido com o nome dos outros clientes, pendentes inclusive', () => {
    expect(cnpjRepetidoEm(petShop, todos)).toEqual(['Pet Shop Exemplo Ltda', 'Pet Shop Exemplo Ltda']);
    expect(cnpjRepetidoEm(boaVista, todos)).toEqual([]);
  });

  it('o último pedido e a quantidade de pedidos, em palavras, com a data no horário da loja', () => {
    const tres = { quantidade: 3, ultimo: { numero: 42, enviadoEm: '2026-11-04T02:30:00.000Z' } };
    // 02:30 UTC de 04/11 ainda é 03/11 em Capinzal.
    expect(textoDoUltimoPedido(tres)).toBe('Último pedido: nº 42 · 03/11/2026');
    expect(textoDoUltimoPedido(undefined)).toBe('Sem pedidos');
    expect(textoDosPedidos(tres)).toBe('3 pedidos; o último, o nº 42, em 03/11/2026');
    expect(textoDosPedidos({ quantidade: 1, ultimo: tres.ultimo })).toBe('1 pedido; o último, o nº 42, em 03/11/2026');
    expect(textoDosPedidos(undefined)).toBe('Nenhum pedido enviado pelo site ainda.');
  });

  it('os avisos das ações dizem o que aconteceu com o e-mail', () => {
    expect(textoDoEmail('falhou', 'x@y.com', 'de aprovação')).toBe('O e-mail não foi enviado; avise o cliente pelo WhatsApp.');
    expect(AVISOS.aprovado(pedido1, 'atacado', 'enviado')).toBe('Pet Shop Exemplo Ltda aprovado como Atacado. O e-mail de aprovação foi enviado para a@a.com.');
    // A recusa apaga o pedido, e com ele o contato e o e-mail: se o e-mail falhar, o aviso diz quem avisar.
    expect(AVISOS.recusado(pedido1, 'falhou')).toBe('Pedido de Pet Shop Exemplo Ltda recusado e apagado. O e-mail não foi enviado; avise João Lima (a@a.com) pelo WhatsApp.');
    expect(AVISOS.recusado(pedido1, 'enviado')).toBe('Pedido de Pet Shop Exemplo Ltda recusado e apagado. O e-mail de recusa foi enviado para a@a.com.');
    expect(AVISOS.cadastrado(boaVista, 'enviado')).toBe('Agropecuária Boa Vista Ltda cadastrado como Lojista. O e-mail de boas-vindas foi enviado para compras@boavista.com.br.');
    expect(AVISOS.bloqueado(boaVista)).toBe('Agropecuária Boa Vista Ltda bloqueado: não entra mais no site até ser desbloqueado.');
  });
});
