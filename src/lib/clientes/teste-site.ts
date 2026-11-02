import { tratarApi } from '../api/roteador';
import { criarAmbienteDoCliente } from '../api/teste-cliente';
import { ORIGEM_DE_TESTE } from '../api/teste-api';
import { criarApiDoSite } from './api-do-site';
import { criarArmazemDoSinal } from './sinal';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';

/**
 * Só para os testes das páginas do cliente: a API de verdade sobre o banco e o Resend de mentira, um "navegador" que guarda o
 * cookie `pc_cliente` e o sinal num localStorage próprio, e os atalhos de `criarAmbienteDoCliente`.
 */
export async function criarSiteDeTeste(extras: Parameters<typeof criarAmbienteDoCliente>[0] = {}) {
  const amb = await criarAmbienteDoCliente(extras);
  let cookie = '';
  const buscar = async (entrada: string, init?: RequestInit) => {
    const cabecalhos = new Headers(init?.headers);
    cabecalhos.set('origin', ORIGEM_DE_TESTE);
    if (cookie) cabecalhos.set('cookie', cookie);
    const resposta = await tratarApi(new Request(new URL(entrada, ORIGEM_DE_TESTE), { method: init?.method, headers: cabecalhos, body: init?.body }), amb.deps);
    const definido = resposta.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('pc_cliente=;') ? '' : definido.split(';')[0];
    return resposta;
  };
  const guardado = new Map<string, string>();
  const armazenamento = {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
    removeItem: (chave: string) => void guardado.delete(chave),
  } as Storage;
  const sinal = criarArmazemDoSinal(() => armazenamento);
  const api = criarApiDoSite(buscar, sinal);
  /** Pede o código, lê no e-mail e entra pela API do site: o cookie e o sinal ficam no "navegador". */
  const entrarNoSite = async (email = 'compras@boavista.com.br') => {
    await api.pedirCodigo({ email, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    return api.entrar(email, (await amb.ultimoCodigo(email))!);
  };
  return { ...amb, buscar, sinal, api, entrarNoSite, armazenamento, cookieDoNavegador: () => cookie };
}
