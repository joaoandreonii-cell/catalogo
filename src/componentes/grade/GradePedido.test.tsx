// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { visaoDaGrade } from '@/lib/grade/visao';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { ouvirVariante } from '@/componentes/produto/canalDaVariante';
import { GradePedido } from './GradePedido';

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
