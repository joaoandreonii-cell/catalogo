import { describe, expect, it } from 'vitest';
import { criarMemoriaDoNavegador, criarMemoriaEmMemoria } from './memoria';

const EM_CURSO = { sha: 'a'.repeat(40), tipo: 'publicacao' as const, desde: 1_000 };

function armazenamentoFalso(): Storage & { itens: Map<string, string> } {
  const itens = new Map<string, string>();
  return {
    itens,
    getItem: (k: string) => itens.get(k) ?? null,
    setItem: (k: string, v: string) => void itens.set(k, v),
    removeItem: (k: string) => void itens.delete(k),
  } as unknown as Storage & { itens: Map<string, string> };
}

describe('memória da publicação em curso', () => {
  it('em memória: guarda, devolve e limpa', () => {
    const memoria = criarMemoriaEmMemoria();
    expect(memoria.ler()).toBeNull();
    memoria.gravar(EM_CURSO);
    expect(memoria.ler()).toEqual(EM_CURSO);
    memoria.limpar();
    expect(memoria.ler()).toBeNull();
  });

  it('no navegador: grava no localStorage numa chave só e lê de volta', () => {
    const armazenamento = armazenamentoFalso();
    const memoria = criarMemoriaDoNavegador(armazenamento);
    memoria.gravar({ ...EM_CURSO, tipo: 'restauracao' });
    expect([...armazenamento.itens.keys()]).toEqual(['ra-painel-publicando']);
    expect(memoria.ler()).toEqual({ ...EM_CURSO, tipo: 'restauracao' });
    memoria.limpar();
    expect(memoria.ler()).toBeNull();
  });

  it.each([
    ['texto que não é JSON', 'não é json'],
    ['sha curto', JSON.stringify({ ...EM_CURSO, sha: 'abc' })],
    ['sha com maiúsculas', JSON.stringify({ ...EM_CURSO, sha: 'A'.repeat(40) })],
    ['tipo desconhecido', JSON.stringify({ ...EM_CURSO, tipo: 'outra' })],
    ['sem data', JSON.stringify({ sha: EM_CURSO.sha, tipo: 'publicacao' })],
    ['um número', '7'],
  ])('ignora o que está guardado de forma estranha: %s', (_motivo, texto) => {
    const armazenamento = armazenamentoFalso();
    armazenamento.itens.set('ra-painel-publicando', texto);
    expect(criarMemoriaDoNavegador(armazenamento).ler()).toBeNull();
  });

  it('se só ler o localStorage já lançar (dados do site bloqueados), a memória do navegador não quebra', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      const memoria = criarMemoriaDoNavegador();
      expect(() => memoria.gravar(EM_CURSO)).not.toThrow();
      expect(memoria.ler()).toBeNull();
      expect(() => memoria.limpar()).not.toThrow();
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });

  it('sem localStorage, ou com ele lançando erro (modo privado), não quebra nada', () => {
    const semArmazenamento = criarMemoriaDoNavegador(undefined);
    expect(() => semArmazenamento.gravar(EM_CURSO)).not.toThrow();
    expect(semArmazenamento.ler()).toBeNull();
    const quebrado = {
      getItem: () => {
        throw new Error('negado');
      },
      setItem: () => {
        throw new Error('cota');
      },
      removeItem: () => {
        throw new Error('negado');
      },
    } as unknown as Storage;
    const memoria = criarMemoriaDoNavegador(quebrado);
    expect(() => memoria.gravar(EM_CURSO)).not.toThrow();
    expect(() => memoria.limpar()).not.toThrow();
    expect(memoria.ler()).toBeNull();
  });
});
