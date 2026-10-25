// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mudarSituacao } from '@/lib/api/clientes-no-banco';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { CHAVE_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { TelaDeEntrar } from './TelaDeEntrar';

const substituir = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: substituir, push: vi.fn() }), usePathname: () => '/entrar' }));

const EMAIL = 'compras@boavista.com.br';

beforeEach(() => {
  substituir.mockClear();
  act(() => armazemDoSinal.apagar());
  window.history.replaceState(null, '', '/entrar');
});

async function abrir() {
  const site = await criarSiteDeTeste();
  render(<TelaDeEntrar chave={CHAVE_DO_TURNSTILE_DE_TESTE} whatsapp="554935552636" api={site.api} />);
  return site;
}

async function pedirCodigo(email: string) {
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar código' }));
  await screen.findByRole('heading', { name: 'Digite o código' });
}

describe('TelaDeEntrar', () => {
  it('pede o código, diz a frase que vale para qualquer e-mail e, com o código certo, entra e vai para Minha conta', async () => {
    const site = await abrir();
    await site.cadastrar();
    await pedirCodigo(EMAIL);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Digite o código' })).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent('Se este e-mail tiver cadastro aprovado, o código chega em até um minuto. Confira também o spam.');
    expect(screen.getByLabelText('Código de 6 números')).toHaveAttribute('autocomplete', 'one-time-code');
    const codigo = (await site.ultimoCodigo(EMAIL))!;
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: `${codigo.slice(0, 3)} ${codigo.slice(3)}` } });
    expect(screen.getByLabelText('Código de 6 números')).toHaveValue(codigo);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/conta'));
    expect(armazemDoSinal.obter()).toBeNull();
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
  });

  it('volta para a página de onde a pessoa veio (?voltar=), só se for do próprio site', async () => {
    window.history.replaceState(null, '', '/entrar?voltar=%2Fpedido');
    const site = await abrir();
    await site.cadastrar();
    await pedirCodigo(EMAIL);
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: (await site.ultimoCodigo(EMAIL))! } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/pedido'));
  });

  it('e-mail desconhecido: a mesma tela do código, e nenhum código chega', async () => {
    const site = await abrir();
    await pedirCodigo('ninguem@nada.com.br');
    expect(screen.getByRole('status')).toHaveTextContent('Se este e-mail tiver cadastro aprovado');
    await site.terminarAdiadas();
    expect(site.resend.enviados()).toEqual([]);
  });

  it('código errado mostra o erro do servidor; "Pedir outro código" volta ao e-mail', async () => {
    const site = await abrir();
    const cliente = await site.cadastrar();
    await pedirCodigo(EMAIL);
    const certo = (await site.ultimoCodigo(EMAIL))!;
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: certo === '000000' ? '111111' : '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Código incorreto. Confira o e-mail e digite de novo.');
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    fireEvent.click(screen.getByRole('button', { name: 'Pedir outro código' }));
    expect(screen.getByLabelText('E-mail')).toHaveValue(EMAIL);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('e-mail inválido nem vai para o servidor; há os links para pedir cadastro e falar com a loja', async () => {
    const site = await abrir();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'maria@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar código' }));
    expect(screen.getByRole('alert')).toHaveTextContent('E-mail inválido.');
    expect(site.turnstile.verificacoes()).toBe(0);
    expect(screen.getByRole('link', { name: 'Pedir cadastro' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'fale com a loja pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/554935552636');
  });

  it('quem já entrou vê um aviso com o link para Minha conta', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    await abrir();
    expect(screen.getByText(/Você já entrou como Boa Vista Agro\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para Minha conta' })).toHaveAttribute('href', '/conta');
  });
});
