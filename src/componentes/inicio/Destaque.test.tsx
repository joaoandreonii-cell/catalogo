// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { Destaque } from './Destaque';

const { produtos } = conteudoExemplo();
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
const bainha = produtos.find((p) => p.id === 'bainha-teste')!;

describe('Destaque', () => {
  it('mostra a foto no tamanho real, os pontos de anatomia com legenda e a REF', () => {
    render(<Destaque produto={cinto} dimensoes={{ largura: 1000, altura: 800 }} rotuloRef="REF. 1727" />);
    const img = screen.getByAltText('Cinto de teste');
    expect(img).toHaveAttribute('width', '1000');
    expect(img).toHaveAttribute('height', '800');
    expect(img).toHaveAttribute('src', '/img/cinto-teste-11111111-1200.webp');
    expect(screen.getByRole('link', { name: 'Ver Cinto Teste' })).toHaveAttribute('href', '/p/cinto-teste');
    const ponto = screen.getByTestId('ponto-0');
    expect(ponto).toHaveTextContent('A');
    expect(ponto).toHaveStyle({ left: '50%', top: '50%' });
    expect(screen.getByRole('listitem')).toHaveTextContent('Porta-pregos');
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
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
