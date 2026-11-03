import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { ErroDaApi } from './api';
import { criarApiDeClientes } from './api-clientes';
import { criarServidorDeTeste } from './teste-painel';

describe('API da tela Clientes no painel', () => {
  it('lista, cadastra, aprova, bloqueia e exclui pela API de verdade', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    expect(await s.clientes.lista()).toEqual({ clientes: [], emailLigado: true, pedidos: {} });
    const { cliente, email } = await s.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect([cliente?.situacao, email]).toEqual(['ativo', 'enviado']);
    const pedido = await s.pedidoDeCadastro(outroCliente());
    expect((await s.clientes.aprovar(pedido.id, 'atacado')).cliente?.categoria).toBe('atacado');
    expect((await s.clientes.bloquear(cliente!.id, true)).cliente?.situacao).toBe('bloqueado');
    await s.clientes.excluir(cliente!.id);
    expect((await s.clientes.lista()).clientes.map((c) => c.id)).toEqual([pedido.id]);
  });

  it('a recusa do servidor vira ErroDaApi com a mensagem; sem sessão, a sessão expirou', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const erro = await s.clientes.recusar(99).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect([(erro as ErroDaApi).status, (erro as ErroDaApi).message]).toEqual([404, 'Este cliente não existe mais. Atualize a lista.']);
    const semSessao = await criarServidorDeTeste();
    expect(((await semSessao.clientes.lista().catch((e: unknown) => e)) as ErroDaApi).sessaoExpirada).toBe(true);
  });

  it('sem rede, o erro é de rede', async () => {
    const api = criarApiDeClientes(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(((await api.lista().catch((e: unknown) => e)) as ErroDaApi).codigo).toBe('rede');
  });
});
