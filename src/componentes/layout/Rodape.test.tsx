// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Rodape } from './Rodape';

const PDFS = [
  { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1_782_579, atualizadoEm: '2026-10-02T11:00:00.000Z' },
  { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', bytes: 430_000, atualizadoEm: '2026-10-02T11:00:00.000Z' },
];

describe('Rodape', () => {
  it('explica como pedir e mostra os contatos da loja', () => {
    render(<Rodape config={conteudoExemplo().config} pdfs={[]} />);
    expect(screen.getByRole('heading', { name: 'Como fazer seu pedido' })).toBeInTheDocument();
    expect(screen.getByText('Envie o pedido pelo WhatsApp. A loja responde com preços e condições.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WhatsApp (49) 3555-2636' })).toHaveAttribute('href', 'https://wa.me/554935552636');
    expect(screen.getByRole('link', { name: 'pacce@pacce.com.br' })).toHaveAttribute('href', 'mailto:pacce@pacce.com.br');
    expect(screen.getByText('Procurando fazer melhor')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
    expect(screen.getByText('Fabricação própria em couro desde 1988.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Catálogo em PDF' })).toBeNull();
  });

  it('leva à Política de Privacidade', () => {
    render(<Rodape config={conteudoExemplo().config} pdfs={[]} />);
    expect(screen.getByRole('link', { name: 'Política de privacidade' })).toHaveAttribute('href', '/privacidade');
  });

  it('esconde a rede social que a loja não tem e mostra o slogan quando há', () => {
    const config = conteudoExemplo().config;
    render(<Rodape config={{ ...config, loja: { ...config.loja, instagram: '', facebook: '', slogan: 'Procurando fazer melhor' } }} pdfs={[]} />);
    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Facebook' })).toBeNull();
    expect(screen.getByText('Procurando fazer melhor')).toBeInTheDocument();
  });

  it('com Instagram e Facebook preenchidos, mostra os dois links, nessa ordem, com os endereços da loja', () => {
    const config = conteudoExemplo().config;
    const loja = { ...config.loja, instagram: 'https://www.instagram.com/loja.teste/', facebook: 'https://www.facebook.com/loja.teste' };
    render(<Rodape config={{ ...config, loja }} pdfs={[]} />);
    const redes = screen.getAllByRole('link').filter((a) => a.textContent === 'Instagram' || a.textContent === 'Facebook');
    expect(redes.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Instagram', 'https://www.instagram.com/loja.teste/'],
      ['Facebook', 'https://www.facebook.com/loja.teste'],
    ]);
  });

  it('slogan só com espaços não vira parágrafo em branco (no PDF ele também some)', () => {
    const config = conteudoExemplo().config;
    const { container } = render(<Rodape config={{ ...config, loja: { ...config.loja, slogan: '   ' } }} pdfs={[]} />);
    expect([...container.querySelectorAll('p')].filter((p) => p.textContent?.trim() === '')).toEqual([]);
  });

  it('com só uma rede, mostra só ela; sem slogan, não há parágrafo vazio', () => {
    const config = conteudoExemplo().config;
    const { container } = render(
      <Rodape config={{ ...config, loja: { ...config.loja, instagram: '', facebook: 'https://www.facebook.com/loja-teste', slogan: '' } }} pdfs={[]} />,
    );
    expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute('href', 'https://www.facebook.com/loja-teste');
    expect([...container.querySelectorAll('p')].filter((p) => p.textContent === '')).toEqual([]);
  });

  it('tem os links dos PDFs com o tamanho', () => {
    render(<Rodape config={conteudoExemplo().config} pdfs={PDFS} />);
    expect(screen.getByRole('heading', { name: 'Catálogo em PDF' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catálogo completo 1,7 MB' })).toHaveAttribute('href', '/pdf/catalogo-completo.pdf');
    expect(screen.getByRole('link', { name: 'Linha Pet 420 KB' })).toHaveAttribute('href', '/pdf/linha-pet.pdf');
  });
});
