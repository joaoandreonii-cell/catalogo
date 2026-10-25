// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { CHAVE_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { TelaDeCadastro } from './TelaDeCadastro';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => '/cadastro' }));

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

async function abrir() {
  const site = await criarSiteDeTeste();
  render(<TelaDeCadastro chave={CHAVE_DO_TURNSTILE_DE_TESTE} whatsapp="554935552636" api={site.api} />);
  return site;
}

async function enviarEConfirmar(site: Awaited<ReturnType<typeof abrir>>, dados: DadosDoCliente) {
  preencher(dados);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
  await screen.findByRole('heading', { name: 'Confirme o e-mail' });
  fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: (await site.ultimoCodigo(dados.email.trim().toLowerCase()))! } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
}

describe('TelaDeCadastro', () => {
  it('os campos do cadastro usam o preenchimento automático do navegador, e a Política tem link', async () => {
    await abrir();
    expect(screen.getByLabelText('Razão social')).toHaveAttribute('autocomplete', 'organization');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('CEP')).toHaveAttribute('autocomplete', 'postal-code');
    expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/privacidade');
  });

  it('sem preencher, aponta os campos obrigatórios e o aceite, e não pede código nenhum', async () => {
    const site = await abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(screen.getByLabelText('Razão social')).toHaveFocus();
    expect(screen.getByLabelText('Razão social')).toHaveAccessibleDescription('Informe a razão social.');
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(screen.getByText('Marque que leu a Política de Privacidade para enviar.')).toBeInTheDocument();
    expect(site.resend.enviados()).toEqual([]);
  });

  it('com tudo certo, manda o código ao e-mail; com o código, o pedido vai para a loja', async () => {
    const site = await abrir();
    await enviarEConfirmar(site, CLIENTE_VALIDO);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Pedido enviado' })).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent('Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.');
    expect(site.banco.ler<{ situacao: string; email: string }>('SELECT situacao, email FROM clientes')).toEqual([{ situacao: 'pendente', email: 'compras@boavista.com.br' }]);
  });

  it('e-mail que já tem cadastro: depois do código, a tela diz e leva para Entrar', async () => {
    const site = await abrir();
    await site.cadastrar('ativo', outroCliente());
    await enviarEConfirmar(site, outroCliente());
    expect(await screen.findByRole('heading', { name: 'Este e-mail já está com a loja' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Este e-mail já tem cadastro. Entre com ele.');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('se o e-mail do código não sai, a tela diz e fica no formulário com os dados', async () => {
    const site = await abrir();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    site.resend.recusarAsProximas(1);
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar o e-mail agora.');
    expect(screen.getByLabelText('Razão social')).toHaveValue('Agropecuária Boa Vista Ltda');
  });
});
