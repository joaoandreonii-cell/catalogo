import { deBase64, paraBase64 } from './base64';

/**
 * Hash de senha no formato `pbkdf2$<iteracoes>$<sal-b64>$<hash-b64>` (spec §13), com PBKDF2-SHA256 do Web Crypto.
 * O número de iterações viaja dentro do hash, então ajustá-lo não exige mudar o código.
 */
export const ITERACOES_PADRAO = 10_000;
export const ITERACOES_MINIMAS = 1_000;
/** Os Workers recusam PBKDF2 com mais de 100.000 iterações. */
export const ITERACOES_MAXIMAS = 100_000;
export const TAMANHO_MINIMO_SENHA = 12;

const BYTES_SAL = 16;
const BYTES_HASH = 32;

type HashLido = { iteracoes: number; sal: Uint8Array<ArrayBuffer>; hash: Uint8Array<ArrayBuffer> };

async function derivar(senha: string, sal: Uint8Array<ArrayBuffer>, iteracoes: number): Promise<Uint8Array<ArrayBuffer>> {
  // NFC: "é" digitado como uma letra ou como "e" + acento gera o mesmo hash.
  const material = new TextEncoder().encode(senha.normalize('NFC'));
  const chave = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, chave, BYTES_HASH * 8);
  return new Uint8Array(bits);
}

function lerHash(texto: string | undefined): HashLido | null {
  const partes = (texto ?? '').split('$');
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') return null;
  if (!/^\d+$/.test(partes[1])) return null;
  const iteracoes = Number(partes[1]);
  if (iteracoes < ITERACOES_MINIMAS || iteracoes > ITERACOES_MAXIMAS) return null;
  const sal = deBase64(partes[2]);
  const hash = deBase64(partes[3]);
  if (!sal || sal.length < 8 || !hash || hash.length !== BYTES_HASH) return null;
  return { iteracoes, sal, hash };
}

export function hashValido(texto: string | undefined): boolean {
  return lerHash(texto) !== null;
}

/** Comparação que leva o mesmo tempo, haja ou não diferença (não para no primeiro byte diferente). */
export function iguaisEmTempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i += 1) diferenca |= a[i] ^ b[i];
  return diferenca === 0;
}

/** `null` se a senha serve; senão, o que corrigir. Vale para a senha nova, no `gerar-hash-senha`. */
export function erroDaSenhaNova(senha: string): string | null {
  return senha.length >= TAMANHO_MINIMO_SENHA ? null : `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
}

export async function gerarHashSenha(senha: string, iteracoes = ITERACOES_PADRAO): Promise<string> {
  if (!Number.isInteger(iteracoes) || iteracoes < ITERACOES_MINIMAS || iteracoes > ITERACOES_MAXIMAS) {
    throw new RangeError(`Iterações fora de ${ITERACOES_MINIMAS} a ${ITERACOES_MAXIMAS}: ${iteracoes}`);
  }
  const sal = crypto.getRandomValues(new Uint8Array(BYTES_SAL));
  const hash = await derivar(senha, sal, iteracoes);
  return `pbkdf2$${iteracoes}$${paraBase64(sal)}$${paraBase64(hash)}`;
}

/** `false` para senha errada e também para um hash guardado que não entendemos. */
export async function conferirSenha(senha: string, hashGuardado: string | undefined): Promise<boolean> {
  const lido = lerHash(hashGuardado);
  if (!lido) return false;
  return iguaisEmTempoConstante(await derivar(senha, lido.sal, lido.iteracoes), lido.hash);
}
