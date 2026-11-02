import type { ContaDoCliente, PedidoDeCadastro, PedidoDeCodigo, PrecosDoCliente, RespostaEntrar } from '../api/tipos';
import type { DadosDoCliente } from './dados';
import { ErroDaApi, lerJsonDaApi, pedirNaApi, type Buscar } from '../painel/api';
import { armazemDoSinal, type ArmazemDoSinal } from './sinal';

export { ErroDaApi };

/** A API do cliente no site (spec da fase 8, §7.2 a §7.8), com os mesmos erros da do painel. */
export type ApiDoSite = {
  pedirCodigo(pedido: PedidoDeCodigo): Promise<void>;
  entrar(email: string, codigo: string): Promise<RespostaEntrar>;
  sair(): Promise<void>;
  pedirCadastro(pedido: PedidoDeCadastro): Promise<void>;
  conta(): Promise<ContaDoCliente>;
  /** Os preços da categoria de quem entrou, só os centavos (fase 8b3). Guardá-los é com `area-na-memoria.ts`, e só na memória. */
  precos(): Promise<PrecosDoCliente>;
  salvarDados(dados: DadosDoCliente, alteradoEm: string): Promise<ContaDoCliente>;
  excluirConta(): Promise<void>;
};

/**
 * Entrar grava o sinal no navegador; sair, excluir e qualquer 401 o apagam (a sessão acabou em outro lugar, ou a loja bloqueou).
 */
export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada, init), sinal: ArmazemDoSinal = armazemDoSinal): ApiDoSite {
  async function pedir(metodo: 'GET' | 'POST', rota: string, corpo?: unknown): Promise<Response> {
    try {
      return await pedirNaApi(buscar, metodo, `/api/cliente/${rota}`, corpo);
    } catch (e) {
      if (e instanceof ErroDaApi && e.status === 401) sinal.apagar();
      throw e;
    }
  }
  return {
    async pedirCodigo(pedido) {
      await pedir('POST', 'codigo', pedido);
    },
    async entrar(email, codigo) {
      const resposta = await lerJsonDaApi<RespostaEntrar>(await pedir('POST', 'entrar', { email, codigo }));
      sinal.gravar(resposta.nome);
      return resposta;
    },
    async sair() {
      await pedir('POST', 'sair', {});
      sinal.apagar();
    },
    async pedirCadastro(pedido) {
      await pedir('POST', 'cadastro', pedido);
    },
    conta: async () => lerJsonDaApi<ContaDoCliente>(await pedir('GET', 'conta')),
    precos: async () => lerJsonDaApi<PrecosDoCliente>(await pedir('GET', 'precos')),
    async salvarDados(dados, alteradoEm) {
      const conta = await lerJsonDaApi<ContaDoCliente>(await pedir('POST', 'dados', { dados, alteradoEm }));
      sinal.gravar(conta.nome);
      return conta;
    },
    async excluirConta() {
      await pedir('POST', 'excluir', {});
      sinal.apagar();
    },
  };
}
