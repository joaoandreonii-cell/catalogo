/**
 * A publicação que está esperando o site (spec §9.5, passo 5): guardada à parte do rascunho, porque o rascunho já foi
 * limpo no commit. Assim, recarregar a página no meio da espera retoma o "Publicando…" de onde estava.
 */
export type PublicacaoEmCurso = { sha: string; tipo: 'publicacao' | 'restauracao'; desde: number };

export interface MemoriaDaPublicacao {
  ler(): PublicacaoEmCurso | null;
  gravar(emCurso: PublicacaoEmCurso): void;
  limpar(): void;
}

const CHAVE = 'ra-painel-publicando';

export function criarMemoriaEmMemoria(inicial: PublicacaoEmCurso | null = null): MemoriaDaPublicacao {
  let guardada = inicial;
  return {
    ler: () => guardada,
    gravar: (emCurso) => {
      guardada = emCurso;
    },
    limpar: () => {
      guardada = null;
    },
  };
}

function valida(valor: unknown): PublicacaoEmCurso | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { sha, tipo, desde } = valor as Partial<PublicacaoEmCurso>;
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) return null;
  if (tipo !== 'publicacao' && tipo !== 'restauracao') return null;
  if (typeof desde !== 'number' || !Number.isFinite(desde)) return null;
  return { sha, tipo, desde };
}

/** No `localStorage`. Se ele não funcionar (modo privado), a memória some ao recarregar e o painel segue sem ela. */
export function criarMemoriaDoNavegador(armazenamento?: Storage): MemoriaDaPublicacao {
  // Em alguns navegadores (dados do site bloqueados), até ler `localStorage` lança: a leitura fica dentro de cada `try`.
  const usado = () => armazenamento ?? globalThis.localStorage;
  return {
    ler() {
      try {
        return valida(JSON.parse(usado()?.getItem(CHAVE) ?? 'null'));
      } catch {
        return null;
      }
    },
    gravar(emCurso) {
      try {
        usado()?.setItem(CHAVE, JSON.stringify(emCurso));
      } catch {
        /* sem localStorage: a espera só vale enquanto a página estiver aberta */
      }
    },
    limpar() {
      try {
        usado()?.removeItem(CHAVE);
      } catch {
        /* idem */
      }
    },
  };
}
