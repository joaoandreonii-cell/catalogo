// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDoPainel, usePainel } from './ProvedorDoPainel';

function Sonda() {
  const { fase, mensagemDeErro } = usePainel();
  return <p>{fase === 'erro' ? `erro: ${mensagemDeErro}` : fase}</p>;
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const nome of ['indexedDB', 'localStorage']) Reflect.deleteProperty(window, nome);
});

describe('ProvedorDoPainel', () => {
  it('com o armazenamento do navegador bloqueado (ler indexedDB e localStorage lança), o painel abre em vez de ficar em "carregando"', async () => {
    for (const nome of ['indexedDB', 'localStorage']) {
      Object.defineProperty(window, nome, {
        configurable: true,
        get() {
          throw new Error('SecurityError');
        },
      });
    }
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    render(
      <ProvedorDoPainel>
        <Sonda />
      </ProvedorDoPainel>,
    );
    expect(await screen.findByText(/^erro: Sem conexão com o servidor/)).toBeInTheDocument();
  });
});
