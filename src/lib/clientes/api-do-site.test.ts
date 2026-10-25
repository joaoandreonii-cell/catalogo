import { describe, expect, it } from 'vitest';
import { mudarSituacao } from '../api/clientes-no-banco';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
import { ErroDaApi } from './api-do-site';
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
