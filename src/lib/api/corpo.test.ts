import { describe, expect, it } from 'vitest';
import { lerJson } from './corpo';
import { manipularLogin } from './login';
import { criarAmbienteDeTeste, ORIGEM_DE_TESTE } from './teste-api';

const LIMITE = 4096;

/** Um corpo em pedaços, sem Content-Length, que conta quantos bytes foram puxados. */
function corpoEmPedacos(pedaco: Uint8Array, quantos: number) {
  const estado = { puxados: 0 };
  let enviados = 0;
  const fluxo = new ReadableStream<Uint8Array>({
    pull(controle) {
      if (enviados >= quantos) return controle.close();
      enviados += 1;
      estado.puxados += pedaco.byteLength;
      controle.enqueue(pedaco);
    },
  });
  return { fluxo, estado };
}

const requisicao = (corpo: ReadableStream<Uint8Array> | string, extras: Record<string, string> = {}) =>
  new Request(`${ORIGEM_DE_TESTE}/api/login`, {
    method: 'POST',
    headers: { origin: ORIGEM_DE_TESTE, 'content-type': 'application/json', ...extras },
    body: corpo,
    ...(typeof corpo === 'string' ? {} : { duplex: 'half' }),
  } as RequestInit);

describe('lerJson', () => {
  it('lê um JSON dentro do limite, com acentos partidos entre os pedaços', async () => {
    const bytes = new TextEncoder().encode('{"nome":"é"}');
    const corte = bytes.indexOf(0xc3) + 1; // no meio do "é"
    const fluxo = new ReadableStream<Uint8Array>({
      start(controle) {
        controle.enqueue(bytes.slice(0, corte));
        controle.enqueue(bytes.slice(corte));
        controle.close();
      },
    });
    expect(await lerJson(requisicao(fluxo), LIMITE)).toEqual({ nome: 'é' });
  });

  it('aceita exatamente o limite e recusa 1 byte a mais, em pedaços', async () => {
    const dentro = new TextEncoder().encode(`{"a":1}${' '.repeat(LIMITE - 7)}`);
    expect(await lerJson(requisicao(corpoEmPedacos(dentro, 1).fluxo), LIMITE)).toEqual({ a: 1 });
    const fora = new TextEncoder().encode(`{"a":1}${' '.repeat(LIMITE - 6)}`);
    await expect(lerJson(requisicao(corpoEmPedacos(fora, 1).fluxo), LIMITE)).rejects.toMatchObject({ status: 413, codigo: 'muito-grande' });
  });

  it('sem Content-Length, para de ler quando passa do limite em vez de puxar o corpo inteiro', async () => {
    const { fluxo, estado } = corpoEmPedacos(new Uint8Array(64 * 1024).fill(32), 800); // 50 MB se fosse lido até o fim
    await expect(lerJson(requisicao(fluxo), LIMITE)).rejects.toMatchObject({ status: 413 });
    expect(estado.puxados).toBeLessThanOrEqual(2 * 64 * 1024);
  });

  it('corpo vazio ou que não é JSON dá 400 "json-invalido"', async () => {
    await expect(lerJson(requisicao(''), LIMITE)).rejects.toMatchObject({ status: 400, codigo: 'json-invalido' });
    await expect(lerJson(requisicao('{ não é json'), LIMITE)).rejects.toMatchObject({ status: 400, codigo: 'json-invalido' });
  });
});

describe('POST /api/login com corpo em pedaços', () => {
  it('um corpo enorme sem Content-Length vira 413 sem ser lido até o fim', async () => {
    const { deps } = await criarAmbienteDeTeste();
    const { fluxo, estado } = corpoEmPedacos(new Uint8Array(64 * 1024).fill(32), 800);
    const r = await manipularLogin(requisicao(fluxo), deps);
    expect(r.status).toBe(413);
    expect(estado.puxados).toBeLessThanOrEqual(2 * 64 * 1024);
  });
});
