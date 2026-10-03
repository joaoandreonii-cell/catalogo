// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { definirProduto } from '@/lib/painel/rascunho';
import { BarraDePublicacao } from './BarraDePublicacao';
import { renderizarNoPainel } from './teste-central';

const editar = (central: Awaited<ReturnType<typeof renderizarNoPainel>>['central']) => {
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Dupla' })));
};

describe('BarraDePublicacao', () => {
  it('"Publicar" só vale quando há alterações, e abre o diálogo', async () => {
    const { central } = await renderizarNoPainel(<BarraDePublicacao />);
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled();
    editar(central);
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    expect(screen.getByRole('dialog', { name: 'Publicar 1 alteração' })).toHaveAttribute('open');
  });

  it('com o diálogo fechado durante a espera, o botão mostra "Publicando…" e reabre o diálogo', async () => {
    const { central } = await renderizarNoPainel(<BarraDePublicacao />, {
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: () => new Promise(() => {}) },
    });
    editar(central);
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publicar agora' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Fechar' }));
    expect(screen.getByRole('button', { name: 'Publicando…' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Publicando…' }));
    expect(screen.getByText(/As alterações já foram enviadas/)).toBeInTheDocument();
  });

  it('chegando "No ar", o botão avisa; fechar o aviso volta ao normal', async () => {
    const { central, servidor } = await renderizarNoPainel(<BarraDePublicacao />, {
      acompanhamento: { intervaloMs: 10, limiteMs: 600_000, relogioMs: () => Date.now(), esperar: async () => void (servidor.versaoNoAr.commit = servidor.github.cabeca()) },
    }).then((p) => ({ ...p, servidor: p.servidor }));
    editar(central);
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publicar agora' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(await screen.findByRole('button', { name: 'Publicar' })).toBeDisabled();
  });

  it('não aparece antes de o painel abrir', async () => {
    const { resultado } = await renderizarNoPainel(<BarraDePublicacao />, { entrar: false });
    expect(resultado.container).toBeEmptyDOMElement();
  });
});
