import type { Ambiente, Dependencias } from './ambiente';

export const URL_DO_RESEND = 'https://api.resend.com/emails';
/** O endereço de envio, no domínio verificado no Resend (spec da fase 8, §7.1). As respostas vão para o e-mail da loja. */
export const ENDERECO_DE_ENVIO = 'catalogo@pacce.com.br';
const ESPERA_MAXIMA_MS = 10_000;

export type Email = { para: string; assunto: string; texto: string; html: string };
/** Um e-mail que não saiu nunca desfaz a ação: a tela avisa para falar com o cliente pelo WhatsApp (spec §7.5). */
export type ResultadoDoEnvio = 'enviado' | 'falhou';

/** Os e-mails só saem com a chave do Resend cadastrada na Cloudflare. */
export function emailLigado(env: Ambiente): boolean {
  return Boolean(env.RESEND_API_KEY);
}

/** O nome da loja no remetente: sem o que quebraria o endereço, e entre aspas quando tem vírgula, ponto, parênteses ou outro caractere especial. */
function nomeNoRemetente(nome: string): string {
  const limpo = nome.replace(/[<>"\\\r\n]/g, '');
  return /[(),.:;@[\]]/.test(limpo) ? `"${limpo}"` : limpo;
}

/** Manda pelo Resend. Nunca lança: sem chave, sem rede ou com recusa, devolve "falhou" e anota só o motivo, nada do cliente. */
export async function enviarEmail(deps: Dependencias, email: Email): Promise<ResultadoDoEnvio> {
  const chave = deps.env.RESEND_API_KEY;
  if (!chave) {
    console.error('E-mail não enviado: falta RESEND_API_KEY.');
    return 'falhou';
  }
  try {
    const resposta = await deps.fetch(URL_DO_RESEND, {
      method: 'POST',
      headers: { authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: `${nomeNoRemetente(deps.loja.nome)} <${ENDERECO_DE_ENVIO}>`,
        to: [email.para],
        reply_to: deps.loja.email,
        subject: email.assunto,
        text: email.texto,
        html: email.html,
      }),
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    });
    if (resposta.ok) return 'enviado';
    console.error(`E-mail não enviado: o Resend respondeu ${resposta.status}.`);
  } catch (e) {
    console.error(`E-mail não enviado: ${e instanceof Error ? e.name : typeof e}.`);
  }
  return 'falhou';
}
