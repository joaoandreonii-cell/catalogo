import type { Dependencias } from './ambiente';
import { lerJson } from './corpo';
import { consultarLimite, limparFalhas, registrarFalha } from './limite-login';
import { exigirAmbiente, exigirJson, exigirOrigem, ipDoCliente } from './protecao';
import { comTratamento, ErroApi, respostaVazia } from './respostas';
import { conferirSenha } from './senha';
import { cookieDeSaida, cookieDeSessao } from './sessao';

const TAMANHO_MAXIMO_CORPO = 4096;
const TAMANHO_MAXIMO_SENHA = 256;
const ESPERA_SENHA_ERRADA_MS = 1000;

async function lerSenha(request: Request): Promise<string> {
  const corpo = await lerJson(request, TAMANHO_MAXIMO_CORPO);
  const senha = (corpo as { senha?: unknown } | null)?.senha;
  if (typeof senha !== 'string' || senha.length === 0 || senha.length > TAMANHO_MAXIMO_SENHA) {
    throw new ErroApi(400, 'pedido-invalido', 'Informe a senha.');
  }
  return senha;
}

/**
 * Gravar ou limpar a contagem de falhas é "melhor esforço": se o KV falhar (por exemplo, estourou as 1.000 gravações do
 * dia), a senha errada continua dando 401 depois de 1 segundo, e a certa continua entrando. O log leva só o tipo do erro.
 */
async function noKvSemDerrubar(operacao: () => Promise<void>): Promise<void> {
  try {
    await operacao();
  } catch (e) {
    console.error(`Falha ao atualizar o limite de tentativas no KV: ${e instanceof Error ? e.name : typeof e}`);
  }
}

/** `POST /api/login`: `{ senha }` → 204 + cookie · 401 · 429 (spec §10 e §12). */
export function manipularLogin(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirAmbiente(deps.env, ['ADMIN_SENHA_HASH', 'SESSAO_SEGREDO', 'LIMITES']);
    exigirOrigem(request);
    exigirJson(request);
    const kv = deps.env.LIMITES!;
    const ip = ipDoCliente(request);

    const limite = await consultarLimite(kv, ip, deps.agora());
    if (limite.bloqueado) {
      const minutos = Math.ceil(limite.restanteS / 60);
      throw new ErroApi(
        429,
        'limite-de-tentativas',
        `Muitas tentativas. Tente novamente em ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`,
        {},
        { 'retry-after': String(limite.restanteS) },
      );
    }

    const senha = await lerSenha(request);
    if (!(await conferirSenha(senha, deps.env.ADMIN_SENHA_HASH))) {
      await noKvSemDerrubar(() => registrarFalha(kv, ip, deps.agora()));
      await deps.esperar(ESPERA_SENHA_ERRADA_MS);
      throw new ErroApi(401, 'senha-incorreta', 'Senha incorreta.');
    }

    await noKvSemDerrubar(() => limparFalhas(kv, ip, deps.agora()));
    return respostaVazia(204, { 'set-cookie': await cookieDeSessao(deps.env.SESSAO_SEGREDO!, deps.agora()) });
  });
}

/** `POST /api/logout`: apaga o cookie. Não exige sessão: sair com a sessão já vencida também tem de funcionar. */
export function manipularLogout(request: Request, _deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    return respostaVazia(204, { 'set-cookie': cookieDeSaida() });
  });
}
