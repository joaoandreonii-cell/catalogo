import { CAMPOS_DO_CLIENTE, lerDadosDoCliente, validarDadosDoCliente, type DadosDoCliente } from '../clientes/dados';
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco } from '../precos/categorias';
import type { BancoD1, Dependencias } from './ambiente';
import { prepararBanco } from './banco';
import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSituacao, obterCliente } from './clientes-no-banco';
import { lerJson } from './corpo';
import { emailLigado, enviarEmail } from './email';
import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, type ContextoDoEmail } from './emails-de-clientes';
import { pedidosDosClientes } from './pedidos-no-banco';
import { exigirAmbiente, exigirJson, exigirOrigem, exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
import type { ListaDeClientes, RespostaDeCliente } from './tipos';

/** Os dados de um cliente cabem com folga em 8 KB. */
const LIMITE_DO_CORPO = 8 * 1024;

const invalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);
const inexistente = () => new ErroApi(404, 'cliente-inexistente', 'Este cliente não existe mais. Atualize a lista.');
const mudou = () => new ErroApi(409, 'situacao-mudou', 'Este cliente mudou em outra tela. Atualize a lista.');

/** O banco, já na última versão do esquema. Sem o binding `DB` (nas prévias, ou antes de criar o banco): 500 dizendo o que falta. */
async function banco(deps: Dependencias): Promise<BancoD1> {
  exigirAmbiente(deps.env, ['DB']);
  await prepararBanco(deps.env.DB!);
  return deps.env.DB!;
}

/** Os POST das telas do painel: o Origin, o JSON, a sessão do painel e um corpo que é um objeto. */
async function receber(request: Request, deps: Dependencias): Promise<Record<string, unknown>> {
  exigirOrigem(request);
  exigirJson(request);
  await exigirSessao(request, deps);
  const corpo = await lerJson(request, LIMITE_DO_CORPO);
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) throw invalido('Pedido inválido.');
  return corpo as Record<string, unknown>;
}

function lerId(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isSafeInteger(valor) || valor < 1) throw invalido('Informe o cliente.');
  return valor;
}

/** A versão do cliente que a ficha abriu (o `alteradoEm` da lista), em milissegundos. */
function lerVersao(valor: unknown): number {
  const ms = typeof valor === 'string' ? Date.parse(valor) : NaN;
  if (Number.isNaN(ms)) throw invalido('Informe a versão do cliente que a ficha abriu. Atualize a lista.');
  return ms;
}

function lerCategoria(valor: unknown): CategoriaDePreco {
  if (!(CATEGORIAS_DE_PRECO as readonly unknown[]).includes(valor)) throw invalido('Escolha a categoria: Lojista ou Atacado.');
  return valor as CategoriaDePreco;
}

/** Os dados conferidos com as mesmas regras do formulário: a mensagem diz o primeiro campo errado. */
export function lerDados(valor: unknown): DadosDoCliente {
  const dados = lerDadosDoCliente(valor);
  if (!dados) throw invalido('Os dados do cliente vieram incompletos.');
  const erros = validarDadosDoCliente(dados);
  const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => erros[campo]);
  if (primeiro) throw invalido(`${primeiro.rotulo}: ${erros[primeiro.campo]}`);
  return dados;
}

/** Os links dos e-mails apontam para o próprio site que recebeu o pedido. */
const contexto = (request: Request, deps: Dependencias): ContextoDoEmail => ({ loja: deps.loja, origem: new URL(request.url).origin });

/** `GET /api/clientes/lista` (spec da fase 8, §7.5): todos os clientes e se os e-mails estão ligados. */
export function manipularListaDeClientes(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    await exigirSessao(request, deps);
    const db = await banco(deps);
    const lista: ListaDeClientes = { clientes: await listarClientes(db), emailLigado: emailLigado(deps.env), pedidos: await pedidosDosClientes(db) };
    return respostaJson(lista);
  });
}

/** `POST /api/clientes/salvar`: `{ dados, categoria }` cadastra um cliente ativo e manda as boas-vindas; com `id`, altera. */
export function manipularSalvarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const dados = lerDados(corpo.dados);
    if (corpo.id === undefined) {
      const categoria = lerCategoria(corpo.categoria);
      const cliente = await inserirCliente(await banco(deps), { dados, situacao: 'ativo', categoria, emailConfirmado: false, agora: deps.agora() });
      const email = await enviarEmail(deps, emailDeBoasVindas(cliente.dados, contexto(request, deps)));
      return respostaJson({ cliente, email } satisfies RespostaDeCliente);
    }
    const id = lerId(corpo.id);
    const versao = lerVersao(corpo.alteradoEm);
    const db = await banco(deps);
    const atual = await obterCliente(db, id);
    if (!atual) throw inexistente();
    if (Date.parse(atual.alteradoEm) !== versao) throw mudou();
    // A categoria de um pedido pendente só vem na aprovação. A ficha de um pedido que virou cliente em outra tela ainda manda
    // categoria nula: isso é "mudou em outra tela" (409), não uma categoria que a pessoa esqueceu de escolher.
    if (atual.situacao !== 'pendente' && corpo.categoria === null) throw mudou();
    const categoria = atual.situacao === 'pendente' ? null : lerCategoria(corpo.categoria);
    const cliente = await alterarCliente(db, id, dados, categoria, deps.agora(), versao);
    if (!cliente) throw (await obterCliente(db, id)) ? mudou() : inexistente();
    return respostaJson({ cliente } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/aprovar`: `{ id, categoria }`. O pedido pendente vira cliente ativo, e o e-mail de aprovação sai. */
export function manipularAprovarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    const categoria = lerCategoria(corpo.categoria);
    const db = await banco(deps);
    const cliente = await mudarSituacao(db, id, 'pendente', 'ativo', categoria, deps.agora());
    if (!cliente) throw (await obterCliente(db, id)) ? mudou() : inexistente();
    const email = await enviarEmail(deps, emailDeAprovacao(cliente.dados, contexto(request, deps)));
    return respostaJson({ cliente, email } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/recusar`: `{ id }`. Apaga o pedido pendente (spec §7.9) e manda o e-mail de recusa. */
export function manipularRecusarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    const db = await banco(deps);
    const atual = await obterCliente(db, id);
    if (!atual) throw inexistente();
    if (!(await apagarCliente(db, id, 'pendente'))) throw mudou();
    const email = await enviarEmail(deps, emailDeRecusa(atual.dados, contexto(request, deps)));
    return respostaJson({ cliente: null, email } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/bloquear`: `{ id, bloqueado }`. Bloqueia um cliente ativo ou desbloqueia um bloqueado. */
export function manipularBloquearCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    if (typeof corpo.bloqueado !== 'boolean') throw invalido('Diga se é para bloquear ou desbloquear.');
    const db = await banco(deps);
    const cliente = corpo.bloqueado
      ? await mudarSituacao(db, id, 'ativo', 'bloqueado', null, deps.agora())
      : await mudarSituacao(db, id, 'bloqueado', 'ativo', null, deps.agora());
    if (!cliente) throw (await obterCliente(db, id)) ? mudou() : inexistente();
    return respostaJson({ cliente } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/excluir`: `{ id }` → 204. Apaga o cliente na hora (spec §7.9). */
export function manipularExcluirCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    if (!(await apagarCliente(await banco(deps), id))) throw inexistente();
    return respostaVazia(204);
  });
}
