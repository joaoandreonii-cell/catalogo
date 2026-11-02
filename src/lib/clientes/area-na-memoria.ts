import type { ContaDoCliente, PrecosDoCliente } from '../api/tipos';
import { criarApiDoSite, type ApiDoSite } from './api-do-site';
import { armazemDoSinal, type ArmazemDoSinal, type Sinal } from './sinal';

/**
 * O que o site sabe de quem entrou, só na memória da página (spec da fase 8, §7.7): os preços da categoria dele e os dados da
 * conta. Nada disso vai para o localStorage (só o sinal com o nome vai), para não ficar num computador compartilhado depois de
 * "Sair". `anonimo`: não entrou, e nenhuma chamada à API é feita.
 */
export type AreaDoCliente =
  | { estado: 'anonimo' }
  | { estado: 'carregando' }
  | { estado: 'erro' }
  | { estado: 'pronto'; precos: PrecosDoCliente; conta: ContaDoCliente };

/** Os preços carregados valem por 5 minutos nas páginas do produto; a página do pedido renova sempre que abre. */
export const VALIDADE_NA_MEMORIA_MS = 5 * 60 * 1000;

/** Sem resposta depois disto, a busca vira "erro": a página do pedido não fica sem o envio por causa de uma conexão que não responde. */
export const TEMPO_LIMITE_MS = 10_000;

const ANONIMO: AreaDoCliente = { estado: 'anonimo' };
const CARREGANDO: AreaDoCliente = { estado: 'carregando' };
const ERRO: AreaDoCliente = { estado: 'erro' };

export type ArmazemDaArea = {
  assinar: (ouvinte: () => void) => () => void;
  /** A situação de agora (o mesmo objeto enquanto nada muda). Sem sinal de quem entrou, é sempre `anonimo`. */
  obter: () => AreaDoCliente;
  /** No HTML estático e na hidratação, ninguém entrou. */
  obterServidor: () => AreaDoCliente;
  /** Busca os preços e a conta. Junta pedidos ao mesmo tempo; `renovar` ignora o que já está na memória (mas o mostra até chegar o novo). */
  carregar: (opcoes?: { renovar?: boolean }) => Promise<void>;
  /** "Tentar de novo" depois de um erro. */
  recarregar: () => Promise<void>;
};

type Opcoes = { api: ApiDoSite; sinal: ArmazemDoSinal; agora?: () => number };

export function criarArmazemDaArea({ api, sinal, agora = () => Date.now() }: Opcoes): ArmazemDaArea {
  const ouvintes = new Set<() => void>();
  let dados: AreaDoCliente | null = null;
  let carregadoEm = 0;
  let emVoo: Promise<void> | null = null;
  /** De quem são `dados` e `emVoo`: o objeto do sinal muda a cada entrada, saída ou gravação, mesmo sem passar por "ninguém". */
  let sinalDosDados: Sinal | null = null;
  /** Sobe quando o sinal some: o que ainda estava a caminho de quem saiu não é guardado. */
  let geracao = 0;
  let cancelarSinal: (() => void) | null = null;

  const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

  function esquecer() {
    dados = null;
    carregadoEm = 0;
    emVoo = null;
    geracao += 1;
  }

  function obter(): AreaDoCliente {
    const atual = sinal.obter();
    if (!atual) {
      if (dados !== null || emVoo !== null) esquecer();
      return ANONIMO;
    }
    // Sair e entrar como outra pessoa (ou outra aba, ou a conta salva) troca o sinal sem que nenhuma tela esteja olhando: o que
    // estava na memória era da pessoa anterior.
    if ((dados !== null || emVoo !== null) && atual !== sinalDosDados) esquecer();
    return dados ?? CARREGANDO;
  }

  async function carregar({ renovar = false }: { renovar?: boolean } = {}): Promise<void> {
    if (obter().estado === 'anonimo') return;
    if (emVoo) return emVoo;
    if (!renovar && dados?.estado === 'pronto' && agora() - carregadoEm < VALIDADE_NA_MEMORIA_MS) return;
    const minha = geracao;
    const meuSinal = sinal.obter();
    sinalDosDados = meuSinal;
    let descartada = false;
    /** O resultado só vale para quem pediu: se saiu, ou se entrou outra pessoa (outro sinal), ele é jogado fora. */
    const aindaVale = () => {
      const atual = sinal.obter();
      if (geracao === minha && atual === meuSinal) return true;
      if (geracao === minha && atual) esquecer();
      descartada = true;
      return false;
    };
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const semResposta = new Promise<never>((_, rejeitar) => {
      relogio = setTimeout(() => rejeitar(new Error('sem resposta')), TEMPO_LIMITE_MS);
    });
    const busca = (async () => {
      try {
        const [precos, conta] = await Promise.race([Promise.all([api.precos(), api.conta()]), semResposta]);
        if (!aindaVale()) return;
        dados = { estado: 'pronto', precos, conta };
        carregadoEm = agora();
      } catch {
        // Um 401 já apagou o sinal (a loja bloqueou, ou a sessão acabou): a página vira a de quem não entrou. Qualquer outra falha
        // (inclusive passar do tempo limite) deixa o que já estava na memória, ou vira "erro" quando não havia nada.
        if (!aindaVale()) return;
        if (dados?.estado !== 'pronto') dados = ERRO;
      } finally {
        clearTimeout(relogio);
        if (geracao === minha) emVoo = null;
        avisar();
        // Quem está olhando a página não tem como pedir de novo (o efeito do gancho só roda quando entra ou sai): a busca descartada
        // é refeita para a pessoa que está lá agora.
        if (descartada && ouvintes.size > 0 && emVoo === null && sinal.obter()) void carregar();
      }
    })();
    emVoo = busca;
    if (dados?.estado === 'erro') {
      dados = null;
      avisar();
    }
    return busca;
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      if (ouvintes.size === 1) {
        // Entrar, sair ou um 401 em qualquer lugar muda o sinal: a situação muda junto.
        cancelarSinal = sinal.assinar(() => {
          obter();
          avisar();
        });
      }
      return () => {
        ouvintes.delete(ouvinte);
        if (ouvintes.size === 0) {
          cancelarSinal?.();
          cancelarSinal = null;
        }
      };
    },
    obter,
    obterServidor: () => ANONIMO,
    carregar,
    recarregar: () => carregar({ renovar: true }),
  };
}

export const armazemDaArea = criarArmazemDaArea({ api: criarApiDoSite(), sinal: armazemDoSinal });
