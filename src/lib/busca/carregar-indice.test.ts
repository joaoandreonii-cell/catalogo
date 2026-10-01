import { afterEach, describe, expect, it, vi } from 'vitest';
import { carregarIndice, limparCacheIndice } from './carregar-indice';

const CATALOGO = { versao: 1, geradoEm: '2026-10-01T12:00:00.000Z', produtos: [], pdfs: [] };
const resposta = (ok: boolean) => ({ ok, status: ok ? 200 : 404, json: async () => CATALOGO }) as Response;

describe('carregarIndice', () => {
  afterEach(() => limparCacheIndice());

  it('baixa /catalogo.json uma vez só', async () => {
    const buscarArquivo = vi.fn(async (_url: string) => resposta(true));
    await carregarIndice(buscarArquivo);
    await expect(carregarIndice(buscarArquivo)).resolves.toEqual(CATALOGO);
    expect(buscarArquivo).toHaveBeenCalledTimes(1);
    expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json');
  });

  it('depois de uma falha, tenta de novo na próxima chamada', async () => {
    const buscarArquivo = vi
      .fn(async (_url: string) => resposta(true))
      .mockResolvedValueOnce(resposta(false))
      .mockResolvedValueOnce(resposta(true));
    await expect(carregarIndice(buscarArquivo)).rejects.toThrow('HTTP 404');
    await expect(carregarIndice(buscarArquivo)).resolves.toEqual(CATALOGO);
    expect(buscarArquivo).toHaveBeenCalledTimes(2);
  });
});
