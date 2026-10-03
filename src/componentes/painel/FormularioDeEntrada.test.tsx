// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { criarServidorDeTeste, SENHA_DE_TESTE } from '@/lib/painel/teste-painel';
import { FormularioDeEntrada } from './FormularioDeEntrada';
import { renderizarNoPainel } from './teste-central';

const substituir = vi.fn();
let busca = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: substituir }),
  useSearchParams: () => new URLSearchParams(busca),
}));

beforeEach(() => {
  substituir.mockClear();
  busca = '';
});

const apiQue = (login: ClienteApi['login']) => ({ login }) as ClienteApi;
const digitar = (senha: string) => fireEvent.change(screen.getByLabelText('Senha'), { target: { value: senha } });
const enviar = () => fireEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

describe('FormularioDeEntrada', () => {
  it('tem só o campo da senha, que não vai para o gerenciador sem querer, e o botão só vale com senha', () => {
    render(<FormularioDeEntrada api={apiQue(vi.fn())} />);
    expect(screen.getByRole('heading', { name: 'Painel do catálogo' })).toBeInTheDocument();
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');
    expect(campo).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();
    digitar('abc');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('entra com a senha e vai para o painel', async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
    expect(login).toHaveBeenCalledWith('uma-senha-longa-12');
  });

  it('volta para a tela de onde a sessão acabou', async () => {
    busca = 'voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste';
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockResolvedValue(undefined))} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/produto?id=coleira-teste'));
  });

  it.each(['https://outro.com/admin', '//outro.com', '/linha/pet'])('um "voltar" de fora do painel (%s) vai para /admin', async (voltar) => {
    busca = `voltar=${encodeURIComponent(voltar)}`;
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockResolvedValue(undefined))} />);
    digitar('uma-senha-longa-12');
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
  });

  it('senha errada: a mensagem da API, o foco no campo descrito pelo erro e a pessoa pode tentar de novo', async () => {
    const login = vi.fn().mockRejectedValue(new ErroDaApi(401, 'senha-incorreta', 'Senha incorreta.'));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('errada-errada-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Senha incorreta.');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-describedby', 'erro-de-entrada');
    expect(substituir).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('limite de tentativas: mostra o tempo de espera que a API deu', async () => {
    const login = vi.fn().mockRejectedValue(new ErroDaApi(429, 'limite-de-tentativas', 'Muitas tentativas. Tente novamente em 15 minutos.', [], 900));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('qualquer-coisa-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Tente novamente em 15 minutos.');
  });

  it('um erro que não é da API vira uma mensagem em português', async () => {
    render(<FormularioDeEntrada api={apiQue(vi.fn().mockRejectedValue(new TypeError('x')))} />);
    digitar('qualquer-coisa-1');
    enviar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar. Tente de novo.');
  });

  it('não envia duas vezes enquanto espera', async () => {
    let resolver!: () => void;
    const login = vi.fn().mockReturnValue(new Promise<void>((r) => (resolver = r)));
    render(<FormularioDeEntrada api={apiQue(login)} />);
    digitar('uma-senha-longa-12');
    enviar();
    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled();
    fireEvent.submit(screen.getByLabelText('Senha').closest('form')!);
    expect(login).toHaveBeenCalledTimes(1);
    resolver();
    await waitFor(() => expect(substituir).toHaveBeenCalled());
  });

  it('depois de entrar, o painel abre (a central consulta o estado) antes de trocar de tela', async () => {
    const servidor = await criarServidorDeTeste();
    const { central } = await renderizarNoPainel(<FormularioDeEntrada api={servidor.api} />, { entrar: false, servidor });
    expect(central.obter().fase).toBe('sem-sessao');
    digitar(SENHA_DE_TESTE);
    enviar();
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin'));
    expect(central.obter().fase).toBe('pronto');
  });
});
