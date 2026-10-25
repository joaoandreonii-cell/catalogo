/** A chave do sinal de "entrou" no localStorage (spec da fase 8, §7.4). */
export const CHAVE_DO_SINAL = 'pc-cliente-v1';

/** O que o navegador guarda de quem entrou: só o nome de exibição. O resto da conta vem da API, e os preços nunca ficam aqui. */
export type Sinal = { nome: string };

type Ouvinte = () => void;

export type ArmazemDoSinal = {
  assinar: (ouvinte: Ouvinte) => () => void;
  /** O sinal atual (o mesmo objeto enquanto nada muda), ou `null` para quem não entrou. */
  obter: () => Sinal | null;
  /** No HTML estático e na hidratação, ninguém entrou. */
  obterServidor: () => Sinal | null;
  gravar: (nome: string) => void;
  /** Sair, ou um 401 da API: o sinal some, e a página volta a ser a de quem não entrou. */
  apagar: () => void;
};

function lerSinal(texto: string | null): Sinal | null {
  if (!texto) return null;
  try {
    const valor = JSON.parse(texto) as Partial<Sinal> | null;
    return typeof valor?.nome === 'string' && valor.nome.trim() ? { nome: valor.nome.trim().slice(0, 120) } : null;
  } catch {
    return null;
  }
}

/**
 * Sem o sinal, a página não chama a API: o visitante anônimo não paga nada pela área do cliente (spec §7.4). O sinal pode estar
 * velho (a sessão acabou em outro aparelho): a primeira chamada que der 401 o apaga.
 */
export function criarArmazemDoSinal(obterArmazenamento: () => Storage | null): ArmazemDoSinal {
  const ouvintes = new Set<Ouvinte>();
  let atual: Sinal | null = null;
  let textoLido: string | null | undefined;

  const armazenamento = () => {
    try {
      return obterArmazenamento();
    } catch {
      return null;
    }
  };

  function sincronizar(): Sinal | null {
    let texto: string | null = null;
    try {
      texto = armazenamento()?.getItem(CHAVE_DO_SINAL) ?? null;
    } catch {
      texto = null;
    }
    if (texto !== textoLido) {
      textoLido = texto;
      atual = lerSinal(texto);
    }
    return atual;
  }

  const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

  function aoMudarEmOutraAba(evento: StorageEvent) {
    if (evento.key !== null && evento.key !== CHAVE_DO_SINAL) return;
    const antes = atual;
    if (sincronizar() !== antes) avisar();
  }

  function escrever(texto: string | null) {
    try {
      const local = armazenamento();
      if (texto === null) local?.removeItem(CHAVE_DO_SINAL);
      else local?.setItem(CHAVE_DO_SINAL, texto);
    } catch {
      // Sem localStorage (modo privado, cota cheia), o sinal vive só nesta página.
    }
    textoLido = texto;
    atual = lerSinal(texto);
    avisar();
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
    obter: () => (textoLido === undefined ? sincronizar() : atual),
    obterServidor: () => null,
    gravar: (nome) => escrever(JSON.stringify({ nome })),
    apagar: () => escrever(null),
  };
}

export const armazemDoSinal = criarArmazemDoSinal(() => (typeof window === 'undefined' ? null : window.localStorage));
