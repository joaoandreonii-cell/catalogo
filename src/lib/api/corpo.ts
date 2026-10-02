import { ErroApi } from './respostas';

/** O `Content-Length` do pedido, ou `null` quando não veio (envio em partes) ou não é um número. */
export function tamanhoDeclarado(request: Request): number | null {
  const cabecalho = request.headers.get('content-length');
  if (cabecalho === null || !/^\d+$/.test(cabecalho.trim())) return null;
  return Number(cabecalho);
}

/** Lê o corpo como JSON, recusando o que passa do limite antes de interpretar. */
export async function lerJson(request: Request, limiteBytes: number): Promise<unknown> {
  const declarado = tamanhoDeclarado(request);
  if (declarado !== null && declarado > limiteBytes) throw new ErroApi(413, 'muito-grande', 'Pedido grande demais.');
  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > limiteBytes) throw new ErroApi(413, 'muito-grande', 'Pedido grande demais.');
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErroApi(400, 'json-invalido', 'O corpo não é um JSON válido.');
  }
}
