// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrecosDoCliente } from '@/lib/api/tipos';
import { armazemDaArea, type AreaDoCliente } from '@/lib/clientes/area-na-memoria';
import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { visaoDaGrade } from '@/lib/grade/visao';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { ouvirVariante } from '@/componentes/produto/canalDaVariante';
import { GradePedido } from './GradePedido';

// O que a página sabe de quem entrou vem da memória da página; aqui cada teste diz qual é a situação.
const { area } = vi.hoisted(() => ({ area: { atual: { estado: 'anonimo' } as AreaDoCliente } }));
vi.mock('@/componentes/clientes/useAreaDoCliente', () => ({ useAreaDoCliente: () => area.atual }));
const pronto = (precos: PrecosDoCliente): AreaDoCliente => ({
  estado: 'pronto',
  precos,
  conta: { nome: 'Boa Vista Agro', dados: CLIENTE_VALIDO, alteradoEm: '2026-10-02T15:00:00.000Z' },
});

const { cores, produtos } = conteudoExemplo();
const cinto = visaoDaGrade(produtos.find((p) => p.id === 'cinto-teste')!, cores);
// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
const coleira = visaoDaGrade(produtos.find((p) => p.id === 'coleira-teste')!, cores);

const botao = (nome: string | RegExp) => screen.getByRole('button', { name: nome });
const campo = (nome: string) => screen.getByRole('textbox', { name: nome });
const digitar = (nome: string, valor: string) => fireEvent.change(campo(nome), { target: { value: valor } });
const noPedido = () => armazemPedido.obter().itens;

describe('GradePedido', () => {
  beforeEach(() => {
    area.atual = { estado: 'anonimo' };
    localStorage.clear();
    armazemPedido.esquecer();
    definirLarguraDaJanela(1024);
  });
  afterEach(() => vi.restoreAllMocks());

  it('sem eixos: "Quantidade" com − campo +, e o botão só habilita com total maior que 0', () => {
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(botao('Adicionar ao pedido')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Limpar' })).toBeNull();
    digitar('Quantidade', '6');
    expect(botao('Adicionar ao pedido (6 un.)')).toBeEnabled();
    expect(screen.getByText('6 un.')).toBeInTheDocument();
  });

  it('adicionar grava no pedido, avisa "Adicionado ✓ · Ver pedido" e o botão vira "Atualizar pedido"', () => {
    render(<GradePedido visao={cinto} refDestacada={null} />);
    digitar('Quantidade', '6');
    fireEvent.click(botao('Adicionar ao pedido (6 un.)'));
    expect(noPedido()).toEqual([{ produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }]);
    const aviso = screen.getByRole('status');
    expect(aviso).toHaveTextContent('Adicionado ✓');
    expect(within(aviso).getByRole('link', { name: 'Ver pedido' })).toHaveAttribute('href', '/pedido');
    expect(botao('Atualizar pedido')).toBeDisabled();
    digitar('Quantidade', '8');
    expect(screen.getByRole('status')).toHaveTextContent('');
    fireEvent.click(botao('Atualizar pedido'));
    expect(noPedido()[0].quantidades).toEqual({ _: 8 });
  });

  it('começa pelo que está no pedido; zerar vira "Remover do pedido"', () => {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(campo('Quantidade')).toHaveValue('6');
    expect(botao('Atualizar pedido')).toBeDisabled();
    digitar('Quantidade', '0');
    fireEvent.click(botao('Remover do pedido'));
    expect(noPedido()).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent('Removido do pedido');
    expect(botao('Adicionar ao pedido')).toBeDisabled();
  });

  it('ignora células do pedido que a grade não tem mais', () => {
    armazemPedido.atualizar((p) =>
      salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-02|azul': 3 } }),
    );
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    expect(screen.getByText('10 un.')).toBeInTheDocument();
  });

  it('dois eixos: planilha a partir de 900 px e sanfona abaixo, sem perder o que foi digitado', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(screen.getByRole('table', { name: 'Planilha: Tamanho × Cor' })).toBeInTheDocument();
    digitar('Nº 03, Azul', '10');
    act(() => definirLarguraDaJanela(600));
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Azul, 10 un.' })).toHaveAttribute('aria-expanded', 'true');
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    fireEvent.click(screen.getByRole('button', { name: 'Preto, sem itens' }));
    digitar('Nº 04, Preto', '2');
    act(() => definirLarguraDaJanela(1280));
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    expect(campo('Nº 04, Preto')).toHaveValue('2');
    expect(botao('Adicionar ao pedido (12 un.)')).toBeEnabled();
    expect(noPedido()).toEqual([]);
  });

  it('"Preencher linha" copia a célula selecionada para as cores da linha (as Sortidas ficam); só existe na planilha', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(botao('Preencher linha')).toBeDisabled();
    fireEvent.focus(campo('Nº 03, Preto'));
    digitar('Nº 03, Preto', '5');
    fireEvent.click(botao('Preencher linha'));
    expect(campo('Nº 03, Azul')).toHaveValue('5');
    expect(campo('Nº 03, Sortidas')).toHaveValue('');
    expect(botao('Adicionar ao pedido (10 un.)')).toBeEnabled();
    act(() => definirLarguraDaJanela(600));
    expect(screen.queryByRole('button', { name: 'Preencher linha' })).toBeNull();
  });

  it('"Limpar" pede confirmação e zera só a grade, não o pedido', () => {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 4 } }));
    render(<GradePedido visao={coleira} refDestacada={null} />);
    fireEvent.click(botao('Limpar'));
    const dialogo = screen.getByRole('dialog', { name: 'Limpar a grade?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Limpar' }));
    expect(dialogo).not.toHaveAttribute('open');
    expect(campo('Nº 03, Azul')).toHaveValue('');
    expect(botao('Limpar')).toBeDisabled();
    expect(noPedido()).toHaveLength(1);
    expect(botao('Remover do pedido')).toBeEnabled();
  });

  it('sem localStorage, avisa que o pedido não será salvo', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.queryByText('O pedido não será salvo se você fechar a página.')).toBeNull();
    digitar('Quantidade', '2');
    fireEvent.click(botao('Adicionar ao pedido (2 un.)'));
    expect(screen.getByText('O pedido não será salvo se você fechar a página.')).toBeInTheDocument();
    expect(noPedido()).toHaveLength(1);
  });

  it('mexer na quantidade de uma variante pede à galeria a foto dela (spec da 7b, §3.1)', () => {
    const pedidos: string[] = [];
    const parar = ouvirVariante((valorId) => pedidos.push(valorId));
    render(<GradePedido visao={coleira} refDestacada={null} />);
    digitar('Nº 03, Azul', '4');
    digitar('Nº 04, Preto', '2');
    parar();
    expect(pedidos).toEqual(['n-03', 'n-04']);
  });
});

describe('GradePedido para quem entrou (preços)', () => {
  const precos = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };
  const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;
  const barra = () => screen.getByText(/Total desta grade:/);

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    definirLarguraDaJanela(1024);
    area.atual = pronto(precos);
  });
  afterEach(() => vi.restoreAllMocks());

  it('planilha: as colunas "Preço un." e "Valor", "sob consulta" no tamanho sem preço, e o valor na barra', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preço un.', 'Preto', 'Azul', 'Sortidas', 'Total', 'Valor']);
    expect(within(linhaDe('Nº 02')).getByText('R$ 7,80')).toBeInTheDocument();
    expect(within(linhaDe('Nº 03')).getByText('R$ 8,20')).toBeInTheDocument();
    expect(within(linhaDe('Nº 04')).getByText('sob consulta')).toBeInTheDocument();
    expect(barra()).toHaveTextContent('Total desta grade: 0 un.');
    digitar('Nº 02, Preto', '10');
    digitar('Nº 03, Azul', '5');
    expect(within(linhaDe('Nº 02')).getByText('R$ 78,00')).toBeInTheDocument();
    expect(within(linhaDe('Nº 03')).getByText('R$ 41,00')).toBeInTheDocument();
    expect(barra()).toHaveTextContent('Total desta grade: 15 un. · R$ 119,00');
    digitar('Nº 04, Preto', '3');
    expect(within(linhaDe('Nº 04')).getAllByText('sob consulta')).toHaveLength(2);
    expect(barra()).toHaveTextContent('Total desta grade: 18 un. · R$ 119,00 + itens sob consulta');
    expect(screen.getByRole('table').querySelector('tfoot')).toHaveTextContent('R$ 119,00 + itens sob consulta');
  });

  it('o preço nunca vai para o pedido guardado no navegador', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    digitar('Nº 02, Preto', '10');
    fireEvent.click(botao('Adicionar ao pedido (10 un.)'));
    expect(noPedido()).toEqual([{ produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10 } }]);
    expect(localStorage.getItem('ra-pedido-v1')).not.toMatch(/780|R\$|centavos|preco/i);
  });

  it('sanfona: o preço fica ao lado da medida de cada tamanho', () => {
    definirLarguraDaJanela(600);
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getAllByText('R$ 7,80/un.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('R$ 8,20/un.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('sob consulta').length).toBeGreaterThan(0);
    digitar('Nº 03, Preto', '4');
    expect(barra()).toHaveTextContent('Total desta grade: 4 un. · R$ 32,80');
  });

  it('sem eixos: o preço fica junto da quantidade, e o total vai na barra', () => {
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.getByText('R$ 89,00/un.')).toBeInTheDocument();
    digitar('Quantidade', '6');
    expect(barra()).toHaveTextContent('Total desta grade: 6 un. · R$ 534,00');
  });

  it('produto que a loja ainda não precificou fica todo "sob consulta"', () => {
    area.atual = pronto({});
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.getByText('sob consulta')).toBeInTheDocument();
    digitar('Quantidade', '6');
    expect(barra()).toHaveTextContent('Total desta grade: 6 un. · sob consulta');
  });

  it('enquanto os preços chegam ou se não chegaram, a página diz, e segue sem valores', () => {
    area.atual = { estado: 'carregando' };
    const { rerender } = render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.getByText('Carregando os seus preços…')).toBeInTheDocument();
    area.atual = { estado: 'erro' };
    const recarregar = vi.spyOn(armazemDaArea, 'recarregar').mockResolvedValue();
    rerender(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os seus preços.');
    fireEvent.click(botao('Tentar de novo'));
    expect(recarregar).toHaveBeenCalledOnce();
    expect(document.body.textContent).not.toContain('R$');
  });

  it('o visitante anônimo não vê preço nenhum: nem coluna, nem "sob consulta", nem R$', () => {
    area.atual = { estado: 'anonimo' };
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Sortidas', 'Total']);
    digitar('Nº 03, Azul', '5');
    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
    expect(barra()).toHaveTextContent(/^Total desta grade: 5 un\.$/);
  });
});
