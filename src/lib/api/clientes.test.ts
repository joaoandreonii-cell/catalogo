import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { gravarPedido } from './pedidos-no-banco';
import { tratarApi } from './roteador';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { Ambiente } from './ambiente';
import type { ClienteDoPainel } from './tipos';

async function ambiente(extras: Partial<Ambiente> = {}) {
  const amb = await criarAmbienteComGithub(undefined, extras);
  const cookie = await amb.cookieAberto();
  const chamar = async (caminho: string, corpo?: unknown, opcoes: Parameters<typeof pedido>[1] = {}) => {
    const r = await tratarApi(pedido(`/api/clientes/${caminho}`, { metodo: corpo === undefined ? 'GET' : 'POST', corpo, cookie, ...opcoes }), amb.deps);
    return { status: r.status, cache: r.headers.get('cache-control'), corpo: r.status === 204 ? null : await r.json() };
  };
  /** Um pedido de cadastro que chegou pelo site (a fase 8b2 faz a tela; aqui ele vai direto para o banco). */
  const pendente = async (dados = outroCliente()) => {
    await prepararBanco(amb.banco);
    return inserirCliente(amb.banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: amb.deps.agora() });
  };
  return { ...amb, chamar, pendente };
}

describe('API da tela Clientes', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem sessão do painel, toda rota dá 401 e não toca o banco', async () => {
    const { deps, banco } = await ambiente();
    for (const [caminho, corpo] of [['lista', undefined], ['salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' }], ['excluir', { id: 1 }]] as const) {
      const r = await tratarApi(pedido(`/api/clientes/${caminho}`, { metodo: corpo ? 'POST' : 'GET', corpo }), deps);
      expect([caminho, r.status]).toEqual([caminho, 401]);
    }
    expect(banco.consultas()).toBe(0);
  });

  it('sem o banco ligado (prévia, ou antes de criar o D1), diz o que falta configurar', async () => {
    const { chamar } = await ambiente({ DB: undefined });
    expect(await chamar('lista')).toMatchObject({ status: 500, corpo: { erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' } });
  });

  it('a lista começa vazia, sem cache, e diz se os e-mails estão ligados', async () => {
    expect(await (await ambiente()).chamar('lista')).toEqual({ status: 200, cache: 'no-store', corpo: { clientes: [], emailLigado: true, pedidos: {} } });
    expect((await (await ambiente({ RESEND_API_KEY: undefined })).chamar('lista')).corpo.emailLigado).toBe(false);
  });

  it('a lista traz quantos pedidos cada cliente tem e o último, só de quem já pediu (spec da fase 8, §8)', async () => {
    const { chamar, banco, deps } = await ambiente();
    const boaVista = (await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' })).corpo.cliente as ClienteDoPainel;
    await chamar('salvar', { dados: outroCliente({ email: 'sem@pedido.com.br' }), categoria: 'atacado' });
    const copia = { versao: 1 as const, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
    await gravarPedido(banco, { clienteId: boaVista.id, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: deps.agora(), copia });
    await gravarPedido(banco, { clienteId: boaVista.id, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: deps.agora() + 1000, copia });
    const { pedidos } = (await chamar('lista')).corpo;
    expect(pedidos).toEqual({ [String(boaVista.id)]: { quantidade: 2, ultimo: { numero: 2, enviadoEm: new Date(deps.agora() + 1000).toISOString() } } });
  });

  it('cadastrar pelo painel cria o cliente ativo e manda as boas-vindas para o e-mail dele', async () => {
    const { chamar, resend } = await ambiente();
    const r = await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'atacado' });
    expect(r.status).toBe(200);
    expect(r.corpo.email).toBe('enviado');
    expect(r.corpo.cliente).toMatchObject({ id: 1, situacao: 'ativo', categoria: 'atacado', emailConfirmado: false, dados: { email: 'compras@boavista.com.br', cnpj: '11222333000181' } });
    expect(resend.enviados().map((e) => [e.to, e.subject])).toEqual([[['compras@boavista.com.br'], 'Sua conta no catálogo da Loja de Teste']]);
    expect(resend.enviados()[0].text).toContain('https://catalogo.test/entrar');
    expect((await chamar('lista')).corpo.clientes).toEqual([r.corpo.cliente]);
  });

  it('se o e-mail não sai, o cadastro continua valendo e a resposta diz "falhou"', async () => {
    const { chamar, resend } = await ambiente();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    resend.recusarAsProximas(1);
    const r = await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect([r.status, r.corpo.email, r.corpo.cliente.situacao]).toEqual([200, 'falhou', 'ativo']);
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
  });

  it('recusa dados inválidos, categoria desconhecida e e-mail repetido, sem gravar', async () => {
    const { chamar, resend } = await ambiente();
    expect(await chamar('salvar', { dados: { ...CLIENTE_VALIDO, cnpj: '123' }, categoria: 'lojista' })).toMatchObject({
      status: 400,
      corpo: { erro: 'pedido-invalido', mensagem: 'CNPJ: CNPJ inválido. Confira os números e as letras.' },
    });
    expect(await chamar('salvar', { dados: { razaoSocial: 'x' }, categoria: 'lojista' })).toMatchObject({ status: 400, corpo: { mensagem: 'Os dados do cliente vieram incompletos.' } });
    expect(await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'varejo' })).toMatchObject({ status: 400, corpo: { mensagem: 'Escolha a categoria: Lojista ou Atacado.' } });
    expect(await chamar('salvar', { dados: CLIENTE_VALIDO })).toMatchObject({ status: 400 });
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect(await chamar('salvar', { dados: outroCliente({ email: 'compras@boavista.com.br' }), categoria: 'lojista' })).toMatchObject({
      status: 409,
      corpo: { erro: 'email-repetido', mensagem: 'Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.' },
    });
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
    expect(resend.enviados()).toHaveLength(1);
  });

  it('alterar troca os dados e a categoria, sem mandar e-mail; o pedido pendente continua sem categoria', async () => {
    const { chamar, pendente, resend } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    const criado = (await chamar('lista')).corpo.clientes[0];
    const r = await chamar('salvar', { id: 1, alteradoEm: criado.alteradoEm, dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, categoria: 'atacado' });
    expect([r.status, r.corpo.cliente.categoria, r.corpo.cliente.dados.contato, r.corpo.email]).toEqual([200, 'atacado', 'Ana Lima', undefined]);
    const { id, alteradoEm } = await pendente();
    const corrigido = await chamar('salvar', { id, alteradoEm, dados: outroCliente({ numero: '12' }), categoria: null });
    expect([corrigido.status, corrigido.corpo.cliente.situacao, corrigido.corpo.cliente.categoria]).toEqual([200, 'pendente', null]);
    expect(await chamar('salvar', { id: 99, alteradoEm: new Date(0).toISOString(), dados: CLIENTE_VALIDO, categoria: 'lojista' })).toMatchObject({ status: 404, corpo: { erro: 'cliente-inexistente' } });
    expect(resend.enviados()).toHaveLength(1);
  });

  it('aprovar: o pendente vira ativo na categoria escolhida e recebe o e-mail de aprovação; de novo, 409', async () => {
    const { chamar, pendente, resend } = await ambiente();
    const { id } = await pendente();
    const r = await chamar('aprovar', { id, categoria: 'lojista' });
    expect([r.status, r.corpo.cliente.situacao, r.corpo.cliente.categoria, r.corpo.email]).toEqual([200, 'ativo', 'lojista', 'enviado']);
    expect(resend.enviados().map((e) => [e.to[0], e.subject])).toEqual([['joao@petexemplo.com.br', 'Cadastro aprovado na Loja de Teste']]);
    expect(await chamar('aprovar', { id, categoria: 'atacado' })).toMatchObject({ status: 409, corpo: { erro: 'situacao-mudou' } });
    expect(await chamar('aprovar', { id: 99, categoria: 'atacado' })).toMatchObject({ status: 404 });
    expect(await chamar('aprovar', { id: '1', categoria: 'atacado' })).toMatchObject({ status: 400, corpo: { mensagem: 'Informe o cliente.' } });
  });

  it('recusar: apaga o pedido pendente e manda o e-mail de recusa; um cliente ativo não é recusado', async () => {
    const { chamar, pendente, resend } = await ambiente();
    const { id } = await pendente();
    expect(await chamar('recusar', { id })).toMatchObject({ status: 200, corpo: { cliente: null, email: 'enviado' } });
    expect(resend.enviados().map((e) => e.subject)).toEqual(['Seu pedido de cadastro na Loja de Teste']);
    expect((await chamar('lista')).corpo.clientes).toEqual([]);
    const ativo = (await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' })).corpo.cliente as ClienteDoPainel;
    expect(await chamar('recusar', { id: ativo.id })).toMatchObject({ status: 409 });
    expect(await chamar('recusar', { id })).toMatchObject({ status: 404 });
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
  });

  it('bloquear e desbloquear: só a partir da situação certa', async () => {
    const { chamar, pendente } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect((await chamar('bloquear', { id: 1, bloqueado: true })).corpo.cliente.situacao).toBe('bloqueado');
    expect(await chamar('bloquear', { id: 1, bloqueado: true })).toMatchObject({ status: 409 });
    expect((await chamar('bloquear', { id: 1, bloqueado: false })).corpo.cliente).toMatchObject({ situacao: 'ativo', categoria: 'lojista' });
    const { id } = await pendente();
    expect(await chamar('bloquear', { id, bloqueado: true })).toMatchObject({ status: 409 });
    expect(await chamar('bloquear', { id: 1 })).toMatchObject({ status: 400, corpo: { mensagem: 'Diga se é para bloquear ou desbloquear.' } });
  });

  it('excluir apaga na hora (204); de novo, 404', async () => {
    const { chamar } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect(await chamar('excluir', { id: 1 })).toEqual({ status: 204, cache: 'no-store', corpo: null });
    expect(await chamar('excluir', { id: 1 })).toMatchObject({ status: 404 });
    expect((await chamar('lista')).corpo.clientes).toEqual([]);
  });

  it('os POST exigem a origem do site, JSON e um corpo pequeno', async () => {
    const { chamar } = await ambiente();
    expect((await chamar('excluir', { id: 1 }, { origem: 'https://outro.site' })).status).toBe(403);
    expect((await chamar('excluir', { id: 1 }, { tipo: 'text/plain' })).status).toBe(415);
    expect((await chamar('salvar', { dados: { ...CLIENTE_VALIDO, razaoSocial: 'x'.repeat(9000) }, categoria: 'lojista' })).status).toBe(413);
    expect(await chamar('excluir', [1])).toMatchObject({ status: 400, corpo: { mensagem: 'Pedido inválido.' } });
  });

  it('duas abas editando o mesmo cliente: a segunda a salvar recebe 409, e a mudança da primeira não se perde', async () => {
    const { chamar, banco } = await ambiente();
    const criado = (await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' })).corpo.cliente;
    // A aba B muda a categoria; a aba A ainda tem a versão antiga e tenta salvar só o contato.
    const b = await chamar('salvar', { id: criado.id, alteradoEm: criado.alteradoEm, dados: CLIENTE_VALIDO, categoria: 'atacado' });
    expect([b.status, b.corpo.cliente.categoria, b.corpo.cliente.alteradoEm === criado.alteradoEm]).toEqual([200, 'atacado', false]);
    const a = await chamar('salvar', { id: criado.id, alteradoEm: criado.alteradoEm, dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, categoria: 'lojista' });
    expect(a).toMatchObject({ status: 409, corpo: { erro: 'situacao-mudou', mensagem: 'Este cliente mudou em outra tela. Atualize a lista.' } });
    expect(banco.ler<{ contato: string; categoria: string }>('SELECT contato, categoria FROM clientes WHERE id = ?', criado.id)).toEqual([{ contato: 'Maria Souza', categoria: 'atacado' }]);
    // Com a versão nova, salva.
    expect((await chamar('salvar', { id: criado.id, alteradoEm: b.corpo.cliente.alteradoEm, dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, categoria: 'atacado' })).status).toBe(200);
    // Sem dizer a versão que viu, não altera.
    expect(await chamar('salvar', { id: criado.id, dados: CLIENTE_VALIDO, categoria: 'atacado' })).toMatchObject({ status: 400, corpo: { mensagem: 'Informe a versão do cliente que a ficha abriu. Atualize a lista.' } });
  });

  it('a ficha de um pedido que virou cliente em outra aba manda categoria nula: 409 com a frase da outra tela, e nada muda', async () => {
    const { chamar, pendente, banco } = await ambiente();
    const { id, alteradoEm } = await pendente();
    await chamar('aprovar', { id, categoria: 'atacado' });
    const r = await chamar('salvar', { id, alteradoEm, dados: outroCliente({ contato: 'Ana Lima' }), categoria: null });
    expect(r).toMatchObject({ status: 409, corpo: { erro: 'situacao-mudou', mensagem: 'Este cliente mudou em outra tela. Atualize a lista.' } });
    expect(banco.ler<{ contato: string; categoria: string }>('SELECT contato, categoria FROM clientes WHERE id = ?', id)).toEqual([{ contato: 'João Lima', categoria: 'atacado' }]);
  });
});
