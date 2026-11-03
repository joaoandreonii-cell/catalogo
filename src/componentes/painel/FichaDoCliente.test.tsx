// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeClientes } from './TelaDeClientes';
import { renderizarNoPainel } from './teste-central';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/clientes' }));

const ROTULOS: Record<keyof DadosDoCliente, string> = {
  razaoSocial: 'Razão social',
  nomeFantasia: 'Nome fantasia (opcional)',
  cnpj: 'CNPJ',
  contato: 'Contato',
  email: 'E-mail',
  cep: 'CEP',
  rua: 'Rua',
  numero: 'Número',
  complemento: 'Complemento (opcional)',
  bairro: 'Bairro',
  cidade: 'Cidade',
  uf: 'UF',
};

function preencher(dados: DadosDoCliente) {
  for (const [campo, rotulo] of Object.entries(ROTULOS)) fireEvent.change(screen.getByLabelText(rotulo), { target: { value: dados[campo as keyof DadosDoCliente] } });
}

async function abrir(servidor?: ServidorDeTeste) {
  const s = servidor ?? (await criarServidorDeTeste());
  await renderizarNoPainel(<TelaDeClientes api={s.clientes} />, { servidor: s });
  // A primeira lista abre o banco de mentira: com a suíte inteira rodando, passa de 1 segundo.
  await screen.findByRole('heading', { name: /Clientes cadastrados/ }, { timeout: 10_000 });
  return s;
}

const lista = () => screen.getByRole('region', { name: /Clientes cadastrados/ });

describe('ficha do cliente', () => {
  afterEach(() => vi.restoreAllMocks());

  it('"+ Novo cliente": sem preencher, aponta os campos obrigatórios e a categoria, e o foco vai para o primeiro', async () => {
    await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    expect(screen.getByRole('heading', { name: 'Novo cliente', level: 2 })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(screen.getByLabelText('Razão social')).toHaveFocus();
    expect(screen.getByLabelText('Razão social')).toHaveAccessibleDescription('Informe a razão social.');
    expect(screen.getByLabelText('UF')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Escolha a categoria.')).toBeInTheDocument();
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(screen.getByRole('radio', { name: 'Lojista' })).toHaveFocus();
  });

  it('a ficha de um cliente diz quantos pedidos ele tem e o último; sem pedido, diz que não há', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    const { cliente } = await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await servidor.clientes.salvar({ dados: outroCliente({ email: 'sem@pedido.com.br', razaoSocial: 'Sem Pedido Ltda' }), categoria: 'atacado' });
    await servidor.pedidoDoCliente(cliente!.id, Date.UTC(2026, 10, 3, 15, 0, 0));
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ }));
    expect(screen.getByText('Pedidos')).toBeInTheDocument();
    expect(screen.getByText('1 pedido; o último, o nº 1, em 03/11/2026')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para a lista' }));
    fireEvent.click(await within(await screen.findByRole('region', { name: /Clientes cadastrados/ })).findByRole('button', { name: /Sem Pedido Ltda/ }));
    expect(screen.getByText('Nenhum pedido enviado pelo site ainda.')).toBeInTheDocument();
  });

  it('cadastra como Atacado, volta para a lista com o aviso do e-mail de boas-vindas', async () => {
    const servidor = await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('radio', { name: 'Atacado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(await screen.findByText(/cadastrado como Atacado/)).toHaveTextContent(
      'Agropecuária Boa Vista Ltda cadastrado como Atacado. O e-mail de boas-vindas foi enviado para compras@boavista.com.br.',
    );
    await waitFor(() => expect(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ })).toBeInTheDocument());
    expect(servidor.resend.enviados().map((e) => e.to[0])).toEqual(['compras@boavista.com.br']);
  });

  it('e-mail repetido: a recusa aparece na ficha, que continua aberta com o que foi digitado', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    preencher(outroCliente({ email: 'compras@boavista.com.br' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Lojista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.');
    expect(screen.getByLabelText('Razão social')).toHaveValue('Pet Shop Exemplo Ltda');
  });

  it('abre a ficha pela lista com os dados formatados; alterar o contato e a categoria salva na hora', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ }));
    expect(screen.getByRole('heading', { name: 'Agropecuária Boa Vista Ltda', level: 2 })).toHaveFocus();
    expect(screen.getByLabelText('CNPJ')).toHaveValue('11.222.333/0001-81');
    expect(screen.getByLabelText('CEP')).toHaveValue('89665-000');
    expect(screen.getByRole('radio', { name: 'Lojista' })).toBeChecked();
    expect(screen.getByText(/Ainda não confirmado/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Atacado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dados de Agropecuária Boa Vista Ltda salvos.')).toBeInTheDocument();
    const [salvo] = (await servidor.clientes.lista()).clientes;
    expect([salvo.dados.contato, salvo.categoria]).toEqual(['Ana Lima', 'atacado']);
    expect(servidor.resend.enviados()).toHaveLength(1);
  });

  it('bloquear e desbloquear pela ficha; a lista marca o bloqueado', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Bloquear acesso' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda bloqueado: não entra mais no site até ser desbloqueado.')).toBeInTheDocument();
    await waitFor(() => expect(within(lista()).getByText('Bloqueado')).toBeInTheDocument());
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    expect(screen.getByText('Bloqueado: não entra no site')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Desbloquear acesso' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda desbloqueado.')).toBeInTheDocument();
  });

  it('"Excluir cliente…" pede confirmação e apaga na hora', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir cliente…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir Agropecuária Boa Vista Ltda?' });
    expect(dialogo).toHaveTextContent('O cadastro e o histórico de pedidos dele são apagados na hora e não dá para desfazer');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir cliente' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda excluído.')).toBeInTheDocument();
    expect((await servidor.clientes.lista()).clientes).toEqual([]);
  });

  it('"Corrigir dados" de um pedido pendente: sem categoria e sem bloqueio; salvar mantém o pedido pendente', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.pedidoDeCadastro(outroCliente());
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir dados' }));
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bloquear acesso' })).toBeNull();
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar correções' }));
    expect(await screen.findByText('Dados de Pet Shop Exemplo Ltda salvos.')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Aguardando aprovação (1)' })).toBeInTheDocument();
    const [pedido] = (await servidor.clientes.lista()).clientes;
    expect([pedido.situacao, pedido.dados.numero]).toEqual(['pendente', '12']);
  });

  it('"← Voltar para a lista" não salva nada e põe o foco no título da lista', async () => {
    const servidor = await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    fireEvent.change(screen.getByLabelText('Razão social'), { target: { value: 'Rascunho' } });
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para a lista' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Clientes cadastrados (0)' })).toHaveFocus());
    expect((await servidor.clientes.lista()).clientes).toEqual([]);
  });

  it('um cliente excluído em outra aba: a ficha mostra a recusa do servidor e, ao voltar, a lista já vem atualizada', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    await servidor.clientes.excluir((await servidor.clientes.lista()).clientes[0].id);
    fireEvent.click(screen.getByRole('button', { name: 'Bloquear acesso' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este cliente não existe mais. Atualize a lista.');
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para a lista' }));
    expect(await screen.findByRole('heading', { name: 'Clientes cadastrados (0)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agropecuária/ })).toBeNull();
  });
});
