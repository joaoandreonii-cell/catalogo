import { misturar } from './vetor';

/** Ruídos determinísticos: a mesma entrada dá sempre o mesmo modelo, byte a byte. */

/** Sorteio fixo por célula inteira, de 0 a 1. */
export function sorteio(x: number, y: number, z = 0, semente = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul(semente | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const curva = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const dentro = (i: number, periodo: number) => (periodo > 0 ? ((i % periodo) + periodo) % periodo : i);

/** Ruído suave em 2D, de -1 a 1. Com `periodo`, repete a cada `periodo` células nos dois eixos (para texturas que se emendam). */
export function ruido2(x: number, y: number, periodo = 0, semente = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = curva(x - xi);
  const ty = curva(y - yi);
  const v = (i: number, j: number) => sorteio(dentro(xi + i, periodo), dentro(yi + j, periodo), 0, semente);
  return misturar(misturar(v(0, 0), v(1, 0), tx), misturar(v(0, 1), v(1, 1), tx), ty) * 2 - 1;
}

/** Soma de oitavas do `ruido2`, cada uma com o dobro da frequência e metade da força. O período dobra junto, então a emenda continua certa. */
export function oitavas2(x: number, y: number, n: number, periodo = 0, semente = 0): number {
  let soma = 0;
  let forca = 1;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const f = 2 ** i;
    soma += ruido2(x * f, y * f, periodo * f, semente + i * 101) * forca;
    total += forca;
    forca *= 0.5;
  }
  return soma / total;
}

/** Células irregulares (o desenho do grão do couro): a distância à borda da célula mais próxima, 0 no sulco e ~1 no meio do grão. */
export function celulas(x: number, y: number, periodo: number, semente = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = dentro(xi + i, periodo);
      const cy = dentro(yi + j, periodo);
      const px = xi + i + 0.1 + 0.8 * sorteio(cx, cy, 1, semente);
      const py = yi + j + 0.1 + 0.8 * sorteio(cx, cy, 2, semente);
      const d = Math.hypot(px - x, py - y);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) d2 = d;
    }
  }
  return d2 - d1;
}
