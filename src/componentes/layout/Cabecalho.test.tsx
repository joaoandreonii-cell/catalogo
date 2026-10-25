// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { Cabecalho } from './Cabecalho';

vi.mock('next/navigation', () => ({ usePathname: () => '/linha/pet', useRouter: () => ({ push: vi.fn() }) }));

describe('Cabecalho', () => {
  it('lista as linhas numeradas com links e a linha "em breve" sem link', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).toHaveAttribute('href', '/linha/profissional');
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(within(nav).queryByRole('link', { name: /pecuária/i })).toBeNull();
    expect(within(nav).getByText('em breve')).toBeInTheDocument();
  });

  it('tem o mesmo menu no celular e o logo levando ao início', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    const menu = screen.getByRole('navigation', { name: 'Linhas de produtos (menu)' });
    expect(within(menu).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(screen.getByRole('link', { name: 'Loja Teste, página inicial' })).toHaveAttribute('href', '/');
  });

  it('marca a linha da página atual com aria-current', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).not.toHaveAttribute('aria-current');
  });

  it('só tem "Entrar" com a área do cliente ligada (a chave do Turnstile no build): na barra e no menu do celular, que vira "Menu"', () => {
    const { unmount } = render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
    expect(screen.getByText('Linhas', { selector: 'summary' })).toBeInTheDocument();
    unmount();
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" areaDoCliente />);
    expect(screen.getAllByRole('link', { name: 'Entrar' }).map((l) => l.getAttribute('href'))).toEqual(['/entrar?voltar=%2Flinha%2Fpet', '/entrar?voltar=%2Flinha%2Fpet']);
    expect(screen.getByText('Menu', { selector: 'summary' })).toBeInTheDocument();
  });

  it('tem o botão do pedido, vazio enquanto não há itens', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('href', '/pedido');
  });

  it('tem o botão da busca com o atalho "/"', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
    expect(screen.getByRole('button', { name: 'Buscar produto ou REF' })).toHaveAttribute('aria-keyshortcuts', '/');
  });
});
