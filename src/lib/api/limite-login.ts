import type { ArmazemChaveValor } from './ambiente';

/** Tentativas de login erradas por IP: 5 em 15 minutos (spec §12). Só falhas gravam no KV (limite de 1.000 gravações por dia). */
export const MAXIMO_DE_FALHAS = 5;
export const JANELA_S = 15 * 60;
/** O KV não aceita validade com menos de 60 segundos. */
const VALIDADE_MINIMA_S = 60;

type Contagem = { falhas: number; ate: number };

const chaveDoIp = (ip: string) => `login:${ip}`;

async function ler(kv: ArmazemChaveValor, ip: string, agoraS: number): Promise<Contagem | null> {
  const texto = await kv.get(chaveDoIp(ip));
  if (!texto) return null;
  try {
    const contagem = JSON.parse(texto) as Contagem;
    return contagem.ate > agoraS ? contagem : null;
  } catch {
    return null;
  }
}

/** `restanteS` é quanto falta para a janela acabar (0 se não está bloqueado). */
export async function consultarLimite(kv: ArmazemChaveValor, ip: string, agoraMs: number): Promise<{ bloqueado: boolean; restanteS: number }> {
  const agoraS = Math.floor(agoraMs / 1000);
  const contagem = await ler(kv, ip, agoraS);
  if (!contagem || contagem.falhas < MAXIMO_DE_FALHAS) return { bloqueado: false, restanteS: 0 };
  return { bloqueado: true, restanteS: contagem.ate - agoraS };
}

/** A janela começa na primeira falha e não se estende com as seguintes. */
export async function registrarFalha(kv: ArmazemChaveValor, ip: string, agoraMs: number): Promise<void> {
  const agoraS = Math.floor(agoraMs / 1000);
  const atual = await ler(kv, ip, agoraS);
  const contagem: Contagem = atual ? { falhas: atual.falhas + 1, ate: atual.ate } : { falhas: 1, ate: agoraS + JANELA_S };
  await kv.put(chaveDoIp(ip), JSON.stringify(contagem), { expiration: Math.max(contagem.ate, agoraS + VALIDADE_MINIMA_S) });
}

/** Login certo zera a contagem. Só mexe no KV se havia falhas. */
export async function limparFalhas(kv: ArmazemChaveValor, ip: string, agoraMs: number): Promise<void> {
  if (await ler(kv, ip, Math.floor(agoraMs / 1000))) await kv.delete(chaveDoIp(ip));
}
