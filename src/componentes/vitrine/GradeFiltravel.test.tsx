// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { GradeFiltravel } from './GradeFiltravel';

const categorias = [
  { id: 'cintos', nome: 'Cintos' },
  { id: 'bainhas', nome: 'Bainhas' },
];
const itens = [
  { id: 'a', categoria: 'cintos', no: <article>Cinto A</article> },
  { id: 'b', categoria: 'bainhas', no: <article>Bainha B</article> },
  { id: 'c', categoria: 'cintos', no: <article>Cinto C</article> },
];

describe('GradeFiltravel', () => {
  beforeEach(() => window.history.replaceState(null, '', '/linha/profissional'));

  it('mostra todos os itens e os chips quando há mais de uma categoria', () => {
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Bainhas' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('filtra ao escolher uma categoria e grava a escolha na URL', () => {
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bainhas' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(window.location.search).toBe('?categoria=bainhas');
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(window.location.search).toBe('');
  });

  it('aplica a categoria que veio na URL', () => {
    window.history.replaceState(null, '', '/linha/profissional?categoria=bainhas');
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Bainhas' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignora categoria inexistente na URL e mostra todos os itens', () => {
    window.history.replaceState(null, '', '/linha/profissional?categoria=remos');
    render(<GradeFiltravel categorias={categorias} itens={itens} />);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('não mostra chips quando há uma categoria só', () => {
    render(<GradeFiltravel categorias={[categorias[0]]} itens={itens.filter((i) => i.categoria === 'cintos')} />);
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });
});
