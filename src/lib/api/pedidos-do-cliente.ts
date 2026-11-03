import { QUANTIDADE_MAXIMA } from '../grade/quantidades';
import { copiarPedido } from '../pedido/copia';
import { LIMITE_OBSERVACOES } from '../pedido/lojista';
import type { ItemPedido } from '../pedido/pedido';
import { resumirItem } from '../pedido/resumo';
import { valorizarPedido } from '../pedido/valores';
import { contarTentativas, registrarTentativas } from './acesso-no-banco';
import type { Dependencias } from './ambiente';
import { bancoDoCliente, receberDoSite } from './cliente';
import { gravarPedido, listarPedidos, obterPedido } from './pedidos-no-banco';
import { precosDaCategoria } from './precos-do-cliente';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import { exigirSessaoDoCliente, semSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
import type { PedidoGravado } from './tipos';

/** Um cliente aprovado manda poucos pedidos por hora; o limite só barra quem enche o banco (cada reenvio conta). */
export const ENVIOS_POR_HORA = 30;
const HORA_MS = 60 * 60 * 1000;
/** Um pedido de 100 produtos com 400 células cada cabe em menos que isto; o `keepalive` do navegador aceita até 64 KB. */
const LIMITE_DO_CORPO = 48 * 1024;
const MAXIMO_DE_ITENS = 100;
const MAXIMO_DE_CELULAS = 400;

const invalido = () => new ErroApi(400, 'pedido-invalido', 'Pedido inválido.');
const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Os itens como o pedido em montagem os guarda: o mesmo produto duas vezes vale a primeira, como em `lerPedidoSalvo`. */
function lerItens(valor: unknown): ItemPedido[] {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > MAXIMO_DE_ITENS) throw invalido();
  const itens: ItemPedido[] = [];
  for (const bruto of valor) {
    if (!ehObjeto(bruto) || typeof bruto.produtoId !== 'string' || !bruto.produtoId || bruto.produtoId.length > 100 || !ehObjeto(bruto.quantidades)) throw invalido();
    const celulas = Object.entries(bruto.quantidades);
    if (celulas.length === 0 || celulas.length > MAXIMO_DE_CELULAS) throw invalido();
    for (const [chave, n] of celulas) {
      if (chave.length > 100 || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > QUANTIDADE_MAXIMA) throw invalido();
    }
    if (!itens.some((item) => item.produtoId === bruto.produtoId)) itens.push({ produtoId: bruto.produtoId, nome: bruto.produtoId, quantidades: bruto.quantidades as Record<string, number> });
  }
  return itens;
}

/**
 * `POST /api/cliente/pedidos`: `{ identificador, enviadoEm, itens, observacoes }` → `{ numero }` (spec da fase 8, §8). Guarda a cópia do
 * pedido que o cliente acabou de mandar pelo WhatsApp. Os itens são conferidos contra o catálogo do deploy e os valores saem dos
 * preços da categoria da sessão: nada de preço nem de categoria vem do navegador. O mesmo identificador não duplica: grava por
 * cima, com o mesmo número. `enviadoEm` vale se for das últimas 24 horas (um reenvio mantém a data certa); senão, vale a do servidor.
 */
export function manipularGravarPedido(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request, LIMITE_DO_CORPO);
    const { db, cliente } = await clienteDaChamada(request, deps);
    if (!cliente.categoria) throw semSessaoDoCliente();
    const agora = deps.agora();

    const { identificador, observacoes: texto, enviadoEm: informado } = corpo;
    if (typeof identificador !== 'string' || !/^[A-Za-z0-9-]{16,64}$/.test(identificador)) throw invalido();
    if (texto !== undefined && typeof texto !== 'string') throw invalido();
    const itens = lerItens(corpo.itens);
    const observacoes = (texto ?? '').trim().slice(0, LIMITE_OBSERVACOES);
    const enviadoEm = typeof informado === 'number' && Number.isInteger(informado) && informado <= agora && informado > agora - 24 * HORA_MS ? informado : agora;

    const chave = `pedido-cliente:${cliente.id}`;
    await registrarTentativas(db, [chave], agora);
    if ((await contarTentativas(db, chave, agora - HORA_MS)) > ENVIOS_POR_HORA) {
      throw new ErroApi(429, 'limite-de-tentativas', 'Muitos pedidos enviados em pouco tempo. Espere uma hora e envie de novo.');
    }

    const produtos = new Map((await deps.catalogo()).map((produto) => [produto.id, produto]));
    const resumos = itens.flatMap((item) => {
      const produto = produtos.get(item.produtoId);
      const resumo = produto && resumirItem(item, produto);
      return resumo ? [resumo] : [];
    });
    if (resumos.length === 0) throw new ErroApi(400, 'pedido-invalido', 'Nenhum produto do pedido está no catálogo.');
    const valorizado = valorizarPedido(resumos, precosDaCategoria(deps.precos, cliente.categoria));
    const copia = copiarPedido({ itens, valorizados: valorizado.itens, total: valorizado.total, observacoes });
    const numero = await gravarPedido(db, { clienteId: cliente.id, identificador, enviadoEm, copia });
    return respostaJson({ numero } satisfies PedidoGravado);
  });
}

/** O cliente da sessão, no banco: 401 sem cookie com a forma de um token (antes de tocar o banco) e para quem não está ativo. */
async function clienteDaChamada(request: Request, deps: Dependencias) {
  if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
  const db = await bancoDoCliente(deps);
  const { cliente } = await exigirSessaoDoCliente(request, deps, db);
  return { db, cliente };
}

/** Os pedidos mudam a cada envio e dependem de quem pede: nenhum cache, do navegador ou da Cloudflare, guarda a resposta. */
const SEM_CACHE = { 'cache-control': 'private, no-store' };

/** `GET /api/cliente/historico?pagina=N`: "Seus pedidos", 20 por página, do mais novo para o mais antigo (spec da fase 8, §8). */
export function manipularHistoricoDePedidos(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const { db, cliente } = await clienteDaChamada(request, deps);
    const pagina = Number(new URL(request.url).searchParams.get('pagina'));
    return respostaJson(await listarPedidos(db, cliente.id, pagina), 200, SEM_CACHE);
  });
}

/** `GET /api/cliente/pedido?numero=N`: a cópia de um pedido do cliente. O número de outro cliente é igual a um que não existe: 404. */
export function manipularPedidoDoHistorico(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const numeros = new URL(request.url).searchParams.getAll('numero');
    const { db, cliente } = await clienteDaChamada(request, deps);
    if (numeros.length !== 1 || !/^[1-9]\d{0,8}$/.test(numeros[0])) throw invalido();
    const pedido = await obterPedido(db, cliente.id, Number(numeros[0]));
    if (!pedido) throw new ErroApi(404, 'pedido-inexistente', 'Este pedido não existe.');
    return respostaJson(pedido, 200, SEM_CACHE);
  });
}
