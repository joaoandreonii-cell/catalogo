// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrecosDoCliente } from '@/lib/api/tipos';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { armazemDaArea, type AreaDoCliente } from '@/lib/clientes/area-na-memoria';
import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { criarArmazemDeEnvios } from '@/lib/pedido/envios';
import { definirLojista, salvarItem } from '@/lib/pedido/pedido';
import { PaginaPedido } from './PaginaPedido';

// O que a página sabe de quem entrou vem da memória da página; cada teste diz qual é a situação.
const { area } = vi.hoisted(() => ({ area: { atual: { estado: 'anonimo' } as AreaDoCliente, opcoes: [] as unknown[] } }));
vi.mock('@/componentes/clientes/useAreaDoCliente', () => ({
  useAreaDoCliente: (opcoes?: unknown) => {
    area.opcoes.push(opcoes);
    return area.atual;
  },
}));
const pronto = (precos: PrecosDoCliente): AreaDoCliente => ({
  estado: 'pronto',
  precos,
  conta: { nome: 'Boa Vista Agro', dados: { ...CLIENTE_VALIDO, email: 'compras@boavista.com.br', cnpj: '11222333000181' }, alteradoEm: '2026-10-02T15:00:00.000Z' },
});

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

function comPedido() {
  armazemPedido.atualizar((p) =>
    salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-04|azul': 6, 'n-03|azul': 10 } }),
  );
  armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
}

const pagina = <PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />;

describe('PaginaPedido', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    area.atual = { estado: 'anonimo' };
    area.opcoes = [];
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lista os produtos na ordem de inclusão, com as células, o subtotal e o total', async () => {
    comPedido();
    render(pagina);
    expect(screen.getByText('Carregando o pedido…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Coleira Teste', 'Cinto Teste']);
    expect(screen.getByText('Nº 03 (Ref. 1594): Azul 10')).toBeInTheDocument();
    expect(screen.getByText('Nº 04 (Ref. 1595): Azul 6')).toBeInTheDocument();
    expect(screen.getByText('Quantidade: 6 un.')).toBeInTheDocument();
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
    expect(screen.getByText('2 produtos · 22 un.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar grade de Coleira Teste' })).toHaveAttribute('href', '/p/coleira-teste#grade');
  });

  it('pedido vazio convida a montar o pedido e nem baixa o catálogo', () => {
    render(pagina);
    expect(screen.getByText('Seu pedido está vazio.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(buscarArquivo).not.toHaveBeenCalled();
  });

  it('catálogo fora do ar: avisa e "Tentar de novo" funciona', async () => {
    buscarArquivo.mockResolvedValueOnce(falha());
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
  });

  it('"Remover" pede confirmação e tira só aquele produto', async () => {
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Remover Coleira Teste do pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Remover Coleira Teste?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover' }));
    expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['cinto-teste']);
    expect(screen.getByText('1 produto · 6 un.')).toBeInTheDocument();
  });
});

describe('PaginaPedido para quem entrou', () => {
  // O Nº 04 da coleira não tem preço: "sob consulta".
  const precos: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 } };
  const abrir = vi.fn();
  const digitar = (nome: string, valor: string) => fireEvent.change(screen.getByRole('textbox', { name: nome }), { target: { value: valor } });
  const linkAberto = () => decodeURIComponent(String(abrir.mock.calls[0][0]).split('?text=')[1]);

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    area.atual = pronto(precos);
    area.opcoes = [];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok()));
    abrir.mockReset().mockReturnValue(null);
    vi.spyOn(window, 'open').mockImplementation(abrir);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('mostra o valor de cada linha, o subtotal de cada produto e o total em reais, com "sob consulta"', async () => {
    comPedido();
    render(pagina);
    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
    expect(screen.getByText('10 × R$ 8,20 = R$ 82,00')).toBeInTheDocument();
    expect(screen.getByText('6 un. · preço sob consulta')).toBeInTheDocument();
    expect(screen.getByText('6 × R$ 89,00 = R$ 534,00')).toBeInTheDocument();
    expect(screen.getAllByText(/^Subtotal:/).map((p) => p.textContent)).toEqual(['Subtotal: 16 un. · R$ 82,00 + itens sob consulta', 'Subtotal: 6 un. · R$ 534,00']);
    expect(screen.getByText('2 produtos · 22 un.')).toBeInTheDocument();
    expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: R$ 616,00 + itens sob consulta');
    // A página do pedido renova os preços e a conta sempre que abre.
    expect(area.opcoes.every((o) => (o as { renovar?: boolean }).renovar === true)).toBe(true);
  });

  it('"Dados da sua conta" só para leitura, com o link para Minha conta, e só as observações para digitar', async () => {
    comPedido();
    render(pagina);
    expect(await screen.findByRole('heading', { level: 2, name: 'Dados da sua conta' })).toBeInTheDocument();
    for (const texto of ['Agropecuária Boa Vista Ltda', 'Boa Vista Agro', '11.222.333/0001-81', 'Capinzal/SC', 'Maria Souza']) {
      expect(screen.getByText(texto)).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Alterar em Minha conta' })).toHaveAttribute('href', '/conta');
    expect(screen.getAllByRole('textbox').map((c) => c.getAttribute('name'))).toEqual(['observacoes']);
    expect(screen.queryByText('Rua Fortunato Melotto')).toBeNull();
  });

  it('enviar abre o WhatsApp com os dados da conta e os valores, sem pedir os dados da loja e sem mexer no que foi digitado antes', async () => {
    comPedido();
    armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar', comprador: 'Ana' }));
    render(pagina);
    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
    digitar('Observações (opcional)', 'entregar na terça');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).toHaveBeenCalledOnce();
    const mensagem = linkAberto();
    expect(mensagem).toContain('Loja: Agropecuária Boa Vista Ltda (Boa Vista Agro) · CNPJ 11.222.333/0001-81');
    expect(mensagem).toContain('Cidade: Capinzal/SC · Contato: Maria Souza');
    expect(mensagem).toContain('Nº 03 (Ref. 1594): Azul 10\n  10 un. × R$ 8,20 = R$ 82,00');
    expect(mensagem).toContain('*Total: 22 un. em 2 produtos · R$ 616,00 + itens sob consulta*');
    expect(mensagem).toContain('Obs.: entregar na terça');
    expect(mensagem).not.toMatch(/Loja digitada|Ana|lojista|atacado|categoria/i);
    expect(screen.queryByRole('alert')).toBeNull();
    // O que a pessoa digitou antes de entrar continua guardado, sem se misturar com a conta.
    expect(armazemPedido.obter().lojista).toMatchObject({ loja: 'Loja digitada sem entrar', comprador: 'Ana', observacoes: 'entregar na terça' });
  });

  it('se o login acabar, o formulário de sempre volta, com o que estava guardado', async () => {
    comPedido();
    armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar' }));
    const { rerender } = render(pagina);
    await screen.findByRole('heading', { level: 2, name: 'Dados da sua conta' });
    area.atual = { estado: 'anonimo' };
    rerender(<PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Dados da loja' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toHaveValue('Loja digitada sem entrar');
    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
  });

  describe('o histórico (fase 8c)', () => {
    const IDENTIFICADOR = /^[A-Za-z0-9-]{16,64}$/;
    const gravarPedido = vi.fn();
    let envios: ReturnType<typeof criarArmazemDeEnvios>;
    const comHistorico = () => <PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" api={{ gravarPedido }} envios={envios} />;
    const enviar = () => fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));

    beforeEach(() => {
      envios = criarArmazemDeEnvios(() => localStorage);
      gravarPedido.mockReset().mockResolvedValue({ numero: 1 });
    });

    it('enviar grava o pedido no histórico logo depois de abrir o WhatsApp: produtos, quantidades e observações, sem preço nem categoria', async () => {
      comPedido();
      render(comHistorico());
      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
      digitar('Observações (opcional)', 'entregar na terça');
      enviar();
      expect(abrir).toHaveBeenCalledOnce();
      expect(gravarPedido).toHaveBeenCalledOnce();
      expect(abrir.mock.invocationCallOrder[0]).toBeLessThan(gravarPedido.mock.invocationCallOrder[0]);
      const [pedido, opcoes] = gravarPedido.mock.calls[0];
      expect(opcoes).toEqual({ keepalive: true });
      expect(pedido.identificador).toMatch(IDENTIFICADOR);
      expect(pedido.itens).toEqual([
        { produtoId: 'coleira-teste', quantidades: { 'n-04|azul': 6, 'n-03|azul': 10 } },
        { produtoId: 'cinto-teste', quantidades: { _: 6 } },
      ]);
      expect(pedido.observacoes).toBe('entregar na terça');
      expect(JSON.stringify(pedido)).not.toMatch(/R\$|preco|valor|total|centavos|categoria|lojista|atacado/i);
      // O clique não espera a gravação: o pedido continua na tela e a pergunta "Conseguiu enviar?" aparece na hora.
      expect(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).toBeInTheDocument();
    });

    it('enviar de novo o mesmo pedido ("Não, manter") grava com o mesmo identificador; mudar o pedido dá outro', async () => {
      comPedido();
      render(comHistorico());
      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
      enviar();
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).getByRole('button', { name: 'Não, manter' }));
      enviar();
      act(() => void armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 7 } })));
      enviar();
      const ids = gravarPedido.mock.calls.map(([pedido]) => pedido.identificador);
      expect(ids[0]).toBe(ids[1]);
      expect(ids[2]).not.toBe(ids[0]);
    });

    it('quem não entrou não grava nada nem chama a API ao enviar', async () => {
      area.atual = { estado: 'anonimo' };
      comPedido();
      armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Pet Shop Exemplo Ltda', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria' }));
      render(comHistorico());
      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
      enviar();
      expect(abrir).toHaveBeenCalledOnce();
      expect(gravarPedido).not.toHaveBeenCalled();
      expect(localStorage.getItem('pc-envios-v1')).toBeNull();
    });

    it('um envio que não entrou no histórico é avisado e tentado de novo ao abrir a página, até com o pedido vazio', async () => {
      envios.registrar('compras@boavista.com.br', [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], 'obs', Date.now() - 3_600_000);
      render(comHistorico());
      expect(screen.getByText('Seu pedido está vazio.')).toBeInTheDocument();
      expect(await screen.findByText(/entrou no seu histórico\.$/)).toBeInTheDocument();
      expect(gravarPedido).toHaveBeenCalledOnce();
    });

    it('esvaziar o pedido esquece o que já foi gravado (o próximo pedido nunca reaproveita o identificador)', async () => {
      comPedido();
      render(comHistorico());
      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
      enviar();
      await waitFor(() => expect(localStorage.getItem('pc-envios-v1')).toContain('"gravado"'));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).getByRole('button', { name: 'Sim, limpar pedido' }));
      await screen.findByText('Seu pedido está vazio.');
      expect(localStorage.getItem('pc-envios-v1')).toBeNull();
    });
  });

  it('enquanto os preços chegam, a página diz e ainda não oferece o envio; se não chegarem, oferece tentar de novo e o formulário de sempre', async () => {
    comPedido();
    area.atual = { estado: 'carregando' };
    const { rerender } = render(pagina);
    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
    expect(screen.getByText('Carregando os seus preços…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar pelo WhatsApp' })).toBeNull();
    area.atual = { estado: 'erro' };
    const recarregar = vi.spyOn(armazemDaArea, 'recarregar').mockResolvedValue();
    rerender(<PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os seus preços.');
    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(recarregar).toHaveBeenCalledOnce();
  });
});
