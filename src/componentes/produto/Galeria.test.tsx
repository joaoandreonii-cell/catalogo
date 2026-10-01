// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Foto } from '@/lib/conteudo/esquemas';
import { Galeria } from './Galeria';

const comPontos: Foto = {
  arquivo: 'cinto-11111111.jpg',
  alt: 'Cinto vestido',
  pontos: [
    { x: 72, y: 54, texto: 'Porta-pregos' },
    { x: 42, y: 51, texto: '3 compartimentos' },
  ],
};
const semPontos: Foto = { arquivo: 'cinto-22222222.jpg', alt: 'Cinto de costas', pontos: [] };
const QUADRADA = { largura: 1000, altura: 1000 };

const itensDaLegenda = () => screen.queryAllByRole('listitem').filter((li) => li.closest('ol'));

describe('Galeria', () => {
  it('foto quadrada ocupa o quadro; os pontos são botões na posição da foto, com legenda', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[QUADRADA]} />);
    expect(screen.getByAltText('Cinto vestido')).toHaveAttribute('src', '/img/cinto-11111111-1200.webp');
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '0%', top: '0%', width: '100%', height: '100%' });
    expect(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' })).toHaveStyle({ left: '72%', top: '54%' });
    expect(itensDaLegenda().map((li) => li.textContent)).toEqual(['APorta-pregos', 'B3 compartimentos']);
    expect(screen.queryByRole('list', { name: 'Fotos do produto' })).toBeNull();
  });

  it('tocar num ponto destaca o item da legenda; tocar de novo desfaz', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[QUADRADA]} />);
    const ponto = screen.getByRole('button', { name: 'Ponto B: 3 compartimentos' });
    fireEvent.click(ponto);
    expect(ponto).toHaveAttribute('aria-pressed', 'true');
    expect(itensDaLegenda()[1]).toHaveAttribute('aria-current', 'true');
    fireEvent.click(ponto);
    expect(ponto).toHaveAttribute('aria-pressed', 'false');
    expect(itensDaLegenda()[1]).not.toHaveAttribute('aria-current');
  });

  it('foto deitada aparece inteira, centralizada na vertical', () => {
    render(<Galeria fotos={[comPontos]} dimensoes={[{ largura: 1500, altura: 1000 }]} />);
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '0%', top: '16.667%', width: '100%', height: '66.667%' });
  });

  it('miniaturas trocam a foto, zeram o ponto ativo e escondem a legenda da foto sem pontos', () => {
    render(<Galeria fotos={[comPontos, semPontos]} dimensoes={[QUADRADA, { largura: 800, altura: 1200 }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' }));
    expect(screen.getByRole('list', { name: 'Fotos do produto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Foto 1 de 2' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 2' }));
    expect(screen.getByAltText('Cinto de costas')).toBeInTheDocument();
    expect(screen.getByTestId('caixa-foto')).toHaveStyle({ left: '16.667%', top: '0%', width: '66.667%', height: '100%' });
    expect(screen.queryByRole('button', { name: /^Ponto/ })).toBeNull();
    expect(itensDaLegenda()).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Foto 1 de 2' }));
    expect(screen.getByRole('button', { name: 'Ponto A: Porta-pregos' })).toHaveAttribute('aria-pressed', 'false');
  });
});
