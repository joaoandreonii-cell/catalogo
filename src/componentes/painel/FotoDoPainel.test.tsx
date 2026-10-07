// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroDaApi } from '@/lib/painel/api';
import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { FotoDoPainel } from './FotoDoPainel';
import { renderizarNoPainel } from './teste-central';

afterEach(() => vi.restoreAllMocks());

describe('FotoDoPainel', () => {
  it('foto publicada vem de /img/, em 400 px, com o commit que o site mostra (nunca o endereço que o site público usa)', async () => {
    const servidor = await criarServidorDeTeste();
    servidor.versaoNoAr.commit = 'c'.repeat(40);
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />, { servidor });
    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-400.webp?site=cccccccccccc');
  });

  it('sem o versao.json, a foto publicada vai com o commit do catálogo (continua fora do endereço do site público)', async () => {
    const servidor = await criarServidorDeTeste();
    const api = { ...servidor.api, versao: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />, { servidor, api });
    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
  });

  it('foto publicada cujo build ainda não terminou (sem arquivo em /img/) aparece como "processando"', async () => {
    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    fireEvent.error(screen.getByRole('img', { name: 'Coleira' }));
    const aviso = screen.getByRole('img', { name: 'Coleira (processando)' });
    expect(aviso).toHaveTextContent('Processando');
    expect(aviso).toHaveAttribute('data-estado', 'processando');
  });

  it('"Processando" some sozinho quando a publicação entra no ar: o endereço muda com o commit do site e a foto é pedida de novo', async () => {
    const { central, servidor } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
    fireEvent.error(screen.getByRole('img', { name: 'Coleira' }));
    expect(screen.getByRole('img', { name: 'Coleira (processando)' })).toBeInTheDocument();
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Nova' })));
    await act(async () => void (await central.publicar()));
    // O build terminou: o site passa a mostrar o commit da publicação.
    servidor.versaoNoAr.commit = servidor.github.cabeca();
    const foto = await screen.findByRole('img', { name: 'Coleira' });
    expect(foto).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
    expect(screen.queryByRole('img', { name: 'Coleira (processando)' })).toBeNull();
  });

  it('foto nova, só no rascunho, vem dos bytes guardados; e o endereço é liberado ao sair', async () => {
    const criar = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto-nova');
    const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const bytes = new Blob(['x']);
    const { central, servidor, resultado } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-99999999.jpg" alt="Nova" />);
    // Enquanto os bytes não estão no rascunho, a foto é tratada como publicada (e, sem arquivo em /img/, vira "processando").
    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', `/img/coleira-teste-99999999-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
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
