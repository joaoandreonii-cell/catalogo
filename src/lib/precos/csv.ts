import type { Celula } from './xlsx';

/**
 * O texto de um CSV: em UTF-8 (com ou sem a marca do começo, o BOM) ou, se não for UTF-8 válido, em Windows-1252, que é
 * como o "CSV (separado por vírgulas)" do Excel em português grava os acentos.
 */
function decodificar(bytes: Uint8Array): string {
  const semBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(semBom);
  } catch {
    return new TextDecoder('windows-1252').decode(semBom);
  }
}

/** O separador mais frequente na primeira linha, fora das aspas: ";" (Excel em português), "," ou tabulação. */
function separadorDe(texto: string): string {
  const primeira = texto.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
  const contagens = [';', ',', '\t'].map((s) => [s, primeira.split(s).length - 1] as const);
  const [maior] = [...contagens].sort((a, b) => b[1] - a[1]);
  return maior[1] > 0 ? maior[0] : ';';
}

/** As células de um CSV, linha por linha (`linhas[0]` é a linha 1). Célula vazia vira `null`; o resto fica texto. */
export function lerCsv(bytes: Uint8Array): Celula[][] {
  const texto = decodificar(bytes);
  const separador = separadorDe(texto);
  const linhas: Celula[][] = [];
  let linha: Celula[] = [];
  let campo = '';
  let entreAspas = false;
  const fecharCampo = () => {
    linha.push(campo === '' ? null : campo);
    campo = '';
  };
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') entreAspas = false;
      else campo += c;
    } else if (c === '"') entreAspas = true;
    else if (c === separador) fecharCampo();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i += 1;
      fecharCampo();
      linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo !== '' || linha.length > 0) {
    fecharCampo();
    linhas.push(linha);
  }
  return linhas.map((l) => (l.every((c) => c === null) ? [] : l));
}
