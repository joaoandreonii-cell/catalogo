// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MenuPdf } from './MenuPdf';

const PDFS = [
  { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1_782_579, atualizadoEm: '2026-10-02T11:00:00.000Z' },
  { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', bytes: 430_000, atualizadoEm: '2026-10-02T11:00:00.000Z' },
];

const menu = (container: HTMLElement) => container.querySelector('details') as HTMLDetailsElement;

describe('MenuPdf', () => {
  it('lista cada PDF com título, tamanho, data e a URL fixa', () => {
    render(<MenuPdf pdfs={PDFS} />);
    expect(screen.getByText('Catálogos em')).toHaveClass('sr-only');
    expect(screen.getByRole('link', { name: 'Catálogo completo 1,7 MB · 02/10/2026', hidden: true })).toHaveAttribute(
      'href',
      '/pdf/catalogo-completo.pdf',
    );
    expect(screen.getByRole('link', { name: 'Linha Pet 420 KB · 02/10/2026', hidden: true })).toHaveAttribute('type', 'application/pdf');
  });

  it('abre ao clicar e fecha com Esc, devolvendo o foco ao botão', () => {
    const { container } = render(<MenuPdf pdfs={PDFS} />);
    fireEvent.click(screen.getByText('PDF', { exact: false, selector: 'summary' }));
    expect(menu(container).open).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu(container).open).toBe(false);
    expect(container.querySelector('summary')).toHaveFocus();
  });

  it('fecha ao tocar fora, mas não ao tocar dentro', () => {
    const { container } = render(
      <div>
        <MenuPdf pdfs={PDFS} />
        <p>fora</p>
      </div>,
    );
    menu(container).open = true;
    fireEvent.pointerDown(screen.getByRole('link', { name: /^Linha Pet/, hidden: true }));
    expect(menu(container).open).toBe(true);
    fireEvent.pointerDown(screen.getByText('fora'));
    expect(menu(container).open).toBe(false);
  });

  it('sem PDFs (build sem o passo dos PDFs), não mostra nada', () => {
    const { container } = render(<MenuPdf pdfs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
