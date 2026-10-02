// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { Cabecalho, nomeCurto } from './Cabecalho';

vi.mock('next/navigation', () => ({ usePathname: () => '/linha/pet', useRouter: () => ({ push: vi.fn() }) }));

describe('Cabecalho', () => {
  it('lista as linhas numeradas com links e a linha "em breve" sem link', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).toHaveAttribute('href', '/linha/profissional');
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(within(nav).queryByRole('link', { name: /pecuária/i })).toBeNull();
    expect(within(nav).getByText('em breve')).toBeInTheDocument();
  });

  it('tem o mesmo menu no celular e o logo levando ao início', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const menu = screen.getByRole('navigation', { name: 'Linhas de produtos (menu)' });
    expect(within(menu).getByRole('link', { name: '02 Pet' })).toHaveAttribute('href', '/linha/pet');
    expect(screen.getByRole('link', { name: 'Real Acessórios, página inicial' })).toHaveAttribute('href', '/');
  });

  it('marca a linha da página atual com aria-current', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    const nav = screen.getByRole('navigation', { name: 'Linhas de produtos' });
    expect(within(nav).getByRole('link', { name: '02 Pet' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '01 Profissional' })).not.toHaveAttribute('aria-current');
  });

  it('tem o botão do pedido, vazio enquanto não há itens', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('href', '/pedido');
  });

  it('tem o botão da busca com o atalho "/"', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    expect(screen.getByRole('button', { name: 'Buscar produto ou REF' })).toHaveAttribute('aria-keyshortcuts', '/');
  });
});

describe('nomeCurto', () => {
  it('tira o prefixo "Linha"', () => {
    expect(nomeCurto('Linha Pet')).toBe('Pet');
    expect(nomeCurto('Acessórios')).toBe('Acessórios');
  });
});
