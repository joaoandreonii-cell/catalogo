import { lerPedidoSalvo, pedidoVazio, type Pedido } from './pedido';

/** Chave do pedido no localStorage (spec §8.7). */
export const CHAVE_PEDIDO = 'ra-pedido-v1';

type Ouvinte = () => void;

export type ArmazemPedido = {
  /** Para o useSyncExternalStore: avisa as mudanças feitas nesta aba e nas outras. */
  assinar: (ouvinte: Ouvinte) => () => void;
  /** O pedido atual: o mesmo objeto enquanto nada muda. */
  obter: () => Pedido;
  /** No servidor e na hidratação o pedido é sempre vazio, porque o HTML é estático. */
  obterServidor: () => Pedido;
  /** Relê o armazenamento (outra aba pode ter gravado), aplica a transformação, grava e avisa. */
  atualizar: (transformar: (pedido: Pedido) => Pedido) => Pedido;
  /** false quando o localStorage falhou: o pedido vive só em memória e some ao fechar a página. */
  persistente: () => boolean;
  /** Só para testes: esquece o pedido em memória e volta a ler do armazenamento. */
  esquecer: () => void;
};

export function criarArmazemPedido(obterArmazenamento: () => Storage | null): ArmazemPedido {
  const vazio = pedidoVazio();
  const ouvintes = new Set<Ouvinte>();
  let atual: Pedido | null = null;
  let textoLido: string | null = null;
  let disponivel = true;

  function armazenamento(): Storage | null {
    if (!disponivel) return null;
    try {
      const encontrado = obterArmazenamento();
      if (!encontrado) disponivel = false;
      return encontrado;
    } catch {
      disponivel = false;
      return null;
    }
  }

  /** Lê o armazenamento; se o texto não mudou, devolve o mesmo objeto. Sem armazenamento, fica a memória. */
  function sincronizar(): Pedido {
    const local = armazenamento();
    if (local) {
      try {
        const texto = local.getItem(CHAVE_PEDIDO);
        if (atual === null || texto !== textoLido) {
          textoLido = texto;
          atual = lerPedidoSalvo(texto);
        }
        return atual;
      } catch {
        disponivel = false;
      }
    }
    atual ??= pedidoVazio();
    return atual;
  }

  function gravar(pedido: Pedido) {
    const local = armazenamento();
    if (!local) return;
    const texto = JSON.stringify(pedido);
    try {
      local.setItem(CHAVE_PEDIDO, texto);
      textoLido = texto;
    } catch {
      disponivel = false;
    }
  }

  function avisar() {
    for (const ouvinte of ouvintes) ouvinte();
  }

  function aoMudarEmOutraAba(evento: StorageEvent) {
    // key null: a outra aba chamou localStorage.clear().
    if (evento.key !== null && evento.key !== CHAVE_PEDIDO) return;
    const antes = atual;
    if (sincronizar() !== antes) avisar();
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      if (ouvintes.size === 1) window.addEventListener('storage', aoMudarEmOutraAba);
      return () => {
        ouvintes.delete(ouvinte);
        if (ouvintes.size === 0) window.removeEventListener('storage', aoMudarEmOutraAba);
      };
    },
    obter: () => atual ?? sincronizar(),
    obterServidor: () => vazio,
    atualizar(transformar) {
      const antes = atual;
      const base = sincronizar();
      const novo = transformar(base);
      if (novo !== base) {
        atual = novo;
        gravar(novo);
      }
      if (novo !== antes) avisar();
      return novo;
    },
    persistente() {
      if (atual === null) sincronizar();
      return disponivel;
    },
    esquecer() {
      atual = null;
      textoLido = null;
      disponivel = true;
    },
  };
}

/** O pedido do site: um por navegador, no localStorage. */
export const armazemPedido = criarArmazemPedido(() => (typeof window === 'undefined' ? null : window.localStorage));
