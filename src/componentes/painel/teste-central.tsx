import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { ClienteApi } from '@/lib/painel/api';
import { criarArmazemEmMemoria, type ArmazemRascunho } from '@/lib/painel/armazem';
import { criarCentral, type Central, type DependenciasDaCentral } from '@/lib/painel/central';
import { criarMemoriaEmMemoria } from '@/lib/painel/memoria';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { ContextoDaCentral } from './ProvedorDoPainel';

type Opcoes = {
  /** `false` deixa a sessão fechada (a central abre em "sem-sessao"). */
  entrar?: boolean;
  acompanhamento?: DependenciasDaCentral['acompanhamento'];
  servidor?: ServidorDeTeste;
  /** Troca o cliente da API (para simular falhas). */
  api?: ClienteApi;
  armazem?: ArmazemRascunho;
  /** `false` não abre a central antes de mostrar a tela. */
  abrir?: boolean;
};

/** Só para os testes de componente: um painel de verdade (a API real sobre o GitHub simulado), já aberto, e a tela dentro dele. */
export async function renderizarNoPainel(
  tela: ReactElement,
  opcoes: Opcoes = {},
): Promise<{ central: Central; servidor: ServidorDeTeste; armazem: ArmazemRascunho; resultado: ReturnType<typeof render> }> {
  const servidor = opcoes.servidor ?? (await criarServidorDeTeste());
  if (opcoes.entrar !== false) await servidor.entrar();
  // O armazém dos testes finge ser o IndexedDB (persistente), para os avisos de "rascunho não guardado" não aparecerem sem querer.
  const armazem = opcoes.armazem ?? { ...criarArmazemEmMemoria(), persistente: true };
  const central = criarCentral({
    api: opcoes.api ?? servidor.api,
    armazem,
    memoria: criarMemoriaEmMemoria(),
    atrasoDaGravacaoMs: 0,
    acompanhamento: opcoes.acompanhamento ?? { intervaloMs: 10, limiteMs: 1_000, esperar: (ms) => new Promise((r) => setTimeout(r, ms)), relogioMs: () => Date.now() },
  });
  if (opcoes.abrir !== false) await central.iniciar();
  const resultado = render(<ContextoDaCentral.Provider value={central}>{tela}</ContextoDaCentral.Provider>);
  return { central, servidor, armazem, resultado };
}
