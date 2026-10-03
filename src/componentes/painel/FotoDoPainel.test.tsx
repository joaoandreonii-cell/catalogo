// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
import { FotoDoPainel } from './FotoDoPainel';
import { renderizarNoPainel } from './teste-central';

afterEach(() => vi.restoreAllMocks());

describe('FotoDoPainel', () => {
  it('foto publicada vem de /img/, em 400 px', async () => {
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-400.webp');
  });

  it('foto publicada cujo build ainda não terminou (sem arquivo em /img/) aparece como "processando"', async () => {
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    fireEvent.error(screen.getByRole('img', { name: 'Coleira' }));
    const aviso = screen.getByRole('img', { name: 'Coleira (processando)' });
    expect(aviso).toHaveTextContent('Processando');
    expect(aviso).toHaveAttribute('data-estado', 'processando');
  });

  it('foto nova, só no rascunho, vem dos bytes guardados; e o endereço é liberado ao sair', async () => {
    const criar = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto-nova');
    const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const bytes = new Blob(['x']);
    const { central, resultado } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-99999999.jpg" alt="Nova" />);
    // Enquanto os bytes não estão no rascunho, a foto é tratada como publicada (e, sem arquivo em /img/, vira "processando").
    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', '/img/coleira-teste-99999999-400.webp');
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() =>
      central.editar((r, base) => definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', bytes), base, { ...coleira, fotos: [...coleira.fotos, { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] })),
    );
    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', 'blob:foto-nova');
    expect(criar).toHaveBeenCalledWith(bytes);
    resultado.unmount();
    expect(liberar).toHaveBeenCalledWith('blob:foto-nova');
  });
});
