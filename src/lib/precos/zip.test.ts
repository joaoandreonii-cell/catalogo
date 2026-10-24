import { describe, expect, it } from 'vitest';
import { criarZip, crc32, ErroDeZip, LIMITE_DESCOMPRIMIDO, lerZip } from './zip';

const texto = (s: string) => new TextEncoder().encode(s);
const lerTexto = (b: Uint8Array | undefined) => new TextDecoder().decode(b);

async function comprimir(bytes: Uint8Array): Promise<Uint8Array> {
  const fluxo = new ReadableStream<BufferSource>({
    start(c) {
      c.enqueue(new Uint8Array(bytes));
      c.close();
    },
  });
  return new Uint8Array(await new Response(fluxo.pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
}

/** Um zip de um arquivo só gravado com outro método (8 = comprimido, como o Excel grava), trocando os campos do zip guardado. */
async function zipCom(metodo: number, nome: string, conteudo: string): Promise<Uint8Array> {
  const original = texto(conteudo);
  const dados = metodo === 8 ? await comprimir(original) : original;
  const guardado = criarZip([{ nome, dados }]);
  const nomeBytes = texto(nome).length;
  const v = new DataView(guardado.buffer);
  const centralAntes = 30 + nomeBytes + dados.length;
  const crc = crc32(original);
  v.setUint16(8, metodo, true);
  v.setUint32(14, crc, true);
  v.setUint32(22, original.length, true);
  v.setUint16(centralAntes + 10, metodo, true);
  v.setUint32(centralAntes + 16, crc, true);
  v.setUint32(centralAntes + 24, original.length, true);
  return guardado;
}

describe('crc32', () => {
  it('dá o valor de referência do padrão', () => {
    expect(crc32(texto('123456789'))).toBe(0xcbf43926);
  });
});

describe('criarZip e lerZip', () => {
  it('ida e volta: os mesmos arquivos, inclusive com acento no nome', async () => {
    const zip = criarZip([
      { nome: '[Content_Types].xml', dados: texto('<Types/>') },
      { nome: 'xl/Preços.xml', dados: texto('<c>7,80 → 8,42</c>') },
    ]);
    const lido = await lerZip(zip);
    expect([...lido.keys()]).toEqual(['[Content_Types].xml', 'xl/Preços.xml']);
    expect(lerTexto(lido.get('xl/Preços.xml'))).toBe('<c>7,80 → 8,42</c>');
  });

  it('o mesmo conteúdo dá sempre os mesmos bytes (sem data no arquivo)', () => {
    const arquivos = [{ nome: 'a.xml', dados: texto('a') }];
    expect(criarZip(arquivos)).toEqual(criarZip(arquivos));
  });

  it('lê o arquivo comprimido, como o Excel grava', async () => {
    const zip = await zipCom(8, 'xl/worksheets/sheet1.xml', '<sheetData>'.repeat(50));
    expect(lerTexto((await lerZip(zip)).get('xl/worksheets/sheet1.xml'))).toBe('<sheetData>'.repeat(50));
  });

  it('lê o zip com comentário no fim', async () => {
    const zip = criarZip([{ nome: 'a.xml', dados: texto('a') }]);
    const comComentario = new Uint8Array(zip.length + 5);
    comComentario.set(zip);
    comComentario.set(texto('oi!!!'), zip.length);
    new DataView(comComentario.buffer).setUint16(zip.length - 2, 5, true);
    expect(lerTexto((await lerZip(comComentario)).get('a.xml'))).toBe('a');
  });

  it('o que não é zip é recusado com a mensagem para a pessoa', async () => {
    await expect(lerZip(texto('Código;Lojista\n'))).rejects.toThrow(new ErroDeZip('O arquivo não é uma planilha do Excel (.xlsx).'));
  });

  it('um zip cortado no meio é recusado', async () => {
    const zip = criarZip([{ nome: 'a.xml', dados: texto('a'.repeat(100)) }]);
    const cortado = new Uint8Array([...zip.subarray(0, 60), ...zip.subarray(zip.length - 22)]);
    await expect(lerZip(cortado)).rejects.toThrow('O arquivo está corrompido.');
  });

  it('um método de compressão que o navegador não abre é recusado com o que fazer', async () => {
    await expect(lerZip(await zipCom(12, 'a.xml', 'a'))).rejects.toThrow('A planilha usa um tipo de compressão que o painel não lê. Salve de novo no Excel como .xlsx.');
  });

  it('uma parte que cresce demais ao abrir (bomba de descompressão) é recusada, sem encher a memória', async () => {
    const bomba = await zipCom(8, 'xl/worksheets/sheet1.xml', 'a'.repeat(LIMITE_DESCOMPRIMIDO + 1));
    expect(bomba.length).toBeLessThan(200 * 1024);
    await expect(lerZip(bomba)).rejects.toThrow('Uma parte do arquivo é grande demais para uma planilha de preços.');
  });

  it('só abre as partes que a leitura pede: o resto (imagens, por exemplo) nem é descomprimido', async () => {
    const zip = await zipCom(8, 'xl/media/grande.bin', 'a'.repeat(LIMITE_DESCOMPRIMIDO + 1));
    const lido = await lerZip(zip, (nome) => nome.endsWith('.xml'));
    expect([...lido.keys()]).toEqual([]);
  });
});
