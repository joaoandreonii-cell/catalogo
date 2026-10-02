export function paraBase64(bytes: Uint8Array): string {
  let texto = '';
  for (const byte of bytes) texto += String.fromCharCode(byte);
  return btoa(texto);
}

/** `null` se o texto não for Base64 válido. */
export function deBase64(texto: string): Uint8Array<ArrayBuffer> | null {
  try {
    return Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/** Base64 sem `+`, `/` e `=`, que cabe num cookie. */
export function paraBase64Url(bytes: Uint8Array): string {
  return paraBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deBase64Url(texto: string): Uint8Array<ArrayBuffer> | null {
  const preenchimento = '='.repeat((4 - (texto.length % 4)) % 4);
  return deBase64(texto.replace(/-/g, '+').replace(/_/g, '/') + preenchimento);
}
