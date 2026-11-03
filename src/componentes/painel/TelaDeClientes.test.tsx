// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { ErroDaApi } from '@/lib/painel/api';
import type { ApiDeClientes } from '@/lib/painel/api-clientes';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeClientes } from './TelaDeClientes';
import { renderizarNoPainel } from './teste-central';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/clientes' }));

async function abrir(servidor?: ServidorDeTeste, api?: ApiDeClientes) {
  const s = servidor ?? (await criarServidorDeTeste());
  const painel = await renderizarNoPainel(<TelaDeClientes api={api ?? s.clientes} />, { servidor: s });
  // A primeira lista abre o banco de mentira: com a suíte inteira rodando, passa de 1 segundo.
  await waitFor(() => expect(screen.queryByText('Carregando os clientes…')).toBeNull(), { timeout: 10_000 });
  return { ...painel, servidor: s };
}

/** Um servidor com dois clientes cadastrados pela loja e um pedido de cadastro do site. */
async function comClientes() {
  const servidor = await criarServidorDeTeste();
  await servidor.entrar();
  await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
  await servidor.clientes.salvar({ dados: outroCliente({ razaoSocial: 'Açougue Central', email: 'acougue@central.com.br', cnpj: '12.ABC.345/01DE-35' }), categoria: 'atacado' });
  const pedido = await servidor.pedidoDeCadastro(outroCliente({ cnpj: '11.222.333/0001-81' }));
  return { servidor, pedido };
}

describe('TelaDeClientes', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem clientes: diz que não há ninguém e não mostra a seção de pedidos', async () => {
    await abrir();
    expect(screen.getByRole('heading', { name: 'Clientes', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/^Nenhum cliente cadastrado ainda\. Use "\+ Novo cliente" para cadastrar quem já compra/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull();
  });

  it('mostra o pedido pendente com todos os dados e o aviso de CNPJ repetido, e a lista em ordem alfabética', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    const pendentes = screen.getByRole('region', { name: 'Aguardando aprovação (1)' });
    const cartao = within(pendentes).getByRole('article', { name: 'Pet Shop Exemplo Ltda' });
    expect(within(cartao).getByText('11.222.333/0001-81')).toBeInTheDocument();
    expect(within(cartao).getByText('joao@petexemplo.com.br')).toBeInTheDocument();
    expect(within(cartao).getByText('Rua Fortunato Melotto, 297 - Centro - Chapecó/SC - CEP 89665-000')).toBeInTheDocument();
    expect(within(cartao).getByText('CNPJ já cadastrado em Agropecuária Boa Vista Ltda.')).toBeInTheDocument();
    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      'Açougue CentralChapecó/SC · AtacadoSem pedidos›',
      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · LojistaSem pedidos›',
    ]);
  });

  it('cada cliente mostra o último pedido (número e data); quem nunca pediu mostra "Sem pedidos"', async () => {
    const { servidor } = await comClientes();
    const [boaVista] = (await servidor.clientes.lista()).clientes;
    await servidor.pedidoDoCliente(boaVista.id, Date.UTC(2026, 10, 3, 15, 0, 0));
    await servidor.pedidoDoCliente(boaVista.id, Date.UTC(2026, 10, 5, 12, 0, 0));
    await abrir(servidor);
    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      'Açougue CentralChapecó/SC · AtacadoSem pedidos›',
      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · LojistaÚltimo pedido: nº 2 · 05/11/2026›',
    ]);
  });

  it('"Aprovar como Atacado" aprova na hora, diz que o e-mail saiu e tira o pedido da seção', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Aprovar como Atacado' }));
    const aviso = await screen.findByText(/aprovado como Atacado/);
    expect(aviso).toHaveTextContent('Pet Shop Exemplo Ltda aprovado como Atacado. O e-mail de aprovação foi enviado para joao@petexemplo.com.br.');
    await waitFor(() => expect(aviso).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
    expect(within(screen.getByRole('region', { name: 'Clientes cadastrados (3)' })).getByText('Pet Shop Exemplo Ltda')).toBeInTheDocument();
    expect(servidor.resend.enviados().at(-1)?.subject).toBe('Cadastro aprovado na Loja de Teste');
  });

  it('"Recusar…" pede confirmação e, confirmado, apaga o pedido e diz o que houve com o e-mail', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Recusar…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Recusar o pedido de Pet Shop Exemplo Ltda?' });
    expect(within(dialogo).getByText(/joao@petexemplo.com.br recebe um e-mail/)).toBeInTheDocument();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    servidor.resend.recusarAsProximas(1);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Recusar pedido' }));
    expect(await screen.findByText(/recusado e apagado/)).toHaveTextContent(
      'Pedido de Pet Shop Exemplo Ltda recusado e apagado. O e-mail não foi enviado; avise João Lima (joao@petexemplo.com.br) pelo WhatsApp.',
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
    expect((await servidor.clientes.lista()).clientes).toHaveLength(2);
  });

  it('a busca filtra por nome, e-mail ou CNPJ, e diz quando não acha', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'acougue' } });
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · AtacadoSem pedidos›']);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: '11222333' } });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'ninguém' } });
    expect(within(lista).getByText('Nenhum cliente encontrado para "ninguém".')).toBeInTheDocument();
  });

  it('com os e-mails desligados, avisa que o cliente não recebe os avisos', async () => {
    const servidor = await criarServidorDeTeste(undefined, { RESEND_API_KEY: undefined });
    await abrir(servidor);
    expect(screen.getByText(/^Os e-mails ainda não estão ligados/)).toHaveAttribute('role', 'status');
  });

  it('sem o banco ligado, diz que falta o banco e onde está o passo a passo, sem "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste(undefined, { DB: undefined });
    await abrir(servidor);
    expect(screen.getByRole('alert')).toHaveTextContent('A lista de clientes ainda não foi ligada: falta o banco de dados na Cloudflare.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('uma recusa do servidor (o pedido mudou em outra aba) aparece como alerta e a lista é atualizada', async () => {
    const { servidor, pedido } = await comClientes();
    await abrir(servidor);
    await servidor.clientes.aprovar(pedido.id, 'lojista');
    fireEvent.click(screen.getByRole('button', { name: 'Aprovar como Atacado' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este cliente mudou em outra tela. Atualize a lista.');
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
  });

  it('enquanto uma ação espera o servidor, "+ Novo cliente" e as linhas da lista ficam desligados (o aviso não rouba o foco de uma ficha)', async () => {
    const { servidor, pedido } = await comClientes();
    let liberar: () => void = () => {};
    const api: ApiDeClientes = {
      ...servidor.clientes,
      aprovar: (id, categoria) => new Promise((resolve) => (liberar = () => resolve(servidor.clientes.aprovar(id, categoria)))),
    };
    await abrir(servidor, api);
    fireEvent.click(screen.getByRole('button', { name: 'Aprovar como Atacado' }));
    expect(screen.getByRole('button', { name: '+ Novo cliente' })).toBeDisabled();
    const linha = within(screen.getByRole('region', { name: /Clientes cadastrados/ })).getByRole('button', { name: /Açougue Central/ });
    expect(linha).toBeDisabled();
    liberar();
    expect(await screen.findByText(/aprovado como Atacado/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: '+ Novo cliente' })).toBeEnabled());
    expect(pedido.id).toBeGreaterThan(0);
  });

  it('sem rede, oferece "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste();
    const api = { ...servidor.clientes, lista: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
    await renderizarNoPainel(<TelaDeClientes api={api} />, { servidor });
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
