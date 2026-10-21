// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Foto } from '@/lib/conteudo/esquemas';
import { mostrarFotoDaVariante } from './canalDaVariante';
import { Galeria } from './Galeria';
import { GaleriaComRef } from './GaleriaComRef';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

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

const polipropileno: Foto = { arquivo: 'cinto-33333333.jpg', alt: 'Cinta de polipropileno', pontos: [], variante: 'polipropileno' };
const couro: Foto = { arquivo: 'cinto-44444444.jpg', alt: 'Cinta de couro', pontos: [], variante: 'couro' };
const VARIANTES = [
  { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
  { id: 'couro', rotulo: 'Couro', ref: '1690' },
];

describe('Galeria com variantes (spec da 7b, §3.1)', () => {
  it('escreve na foto o nome e a REF da variante; a foto do produto todo fica sem legenda', () => {
    render(<Galeria fotos={[polipropileno, couro, semPontos]} dimensoes={[QUADRADA, QUADRADA, QUADRADA]} variantes={[...VARIANTES, null]} />);
    expect(screen.getByText('Polipropileno · Ref. 1727')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 3: Couro' }));
    expect(screen.getByText('Couro · Ref. 1690')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Foto 3 de 3' }));
    expect(screen.queryByText(/· Ref\./)).toBeNull();
  });

  it('a legenda da variante não intercepta o toque: um ponto de anatomia debaixo dela continua clicável', () => {
    render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
    // O jsdom não faz o teste de toque de verdade: confere a classe que tira a legenda do caminho do dedo.
    expect(screen.getByText('Polipropileno · Ref. 1727')).toHaveClass('pointer-events-none');
  });

  it('a grade pede a foto de uma variante e a galeria vai para ela; variante sem foto não muda nada', () => {
    render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
    act(() => mostrarFotoDaVariante('couro'));
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
    act(() => mostrarFotoDaVariante('fivela'));
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });

  it('com mais de uma foto na mesma variante, mexer nela não tira a pessoa da foto em que já está', () => {
    const outraDoCouro: Foto = { arquivo: 'cinto-55555555.jpg', alt: 'Cinta de couro de perto', pontos: [], variante: 'couro' };
    const variantes = [VARIANTES[0], VARIANTES[1], VARIANTES[1]];
    render(<Galeria fotos={[polipropileno, couro, outraDoCouro]} dimensoes={[QUADRADA, QUADRADA, QUADRADA]} variantes={variantes} />);
    fireEvent.click(screen.getByRole('button', { name: 'Foto 3 de 3: Couro' }));
    act(() => mostrarFotoDaVariante('couro'));
    expect(screen.getByAltText('Cinta de couro de perto')).toBeInTheDocument();
  });

  it('pode abrir numa foto que não é a primeira', () => {
    render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} inicial={1} />);
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });
});

describe('GaleriaComRef', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('quem chega pela busca com ?ref= abre na foto da variante dessa REF', () => {
    window.history.replaceState(null, '', '/p/cinto?ref=1690');
    render(<GaleriaComRef fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });

  it('uma busca nova na mesma página (outra ?ref=) leva a galeria para a foto da nova REF', () => {
    window.history.replaceState(null, '', '/p/cinto?ref=1727');
    const props = { fotos: [polipropileno, couro], dimensoes: [QUADRADA, QUADRADA], variantes: VARIANTES };
    const { rerender } = render(<GaleriaComRef {...props} />);
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
    window.history.replaceState(null, '', '/p/cinto?ref=1690');
    rerender(<GaleriaComRef {...props} />);
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });

  it('REF sem foto ligada, ou sem ?ref=, abre na primeira', () => {
    window.history.replaceState(null, '', '/p/cinto?ref=9999');
    render(<GaleriaComRef fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} />);
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
  });
});
