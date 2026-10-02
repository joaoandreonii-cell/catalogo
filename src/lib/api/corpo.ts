import { ErroApi } from './respostas';

/** O `Content-Length` do pedido, ou `null` quando não veio (envio em partes) ou não é um número. */
export function tamanhoDeclarado(request: Request): number | null {
  const cabecalho = request.headers.get('content-length');
  if (cabecalho === null || !/^\d+$/.test(cabecalho.trim())) return null;
  return Number(cabecalho);
}

const muitoGrande = () => new ErroApi(413, 'muito-grande', 'Pedido grande demais.');

/** Lê o corpo contando os bytes e para (cancelando o resto) assim que passa do limite: um envio em partes não é puxado até o fim. */
async function lerTextoLimitado(request: Request, limiteBytes: number): Promise<string> {
  const leitor = request.body?.getReader();
  if (!leitor) return '';
  const pedacos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > limiteBytes) {
      await leitor.cancel().catch(() => {});
      throw muitoGrande();
    }
    pedacos.push(value);
  }
  const bytes = new Uint8Array(total);
  let posicao = 0;
  for (const pedaco of pedacos) {
    bytes.set(pedaco, posicao);
    posicao += pedaco.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Lê o corpo como JSON, recusando o que passa do limite antes de interpretar (e sem ler o corpo todo). */
export async function lerJson(request: Request, limiteBytes: number): Promise<unknown> {
  const declarado = tamanhoDeclarado(request);
  if (declarado !== null && declarado > limiteBytes) throw muitoGrande();
  const texto = await lerTextoLimitado(request, limiteBytes);
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErroApi(400, 'json-invalido', 'O corpo não é um JSON válido.');
  }
}
