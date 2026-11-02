// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mudarSituacao } from '../api/clientes-no-banco';
import { PRECOS_DE_TESTE } from '../api/teste-api';
import { criarApiDoSite } from './api-do-site';
import { criarArmazemDaArea, TEMPO_LIMITE_MS, VALIDADE_NA_MEMORIA_MS } from './area-na-memoria';
import { outroCliente } from './teste-clientes';
import { criarSiteDeTeste } from './teste-site';

const LOJISTA = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };

/** Um cliente que entrou pelo site, com o relógio e a rede que o teste controla. */
async function entrou() {
  const site = await criarSiteDeTeste();
  const cliente = await site.cadastrar();
  let agora = Date.now();
  let semRede = false;
  const chamadas: string[] = [];
  const buscar = (entrada: string, init?: RequestInit) => {
    chamadas.push(new URL(entrada, 'https://catalogo.test').pathname);
    return semRede ? Promise.reject(new Error('rede')) : site.buscar(entrada, init);
  };
  const api = criarApiDoSite(buscar, site.sinal);
  await site.entrarNoSite();
  chamadas.length = 0;
  const armazem = criarArmazemDaArea({ api, sinal: site.sinal, agora: () => agora });
  return { site, cliente, armazem, chamadas, avancar: (ms: number) => void (agora += ms), cortarARede: (corte: boolean) => void (semRede = corte) };
}

describe('a área do cliente na memória da página', () => {
  it('quem não entrou é anônimo e nunca faz uma chamada à API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    expect(armazem.obterServidor()).toEqual({ estado: 'anonimo' });
    await armazem.carregar();
    await armazem.recarregar();
    expect([armazem.obter().estado, buscar.mock.calls]).toEqual(['anonimo', []]);
  });

  it('quem entrou começa "carregando" e passa a "pronto" com os preços da categoria e os dados da conta', async () => {
    const { armazem } = await entrou();
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    const area = armazem.obter();
    expect(area.estado).toBe('pronto');
    if (area.estado !== 'pronto') return;
    expect(area.precos).toEqual(LOJISTA);
    expect(area.conta.dados.razaoSocial).toBe('Agropecuária Boa Vista Ltda');
    expect(JSON.stringify(area)).not.toMatch(/atacado|categoria/i);
    expect(armazem.obter()).toBe(area);
  });

  it('pedidos ao mesmo tempo viram uma busca só, e o que já está na memória vale por 5 minutos', async () => {
    const { armazem, chamadas, avancar } = await entrou();
    await Promise.all([armazem.carregar(), armazem.carregar(), armazem.carregar()]);
    expect(chamadas.toSorted()).toEqual(['/api/cliente/conta', '/api/cliente/precos']);
    await armazem.carregar();
    expect(chamadas).toHaveLength(2);
    avancar(VALIDADE_NA_MEMORIA_MS - 1);
    await armazem.carregar();
    expect(chamadas).toHaveLength(2);
    avancar(2);
    await armazem.carregar();
    expect(chamadas).toHaveLength(4);
  });

  it('renovar busca de novo na hora, e a tela continua com o que tinha até chegar o novo', async () => {
    const { armazem, chamadas, site } = await entrou();
    await armazem.carregar();
    const antes = armazem.obter();
    site.deps.precos = { 'cinto-teste': { _: { lojista: 9100 } } };
    const busca = armazem.carregar({ renovar: true });
    expect(armazem.obter()).toBe(antes);
    await busca;
    expect(chamadas).toHaveLength(4);
    expect(armazem.obter()).toMatchObject({ estado: 'pronto', precos: { 'cinto-teste': { _: 9100 } } });
    site.deps.precos = PRECOS_DE_TESTE;
  });

  it('sem rede é "erro", "tentar de novo" carrega, e uma falha depois de carregar deixa os dados que já havia', async () => {
    const { armazem, cortarARede } = await entrou();
    cortarARede(true);
    await armazem.carregar();
    expect(armazem.obter()).toEqual({ estado: 'erro' });
    cortarARede(false);
    const tentando = armazem.recarregar();
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await tentando;
    expect(armazem.obter().estado).toBe('pronto');
    const pronto = armazem.obter();
    cortarARede(true);
    await armazem.recarregar();
    expect(armazem.obter()).toBe(pronto);
  });

  it('um 401 (a loja bloqueou) apaga o sinal: a página volta a ser a de quem não entrou, sem os dados', async () => {
    const { armazem, cliente, site } = await entrou();
    await armazem.carregar();
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    await armazem.recarregar();
    expect([armazem.obter(), site.sinal.obter()]).toEqual([{ estado: 'anonimo' }, null]);
  });

  it('sair apaga os dados da memória, e quem entra depois não vê os de quem saiu', async () => {
    const { armazem, site } = await entrou();
    await armazem.carregar();
    await site.api.sair();
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    await site.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }), 'atacado');
    await site.entrarNoSite('outro@x.com.br');
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    expect(armazem.obter()).toMatchObject({ estado: 'pronto', precos: { 'coleira-teste': { 'n-02': 690 } }, conta: { dados: { razaoSocial: 'Pet Shop Exemplo Ltda' } } });
  });

  it('o que chega depois de sair não é guardado', async () => {
    const { armazem, site } = await entrou();
    const aCaminho = armazem.carregar();
    site.sinal.apagar();
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    await site.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }), 'atacado');
    await site.entrarNoSite('outro@x.com.br');
    // A resposta de quem saiu chega quando outra pessoa já entrou: não vale para ela.
    await aCaminho;
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
  });

  it('sair e entrar como outra pessoa sem nenhuma tela olhando entre as duas: a memória não entrega os dados de quem saiu', async () => {
    const { armazem, site } = await entrou();
    await armazem.carregar();
    expect(armazem.obter().estado).toBe('pronto');
    // Em "Minha conta" nenhuma tela usa a área: ninguém assina nem chama `obter` enquanto A sai e B entra.
    await site.api.sair();
    await site.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }), 'atacado');
    await site.entrarNoSite('outro@x.com.br');
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    expect(armazem.obter()).toMatchObject({ estado: 'pronto', precos: { 'coleira-teste': { 'n-02': 690 } }, conta: { dados: { razaoSocial: 'Pet Shop Exemplo Ltda' } } });
  });

  it('o sinal regravado (outra aba, ou a conta salva) faz a memória buscar de novo, em vez de manter a conta velha', async () => {
    const { armazem, site, chamadas } = await entrou();
    await armazem.carregar();
    expect(chamadas).toHaveLength(2);
    site.sinal.gravar('Boa Vista Agro');
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    expect([armazem.obter().estado, chamadas]).toEqual(['pronto', expect.arrayContaining(['/api/cliente/conta'])]);
    expect(chamadas).toHaveLength(4);
  });

  it('o que chega com o sinal trocado não vale para a nova pessoa, e quem está olhando a página recebe a busca dela', async () => {
    const { armazem, site } = await entrou();
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);
    const aCaminho = armazem.carregar();
    site.sinal.gravar('Boa Vista Agro');
    await aCaminho;
    await vi.waitFor(() => expect(armazem.obter().estado).toBe('pronto'), { timeout: 10_000 });
    cancelar();
  });

  it('sem resposta da rede, depois do tempo limite é "erro" (e "tentar de novo" volta a buscar)', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite();
    let parado = true;
    const buscar = (entrada: string, init?: RequestInit) => (parado ? new Promise<Response>(() => {}) : site.buscar(entrada, init));
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const busca = armazem.carregar();
      expect(armazem.obter()).toEqual({ estado: 'carregando' });
      await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_MS - 1);
      expect(armazem.obter()).toEqual({ estado: 'carregando' });
      await vi.advanceTimersByTimeAsync(1);
      await busca;
      expect(armazem.obter()).toEqual({ estado: 'erro' });
    } finally {
      vi.useRealTimers();
    }
    parado = false;
    await armazem.recarregar();
    expect(armazem.obter().estado).toBe('pronto');
  });

  it('avisa quem assina quando entra, sai ou termina de carregar', async () => {
    const { armazem, site } = await entrou();
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);
    await armazem.carregar();
    expect(ouvinte).toHaveBeenCalled();
    ouvinte.mockClear();
    site.sinal.apagar();
    expect(ouvinte).toHaveBeenCalled();
    cancelar();
  });

  it('só o sinal com o nome vai para o localStorage: os preços e a conta ficam na memória', async () => {
    const { armazem, site } = await entrou();
    await armazem.carregar();
    const guardado = [site.armazenamento.getItem('pc-cliente-v1'), site.armazenamento.getItem('ra-pedido-v1')];
    expect(guardado).toEqual(['{"nome":"Boa Vista Agro"}', null]);
    expect(JSON.stringify(guardado)).not.toMatch(/780|8900|11\.222|11222/);
  });
});
