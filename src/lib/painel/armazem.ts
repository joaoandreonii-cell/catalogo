import type { Produto } from '../conteudo/esquemas';
import type { Rascunho } from './rascunho';

/** Onde o rascunho fica entre uma visita e outra (spec §9.5). A interface deixa os testes usarem a memória. */
export interface ArmazemRascunho {
  /** `false` quando o rascunho só existe até fechar a página (IndexedDB indisponível, como no modo privado). */
  readonly persistente: boolean;
  ler(): Promise<Rascunho | null>;
  gravar(rascunho: Rascunho): Promise<void>;
  limpar(): Promise<void>;
}

/**
 * A opção "Página inteira no PDF" saiu na fase 7c. O rascunho guardado antes dela leva `pdfPaginaInteira` em cada produto,
 * e o painel o compara com o publicado, que já não tem o campo: sem tirá-lo, um produto que voltou ao texto publicado
 * continuaria "alterado", e o que outra pessoa publicou igual viraria conflito.
 */
function semOCampoDaPaginaInteira(r: Rascunho): Rascunho {
  if (!Object.values(r.produtos).some((p) => p && 'pdfPaginaInteira' in p)) return r;
  const produtos = Object.fromEntries(
    Object.entries(r.produtos).map(([id, p]) => {
      if (!p || !('pdfPaginaInteira' in p)) return [id, p];
      const atual: Record<string, unknown> = { ...p };
      delete atual.pdfPaginaInteira;
      return [id, atual as unknown as Produto];
    }),
  );
  return { ...r, produtos };
}

/** O que se lê do disco só vale se tiver a forma de um rascunho desta versão: senão, é como se não houvesse rascunho. */
export function rascunhoLido(valor: unknown): Rascunho | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const r = valor as Partial<Rascunho>;
  const objeto = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (r.versao !== 1 || typeof r.baseSha !== 'string' || typeof r.iniciadoEm !== 'string') return null;
  if (!objeto(r.produtos) || !objeto(r.globais) || !objeto(r.fotos) || !objeto(r.shaOriginal)) return null;
  return semOCampoDaPaginaInteira(r as Rascunho);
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

/**
 * Uma escrita só está guardada quando a transação inteira termina (`oncomplete`). O `onsuccess` do pedido vem antes, e a
 * transação ainda pode ser abortada depois dele (cota cheia, por exemplo): aí a gravação falhou, e o painel tem de saber.
 */
function escrever(banco: IDBDatabase, fazer: (loja: IDBObjectStore) => void): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    const transacao = banco.transaction(LOJA, 'readwrite');
    transacao.oncomplete = () => resolver();
    transacao.onabort = () => rejeitar(transacao.error ?? new Error('A gravação do rascunho foi abortada'));
    transacao.onerror = () => rejeitar(transacao.error ?? new Error('A gravação do rascunho falhou'));
    fazer(transacao.objectStore(LOJA));
  });
}

/** O rascunho no IndexedDB, numa chave só. As fotos novas (`Blob`) vão junto, porque o IndexedDB as guarda como são. */
export function criarArmazemIndexedDb(banco: IDBDatabase): ArmazemRascunho {
  return {
    persistente: true,
    async ler() {
      return rascunhoLido(await esperar(banco.transaction(LOJA, 'readonly').objectStore(LOJA).get(CHAVE)));
    },
    gravar(rascunho) {
      return escrever(banco, (loja) => loja.put(rascunho, CHAVE));
    },
    limpar() {
      return escrever(banco, (loja) => loja.delete(CHAVE));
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
