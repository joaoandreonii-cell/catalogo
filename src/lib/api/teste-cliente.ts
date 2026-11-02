import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import type { DadosDoCliente } from '../clientes/dados';
import type { CategoriaDePreco } from '../precos/categorias';
import type { Ambiente } from './ambiente';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { tratarApi } from './roteador';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { SituacaoDoCliente } from './tipos';

type Opcoes = Parameters<typeof pedido>[1];

/**
 * Só para os testes da API do cliente: o ambiente de teste, um "navegador" que guarda o cookie `pc_cliente` e atalhos para
 * cadastrar um cliente direto no banco, pedir o código e ler o número na caixa de saída do Resend de mentira.
 */
export async function criarAmbienteDoCliente(extras: Partial<Ambiente> = {}) {
  const amb = await criarAmbienteComGithub(undefined, extras);
  let cookie = '';
  const chamar = async (caminho: string, corpo?: unknown, opcoes: Opcoes = {}) => {
    const r = await tratarApi(pedido(`/api/cliente/${caminho}`, { metodo: corpo === undefined ? 'GET' : 'POST', corpo, cookie: cookie || undefined, ...opcoes }), amb.deps);
    const definido = r.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('pc_cliente=;') ? '' : definido.split(';')[0];
    const texto = await r.text();
    return { status: r.status, cabecalhos: r.headers, corpo: texto ? JSON.parse(texto) : null };
  };
  const cadastrar = async (situacao: SituacaoDoCliente = 'ativo', dados: DadosDoCliente = CLIENTE_VALIDO, categoria: CategoriaDePreco = 'lojista') => {
    await prepararBanco(amb.banco);
    return inserirCliente(amb.banco, { dados, situacao, categoria: situacao === 'pendente' ? null : categoria, emailConfirmado: false, agora: amb.deps.agora() });
  };
  /** O último código que chegou ao e-mail (o número do assunto), depois de terminar os envios adiados. */
  const ultimoCodigo = async (email: string) => {
    await amb.terminarAdiadas();
    const recebido = amb.resend.enviados().filter((e) => e.to[0] === email).at(-1);
    return recebido?.subject.match(/(\d{3}) (\d{3})$/)?.slice(1).join('') ?? null;
  };
  const pedirCodigo = (email: string, finalidade: 'entrar' | 'cadastro' = 'entrar', opcoes: Opcoes = {}) =>
    chamar('codigo', { email, finalidade, turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }, opcoes);
  /** Pede o código, lê no e-mail e entra: o cookie fica no "navegador". */
  const entrarComo = async (email: string) => {
    await pedirCodigo(email);
    return chamar('entrar', { email, codigo: await ultimoCodigo(email) });
  };
  return { ...amb, chamar, cadastrar, ultimoCodigo, pedirCodigo, entrarComo, cookie: () => cookie, trocarCookie: (novo: string) => void (cookie = novo) };
}
