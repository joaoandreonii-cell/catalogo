import type { Dependencias } from './ambiente';
import { caminhoPermitido, ehFoto, SHA_GIT } from './caminhos';
import { lerJson } from './corpo';
import { configGithub, criarClienteGithub, viaGithub, type ClienteGithub, type EntradaArvore } from './github';
import { PREFIXO_DO_PAINEL } from './historico';
import { exigirJson, exigirOrigem, exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import type { ArquivoPublicacao, RespostaSha } from './tipos';

export const LIMITE_ARQUIVOS = 300;
export const LIMITE_TEXTO_JSON = 256 * 1024;
export const LIMITE_TOTAL_TEXTO = 1024 * 1024;
export const LIMITE_CORPO = LIMITE_TOTAL_TEXTO + 256 * 1024;
export const LIMITE_MENSAGEM = 300;
/** A primeira tentativa e até 2 repetições quando alguém commita no meio (spec §10). */
export const MAXIMO_DE_TENTATIVAS = 3;

const ARQUIVOS_GLOBAIS = /^content\/(?:config|linhas|categorias|cores)\.json$/;

export type PedidoValido = { mensagem: string; arquivos: ArquivoPublicacao[] };

const pedidoInvalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);

/** Confere a forma do pedido. A validação do conteúdo em si (esquemas) é do painel e do build; aqui só a segurança e o JSON bem formado. */
export function validarPedido(corpo: unknown): PedidoValido {
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) throw pedidoInvalido('O pedido de publicação está incompleto.');
  const { mensagem, arquivos } = corpo as { mensagem?: unknown; arquivos?: unknown };
  if (typeof mensagem !== 'string' || mensagem.trim() === '') throw pedidoInvalido('Informe a mensagem da publicação.');
  if (!Array.isArray(arquivos) || arquivos.length === 0) throw pedidoInvalido('Não há nenhum arquivo para publicar.');
  if (arquivos.length > LIMITE_ARQUIVOS) throw new ErroApi(413, 'muito-grande', `Muitos arquivos de uma vez (o máximo é ${LIMITE_ARQUIVOS}).`);

  const vistos = new Set<string>();
  let totalTexto = 0;
  const validados = arquivos.map((bruto): ArquivoPublicacao => {
    if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) throw pedidoInvalido('Um dos arquivos do pedido está incompleto.');
    const { caminho, acao, texto, blobSha, shaOriginal } = bruto as Record<string, unknown>;
    if (typeof caminho !== 'string' || !caminhoPermitido(caminho)) {
      throw new ErroApi(400, 'caminho-invalido', `Caminho não permitido: ${String(caminho).slice(0, 120)}`);
    }
    if (vistos.has(caminho)) throw pedidoInvalido(`Arquivo repetido no pedido: ${caminho}`);
    vistos.add(caminho);
    if (acao !== 'gravar' && acao !== 'apagar') throw pedidoInvalido(`Ação desconhecida em ${caminho}.`);
    if (shaOriginal !== null && (typeof shaOriginal !== 'string' || !SHA_GIT.test(shaOriginal))) throw pedidoInvalido(`SHA original inválido em ${caminho}.`);

    if (acao === 'apagar') {
      if (texto !== undefined || blobSha !== undefined) throw pedidoInvalido(`Apagar ${caminho} não leva conteúdo.`);
      if (shaOriginal === null) throw pedidoInvalido(`Para apagar ${caminho}, informe o SHA que o painel viu.`);
      if (ARQUIVOS_GLOBAIS.test(caminho)) throw new ErroApi(400, 'caminho-invalido', `${caminho} não pode ser apagado.`);
      return { caminho, acao, shaOriginal };
    }
    if (ehFoto(caminho)) {
      if (texto !== undefined) throw pedidoInvalido(`A foto ${caminho} vai pelo envio de fotos, não como texto.`);
      if (typeof blobSha !== 'string' || !SHA_GIT.test(blobSha)) throw pedidoInvalido(`A foto ${caminho} não foi enviada.`);
      return { caminho, acao, blobSha, shaOriginal };
    }
    if (blobSha !== undefined) throw pedidoInvalido(`${caminho} é um JSON: envie o texto.`);
    if (typeof texto !== 'string') throw pedidoInvalido(`Falta o conteúdo de ${caminho}.`);
    const bytes = new TextEncoder().encode(texto).length;
    totalTexto += bytes;
    if (bytes > LIMITE_TEXTO_JSON || totalTexto > LIMITE_TOTAL_TEXTO) throw new ErroApi(413, 'muito-grande', 'Conteúdo grande demais para uma publicação.');
    try {
      JSON.parse(texto);
    } catch {
      throw new ErroApi(400, 'json-invalido', `${caminho} não é um JSON válido.`);
    }
    return { caminho, acao, texto, shaOriginal };
  });
  return { mensagem, arquivos: validados };
}

/** Uma linha só ou várias, sem caracteres de controle, com "Painel:" na frente (é por ele que o histórico reconhece a origem). */
export function mensagemDoCommit(mensagem: string): string {
  const limpa = mensagem
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .trim();
  const comPrefixo = limpa.startsWith(PREFIXO_DO_PAINEL) ? limpa : `${PREFIXO_DO_PAINEL} ${limpa}`;
  const letras = [...comPrefixo];
  return letras.length <= LIMITE_MENSAGEM ? comPrefixo : `${letras.slice(0, LIMITE_MENSAGEM - 1).join('').trimEnd()}…`;
}

/** Caminhos cujo SHA atual no repositório (ou `null`, se não existe) não é o `shaOriginal` que o painel viu. */
export function detectarConflitos(arquivos: ArquivoPublicacao[], atuais: Record<string, string>): string[] {
  return arquivos.filter((a) => (atuais[a.caminho] ?? null) !== a.shaOriginal).map((a) => a.caminho);
}

/** Entradas do `POST /git/trees`: texto dos JSON, `sha` das fotos já enviadas e `sha: null` para apagar. */
export function entradasDaArvore(arquivos: ArquivoPublicacao[]): EntradaArvore[] {
  return arquivos.map((a): EntradaArvore => {
    if (a.acao === 'apagar') return { path: a.caminho, mode: '100644', type: 'blob', sha: null };
    if (ehFoto(a.caminho)) return { path: a.caminho, mode: '100644', type: 'blob', sha: a.blobSha };
    return { path: a.caminho, mode: '100644', type: 'blob', content: a.texto };
  });
}

async function publicar(github: ClienteGithub, pedido: PedidoValido): Promise<string> {
  const mensagem = mensagemDoCommit(pedido.mensagem);
  for (let tentativa = 1; tentativa <= MAXIMO_DE_TENTATIVAS; tentativa += 1) {
    const cabeca = await github.lerCabeca();
    const conflitos = detectarConflitos(pedido.arquivos, await github.lerArquivos(cabeca.arvore));
    if (conflitos.length > 0) {
      throw new ErroApi(409, 'conflito', 'Estes itens foram alterados por outra publicação depois que você começou.', { conflitos });
    }
    const arvore = await github.criarArvore(cabeca.arvore, entradasDaArvore(pedido.arquivos));
    const commit = await github.criarCommit(mensagem, arvore, cabeca.commit);
    if ((await github.atualizarRamo(commit)) === 'ok') return commit;
  }
  throw new ErroApi(503, 'repositorio-ocupado', 'O repositório está recebendo outras alterações. Tente de novo em instantes.');
}

/** `POST /api/publicar` (spec §10): confere concorrência por arquivo e faz um commit com tudo. Devolve o SHA do commit. */
export function manipularPublicar(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    await exigirSessao(request, deps);
    exigirJson(request);
    const github = criarClienteGithub(configGithub(deps.env), deps.fetch);
    const pedido = validarPedido(await lerJson(request, LIMITE_CORPO));
    const sha = await viaGithub(() => publicar(github, pedido));
    const corpo: RespostaSha = { sha };
    return respostaJson(corpo);
  });
}
