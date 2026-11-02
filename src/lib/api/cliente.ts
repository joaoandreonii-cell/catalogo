import { lerEmail, nomeDeExibicao, normalizarDadosDoCliente } from '../clientes/dados';
import { hashDoToken, hmacDoCodigo, lerCodigoDigitado, novoTokenDeSessao, sortearCodigo } from './acesso';
import { apagarSessao, conferirCodigo, contarTentativas, faxinar, guardarCodigo, guardarSessao, registrarTentativas, type FinalidadeDoCodigo } from './acesso-no-banco';
import type { BancoD1, Dependencias } from './ambiente';
import { prepararBanco } from './banco';
import { lerDados } from './clientes';
import { alterarCliente, apagarCliente, confirmarEmail, inserirCliente, obterClientePorEmail } from './clientes-no-banco';
import { lerJson } from './corpo';
import { enviarEmail } from './email';
import { emailDeNovoPedido, emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, type ContextoDoEmail } from './emails-de-clientes';
import { precosDaCategoria } from './precos-do-cliente';
import { exigirAmbiente, exigirJson, exigirOrigem, ipDoCliente } from './protecao';
import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
import { cookieDeSaidaDoCliente, cookieDoCliente, exigirSessaoDoCliente, semSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
import type { ClienteDoPainel, ContaDoCliente, RespostaEntrar } from './tipos';
import { conferirTurnstile } from './turnstile';

/** Os limites contra abuso (spec da fase 8, §7.6), contados no banco: pedidos de código e de cadastro. */
export const CODIGOS_POR_EMAIL_POR_HORA = 5;
export const CODIGOS_POR_IP_POR_HORA = 20;
export const CADASTROS_POR_IP_POR_DIA = 5;
const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;
/** Um e-mail, um código e o token do Turnstile cabem com folga em 4 KB. */
const LIMITE_DO_CORPO = 4 * 1024;
/** Os dados de um cadastro cabem com folga em 8 KB, como no painel. */
const LIMITE_DO_CADASTRO = 8 * 1024;

const invalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);
const muitos = (mensagem: string) => new ErroApi(429, 'limite-de-tentativas', mensagem);

/** O banco, já na última versão do esquema, com o que as rotas do cliente pedem configurado (sem isso: 500 dizendo o que falta). */
export async function bancoDoCliente(deps: Dependencias, nomes: ('CLIENTE_SEGREDO' | 'TURNSTILE_SECRET')[] = []): Promise<BancoD1> {
  exigirAmbiente(deps.env, ['DB', ...nomes]);
  await prepararBanco(deps.env.DB!);
  return deps.env.DB!;
}

/** Os POST do site: o Origin, o JSON e um corpo que é um objeto (spec §9). */
export async function receberDoSite(request: Request, limite = LIMITE_DO_CORPO): Promise<Record<string, unknown>> {
  exigirOrigem(request);
  exigirJson(request);
  const corpo = await lerJson(request, limite);
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) throw invalido('Pedido inválido.');
  return corpo as Record<string, unknown>;
}

export function lerEmailDoPedido(valor: unknown): string {
  const email = lerEmail(valor);
  if (!email) throw invalido('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
  return email;
}

export const contextoDoSite = (request: Request, deps: Dependencias): ContextoDoEmail => ({ loja: deps.loja, origem: new URL(request.url).origin });

/** Confere o Turnstile e os limites de quem pede um código, e anota o pedido. */
async function conferirPedidoDeCodigo(request: Request, deps: Dependencias, db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, turnstile: unknown) {
  const ip = ipDoCliente(request);
  if (!(await conferirTurnstile(deps, turnstile, ip))) {
    throw new ErroApi(403, 'verificacao-falhou', 'Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.');
  }
  const agora = deps.agora();
  await faxinar(db, agora);
  // Anota o pedido ANTES de contar: pedidos ao mesmo tempo se enxergam, e só os 5 (ou 20) primeiros passam. Um pedido recusado
  // também fica anotado, o que só estende um pouco o bloqueio de quem insiste.
  await registrarTentativas(db, [`codigo-email:${email}`, `codigo-ip:${ip}`, ...(finalidade === 'cadastro' ? [`cadastro-ip:${ip}`] : [])], agora);
  if ((await contarTentativas(db, `codigo-email:${email}`, agora - HORA_MS)) > CODIGOS_POR_EMAIL_POR_HORA) {
    throw muitos('Muitos códigos pedidos para este e-mail. Espere uma hora e peça de novo.');
  }
  if ((await contarTentativas(db, `codigo-ip:${ip}`, agora - HORA_MS)) > CODIGOS_POR_IP_POR_HORA) {
    throw muitos('Muitos códigos pedidos desta conexão. Espere uma hora e peça de novo.');
  }
  if (finalidade === 'cadastro' && (await contarTentativas(db, `cadastro-ip:${ip}`, agora - DIA_MS)) > CADASTROS_POR_IP_POR_DIA) {
    throw muitos('Muitos pedidos de cadastro desta conexão hoje. Tente amanhã ou fale com a loja pelo WhatsApp.');
  }
}

/**
 * `POST /api/cliente/codigo`: `{ email, finalidade, turnstile }` → 204 (spec §7.2 e §7.3).
 * - **entrar:** só um cliente ativo recebe o código, e a resposta é a mesma para qualquer e-mail (não revela quem é cliente): o código
 *   é guardado para todos, e o e-mail sai depois da resposta, para o tempo dela também não revelar.
 * - **cadastro:** o código vai para qualquer e-mail; se o envio falhar, a resposta diz (502), para a pessoa tentar de novo.
 */
export function manipularPedirCodigo(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request);
    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO', 'TURNSTILE_SECRET']);
    const email = lerEmailDoPedido(corpo.email);
    if (corpo.finalidade !== 'entrar' && corpo.finalidade !== 'cadastro') throw invalido('Pedido inválido.');
    const finalidade: FinalidadeDoCodigo = corpo.finalidade;
    await conferirPedidoDeCodigo(request, deps, db, email, finalidade, corpo.turnstile);

    const codigo = sortearCodigo();
    const guardar = async () => guardarCodigo(db, email, finalidade, await hmacDoCodigo(deps.env.CLIENTE_SEGREDO!, finalidade, email, codigo), deps.agora());
    if (finalidade === 'entrar') {
      const cliente = await obterClientePorEmail(db, email);
      // O código é guardado para qualquer e-mail (quem não é cliente ativo tem um que ninguém recebe): digitar um código errado
      // e o tempo do pedido são iguais para todos, e nada revela quem é cliente.
      await guardar();
      if (cliente?.situacao === 'ativo') deps.adiar(enviarEmail(deps, emailDoCodigoDeAcesso(cliente.dados, codigo, contextoDoSite(request, deps))));
      return respostaVazia(204);
    }
    await guardar();
    if ((await enviarEmail(deps, emailDoCodigoDoCadastro(email, codigo, contextoDoSite(request, deps)))) === 'falhou') {
      throw new ErroApi(502, 'email-falhou', 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou fale com a loja pelo WhatsApp.');
    }
    return respostaVazia(204);
  });
}

/** Lê o código digitado e o confere; um código que não vale mais pede outro. */
export async function exigirCodigo(deps: Dependencias, db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, valor: unknown): Promise<void> {
  const codigo = lerCodigoDigitado(valor);
  if (!codigo) throw invalido('Digite os 6 números do código.');
  // Quem só digita códigos também faz a faxina: o que venceu não espera por um novo pedido de código para ser apagado.
  await faxinar(db, deps.agora());
  const resultado = await conferirCodigo(db, email, finalidade, await hmacDoCodigo(deps.env.CLIENTE_SEGREDO!, finalidade, email, codigo), deps.agora());
  if (resultado === 'errado') throw new ErroApi(400, 'codigo-incorreto', 'Código incorreto. Confira o e-mail e digite de novo.');
  if (resultado === 'esgotado') throw new ErroApi(400, 'codigo-invalido', 'Foram 5 tentativas erradas. Peça um código novo.');
  if (resultado === 'inexistente') throw new ErroApi(400, 'codigo-invalido', 'Este código não vale mais. Peça um código novo.');
}

/** `POST /api/cliente/entrar`: `{ email, codigo }` → `{ nome }` e o cookie da sessão, que dura 6 meses (spec §7.3 e §7.4). */
export function manipularEntrar(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request);
    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO']);
    const email = lerEmailDoPedido(corpo.email);
    await exigirCodigo(deps, db, email, 'entrar', corpo.codigo);
    // Só quem está ativo entra, mas a loja pode ter bloqueado o cliente nos 30 minutos de validade (ou um instante antes da gravação).
    const cliente = await obterClientePorEmail(db, email);
    const naoVale = () => new ErroApi(400, 'codigo-invalido', 'Este código não vale mais. Peça um código novo.');
    if (cliente?.situacao !== 'ativo') throw naoVale();
    const token = novoTokenDeSessao();
    if (!(await guardarSessao(db, await hashDoToken(token), cliente.id, deps.agora()))) throw naoVale();
    // Entrar de novo no mesmo navegador troca a sessão: a antiga daquele cookie não fica órfã por 6 meses.
    const antigo = tokenDoCookie(request.headers.get('cookie'));
    if (antigo) await apagarSessao(db, await hashDoToken(antigo));
    await confirmarEmail(db, cliente.id, deps.agora());
    const resposta: RespostaEntrar = { nome: nomeDeExibicao(cliente.dados) };
    return respostaJson(resposta, 200, { 'set-cookie': cookieDoCliente(token) });
  });
}

/** `POST /api/cliente/sair` → 204: apaga a sessão no banco e o cookie. Sem sessão (ou sem banco), só apaga o cookie. */
export function manipularSairDoCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    const token = tokenDoCookie(request.headers.get('cookie'));
    if (token && deps.env.DB) {
      await prepararBanco(deps.env.DB);
      await apagarSessao(deps.env.DB, await hashDoToken(token));
    }
    return respostaVazia(204, { 'set-cookie': cookieDeSaidaDoCliente() });
  });
}

/**
 * `POST /api/cliente/cadastro`: `{ dados, codigo, aceite }` → 201 (spec §7.2). O código confirma o e-mail; só então o pedido
 * fica guardado, pendente, e a loja recebe o aviso. Um e-mail que já tem cadastro (ou pedido em análise) é dito só depois do
 * código, para não revelar nada a quem não é dono do e-mail.
 */
export function manipularPedirCadastro(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request, LIMITE_DO_CADASTRO);
    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO']);
    const dados = lerDados(corpo.dados);
    if (corpo.aceite !== true) throw invalido('Marque que leu a Política de Privacidade e concorda com o uso dos dados.');
    const { email } = normalizarDadosDoCliente(dados);
    await exigirCodigo(deps, db, email, 'cadastro', corpo.codigo);
    const existente = await obterClientePorEmail(db, email);
    if (existente?.situacao === 'pendente') {
      throw new ErroApi(409, 'cadastro-em-analise', 'Este e-mail já tem um pedido de cadastro em análise. A loja avisa por e-mail quando ele for aprovado.');
    }
    if (existente) throw new ErroApi(409, 'ja-cadastrado', 'Este e-mail já tem cadastro. Entre com ele.');
    const cliente = await inserirCliente(db, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: deps.agora() });
    deps.adiar(enviarEmail(deps, emailDeNovoPedido(cliente.dados, contextoDoSite(request, deps))));
    return respostaJson({ situacao: 'pendente' }, 201);
  });
}

const contaDe = (cliente: ClienteDoPainel): ContaDoCliente => ({ nome: nomeDeExibicao(cliente.dados), dados: cliente.dados, alteradoEm: cliente.alteradoEm });

/** `GET /api/cliente/conta`: os dados da conta para "Minha conta" e o pedido (spec §7.8). Nunca a categoria. */
export function manipularConta(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const db = await bancoDoCliente(deps);
    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
    return respostaJson(contaDe(cliente));
  });
}

/**
 * `GET /api/cliente/precos`: os preços da categoria do cliente da sessão, só os centavos, sem o nome nem o id dela (spec da fase 8,
 * §7.1 e §7.7). Sem cookie com a forma de um token é 401 antes de tocar o banco: o visitante anônimo nunca gasta uma consulta.
 * `private, no-store`: nenhum cache, do navegador ou da Cloudflare, guarda uma resposta que depende de quem pede.
 */
export function manipularPrecos(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
    const db = await bancoDoCliente(deps);
    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
    if (!cliente.categoria) throw semSessaoDoCliente();
    return respostaJson(precosDaCategoria(deps.precos, cliente.categoria), 200, { 'cache-control': 'private, no-store' });
  });
}

/**
 * `POST /api/cliente/dados`: `{ dados, alteradoEm }` → a conta como ficou (spec §7.8). O e-mail e o CNPJ ficam como estão (só a
 * loja muda). Se a loja mudou o cadastro depois que a tela abriu, 409: a tela recarrega antes de gravar por cima.
 */
export function manipularSalvarDados(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request, LIMITE_DO_CADASTRO);
    const db = await bancoDoCliente(deps);
    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
    const versao = typeof corpo.alteradoEm === 'string' ? Date.parse(corpo.alteradoEm) : NaN;
    if (Number.isNaN(versao)) throw invalido('Recarregue a página e tente de novo.');
    const dados = lerDados({ ...(corpo.dados as object), email: cliente.dados.email, cnpj: cliente.dados.cnpj });
    const alterado = await alterarCliente(db, cliente.id, dados, null, deps.agora(), versao);
    if (!alterado) throw new ErroApi(409, 'situacao-mudou', 'Os seus dados mudaram em outra tela. Recarregue a página para ver os dados de agora.');
    return respostaJson(contaDe(alterado));
  });
}

/** `POST /api/cliente/excluir` → 204: apaga a conta na hora, com as sessões e os códigos (spec §7.9), e o cookie. */
export function manipularExcluirConta(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    const db = await bancoDoCliente(deps);
    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
    await apagarCliente(db, cliente.id);
    return respostaVazia(204, { 'set-cookie': cookieDeSaidaDoCliente() });
  });
}
