import type { Rascunho } from './rascunho';

/** Onde o rascunho fica entre uma visita e outra (spec §9.5). A interface deixa os testes usarem a memória. */
export interface ArmazemRascunho {
  /** `false` quando o rascunho só existe até fechar a página (IndexedDB indisponível, como no modo privado). */
  readonly persistente: boolean;
  ler(): Promise<Rascunho | null>;
  gravar(rascunho: Rascunho): Promise<void>;
  limpar(): Promise<void>;
}

/** O que se lê do disco só vale se tiver a forma de um rascunho desta versão: senão, é como se não houvesse rascunho. */
export function rascunhoLido(valor: unknown): Rascunho | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const r = valor as Partial<Rascunho>;
  const objeto = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (r.versao !== 1 || typeof r.baseSha !== 'string' || typeof r.iniciadoEm !== 'string') return null;
  if (!objeto(r.produtos) || !objeto(r.globais) || !objeto(r.fotos) || !objeto(r.shaOriginal)) return null;
  return r as Rascunho;
}

export function criarArmazemEmMemoria(inicial: Rascunho | null = null): ArmazemRascunho {
  let guardado = inicial;
  return {
    persistente: false,
    async ler() {
      return guardado;
    },
    async gravar(rascunho) {
      guardado = rascunho;
    },
    async limpar() {
      guardado = null;
    },
  };
}

const BANCO = 'ra-painel';
const LOJA = 'rascunho';
const CHAVE = 'atual';

function esperar<T>(pedido: IDBRequest<T>): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
  });
}

function abrirBanco(fabrica: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = fabrica.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA);
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
    pedido.onblocked = () => rejeitar(new Error('IndexedDB bloqueado'));
  });
}

/** O rascunho no IndexedDB, numa chave só. As fotos novas (`Blob`) vão junto, porque o IndexedDB as guarda como são. */
export function criarArmazemIndexedDb(banco: IDBDatabase): ArmazemRascunho {
  const loja = (modo: IDBTransactionMode) => banco.transaction(LOJA, modo).objectStore(LOJA);
  return {
    persistente: true,
    async ler() {
      return rascunhoLido(await esperar(loja('readonly').get(CHAVE)));
    },
    async gravar(rascunho) {
      await esperar(loja('readwrite').put(rascunho, CHAVE));
    },
    async limpar() {
      await esperar(loja('readwrite').delete(CHAVE));
    },
  };
}

/** O armazém do navegador: IndexedDB se funcionar (e se aceitar uma gravação de teste), senão a memória. */
export async function abrirArmazem(fabrica?: IDBFactory): Promise<ArmazemRascunho> {
  try {
    // Em alguns navegadores (dados do site bloqueados), até ler `indexedDB` lança: por isso a leitura fica dentro do `try`.
    const usada = fabrica ?? globalThis.indexedDB;
    if (!usada) return criarArmazemEmMemoria();
    const armazem = criarArmazemIndexedDb(await abrirBanco(usada));
    await armazem.ler();
    return armazem;
  } catch {
    return criarArmazemEmMemoria();
  }
}
