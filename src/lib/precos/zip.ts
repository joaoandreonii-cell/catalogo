/**
 * O mínimo de zip para a planilha de preços (spec da fase 8, §14.4): um `.xlsx` é um zip com XML dentro. Gravar não
 * comprime nada (o arquivo é pequeno e todo programa lê); ler aceita os dois jeitos que Excel, LibreOffice e Google
 * Planilhas gravam: guardado (método 0) e comprimido (método 8, que o `DecompressionStream` do navegador abre).
 */

export class ErroDeZip extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeZip';
  }
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = TABELA_CRC[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** O quanto as partes de um zip podem ocupar depois de abertas: a planilha de preços tem uns 15 KB, e um zip pequeno pode esconder gigabytes. */
export const LIMITE_DESCOMPRIMIDO = 8 * 1024 * 1024;

/** 1º de janeiro de 1980, a data mais antiga do zip: o arquivo sai igual a cada exportação do mesmo conteúdo. */
const DATA_DOS = (0 << 9) | (1 << 5) | 1;
/** Bit 11: os nomes estão em UTF-8. */
const NOMES_EM_UTF8 = 0x0800;

/** Um zip sem compressão com os arquivos dados, na ordem dada. */
export function criarZip(arquivos: { nome: string; dados: Uint8Array }[]): Uint8Array {
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let posicao = 0;
  for (const { nome, dados } of arquivos) {
    const nomeBytes = new TextEncoder().encode(nome);
    const crc = crc32(dados);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, NOMES_EM_UTF8, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, 0, true);
    local.setUint16(12, DATA_DOS, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dados.length, true);
    local.setUint32(22, dados.length, true);
    local.setUint16(26, nomeBytes.length, true);
    local.setUint16(28, 0, true);
    const entrada = new DataView(new ArrayBuffer(46));
    entrada.setUint32(0, 0x02014b50, true);
    entrada.setUint16(4, 20, true);
    entrada.setUint16(6, 20, true);
    entrada.setUint16(8, NOMES_EM_UTF8, true);
    entrada.setUint16(10, 0, true);
    entrada.setUint16(12, 0, true);
    entrada.setUint16(14, DATA_DOS, true);
    entrada.setUint32(16, crc, true);
    entrada.setUint32(20, dados.length, true);
    entrada.setUint32(24, dados.length, true);
    entrada.setUint16(28, nomeBytes.length, true);
    entrada.setUint32(42, posicao, true);
    partes.push(new Uint8Array(local.buffer), nomeBytes, dados);
    central.push(new Uint8Array(entrada.buffer), nomeBytes);
    posicao += 30 + nomeBytes.length + dados.length;
  }
  const tamanhoCentral = central.reduce((soma, p) => soma + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamanhoCentral, true);
  fim.setUint32(16, posicao, true);
  return juntar([...partes, ...central, new Uint8Array(fim.buffer)]);
}

function juntar(partes: Uint8Array[]): Uint8Array {
  const tudo = new Uint8Array(partes.reduce((soma, p) => soma + p.length, 0));
  let i = 0;
  for (const p of partes) {
    tudo.set(p, i);
    i += p.length;
  }
  return tudo;
}

/** Abre uma parte comprimida, parando e recusando se passar de `limite` bytes (o zip de 1 MB que esconde gigabytes). */
async function descomprimir(bytes: Uint8Array, limite: number): Promise<Uint8Array> {
  // Um ReadableStream feito à mão: o Blob do jsdom (nos testes) não tem `.stream()`.
  const fluxo = new ReadableStream<BufferSource>({
    start(controle) {
      controle.enqueue(new Uint8Array(bytes));
      controle.close();
    },
  });
  const leitor = fluxo.pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const pedacos: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.length;
      if (total > limite) {
        void leitor.cancel().catch(() => undefined);
        throw new ErroDeZip('Uma parte do arquivo é grande demais para uma planilha de preços.');
      }
      pedacos.push(value);
    }
  } catch (e) {
    if (e instanceof ErroDeZip) throw e;
    throw new ErroDeZip('Uma parte do arquivo está corrompida.');
  }
  return juntar(pedacos);
}

/**
 * Os arquivos de um zip, pelo nome. Só abre os que `aceitar` pedir (todos, se não vier), e todos juntos não passam de
 * `LIMITE_DESCOMPRIMIDO`. Lança `ErroDeZip` se os bytes não forem um zip que dê para ler.
 */
export async function lerZip(bytes: Uint8Array, aceitar: (nome: string) => boolean = () => true): Promise<Map<string, Uint8Array>> {
  let restante = LIMITE_DESCOMPRIMIDO;
  const visao = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // O fim do diretório central fica nos últimos 22 bytes, ou antes deles se o zip tiver um comentário (até 65.535 bytes).
  let fim = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i -= 1) {
    if (visao.getUint32(i, true) === 0x06054b50) {
      fim = i;
      break;
    }
  }
  if (fim < 0) throw new ErroDeZip('O arquivo não é uma planilha do Excel (.xlsx).');
  const quantos = visao.getUint16(fim + 10, true);
  let i = visao.getUint32(fim + 16, true);
  const arquivos = new Map<string, Uint8Array>();
  for (let n = 0; n < quantos; n += 1) {
    if (i + 46 > bytes.length || visao.getUint32(i, true) !== 0x02014b50) throw new ErroDeZip('O arquivo está corrompido.');
    const metodo = visao.getUint16(i + 10, true);
    const tamanho = visao.getUint32(i + 20, true);
    const tamanhoNome = visao.getUint16(i + 28, true);
    const tamanhoExtra = visao.getUint16(i + 30, true);
    const tamanhoComentario = visao.getUint16(i + 32, true);
    const local = visao.getUint32(i + 42, true);
    const nome = new TextDecoder().decode(bytes.subarray(i + 46, i + 46 + tamanhoNome));
    if (local + 30 > bytes.length || visao.getUint32(local, true) !== 0x04034b50) throw new ErroDeZip('O arquivo está corrompido.');
    const inicio = local + 30 + visao.getUint16(local + 26, true) + visao.getUint16(local + 28, true);
    const dados = bytes.subarray(inicio, inicio + tamanho);
    if (dados.length !== tamanho) throw new ErroDeZip('O arquivo está corrompido.');
    if (!aceitar(nome)) {
      i += 46 + tamanhoNome + tamanhoExtra + tamanhoComentario;
      continue;
    }
    if (metodo === 0) arquivos.set(nome, dados);
    else if (metodo === 8) {
      const aberto = await descomprimir(dados, restante);
      restante -= aberto.length;
      arquivos.set(nome, aberto);
    } else throw new ErroDeZip('A planilha usa um tipo de compressão que o painel não lê. Salve de novo no Excel como .xlsx.');
    i += 46 + tamanhoNome + tamanhoExtra + tamanhoComentario;
  }
  return arquivos;
}
