/** Os bytes de um arquivo em Base64, o formato do `POST /api/blob` (spec §10). Em pedaços, para não estourar a pilha com fotos de 2 MB. */
export async function blobParaBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const PEDACO = 0x8000;
  let texto = '';
  for (let i = 0; i < bytes.length; i += PEDACO) texto += String.fromCharCode(...bytes.subarray(i, i + PEDACO));
  return btoa(texto);
}
