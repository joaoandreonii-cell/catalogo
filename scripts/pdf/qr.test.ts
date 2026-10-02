import QRCode from 'qrcode';
import { describe, expect, it } from 'vitest';
import { desenharQr } from './qr';

/** Refaz a matriz a partir do caminho: cada "M{x} {y}h{n}" pinta n módulos da linha y a partir de x. */
function matrizDoCaminho(caminho: string, tamanho: number): boolean[][] {
  const matriz = Array.from({ length: tamanho }, () => Array<boolean>(tamanho).fill(false));
  for (const [, x, y, n] of caminho.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let i = 0; i < Number(n); i += 1) matriz[Number(y)][Number(x) + i] = true;
  }
  return matriz;
}

describe('desenharQr', () => {
  it('desenha exatamente os módulos escuros do QR code da URL', () => {
    const url = 'https://realacessorios.pages.dev/linha/pet';
    const { tamanho, caminho } = desenharQr(url);
    const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
    expect(tamanho).toBe(modules.size);
    const esperado = Array.from({ length: tamanho }, (_, y) => Array.from({ length: tamanho }, (_, x) => Boolean(modules.get(y, x))));
    expect(matrizDoCaminho(caminho, tamanho)).toEqual(esperado);
  });

  it('junta os módulos vizinhos da mesma linha num retângulo só', () => {
    const { caminho } = desenharQr('https://realacessorios.pages.dev/');
    // O padrão de posição do canto tem 7 módulos escuros seguidos na primeira linha.
    expect(caminho.startsWith('M0 0h7v1h-7z')).toBe(true);
  });
});
