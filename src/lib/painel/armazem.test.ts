import { describe, expect, it } from 'vitest';
import { abrirArmazem, criarArmazemEmMemoria, rascunhoLido } from './armazem';
import { definirProduto, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

const base = baseDeConteudo();
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const comAlteracao = definirProduto(rascunhoVazio(base, new Date('2026-10-03T12:00:00Z')), base, { ...coleira, nome: 'Coleira Nova' });

/** Um IndexedDB de mentira com o mínimo que o armazém usa: uma loja, `get`, `put` e `delete` assíncronos. */
function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean } = {}) {
  const dados = new Map<IDBValidKey, unknown>();
  const requisicao = <T>(fazer: () => T): IDBRequest<T> => {
    const r = {} as IDBRequest<T>;
    queueMicrotask(() => {
      try {
        (r as { result: T }).result = fazer();
        r.onsuccess?.(new Event('success'));
      } catch (e) {
        (r as { error: unknown }).error = e;
        r.onerror?.(new Event('error'));
      }
    });
    return r;
  };
  const loja = {
    get: (chave: IDBValidKey) =>
      requisicao(() => {
        if (opcoes.falhaNoGet) throw new Error('get falhou');
        return dados.get(chave);
      }),
    put: (valor: unknown, chave: IDBValidKey) => requisicao(() => (dados.set(chave, valor), chave)),
    delete: (chave: IDBValidKey) => requisicao(() => void dados.delete(chave)),
  };
  const banco = { transaction: () => ({ objectStore: () => loja }), createObjectStore: () => loja };
  const fabrica = {
    open: () => {
      const r = {} as IDBOpenDBRequest;
      queueMicrotask(() => {
        if (opcoes.falhaAoAbrir) {
          (r as { error: unknown }).error = new Error('modo privado');
          r.onerror?.(new Event('error'));
          return;
        }
        (r as { result: unknown }).result = banco;
        r.onupgradeneeded?.({} as IDBVersionChangeEvent);
        r.onsuccess?.(new Event('success'));
      });
      return r;
    },
  } as unknown as IDBFactory;
  return { fabrica, dados };
}

describe('rascunhoLido', () => {
  it('aceita um rascunho desta versão', () => {
    expect(rascunhoLido(comAlteracao)).toBe(comAlteracao);
  });

  it.each([
    ['nada', undefined],
    ['null', null],
    ['texto', 'rascunho'],
    ['versão antiga', { ...comAlteracao, versao: 0 }],
    ['sem baseSha', { ...comAlteracao, baseSha: undefined }],
    ['produtos que não é objeto', { ...comAlteracao, produtos: [] }],
    ['fotos ausentes', { ...comAlteracao, fotos: undefined }],
    ['shaOriginal nulo', { ...comAlteracao, shaOriginal: null }],
  ])('descarta o que não é um rascunho: %s', (_motivo, valor) => {
    expect(rascunhoLido(valor)).toBeNull();
  });
});

describe('armazém em memória', () => {
  it('guarda, devolve e limpa; avisa que não é persistente', async () => {
    const armazem = criarArmazemEmMemoria();
    expect(armazem.persistente).toBe(false);
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    expect(await armazem.ler()).toBe(comAlteracao);
    await armazem.limpar();
    expect(await armazem.ler()).toBeNull();
  });

  it('pode começar com um rascunho', async () => {
    expect(await criarArmazemEmMemoria(comAlteracao).ler()).toBe(comAlteracao);
  });
});

describe('abrirArmazem (IndexedDB)', () => {
  it('com IndexedDB: persistente, numa chave só, e ignora o que não parece um rascunho', async () => {
    const { fabrica, dados } = fabricaFalsa();
    const armazem = await abrirArmazem(fabrica);
    expect(armazem.persistente).toBe(true);
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    expect([...dados.keys()]).toEqual(['atual']);
    expect(await armazem.ler()).toBe(comAlteracao);
    dados.set('atual', { lixo: true });
    expect(await armazem.ler()).toBeNull();
    await armazem.gravar(comAlteracao);
    await armazem.limpar();
    expect(await armazem.ler()).toBeNull();
  });

  it('se só ler o indexedDB já lançar (dados do site bloqueados), cai para a memória em vez de rejeitar', async () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      expect((await abrirArmazem()).persistente).toBe(false);
    } finally {
      if (original) Object.defineProperty(globalThis, 'indexedDB', original);
      else Reflect.deleteProperty(globalThis, 'indexedDB');
    }
  });

  it('sem IndexedDB, ou com ele falhando (modo privado), cai para a memória sem erro', async () => {
    expect((await abrirArmazem(undefined)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaAoAbrir: true }).fabrica)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaNoGet: true }).fabrica)).persistente).toBe(false);
  });
});
