// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { ErroDaApi } from '@/lib/painel/api';
import { EntradaDoCliente } from './EntradaDoCliente';

const empurrar = vi.fn();
let caminho = '/p/coleira-dupla-de-polipropileno';
vi.mock('next/navigation', () => ({ usePathname: () => caminho, useRouter: () => ({ push: empurrar }) }));

beforeEach(() => {
  localStorage.clear();
  act(() => armazemDoSinal.apagar());
  empurrar.mockClear();
  caminho = '/p/coleira-dupla-de-polipropileno';
});

describe('EntradaDoCliente', () => {
  it('quem não entrou vê "Entrar", que volta para a página de onde saiu', () => {
    render(<EntradaDoCliente />);
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno');
  });

  it('na página inicial e nas da própria área, "Entrar" não leva o voltar', () => {
    for (const atual of ['/', '/entrar', '/cadastro', '/conta']) {
      caminho = atual;
      const { unmount } = render(<EntradaDoCliente />);
      expect([atual, screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')]).toEqual([atual, '/entrar']);
      unmount();
    }
  });

  it('quem entrou vê o nome da empresa, com "Minha conta" e "Sair"; sair chama a API e volta ao início', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    const sair = vi.fn(async () => act(() => armazemDoSinal.apagar()));
    render(<EntradaDoCliente api={{ sair } as unknown as ApiDoSite} />);
    expect(screen.getByLabelText('Conta de Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute('href', '/conta');
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(empurrar).toHaveBeenCalledWith('/'));
    expect(sair).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('sem rede, "Sair" avisa e mantém o nome: a sessão ainda vale, e a pessoa não acha que saiu', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    render(<EntradaDoCliente api={{ sair: () => Promise.reject(new Error('rede')) } as unknown as ApiDoSite} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível sair agora. Confira a conexão e tente de novo.');
    expect(armazemDoSinal.obter()).not.toBeNull();
    expect(empurrar).not.toHaveBeenCalled();
  });

  it('"Sair" com a sessão já encerrada (401) volta ao início', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    const sair = vi.fn(async () => {
      act(() => armazemDoSinal.apagar());
      throw new ErroDaApi(401, 'nao-autenticado', 'Entre com o seu e-mail para continuar.');
    });
    render(<EntradaDoCliente api={{ sair } as unknown as ApiDoSite} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(empurrar).toHaveBeenCalledWith('/'));
  });

  it('no menu do celular, as mesmas opções viram itens: "Entrar", ou o nome com "Minha conta" e "Sair"', () => {
    const { unmount } = render(<EntradaDoCliente variante="menu" />);
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno');
    unmount();
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    render(<EntradaDoCliente variante="menu" />);
    expect(screen.getByText('Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute('href', '/conta');
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });
});
