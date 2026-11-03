import type { ClienteDoPainel, PedidosDoCliente } from '../api/tipos';
import type { ResultadoDoEnvio } from '../api/email';
import { normalizar } from '../busca/normalizar';
import { normalizarCnpj } from '../pedido/cnpj';
import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '../precos/categorias';
import { dataCurta } from '../texto/datas';
import { plural } from '../texto/plural';

/** Os pedidos de cadastro esperando a loja, do mais antigo para o mais novo. */
export function pedidosPendentes(clientes: readonly ClienteDoPainel[]): ClienteDoPainel[] {
  return clientes.filter((c) => c.situacao === 'pendente').sort((a, b) => a.id - b.id);
}

/**
 * Os clientes aprovados (ativos e bloqueados), em ordem alfabética, que batem com a busca: por razão social, nome fantasia,
 * e-mail ou CNPJ (com ou sem pontuação), sem ligar para acentos e maiúsculas.
 */
export function clientesDaLista(clientes: readonly ClienteDoPainel[], busca: string): ClienteDoPainel[] {
  const termo = normalizar(busca);
  const cnpj = normalizarCnpj(busca);
  return clientes
    .filter((c) => c.situacao !== 'pendente')
    .filter(({ dados }) => {
      if (!termo) return true;
      const textos = [dados.razaoSocial, dados.nomeFantasia, dados.email].map(normalizar);
      return textos.some((t) => t.includes(termo)) || (cnpj.length >= 2 && dados.cnpj.includes(cnpj));
    })
    .sort((a, b) => a.dados.razaoSocial.localeCompare(b.dados.razaoSocial, 'pt-BR'));
}

/** As razões sociais dos outros clientes com o mesmo CNPJ (spec §7.2: é permitido, mas a loja precisa saber). */
export function cnpjRepetidoEm(cliente: ClienteDoPainel, clientes: readonly ClienteDoPainel[]): string[] {
  return clientes.filter((c) => c.id !== cliente.id && c.dados.cnpj === cliente.dados.cnpj).map((c) => c.dados.razaoSocial);
}

/** Na lista: "Último pedido: nº 42 · 03/11/2026", ou "Sem pedidos" (fase 8c). A data é a do horário da loja. */
export function textoDoUltimoPedido(pedidos: PedidosDoCliente | undefined): string {
  return pedidos ? `Último pedido: nº ${pedidos.ultimo.numero} · ${dataCurta(new Date(pedidos.ultimo.enviadoEm))}` : 'Sem pedidos';
}

/** Na ficha: "3 pedidos; o último, o nº 42, em 03/11/2026", ou que o cliente ainda não mandou nenhum. */
export function textoDosPedidos(pedidos: PedidosDoCliente | undefined): string {
  if (!pedidos) return 'Nenhum pedido enviado pelo site ainda.';
  return `${pedidos.quantidade} ${plural(pedidos.quantidade, 'pedido', 'pedidos')}; o último, o nº ${pedidos.ultimo.numero}, em ${dataCurta(new Date(pedidos.ultimo.enviadoEm))}`;
}

/** O complemento dos avisos das ações que mandam e-mail (spec §7.5: se falhar, a ação vale e a loja avisa pelo WhatsApp). */
export function textoDoEmail(resultado: ResultadoDoEnvio | undefined, email: string, qual: string): string {
  return resultado === 'enviado' ? `O e-mail ${qual} foi enviado para ${email}.` : 'O e-mail não foi enviado; avise o cliente pelo WhatsApp.';
}

const nome = (cliente: ClienteDoPainel) => cliente.dados.razaoSocial;

/** As frases que a tela mostra depois de cada ação. */
export const AVISOS = {
  aprovado: (c: ClienteDoPainel, categoria: CategoriaDePreco, email?: ResultadoDoEnvio) =>
    `${nome(c)} aprovado como ${NOME_DA_CATEGORIA[categoria]}. ${textoDoEmail(email, c.dados.email, 'de aprovação')}`,
  // A recusa apaga o pedido, e com ele o contato e o e-mail: se o e-mail falhar, este é o único lugar que diz quem avisar.
  recusado: (c: ClienteDoPainel, email?: ResultadoDoEnvio) =>
    `Pedido de ${nome(c)} recusado e apagado. ${
      email === 'enviado' ? textoDoEmail(email, c.dados.email, 'de recusa') : `O e-mail não foi enviado; avise ${c.dados.contato} (${c.dados.email}) pelo WhatsApp.`
    }`,
  cadastrado: (c: ClienteDoPainel, email?: ResultadoDoEnvio) =>
    `${nome(c)} cadastrado como ${NOME_DA_CATEGORIA[c.categoria ?? 'lojista']}. ${textoDoEmail(email, c.dados.email, 'de boas-vindas')}`,
  salvo: (c: ClienteDoPainel) => `Dados de ${nome(c)} salvos.`,
  bloqueado: (c: ClienteDoPainel) => `${nome(c)} bloqueado: não entra mais no site até ser desbloqueado.`,
  desbloqueado: (c: ClienteDoPainel) => `${nome(c)} desbloqueado.`,
  excluido: (c: ClienteDoPainel) => `${nome(c)} excluído.`,
};
