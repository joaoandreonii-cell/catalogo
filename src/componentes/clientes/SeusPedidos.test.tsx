// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoParaGravar } from '@/lib/api/tipos';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { definirLojista, salvarItem } from '@/lib/pedido/pedido';
import { SeusPedidos } from './SeusPedidos';

const EMAIL = 'compras@boavista.com.br';
const catalogo = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z');
const resposta = (corpo: unknown) => ({ ok: true, status: 200, json: async () => corpo }) as Response;

const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/conta' }));

/** Um cliente que entrou, com a API do site de verdade sobre o banco de mentira. */
async function entrou() {
  const site = await criarSiteDeTeste();
  await site.cadastrar();
  await site.entrarNoSite(EMAIL);
  const api = criarApiDoSite(site.buscar, site.sinal);
  // O relógio do servidor de mentira parte de 02/10/2026 15:00 UTC (12:00 em Capinzal): o pedido é enviado na hora do relógio dele.
  const enviar = (identificador: string, itens: PedidoParaGravar['itens'], extras: Partial<PedidoParaGravar> = {}) =>
    api.gravarPedido({ identificador: identificador.padEnd(16, '0'), enviadoEm: site.deps.agora(), itens, observacoes: '', ...extras });
  return { site, api, enviar };
}

const montar = (api: ReturnType<typeof criarApiDoSite>, versao = 0) => <SeusPedidos api={api} versao={versao} />;

describe('SeusPedidos', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    act(() => armazemDoSinal.apagar());
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(catalogo)));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sem nenhum pedido, diz que ainda não há nenhum', async () => {
    const { api } = await entrou();
    render(montar(api));
    const vazio = await screen.findByText(/^Você ainda não mandou nenhum pedido pelo site\./);
    // Só o botão "Enviar pelo WhatsApp" guarda o pedido: quem copia e cola à mão não o vê aqui, e a tela diz isso.
    expect(vazio).toHaveTextContent('O pedido só entra aqui quando você toca em "Enviar pelo WhatsApp"; o pedido copiado e colado à mão não é guardado.');
    expect(screen.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toBeInTheDocument();
  });

  it('lista do mais novo para o mais antigo, com número, data, unidades e total; "sob consulta" onde falta preço', async () => {
    const { site, api, enviar } = await entrou();
    await enviar('primeiro', [COLEIRA, CINTO]);
    site.avancar(24 * 60 * 60 * 1000);
    await enviar('segundo', [CINTO]);
    render(montar(api));
    const itens = await screen.findAllByRole('button', { name: /^Pedido nº/ });
    expect(itens.map((b) => b.textContent)).toEqual([
      'Pedido nº 203/10/2026 12:00 · 6 un. · R$ 534,00›',
      'Pedido nº 102/10/2026 12:00 · 23 un. · R$ 653,00 + itens sob consulta›',
    ]);
  });

  it('20 por página: "Mais antigos →" leva à segunda e "← Mais novos" volta', async () => {
    const { api, enviar } = await entrou();
    for (let i = 0; i < 21; i++) await enviar(`pedido-${String(i).padStart(8, '0')}`, [{ produtoId: 'cinto-teste', quantidades: { _: i + 1 } }]);
    render(montar(api));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(20);
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '← Mais novos' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos →' }));
    await screen.findByText('Página 2 de 2');
    // O botão que a pessoa tocou some (ou fica desligado) enquanto a página carrega: o foco vai para o título, e não volta ao topo da página.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toHaveFocus());
    expect(screen.getAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '← Mais novos' }));
    await screen.findByText('Página 1 de 2');
  });

  it('abrir um pedido mostra a cópia, com os valores do dia do envio e as observações; voltar leva à lista', async () => {
    const { api, enviar } = await entrou();
    await enviar('primeiro', [COLEIRA, CINTO], { observacoes: 'entregar na terça' });
    render(montar(api));
    fireEvent.click(await screen.findByRole('button', { name: /^Pedido nº 1/ }));
    const titulo = await screen.findByRole('heading', { name: 'Pedido nº 1', level: 3 });
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(screen.getByText('Enviado em 02/10/2026 12:00')).toBeInTheDocument();
    expect(screen.getByText('Nº 02 (Ref. 1593): Preto 10')).toBeInTheDocument();
    expect(screen.getByText('10 × R$ 7,80 = R$ 78,00')).toBeInTheDocument();
    expect(screen.getByText('2 un. · preço sob consulta')).toBeInTheDocument();
    expect(screen.getByText('6 × R$ 89,00 = R$ 534,00')).toBeInTheDocument();
    expect(screen.getAllByText(/^Subtotal:/).map((p) => p.textContent)).toEqual(['Subtotal: 17 un. · R$ 119,00 + itens sob consulta', 'Subtotal: 6 un. · R$ 534,00']);
    expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: 23 un. · R$ 653,00 + itens sob consulta');
    expect(screen.getByText('Obs.: entregar na terça')).toBeInTheDocument();
    expect(screen.getByText('Os valores são os do dia do envio.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/lojista|atacado|categoria/i);
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para os pedidos' }));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    // Voltar leva o foco ao título da lista, e não ao começo da página.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toHaveFocus());
  });

  it('a observação de um pedido cabe na tela: texto comprido sem espaços (um link) quebra, e as linhas que a pessoa escreveu continuam linhas', async () => {
    const { api, enviar } = await entrou();
    await enviar('primeiro', [CINTO], { observacoes: `Rua das Flores, 10\nhttps://maps.exemplo.com.br/${'a'.repeat(300)}` });
    render(montar(api));
    fireEvent.click(await screen.findByRole('button', { name: /^Pedido nº 1/ }));
    const obs = await screen.findByText(/^Obs\.: Rua das Flores/);
    expect(obs).toHaveClass('[overflow-wrap:anywhere]', 'whitespace-pre-line');
    expect(obs.textContent).toContain('Rua das Flores, 10\nhttps://');
  });

  it('um pedido que não existe mais, ou a lista que não carrega, avisa e oferece tentar de novo', async () => {
    const { site, enviar } = await entrou();
    await enviar('primeiro', [CINTO]);
    const falha = vi.fn(async (entrada: string, init?: RequestInit) => (entrada.includes('historico') && falha.mock.calls.length === 1 ? Promise.reject(new Error('rede')) : site.buscar(entrada, init)));
    render(montar(criarApiDoSite(falha, site.sinal)));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor. Confira a internet e tente de novo.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    await site.banco.prepare('DELETE FROM pedidos').run();
    fireEvent.click(screen.getByRole('button', { name: /^Pedido nº 1/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este pedido não existe.');
  });

  it('uma versão nova recarrega a primeira página (um pedido que acabou de entrar no histórico aparece)', async () => {
    const { api, enviar } = await entrou();
    const { rerender } = render(montar(api, 0));
    await screen.findByText(/^Você ainda não mandou nenhum pedido/);
    await enviar('primeiro', [CINTO]);
    rerender(montar(api, 1));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
  });

  describe('Repetir', () => {
    async function abrirDetalhe() {
      const { api, enviar } = await entrou();
      await enviar('primeiro', [COLEIRA, CINTO], { observacoes: 'entregar na terça' });
      render(montar(api));
      fireEvent.click(await screen.findByRole('button', { name: /^Pedido nº 1/ }));
      await screen.findByRole('heading', { name: 'Pedido nº 1', level: 3 });
    }
    const repetir = () => fireEvent.click(screen.getByRole('button', { name: 'Repetir este pedido' }));

    it('com o pedido vazio, coloca as mesmas quantidades no pedido, sem as observações e sem mexer nos dados digitados, e leva ao pedido', async () => {
      armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar' }));
      await abrirDetalhe();
      repetir();
      const aviso = await screen.findByRole('status');
      expect(aviso).toHaveTextContent('O pedido nº 1 foi colocado no seu pedido, com os preços de hoje.');
      expect(armazemPedido.obter().itens).toEqual([
        { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: COLEIRA.quantidades },
        { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: CINTO.quantidades },
      ]);
      expect(armazemPedido.obter().lojista).toMatchObject({ loja: 'Loja digitada sem entrar', observacoes: '' });
      expect(within(aviso).getByRole('link', { name: 'Ver o pedido →' })).toHaveAttribute('href', '/pedido');
    });

    it('com itens no pedido atual, pergunta antes de substituir; "Cancelar" mantém, "Substituir pedido" troca', async () => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 1 } }));
      await abrirDetalhe();
      repetir();
      const dialogo = screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' });
      expect(dialogo).toHaveTextContent('O pedido que você está montando tem 1 produto. Repetir o pedido nº 1 troca os produtos dele pelos deste pedido, com os preços de hoje.');
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
      expect(armazemPedido.obter().itens.map((i) => i.quantidades)).toEqual([{ _: 1 }]);
      repetir();
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' })).getByRole('button', { name: 'Substituir pedido' }));
      await screen.findByText(/foi colocado no seu pedido/);
      expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
    });

    it('o que saiu do catálogo fica de fora, e o aviso diz o quê', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({ ...catalogo, produtos: catalogo.produtos.filter((p) => p.id !== 'cinto-teste') })));
      await abrirDetalhe();
      repetir();
      expect(await screen.findByRole('status')).toHaveTextContent('Cinto Teste foi removido porque saiu do catálogo.');
      expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['coleira-teste']);
    });

    it('se nada do pedido está mais no catálogo, o pedido atual não muda e o aviso diz', async () => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 1 } }));
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({ ...catalogo, produtos: [] })));
      await abrirDetalhe();
      repetir();
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' })).getByRole('button', { name: 'Substituir pedido' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Nenhum produto deste pedido está mais no catálogo.');
      expect(armazemPedido.obter().itens.map((i) => i.quantidades)).toEqual([{ _: 1 }]);
    });

    it('catálogo que não baixa: avisa e não mexe no pedido', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
      await abrirDetalhe();
      repetir();
      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conferir o catálogo agora. Tente de novo.');
      expect(armazemPedido.obter().itens).toEqual([]);
    });
  });
});
