// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alterarCliente, mudarSituacao, obterCliente } from '@/lib/api/clientes-no-banco';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { criarArmazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
import { TelaDaConta } from './TelaDaConta';

const substituir = vi.fn();
const empurrar = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: substituir, push: empurrar }), usePathname: () => '/conta' }));

const EMAIL = 'compras@boavista.com.br';

beforeEach(() => {
  substituir.mockClear();
  empurrar.mockClear();
  act(() => armazemDoSinal.apagar());
});

/** Um cliente que entrou pelo site: a API da tela usa o sinal de verdade do navegador. */
async function entrou(semRedeParaSair = false, envios?: ArmazemDeEnvios) {
  const site = await criarSiteDeTeste();
  const cliente = await site.cadastrar();
  const api = criarApiDoSite((entrada, init) => (semRedeParaSair && entrada.endsWith('/sair') ? Promise.reject(new Error('rede')) : site.buscar(entrada, init)));
  await api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
  await act(async () => void (await api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!)));
  render(<TelaDaConta api={api} envios={envios} />);
  await screen.findByRole('heading', { name: 'Dados da empresa' }, { timeout: 10_000 });
  return { site, cliente, api };
}

describe('TelaDaConta', () => {
  it('sem ter entrado, vai direto para Entrar, sem chamar a API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    render(<TelaDaConta api={criarApiDoSite(buscar)} />);
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/entrar?voltar=%2Fconta'));
    expect(buscar).not.toHaveBeenCalled();
  });

  it('"Seus pedidos" vem depois dos dados da empresa e antes de "Acesso e privacidade"', async () => {
    await entrou();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Dados da empresa', 'Seus pedidos', 'Acesso e privacidade']);
  });

  it('um pedido que não tinha entrado no histórico é tentado de novo ao abrir Minha conta, e aparece em "Seus pedidos"', async () => {
    const guardado = new Map<string, string>();
    const envios = criarArmazemDeEnvios(() => ({ getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) }) as Storage);
    envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], '', Date.now() - 3_600_000);
    await entrou(false, envios);
    expect(await screen.findByText(/entrou no seu histórico\.$/)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Pedido nº 1/ }, { timeout: 10_000 })).toHaveTextContent('6 un. · R$ 534,00');
  });

  it('mostra os dados com o e-mail e o CNPJ só para leitura, com a dica de falar com a loja', async () => {
    await entrou();
    expect(screen.getByText('Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByLabelText('CNPJ')).toHaveValue('11.222.333/0001-81');
    expect(screen.getByLabelText('CNPJ')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Para mudar o e-mail ou o CNPJ, fale com a loja.');
    expect(screen.getByLabelText('CEP')).toHaveValue('89665-000');
  });

  it('salvar grava na hora e diz "Dados salvos."', async () => {
    const { site, cliente } = await entrou();
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dados salvos.')).toBeInTheDocument();
    expect((await obterCliente(site.banco, cliente.id))?.dados.contato).toBe('Ana Lima');
  });

  it('se a loja mudou o cadastro depois que a tela abriu, avisa e oferece recarregar', async () => {
    const { site, cliente } = await entrou();
    site.avancar(1000);
    await alterarCliente(site.banco, cliente.id, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'lojista', site.deps.agora(), Date.parse(cliente.alteradoEm));
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Os seus dados mudaram em outra tela.');
    fireEvent.click(screen.getByRole('button', { name: 'Recarregar os dados' }));
    await waitFor(() => expect(screen.getByLabelText('Cidade')).toHaveValue('Joaçaba'));
  });

  it('a loja bloqueou: a próxima chamada leva para Entrar e apaga o sinal', async () => {
    const { site, cliente } = await entrou();
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/entrar?voltar=%2Fconta'));
    expect(armazemDoSinal.obter()).toBeNull();
  });

  it('"Excluir minha conta…" pede confirmação, apaga tudo e volta ao início', async () => {
    const { site } = await entrou();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir minha conta…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir a sua conta?' });
    expect(dialogo).toHaveTextContent('Os dados da empresa e o histórico dos seus pedidos são apagados na hora');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir minha conta' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/'));
    expect([site.banco.ler('SELECT * FROM clientes'), armazemDoSinal.obter()]).toEqual([[], null]);
  });

  it('"Sair" apaga a sessão e o sinal e volta ao início', async () => {
    const { site } = await entrou();
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(empurrar).toHaveBeenCalledWith('/'));
    expect([site.banco.ler('SELECT * FROM sessoes'), armazemDoSinal.obter()]).toEqual([[], null]);
  });

  it('sem rede, "Sair" avisa e mantém a conta aberta: a sessão ainda vale', async () => {
    const { site } = await entrou(true);
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível sair agora. Confira a conexão e tente de novo.');
    expect(empurrar).not.toHaveBeenCalled();
    expect([site.banco.ler('SELECT * FROM sessoes').length, armazemDoSinal.obter()]).toEqual([1, { nome: 'Boa Vista Agro' }]);
  });
});
