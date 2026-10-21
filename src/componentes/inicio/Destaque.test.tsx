// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Destaque, GIF_VAZIO, MIDIA_DO_DESTAQUE } from './Destaque';

const { produtos } = conteudoExemplo();
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
const bainha = produtos.find((p) => p.id === 'bainha-teste')!;

describe('Destaque', () => {
  it('mostra a foto no tamanho real, os pontos de anatomia com legenda e a REF', () => {
    render(<Destaque produto={cinto} dimensoes={{ largura: 1000, altura: 800 }} rotuloRef="REF. 1727" />);
    const img = screen.getByAltText('Cinto de teste');
    expect(img).toHaveAttribute('width', '1000');
    expect(img).toHaveAttribute('height', '800');
    expect(screen.getByRole('link', { name: 'Ver Cinto Teste' })).toHaveAttribute('href', '/p/cinto-teste');
    const ponto = screen.getByTestId('ponto-0');
    expect(ponto).toHaveTextContent('A');
    expect(ponto).toHaveStyle({ left: '50%', top: '50%' });
    expect(screen.getByRole('listitem')).toHaveTextContent('Porta-pregos');
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
  });

  it('só aparece no computador: abaixo de 1024 px a figura some e o <img> fica com o GIF vazio, sem baixar a foto', () => {
    const { container } = render(<Destaque produto={cinto} dimensoes={{ largura: 1000, altura: 800 }} rotuloRef={null} />);
    expect(container.querySelector('figure')).toHaveClass('hidden', 'lg:block');
    expect(MIDIA_DO_DESTAQUE).toBe('(min-width: 64rem)');
    const fonte = container.querySelector('picture > source');
    expect(fonte).toHaveAttribute('media', MIDIA_DO_DESTAQUE);
    expect(fonte).toHaveAttribute(
      'srcset',
      '/img/cinto-teste-11111111-400.webp 400w, /img/cinto-teste-11111111-800.webp 800w, /img/cinto-teste-11111111-1200.webp 1200w',
    );
    expect(fonte).toHaveAttribute('sizes', '50vw');
    const img = screen.getByAltText('Cinto de teste');
    expect(img).toHaveAttribute('src', GIF_VAZIO);
    expect(img).not.toHaveAttribute('srcset');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    // Fora de um <picture>, o React pré-carregaria a foto no <head> e o celular a baixaria mesmo com o <img> no GIF.
    expect(img.parentElement?.tagName).toBe('PICTURE');
  });

  it('o corte da foto é o do `lg` do Tailwind, na mesma unidade (rem): com a fonte do navegador maior ou menor, a figura e a foto trocam juntas', () => {
    const tema = fs.readFileSync(path.resolve('node_modules/tailwindcss/theme.css'), 'utf8');
    const lg = /--breakpoint-lg:\s*([\d.]+rem)/.exec(tema)?.[1];
    expect(lg).toBeDefined();
    expect(MIDIA_DO_DESTAQUE).toBe(`(min-width: ${lg})`);
  });

  it('não mostra legenda quando a foto não tem pontos', () => {
    render(<Destaque produto={bainha} dimensoes={{ largura: 1000, altura: 1000 }} rotuloRef={null} />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByTestId('ponto-0')).toBeNull();
  });

  it('não repete chaves quando dois pontos têm as mesmas coordenadas', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const foto = { ...cinto.fotos[0], pontos: [{ x: 50, y: 50, texto: 'Um' }, { x: 50, y: 50, texto: 'Outro' }] };
    render(<Destaque produto={{ ...cinto, fotos: [foto] }} dimensoes={{ largura: 1000, altura: 1000 }} rotuloRef={null} />);
    expect(screen.getByTestId('ponto-1')).toHaveTextContent('B');
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });
});
