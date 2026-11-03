import type { CopiaDoPedido } from '../pedido/copia';
import type { BancoD1 } from './ambiente';
import type { PaginaDePedidos, PedidoDoHistorico, PedidosDoCliente } from './tipos';

/** "Seus pedidos" mostra 20 por página (spec da fase 8, §8). */
export const PEDIDOS_POR_PAGINA = 20;

export type NovoPedido = { clienteId: number; identificador: string; enviadoEm: number; copia: CopiaDoPedido };

const iso = (ms: number) => new Date(ms).toISOString();

/**
 * Grava a cópia do pedido e devolve o número dele. O mesmo identificador do mesmo cliente grava por cima, com o mesmo número
 * (spec §8: reenviar não duplica). O reenvio é um `UPDATE` antes do `INSERT`, e não um `INSERT ... ON CONFLICT DO UPDATE`: no
 * SQLite o AUTOINCREMENT gasta um número a cada reenvio do segundo caso, e o histórico pularia números.
 */
export async function gravarPedido(db: BancoD1, pedido: NovoPedido): Promise<number> {
  const { copia } = pedido;
  const valores = [pedido.enviadoEm, copia.unidades, copia.total.centavos, copia.total.semPreco ? 1 : 0, JSON.stringify(copia)] as const;
  const atualizar = async () =>
    (
      await db
        .prepare('UPDATE pedidos SET enviado_em = ?, unidades = ?, total_centavos = ?, sem_preco = ?, copia = ? WHERE cliente_id = ? AND identificador = ? RETURNING numero')
        .bind(...valores, pedido.clienteId, pedido.identificador)
        .first<{ numero: number }>()
    )?.numero;
  const existente = await atualizar();
  if (existente !== undefined) return existente;
  try {
    const gravado = await db
      .prepare('INSERT INTO pedidos (cliente_id, identificador, enviado_em, unidades, total_centavos, sem_preco, copia) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING numero')
      .bind(pedido.clienteId, pedido.identificador, ...valores)
      .first<{ numero: number }>();
    return gravado!.numero;
  } catch (e) {
    // Dois envios do mesmo pedido ao mesmo tempo: o outro gravou entre o UPDATE e o INSERT. Este grava por cima.
    if (e instanceof Error && /UNIQUE constraint failed: pedidos\./.test(e.message)) {
      const numero = await atualizar();
      if (numero !== undefined) return numero;
    }
    throw e;
  }
}

type LinhaDaLista = { numero: number; enviado_em: number; unidades: number; total_centavos: number | null; sem_preco: number };

/** Os pedidos do cliente, do mais novo para o mais antigo. Uma página fora do limite vira a mais próxima. */
export async function listarPedidos(db: BancoD1, clienteId: number, pagina: number): Promise<PaginaDePedidos> {
  const total = (await db.prepare('SELECT count(*) AS total FROM pedidos WHERE cliente_id = ?').bind(clienteId).first<{ total: number }>())?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / PEDIDOS_POR_PAGINA));
  const atual = Math.min(Math.max(1, Math.trunc(pagina) || 1), paginas);
  const linhas = await db
    .prepare('SELECT numero, enviado_em, unidades, total_centavos, sem_preco FROM pedidos WHERE cliente_id = ? ORDER BY numero DESC LIMIT ? OFFSET ?')
    .bind(clienteId, PEDIDOS_POR_PAGINA, (atual - 1) * PEDIDOS_POR_PAGINA)
    .all<LinhaDaLista>();
  return {
    pedidos: linhas.results.map((l) => ({ numero: l.numero, enviadoEm: iso(l.enviado_em), unidades: l.unidades, total: { centavos: l.total_centavos, semPreco: l.sem_preco !== 0 } })),
    pagina: atual,
    paginas,
    total,
  };
}

/** A cópia de um pedido do cliente. Um número de outro cliente é igual a um que não existe: `null`. */
export async function obterPedido(db: BancoD1, clienteId: number, numero: number): Promise<PedidoDoHistorico | null> {
  const linha = await db.prepare('SELECT numero, enviado_em, copia FROM pedidos WHERE numero = ? AND cliente_id = ?').bind(numero, clienteId).first<{ numero: number; enviado_em: number; copia: string }>();
  return linha ? { numero: linha.numero, enviadoEm: iso(linha.enviado_em), copia: JSON.parse(linha.copia) as CopiaDoPedido } : null;
}

/** Para a lista de clientes do painel: quantos pedidos cada cliente tem e o último (o de maior número). Quem nunca pediu fica de fora. */
export async function pedidosDosClientes(db: BancoD1): Promise<Record<string, PedidosDoCliente>> {
  const linhas = await db
    .prepare(
      `SELECT p.cliente_id, c.quantidade, p.numero, p.enviado_em
       FROM pedidos p JOIN (SELECT cliente_id, count(*) AS quantidade, max(numero) AS ultimo FROM pedidos GROUP BY cliente_id) c ON c.ultimo = p.numero
       ORDER BY p.cliente_id`,
    )
    .all<{ cliente_id: number; quantidade: number; numero: number; enviado_em: number }>();
  return Object.fromEntries(linhas.results.map((l) => [String(l.cliente_id), { quantidade: l.quantidade, ultimo: { numero: l.numero, enviadoEm: iso(l.enviado_em) } }]));
}
