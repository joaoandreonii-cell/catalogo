import type { ArmazemChaveValor } from './ambiente';

export type KvFalso = ArmazemChaveValor & {
  /** Quantas gravações (`put` e `delete`) já aconteceram: o plano gratuito dá 1.000 por dia. */
  gravacoes(): number;
  chaves(): string[];
};

/** KV em memória, com a regra do KV real de recusar validade com menos de 60 segundos. */
export function criarKvFalso(agora: () => number = () => Date.now()): KvFalso {
  const itens = new Map<string, { valor: string; expiraEmS: number | null }>();
  let gravacoes = 0;
  const vivo = (chave: string) => {
    const item = itens.get(chave);
    if (!item) return undefined;
    if (item.expiraEmS !== null && item.expiraEmS <= agora() / 1000) {
      itens.delete(chave);
      return undefined;
    }
    return item;
  };
  return {
    async get(chave) {
      return vivo(chave)?.valor ?? null;
    },
    async put(chave, valor, opcoes = {}) {
      const agoraS = agora() / 1000;
      const expiraEmS = opcoes.expiration ?? (opcoes.expirationTtl !== undefined ? agoraS + opcoes.expirationTtl : null);
      if (expiraEmS !== null && expiraEmS < agoraS + 60) throw new Error('KV: a validade precisa ser de pelo menos 60 segundos');
      gravacoes += 1;
      itens.set(chave, { valor, expiraEmS });
    },
    async delete(chave) {
      gravacoes += 1;
      itens.delete(chave);
    },
    gravacoes: () => gravacoes,
    chaves: () => [...itens.keys()].filter((c) => vivo(c)),
  };
}
