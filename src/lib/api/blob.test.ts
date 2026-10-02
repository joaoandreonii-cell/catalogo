import { describe, expect, it } from 'vitest';
import type { FetchApi } from './ambiente';
import { LIMITE_BLOB_BYTES, manipularBlob } from './blob';
import { criarAmbienteComGithub, ORIGEM_DE_TESTE } from './teste-api';

const envelope = (bytes: Uint8Array) => JSON.stringify({ content: btoa(String.fromCharCode(...bytes)), encoding: 'base64' });

function enviar(corpo: BodyInit | ReadableStream<Uint8Array> | null, cookie: string | undefined, extras: Record<string, string> = {}) {
  const cabecalhos: Record<string, string> = { origin: ORIGEM_DE_TESTE, 'content-type': 'application/json', ...extras };
  if (cookie) cabecalhos.cookie = cookie;
  return new Request(`${ORIGEM_DE_TESTE}/api/blob`, { method: 'POST', headers: cabecalhos, body: corpo, ...(corpo && typeof corpo !== 'string' ? { duplex: 'half' } : {}) } as RequestInit);
}

/** Um fluxo em pedaços, como um envio sem Content-Length. */
function emPedacos(pedacos: Uint8Array[]): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream({
    pull(controle) {
      if (i < pedacos.length) controle.enqueue(pedacos[i++]);
      else controle.close();
    },
  });
}

describe('POST /api/blob', () => {
  it('cria o blob no GitHub e devolve o SHA', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const foto = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const r = await manipularBlob(enviar(envelope(foto), await cookieAberto()), deps);
    expect(r.status).toBe(200);
    const { sha } = await r.json();
    expect(sha).toMatch(/^[0-9a-f]{40}$/);
    expect(github.chamadas).toHaveLength(1);
    expect(github.chamadas[0]).toMatchObject({ metodo: 'POST', caminho: '/repos/loja/catalogo/git/blobs', corpo: { encoding: 'base64', content: btoa(String.fromCharCode(...foto)) } });
  });

  it('repassa o corpo ao GitHub como fluxo, sem ler nem interpretar', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    let corpoRepassado: unknown;
    deps.fetch = ((url, init) => {
      corpoRepassado = init?.body;
      return github.fetch(url, init);
    }) satisfies FetchApi;
    await manipularBlob(enviar(envelope(new Uint8Array([1, 2, 3])), await cookieAberto(), { 'content-length': String(envelope(new Uint8Array([1, 2, 3])).length) }), deps);
    expect(corpoRepassado).toBeInstanceOf(ReadableStream);
  });

  it('não interpreta o corpo: quem recusa um envelope errado é o GitHub (vira "foto-nao-enviada")', async () => {
    const { deps, cookieAberto } = await criarAmbienteComGithub();
    const r = await manipularBlob(enviar('{"content":"isto não é base64!","encoding":"base64"}', await cookieAberto()), deps);
    expect(r.status).toBe(400);
    expect((await r.json()).erro).toBe('foto-nao-enviada');
  });

  it('recusa com 413 o que declara mais de 3 MB, antes de falar com o GitHub', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const r = await manipularBlob(enviar('x', await cookieAberto(), { 'content-length': String(LIMITE_BLOB_BYTES + 1) }), deps);
    expect(r.status).toBe(413);
    expect((await r.json()).erro).toBe('muito-grande');
    expect(github.chamadas).toEqual([]);
  });

  it('aceita exatamente 3 MB e recusa 1 byte a mais quando o envio é em pedaços, sem Content-Length', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const prefixo = new TextEncoder().encode('{"content":"');
    const sufixo = new TextEncoder().encode('","encoding":"base64"}');
    const repetir = (byte: number, n: number) => new Uint8Array(n).fill(byte);
    // Base64 válido (tamanho múltiplo de 4) e o resto até o limite em espaços, que o JSON aceita.
    const base64 = repetir(65, 4 * 786_000);
    const folga = LIMITE_BLOB_BYTES - (prefixo.length + base64.length + sufixo.length);
    const dentro = await manipularBlob(enviar(emPedacos([prefixo, base64, sufixo, repetir(32, folga)]), await cookieAberto()), deps);
    expect(dentro.status).toBe(200);
    const fora = await manipularBlob(enviar(emPedacos([prefixo, base64, sufixo, repetir(32, folga + 1)]), await cookieAberto()), deps);
    expect(fora.status).toBe(413);
    expect((await fora.json()).erro).toBe('muito-grande');
    expect(github.chamadas).toHaveLength(1);
  });

  it('recusa Origin de outro site (403), sem sessão (401), sem JSON (415) e sem corpo (400), sem falar com o GitHub', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    const cookie = await cookieAberto();
    const casos: [Request, number][] = [
      [enviar('{}', cookie, { origin: 'https://evil.test' }), 403],
      [enviar('{}', undefined), 401],
      [enviar('{}', cookie, { 'content-type': 'text/plain' }), 415],
      [new Request(`${ORIGEM_DE_TESTE}/api/blob`, { method: 'POST', headers: { origin: ORIGEM_DE_TESTE, 'content-type': 'application/json', cookie } }), 400],
    ];
    for (const [requisicao, status] of casos) expect((await manipularBlob(requisicao, deps)).status).toBe(status);
    expect(github.chamadas).toEqual([]);
  });

  it('erros do GitHub viram erros da API', async () => {
    const { deps, github, cookieAberto } = await criarAmbienteComGithub();
    github.falharProxima('POST', '/git/blobs', 401);
    const r = await manipularBlob(enviar(envelope(new Uint8Array([1])), await cookieAberto()), deps);
    expect([r.status, (await r.json()).erro]).toEqual([502, 'github-token']);
  });
});
