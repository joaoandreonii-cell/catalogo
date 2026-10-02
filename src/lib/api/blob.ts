import type { Dependencias } from './ambiente';
import { tamanhoDeclarado } from './corpo';
import { configGithub, criarClienteGithub, viaGithub } from './github';
import { exigirJson, exigirOrigem, exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import type { RespostaSha } from './tipos';

/** Foto reduzida no navegador (≤ 2 MB) em Base64, mais o envelope JSON: o envio aceita até 3 MB (spec §9.4). */
export const LIMITE_BLOB_BYTES = 3 * 1024 * 1024;

/** Conta os bytes que passam e derruba o fluxo se passar do limite. `estado.excedeu` diz por que o fluxo caiu. */
function limitar(corpo: ReadableStream<Uint8Array>, limite: number) {
  const estado = { excedeu: false };
  let total = 0;
  const fluxo = corpo.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(pedaco, controle) {
        total += pedaco.byteLength;
        if (total > limite) {
          estado.excedeu = true;
          controle.error(new Error('limite do corpo'));
          return;
        }
        controle.enqueue(pedaco);
      },
    }),
  );
  return { fluxo, estado };
}

/**
 * `POST /api/blob`: o corpo `{"content":"<base64>","encoding":"base64"}` segue em fluxo para `POST /git/blobs` do GitHub,
 * sem ser lido nem interpretado aqui (o plano gratuito dá 10 ms de CPU por requisição). Um blob solto não muda nada no
 * repositório: só entra num commit se `/api/publicar` o citar.
 */
export function manipularBlob(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    await exigirSessao(request, deps);
    exigirJson(request);
    const github = criarClienteGithub(configGithub(deps.env), deps.fetch);
    if (!request.body) throw new ErroApi(400, 'pedido-invalido', 'Envie a foto no corpo do pedido.');

    const declarado = tamanhoDeclarado(request);
    if (declarado !== null && declarado > LIMITE_BLOB_BYTES) throw new ErroApi(413, 'muito-grande', 'A foto é grande demais. O limite é de 3 MB.');
    // Com o tamanho declarado, o fluxo segue direto. Sem ele (envio em partes), conta os bytes no caminho.
    const limitado = declarado !== null ? null : limitar(request.body, LIMITE_BLOB_BYTES);
    try {
      const sha = await viaGithub(() => github.criarBlob(limitado ? limitado.fluxo : request.body!));
      const corpo: RespostaSha = { sha };
      return respostaJson(corpo);
    } catch (e) {
      if (limitado?.estado.excedeu) throw new ErroApi(413, 'muito-grande', 'A foto é grande demais. O limite é de 3 MB.');
      throw e;
    }
  });
}
