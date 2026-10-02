import QRCode from 'qrcode';

export type DesenhoQr = { tamanho: number; caminho: string };

/**
 * QR code em vetor (spec §11, contracapa): um caminho SVG com um retângulo por trecho de módulos escuros
 * na mesma linha. Fica nítido em qualquer zoom e ocupa poucos bytes no PDF. A margem branca fica com o desenho.
 */
export function desenharQr(texto: string): DesenhoQr {
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: 'M' });
  const { size } = modules;
  const partes: string[] = [];
  for (let y = 0; y < size; y += 1) {
    let x = 0;
    while (x < size) {
      if (!modules.get(y, x)) {
        x += 1;
        continue;
      }
      const inicio = x;
      while (x < size && modules.get(y, x)) x += 1;
      partes.push(`M${inicio} ${y}h${x - inicio}v1h-${x - inicio}z`);
    }
  }
  return { tamanho: size, caminho: partes.join('') };
}
