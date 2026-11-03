import type { PedidoParaGravar } from '../api/tipos';

/** A chave dos envios no localStorage. */
export const CHAVE_DOS_ENVIOS = 'pc-envios-v1';
/** Um envio que não entrou no histórico é tentado de novo por até 24 horas (spec da fase 8, §8). */
export const VALIDADE_DO_ENVIO_PENDENTE_MS = 24 * 60 * 60 * 1000;
/** Mais envios pendentes que isto são um sinal de que a gravação não funciona: ficam os mais novos. */
export const MAXIMO_DE_ENVIOS = 5;

/**
 * Um pedido que foi para o WhatsApp, para o histórico (spec da fase 8, §8). Guarda só o que a pessoa montou: produtos e quantidades,
 * nunca preço nem valor (o servidor os calcula), e as observações enquanto o envio não entra no histórico.
 * - `pendente`: a gravação no histórico ainda não deu certo; vale tentar de novo por 24 horas.
 * - `gravado`: deu certo. Fica só para reenviar o mesmo pedido (por exemplo, depois de "Não, manter") com o mesmo identificador e não
 *   duplicar o histórico, até o pedido mudar, ser limpo ou passarem 24 horas (um pedido igual feito dias depois é outro pedido).
 */
export type EnvioSalvo = {
  identificador: string;
  /** A conta que enviou: só ela repete o envio, e outra conta no mesmo navegador nunca o vê. */
  email: string;
  itens: PedidoParaGravar['itens'];
  observacoes: string;
  /** Quando a pessoa tocou em enviar, em milissegundos desde 1970. */
  enviadoEm: number;
  estado: 'pendente' | 'gravado';
};

type Itens = PedidoParaGravar['itens'];

/** O mesmo pedido tem a mesma assinatura em qualquer ordem de produtos e de células. */
export function assinaturaDosItens(itens: Itens): string {
  return JSON.stringify(
    itens
      .map((item) => [item.produtoId, Object.entries(item.quantidades).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/** Um identificador novo: UUID quando o navegador oferece (só em páginas seguras), senão 128 bits aleatórios em hexadecimal. */
export function novoIdentificador(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export type ArmazemDeEnvios = {
  /**
   * Anota o envio que vai ser gravado, como pendente, e o devolve. O identificador é o do mesmo pedido já enviado por esta conta
   * (os mesmos produtos e quantidades), ou um novo. O que já foi gravado de outros pedidos deixa de ser lembrado.
   */
  registrar(email: string, itens: Itens, observacoes: string, agora: number): EnvioSalvo;
  /** A gravação deu certo: o envio sai dos pendentes. */
  marcarGravado(identificador: string): void;
  /** Os envios da conta que ainda não entraram no histórico e têm menos de 24 horas. Os vencidos são esquecidos. */
  pendentes(email: string, agora: number): EnvioSalvo[];
  /** O servidor recusou o pedido (nada dele está mais no catálogo): não adianta tentar de novo. */
  descartar(identificador: string): void;
  /** "Sim, limpar pedido": o que já foi gravado não precisa mais evitar duplicar. */
  esquecerGravados(): void;
  /** Sair e excluir a conta: nada do que ela mandou fica no navegador. */
  apagarTudo(): void;
};

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

function lerItens(valor: unknown): Itens | null {
  if (!Array.isArray(valor)) return null;
  const itens: Itens[number][] = [];
  for (const bruto of valor) {
    if (!ehObjeto(bruto) || typeof bruto.produtoId !== 'string' || !ehObjeto(bruto.quantidades)) return null;
    const quantidades: Record<string, number> = {};
    for (const [chave, n] of Object.entries(bruto.quantidades)) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) return null;
      quantidades[chave] = n;
    }
    itens.push({ produtoId: bruto.produtoId, quantidades });
  }
  return itens;
}

/** Lê o texto do localStorage sem confiar nele: o que não tem a forma de um envio é jogado fora. */
function lerEnvios(texto: string | null): EnvioSalvo[] {
  if (!texto) return [];
  let lista: unknown;
  try {
    lista = JSON.parse(texto);
  } catch {
    return [];
  }
  if (!Array.isArray(lista)) return [];
  return lista.flatMap((bruto): EnvioSalvo[] => {
    if (!ehObjeto(bruto)) return [];
    const itens = lerItens(bruto.itens);
    const { identificador, email, observacoes, enviadoEm, estado } = bruto;
    if (typeof identificador !== 'string' || typeof email !== 'string' || typeof observacoes !== 'string' || typeof enviadoEm !== 'number' || !itens) return [];
    if (estado !== 'pendente' && estado !== 'gravado') return [];
    return [{ identificador, email, itens, observacoes, enviadoEm, estado }];
  });
}

const venceu = (envio: EnvioSalvo, agora: number) => agora - envio.enviadoEm >= VALIDADE_DO_ENVIO_PENDENTE_MS;

export function criarArmazemDeEnvios(obterArmazenamento: () => Storage | null, gerarIdentificador: () => string = novoIdentificador): ArmazemDeEnvios {
  /** Sem localStorage (modo privado, cota cheia), os envios vivem só nesta página. */
  let naMemoria: EnvioSalvo[] = [];

  function ler(): EnvioSalvo[] {
    try {
      const local = obterArmazenamento();
      if (local) naMemoria = lerEnvios(local.getItem(CHAVE_DOS_ENVIOS));
    } catch {
      // fica o que a página já lembra
    }
    return naMemoria;
  }

  function gravar(lista: EnvioSalvo[]) {
    naMemoria = lista;
    try {
      const local = obterArmazenamento();
      if (!local) return;
      if (lista.length === 0) local.removeItem(CHAVE_DOS_ENVIOS);
      else local.setItem(CHAVE_DOS_ENVIOS, JSON.stringify(lista));
    } catch {
      // sem localStorage, o envio só é lembrado até a página fechar
    }
  }

  return {
    registrar(email, itens, observacoes, agora) {
      const vigentes = ler().filter((envio) => !venceu(envio, agora));
      const assinatura = assinaturaDosItens(itens);
      const igual = vigentes.find((envio) => envio.email === email && assinaturaDosItens(envio.itens) === assinatura);
      const envio: EnvioSalvo = { identificador: igual?.identificador ?? gerarIdentificador(), email, itens, observacoes, enviadoEm: agora, estado: 'pendente' };
      // Ficam os pendentes de outros pedidos (ainda esperam uma nova tentativa) e este envio; os gravados de outros pedidos saem.
      const outrosPendentes = vigentes.filter((e) => e.estado === 'pendente' && e.identificador !== envio.identificador);
      gravar([...outrosPendentes, envio].slice(-MAXIMO_DE_ENVIOS));
      return envio;
    },
    marcarGravado(identificador) {
      gravar(ler().map((envio) => (envio.identificador === identificador ? { ...envio, estado: 'gravado', observacoes: '' } : envio)));
    },
    pendentes(email, agora) {
      const vigentes = ler().filter((envio) => !venceu(envio, agora));
      if (vigentes.length !== ler().length) gravar(vigentes);
      return vigentes.filter((envio) => envio.estado === 'pendente' && envio.email === email);
    },
    descartar(identificador) {
      gravar(ler().filter((envio) => envio.identificador !== identificador));
    },
    esquecerGravados() {
      const todos = ler();
      const pendentes = todos.filter((envio) => envio.estado === 'pendente');
      // Sem nada gravado para esquecer, nem escreve: toda abertura do pedido vazio passa por aqui.
      if (pendentes.length !== todos.length) gravar(pendentes);
    },
    apagarTudo() {
      gravar([]);
    },
  };
}

/** Os envios do site: no localStorage do navegador. */
export const armazemDeEnvios = criarArmazemDeEnvios(() => (typeof window === 'undefined' ? null : window.localStorage));
