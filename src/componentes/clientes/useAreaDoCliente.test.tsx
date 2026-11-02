// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { criarArmazemDaArea, type ArmazemDaArea } from '@/lib/clientes/area-na-memoria';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { useAreaDoCliente } from './useAreaDoCliente';

function Situacao({ armazem, renovar }: { armazem: ArmazemDaArea; renovar?: boolean }) {
  const area = useAreaDoCliente({ armazem, renovar });
  return <p>{area.estado === 'pronto' ? `pronto ${Object.keys(area.precos).join(',')}` : area.estado}</p>;
}

describe('useAreaDoCliente', () => {
  it('quem não entrou continua anônimo, sem chamar a API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    render(<Situacao armazem={armazem} />);
    expect(screen.getByText('anonimo')).toBeInTheDocument();
    expect(buscar).not.toHaveBeenCalled();
  });

  it('quem entrou vê "carregando" e depois "pronto"; sair volta a anônimo', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite();
    const armazem = criarArmazemDaArea({ api: site.api, sinal: site.sinal });
    render(<Situacao armazem={armazem} />);
    await waitFor(() => expect(screen.getByText('pronto coleira-teste,cinto-teste')).toBeInTheDocument(), { timeout: 10_000 });
    await act(async () => site.sinal.apagar());
    expect(screen.getByText('anonimo')).toBeInTheDocument();
  });

  it('com renovar, busca de novo mesmo com os dados frescos na memória', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    await armazem.carregar();
    buscar.mockClear();
    render(<Situacao armazem={armazem} />);
    await act(async () => void (await Promise.resolve()));
    expect(buscar).not.toHaveBeenCalled();
    render(<Situacao armazem={armazem} renovar />);
    await waitFor(() => expect(buscar).toHaveBeenCalledTimes(2), { timeout: 10_000 });
  });
});
