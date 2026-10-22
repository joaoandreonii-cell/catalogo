import { describe, expect, it } from 'vitest';
import { abrirArmazem, criarArmazemEmMemoria, rascunhoLido } from './armazem';
import { definirProduto, normalizar, rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

const base = baseDeConteudo();
const coleira = base.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
const comAlteracao = definirProduto(rascunhoVazio(base, new Date('2026-10-03T12:00:00Z')), base, { ...coleira, nome: 'Coleira Nova' });

/**
 * Um IndexedDB de mentira com o mínimo que o armazém usa: uma loja, `get`, `put` e `delete` assíncronos, e a transação, que
 * termina (ou é abortada) só depois dos pedidos, como no navegador. `eventos` guarda a ordem em que tudo aconteceu.
 */
function fabricaFalsa(opcoes: { falhaAoAbrir?: boolean; falhaNoGet?: boolean; abortaAoGravar?: boolean } = {}) {
  const dados = new Map<IDBValidKey, unknown>();
  const eventos: string[] = [];
  const transacao = (modo: IDBTransactionMode) => {
    const t = { error: null } as unknown as { -readonly [K in keyof IDBTransaction]: IDBTransaction[K] };
    const requisicao = <T>(nome: string, fazer: () => T): IDBRequest<T> => {
      const r = {} as IDBRequest<T>;
      queueMicrotask(() => {
        try {
          (r as { result: T }).result = fazer();
          eventos.push(`${nome}:sucesso`);
          r.onsuccess?.(new Event('success'));
        } catch (e) {
          (r as { error: unknown }).error = e;
          r.onerror?.(new Event('error'));
        }
        // A transação só termina depois que os pedidos dela terminam; com a cota cheia, ela é abortada mesmo com o pedido aceito.
        setTimeout(() => {
          if (modo === 'readwrite' && opcoes.abortaAoGravar) {
            t.error = new DOMException('Sem espaço para guardar', 'QuotaExceededError');
            eventos.push(`${nome}:transação abortada`);
            t.onabort?.(new Event('abort'));
            return;
          }
          eventos.push(`${nome}:transação completa`);
          t.oncomplete?.(new Event('complete'));
        }, 0);
      });
      return r;
    };
    const loja = {
      get: (chave: IDBValidKey) =>
        requisicao('get', () => {
          if (opcoes.falhaNoGet) throw new Error('get falhou');
          return dados.get(chave);
        }),
      put: (valor: unknown, chave: IDBValidKey) => requisicao('put', () => (dados.set(chave, valor), chave)),
      delete: (chave: IDBValidKey) => requisicao('delete', () => void dados.delete(chave)),
    };
    t.objectStore = () => loja as unknown as IDBObjectStore;
    return t;
  };
  const banco = { transaction: (_loja: string, modo: IDBTransactionMode) => transacao(modo), createObjectStore: () => ({}) };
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
  return { fabrica, dados, eventos };
}

describe('rascunhoLido', () => {
  it('aceita um rascunho desta versão', () => {
    expect(rascunhoLido(comAlteracao)).toBe(comAlteracao);
  });

  it('tira "pdfPaginaInteira" dos produtos de um rascunho guardado antes da fase 7c: o produto igual ao publicado sai do rascunho', () => {
    const antigo = { ...comAlteracao, produtos: { ...comAlteracao.produtos, [coleira.id]: { ...coleira, pdfPaginaInteira: false } } };
    const lido = rascunhoLido(antigo)!;
    expect(lido.produtos[coleira.id]).not.toHaveProperty('pdfPaginaInteira');
    expect(lido.produtos[coleira.id]).toEqual(coleira);
    // O publicado já não tem o campo: com ele, o produto nunca pareceria igual a ele.
    expect(normalizar(lido, base).produtos).toEqual({});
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

  it('gravar e limpar só terminam quando a transação termina, não quando o pedido é aceito', async () => {
    const { fabrica, eventos } = fabricaFalsa();
    const armazem = await abrirArmazem(fabrica);
    await armazem.gravar(comAlteracao);
    expect(eventos.at(-1)).toBe('put:transação completa');
    await armazem.limpar();
    expect(eventos.at(-1)).toBe('delete:transação completa');
  });

  it('a transação abortada depois do pedido aceito (cota cheia) é uma gravação que falhou: o painel avisa que o rascunho não foi guardado', async () => {
    const armazem = await abrirArmazem(fabricaFalsa({ abortaAoGravar: true }).fabrica);
    await expect(armazem.gravar(comAlteracao)).rejects.toMatchObject({ name: 'QuotaExceededError' });
    await expect(armazem.limpar()).rejects.toMatchObject({ name: 'QuotaExceededError' });
  });

  it('sem IndexedDB, ou com ele falhando (modo privado), cai para a memória sem erro', async () => {
    expect((await abrirArmazem(undefined)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaAoAbrir: true }).fabrica)).persistente).toBe(false);
    expect((await abrirArmazem(fabricaFalsa({ falhaNoGet: true }).fabrica)).persistente).toBe(false);
  });
});
