import { describe, expect, it } from 'vitest';
import { mudarSituacao } from '../api/clientes-no-banco';
import { criarArmazemDeEnvios } from '../pedido/envios';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
import { criarApiDoSite, ErroDaApi } from './api-do-site';
import { criarSiteDeTeste } from './teste-site';

const EMAIL = 'compras@boavista.com.br';

describe('a API do cliente no site', () => {
  it('entrar grava o sinal com o nome; a conta vem sem categoria; sair apaga o sinal e o cookie', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    expect(await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!)).toEqual({ nome: 'Boa Vista Agro' });
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
    expect((await site.api.conta()).nome).toBe('Boa Vista Agro');
    await site.api.sair();
    expect([site.sinal.obter(), site.cookieDoNavegador()]).toEqual([null, '']);
  });

  it('um 401 (a loja bloqueou, ou a sessão acabou) apaga o sinal, e o erro chega à tela', async () => {
    const site = await criarSiteDeTeste();
    const cliente = await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!);
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    const erro = await site.api.conta().catch((e: unknown) => e);
    expect([(erro as ErroDaApi).status, site.sinal.obter()]).toEqual([401, null]);
  });

  it('grava o pedido (com keepalive, para terminar mesmo se a pessoa trocar de aplicativo), lista "Seus pedidos" e abre a cópia de um', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite(EMAIL);
    const inits: (RequestInit | undefined)[] = [];
    const api = criarApiDoSite((entrada, init) => {
      inits.push(init);
      return site.buscar(entrada, init);
    }, site.sinal);
    const pedido = { identificador: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', enviadoEm: site.deps.agora(), itens: [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], observacoes: 'obs' };
    expect(await api.gravarPedido(pedido, { keepalive: true })).toEqual({ numero: 1 });
    expect(await api.gravarPedido(pedido)).toEqual({ numero: 1 });
    expect(inits.map((init) => init?.keepalive ?? false)).toEqual([true, false]);
    const pagina = await api.historico();
    expect([pagina.total, pagina.pagina, pagina.pedidos[0]]).toEqual([1, 1, { numero: 1, enviadoEm: new Date(pedido.enviadoEm).toISOString(), unidades: 6, total: { centavos: 53400, semPreco: false } }]);
    const detalhe = await api.pedido(1);
    expect([detalhe.numero, detalhe.copia.observacoes, detalhe.copia.itens[0].quantidades]).toEqual([1, 'obs', { _: 6 }]);
    expect(((await api.pedido(2).catch((e: unknown) => e)) as ErroDaApi).status).toBe(404);
    expect((await api.historico(99)).pagina).toBe(1);
  });

  it('sair e excluir a conta apagam os envios que o navegador lembrava; um 401 não (a pessoa entra de novo e o envio ainda vale)', async () => {
    const site = await criarSiteDeTeste();
    const cliente = await site.cadastrar();
    await site.entrarNoSite(EMAIL);
    const envios = criarArmazemDeEnvios(() => site.armazenamento);
    const api = criarApiDoSite(site.buscar, site.sinal, envios);
    const lembrar = () => envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], '', site.deps.agora());
    const pendentes = () => envios.pendentes(EMAIL, site.deps.agora()).length;
    lembrar();
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    await api.conta().catch(() => {});
    expect([site.sinal.obter(), pendentes()]).toEqual([null, 1]);
    await mudarSituacao(site.banco, cliente.id, 'bloqueado', 'ativo', null, site.deps.agora());
    await site.entrarNoSite(EMAIL);
    await api.sair();
    expect(pendentes()).toBe(0);
    lembrar();
    await site.entrarNoSite(EMAIL);
    await api.excluirConta();
    expect(pendentes()).toBe(0);
  });

  it('o 401 de qualquer rota de pedidos também apaga o sinal', async () => {
    const site = await criarSiteDeTeste();
    const cliente = await site.cadastrar();
    await site.entrarNoSite(EMAIL);
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    const erro = (await site.api.historico().catch((e: unknown) => e)) as ErroDaApi;
    expect([erro.status, site.sinal.obter()]).toEqual([401, null]);
  });

  it('salvar os dados atualiza o nome do sinal; excluir a conta apaga o sinal', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!);
    const conta = await site.api.conta();
    await site.api.salvarDados({ ...conta.dados, nomeFantasia: 'Boa Vista Nova' }, conta.alteradoEm);
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Nova' });
    await site.api.excluirConta();
    expect(site.sinal.obter()).toBeNull();
  });
});
