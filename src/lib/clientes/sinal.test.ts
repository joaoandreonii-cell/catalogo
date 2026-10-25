// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_SINAL, criarArmazemDoSinal } from './sinal';

beforeEach(() => localStorage.clear());

describe('o sinal de quem entrou', () => {
  it('quem não entrou não tem sinal; entrar grava só o nome; sair apaga', () => {
    const sinal = criarArmazemDoSinal(() => localStorage);
    expect(sinal.obter()).toBeNull();
    sinal.gravar('Boa Vista Agro');
    expect(sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
    expect(localStorage.getItem(CHAVE_DO_SINAL)).toBe('{"nome":"Boa Vista Agro"}');
    sinal.apagar();
    expect([sinal.obter(), localStorage.getItem(CHAVE_DO_SINAL)]).toEqual([null, null]);
    expect(sinal.obterServidor()).toBeNull();
  });

  it('um sinal estragado no navegador vale como "não entrou"', () => {
    for (const texto of ['{', '{"nome":""}', '{"nome":42}', 'null']) {
      localStorage.setItem(CHAVE_DO_SINAL, texto);
      expect([texto, criarArmazemDoSinal(() => localStorage).obter()]).toEqual([texto, null]);
    }
  });

  it('avisa quem assina, também quando outra aba entra ou sai', () => {
    const sinal = criarArmazemDoSinal(() => localStorage);
    const ouvinte = vi.fn();
    const cancelar = sinal.assinar(ouvinte);
    sinal.gravar('Loja');
    localStorage.setItem(CHAVE_DO_SINAL, '{"nome":"Outra aba"}');
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_DO_SINAL }));
    expect(sinal.obter()).toEqual({ nome: 'Outra aba' });
    expect(ouvinte).toHaveBeenCalledTimes(2);
    cancelar();
  });

  it('sem localStorage (modo privado), o sinal vive só na página e nada quebra', () => {
    const sinal = criarArmazemDoSinal(() => {
      throw new Error('SecurityError');
    });
    sinal.gravar('Loja');
    expect(sinal.obter()).toEqual({ nome: 'Loja' });
    sinal.apagar();
    expect(sinal.obter()).toBeNull();
  });
});
