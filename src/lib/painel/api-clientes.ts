import type { ListaDeClientes, PedidoSalvarCliente, RespostaDeCliente } from '../api/tipos';
import type { CategoriaDePreco } from '../precos/categorias';
import { lerJsonDaApi, pedirNaApi, type Buscar } from './api';

/** A API da tela Clientes (spec da fase 8, §7.5): cada ação grava no banco na hora, sem Publicar. */
export type ApiDeClientes = {
  lista(): Promise<ListaDeClientes>;
  salvar(pedido: PedidoSalvarCliente): Promise<RespostaDeCliente>;
  aprovar(id: number, categoria: CategoriaDePreco): Promise<RespostaDeCliente>;
  recusar(id: number): Promise<RespostaDeCliente>;
  bloquear(id: number, bloqueado: boolean): Promise<RespostaDeCliente>;
  excluir(id: number): Promise<void>;
};

export function criarApiDeClientes(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ApiDeClientes {
  const postar = async (acao: string, corpo: unknown) => lerJsonDaApi<RespostaDeCliente>(await pedirNaApi(buscar, 'POST', `/api/clientes/${acao}`, corpo));
  return {
    lista: async () => lerJsonDaApi<ListaDeClientes>(await pedirNaApi(buscar, 'GET', '/api/clientes/lista')),
    salvar: (pedido) => postar('salvar', pedido),
    aprovar: (id, categoria) => postar('aprovar', { id, categoria }),
    recusar: (id) => postar('recusar', { id }),
    bloquear: (id, bloqueado) => postar('bloquear', { id, bloqueado }),
    async excluir(id) {
      await pedirNaApi(buscar, 'POST', '/api/clientes/excluir', { id });
    },
  };
}
