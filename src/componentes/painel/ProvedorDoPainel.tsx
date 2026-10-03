'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { criarClienteApi } from '@/lib/painel/api';
import { abrirArmazem, criarArmazemEmMemoria } from '@/lib/painel/armazem';
import { criarCentral, INSTANTANEO_INICIAL, type Central, type Instantaneo } from '@/lib/painel/central';
import { criarMemoriaDoNavegador } from '@/lib/painel/memoria';

/** A central do painel, ou `null` nos poucos milissegundos em que o IndexedDB ainda está abrindo. */
export const ContextoDaCentral = createContext<Central | null>(null);

/** Cria a central uma vez, abre o painel e guarda o rascunho quando a página vai embora. Fica no layout de `/admin`, então sobrevive à troca de tela. */
export function ProvedorDoPainel({ children }: { children: ReactNode }) {
  const [central, setCentral] = useState<Central | null>(null);

  useEffect(() => {
    let ativo = true;
    // Mesmo que o armazém falhe de um jeito que ninguém previu, o painel abre (com o rascunho só em memória).
    void abrirArmazem()
      .catch(() => criarArmazemEmMemoria())
      .then((armazem) => {
        if (!ativo) return;
        const nova = criarCentral({ api: criarClienteApi(), armazem, memoria: criarMemoriaDoNavegador() });
        setCentral(nova);
        void nova.iniciar();
      });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!central) return;
    const guardar = () => void central.salvarAgora();
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') guardar();
    };
    window.addEventListener('pagehide', guardar);
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      window.removeEventListener('pagehide', guardar);
      document.removeEventListener('visibilitychange', aoEsconder);
    };
  }, [central]);

  return <ContextoDaCentral.Provider value={central}>{children}</ContextoDaCentral.Provider>;
}

const semAssinatura = () => () => {};
const obterInicial = () => INSTANTANEO_INICIAL;

/** O estado do painel, sempre atual. Antes da central existir, é o "carregando". */
export function usePainel(): Instantaneo {
  const central = useContext(ContextoDaCentral);
  return useSyncExternalStore(central ? central.assinar : semAssinatura, central ? central.obter : obterInicial, obterInicial);
}

/** As ações do painel (editar, publicar…), ou `null` enquanto a central não abriu. */
export function useCentral(): Central | null {
  return useContext(ContextoDaCentral);
}
