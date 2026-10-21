// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Descricao } from './Descricao';

describe('Descricao (spec da 7b, §3.3)', () => {
  it('parágrafo com quebra de linha, subtítulo, lista, negrito e itálico', () => {
    render(<Descricao texto={'Couro **atanado**.\nSegunda linha.\n\n## Cuidados\n- Limpe com pano *úmido*\n- Guarde em local seco'} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Cuidados' })).toBeInTheDocument();
    const itens = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(itens.map((li) => li.textContent)).toEqual(['Limpe com pano úmido', 'Guarde em local seco']);
    expect(screen.getByText('atanado').tagName).toBe('STRONG');
    expect(screen.getByText('úmido').tagName).toBe('EM');
    expect(screen.getByText(/Segunda linha/).closest('p')!.querySelector('br')).not.toBeNull();
  });

  it('o subtítulo pode descer de nível (pré-visualização do painel), e o HTML digitado aparece como texto', () => {
    const { container } = render(<Descricao texto={'## Título\n<b>oi</b>'} nivelDoSubtitulo={4} />);
    expect(screen.getByRole('heading', { level: 4, name: 'Título' })).toBeInTheDocument();
    expect(screen.getByText('<b>oi</b>')).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
  });
});
