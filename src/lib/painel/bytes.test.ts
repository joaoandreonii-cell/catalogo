import { describe, expect, it } from 'vitest';
import { blobParaBase64 } from './bytes';

describe('blobParaBase64', () => {
  it('codifica os bytes do arquivo em Base64', async () => {
    expect(await blobParaBase64(new Blob(['foto de teste']))).toBe(btoa('foto de teste'));
    expect(await blobParaBase64(new Blob([]))).toBe('');
  });

  it('aguenta um arquivo de 2 MB com todos os valores de byte, sem estourar a pilha', async () => {
    const bytes = new Uint8Array(2 * 1024 * 1024).map((_, i) => i % 256);
    const base64 = await blobParaBase64(new Blob([bytes]));
    expect(base64.length).toBe(Math.ceil(bytes.length / 3) * 4);
    const volta = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    expect(volta.length).toBe(bytes.length);
    expect(volta[255]).toBe(255);
    expect(volta[256]).toBe(0);
    expect(volta[volta.length - 1]).toBe(bytes[bytes.length - 1]);
  });
});
