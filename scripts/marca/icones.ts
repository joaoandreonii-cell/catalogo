/** O fundo do ícone: o creme (`--color-papel`) da versão clara do logo. Cantos retos, como o resto da marca. */
const FUNDO = '#F4F1EA';
/** Margem em volta do logo, em fração do lado maior: o desenho não encosta na borda da aba do navegador. */
const MARGEM = 0.1;

/**
 * O ícone do site (spec §7.4): o logo oficial centrado num quadrado creme. O `fill` e o `stroke` da raiz do logo vão para
 * um grupo, para os caminhos que dependem deles continuarem iguais.
 */
export function svgDoIcone(logo: string): string {
  const raiz = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(logo);
  const caixa = raiz && /\bviewBox="([-\d.]+)[ ,]+([-\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(raiz[1]);
  if (!raiz || !caixa) throw new Error('O logo precisa ser um SVG com viewBox.');
  const [x, y, largura, altura] = caixa.slice(1).map(Number);
  const lado = Math.round(Math.max(largura, altura) * (1 + 2 * MARGEM));
  const x0 = Math.round(x - (lado - largura) / 2);
  const y0 = Math.round(y - (lado - altura) / 2);
  const herdados = [...raiz[1].matchAll(/\b(fill|stroke)="[^"]*"/g)].map((m) => m[0]).join(' ');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${lado} ${lado}">` +
    `<rect x="${x0}" y="${y0}" width="${lado}" height="${lado}" fill="${FUNDO}"/>` +
    `<g${herdados ? ` ${herdados}` : ''}>${raiz[2]}</g></svg>`
  );
}

/**
 * Um `.ico` com uma imagem PNG dentro (o formato aceita PNG desde o Windows Vista): o cabeçalho de 6 bytes, uma entrada de
 * 16 e os bytes do PNG. É o `/favicon.ico` que navegadores e buscadores pedem direto, sem olhar o `<link rel="icon">`.
 */
export function icoDePng(png: Uint8Array, lado: number): Uint8Array {
  const ico = new Uint8Array(22 + png.length);
  const escritor = new DataView(ico.buffer);
  escritor.setUint16(2, 1, true); // tipo 1: ícone
  escritor.setUint16(4, 1, true); // uma imagem
  ico[6] = lado >= 256 ? 0 : lado; // 0 quer dizer 256
  ico[7] = lado >= 256 ? 0 : lado;
  escritor.setUint16(10, 1, true); // planos
  escritor.setUint16(12, 32, true); // bits por pixel
  escritor.setUint32(14, png.length, true);
  escritor.setUint32(18, 22, true); // onde o PNG começa
  ico.set(png, 22);
  return ico;
}
