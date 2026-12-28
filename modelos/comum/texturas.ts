import sharp from 'sharp';
import { celulas, oitavas2, sorteio } from './ruido';
import { limitar, suavizar } from './vetor';

/** Texturas desenhadas por conta: repetem sem emenda e não têm nada de nenhuma foto. */

type Altura = (u: number, v: number) => number;

/** Transforma um relevo (altura em mm de um azulejo de `mm` milímetros) num mapa de normais em webp. */
async function mapaDeNormais(altura: Altura, lado: number, mm: readonly [number, number], qualidade: number): Promise<Buffer> {
  const h = new Float32Array(lado * lado);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) h[y * lado + x] = altura(x / lado, y / lado);
  const em = (x: number, y: number) => h[((y + lado) % lado) * lado + ((x + lado) % lado)];
  const px = Buffer.alloc(lado * lado * 3);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const dx = ((em(x + 1, y) - em(x - 1, y)) * lado) / (2 * mm[0]);
    const dy = ((em(x, y + 1) - em(x, y - 1)) * lado) / (2 * mm[1]);
    const c = 1 / Math.hypot(dx, dy, 1);
    // A linha 0 da imagem é v = 0 e, na peça, y cresce para cima junto com v: as duas derivadas entram com o mesmo sinal.
    [-dx * c, -dy * c, c].forEach((n, i) => (px[(y * lado + x) * 3 + i] = Math.round((n * 0.5 + 0.5) * 255)));
  }
  return sharp(px, { raw: { width: lado, height: lado, channels: 3 } }).webp({ quality: qualidade, smartSubsample: true, effort: 6 }).toBuffer();
}

async function mapaDeCor(cor: (u: number, v: number) => readonly [number, number, number], lado: number, qualidade: number): Promise<Buffer> {
  const px = Buffer.alloc(lado * lado * 3);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) cor(x / lado, y / lado).forEach((c, i) => (px[(y * lado + x) * 3 + i] = Math.round(limitar(c, 0, 1) * 255)));
  return sharp(px, { raw: { width: lado, height: lado, channels: 3 } }).webp({ quality: qualidade, effort: 6 }).toBuffer();
}

/** Grão do couro: células miúdas separadas por sulcos, com ondulação mais larga por baixo. Azulejo de 36 mm. */
export const GRAO = [36, 36] as const;
export const graoDoCouro = () =>
  mapaDeNormais(
    (u, v) => {
      const torto = 0.35 * oitavas2(u * 12, v * 12, 2, 12, 3);
      const c = celulas(u * 34 + torto, v * 34 + torto, 34, 11);
      return 0.075 * suavizar(0, 0.42, c) + 0.05 * oitavas2(u * 70, v * 70, 2, 70, 5) + 0.16 * oitavas2(u * 7, v * 7, 3, 7, 9);
    },
    512,
    GRAO,
    82,
  );

/** Manchas suaves do couro. Multiplica a cor do material. Azulejo de 90 mm. */
export const MANCHAS = [90, 90] as const;
export const manchasDoCouro = () =>
  mapaDeCor(
    (u, v) => {
      const larga = oitavas2(u * 5, v * 5, 4, 5, 21);
      const fina = oitavas2(u * 60, v * 60, 3, 60, 22);
      const t = 0.88 + 0.13 * larga + 0.05 * fina;
      return [t, t - 0.012 - 0.02 * larga, t - 0.02 - 0.03 * larga];
    },
    512,
    78,
  );

/** O carnal: fibras curtas e felpudas. Azulejo de 24 mm. */
export const FELPA = [24, 24] as const;
export const felpaDoCarnal = () =>
  mapaDeNormais((u, v) => 0.11 * oitavas2(u * 40, v * 24, 3, 8, 31) + 0.06 * oitavas2(u * 96, v * 96, 2, 96, 33), 256, FELPA, 80);

/** Trama do polipropileno: gomos inclinados em fileiras, com o vizinho deslocado de meio gomo. Azulejo de 2 × 2 gomos. */
export const TRAMA = [4.8, 4.4] as const;
const gomos = (u: number, v: number) => {
  const [x, y] = [u * TRAMA[0], v * TRAMA[1]];
  let alto = 0;
  let qual = 0;
  for (let i = -1; i <= 3; i++) for (let j = -2; j <= 3; j++) {
    const dx = x - (i + 0.5) * 2.4;
    const dy = y - (j + (Math.abs(i % 2) === 1 ? 0.5 : 0)) * 2.2;
    const a = 0.42;
    const p = (dx * Math.cos(a) - dy * Math.sin(a)) / 1.02;
    const q = (dx * Math.sin(a) + dy * Math.cos(a)) / 1.4;
    const h = 1 - p * p - q * q;
    if (h > alto) {
      alto = h;
      qual = p;
    }
  }
  return { alto: Math.sqrt(alto), fio: qual };
};
export const relevoDaTrama = () =>
  mapaDeNormais((u, v) => { const { alto, fio } = gomos(u, v); return 0.42 * alto + 0.02 * Math.cos(fio * 16); }, 256, TRAMA, 86);
export const corDaTrama = () =>
  mapaDeCor((u, v) => {
    const { alto, fio } = gomos(u, v);
    const t = 0.34 + 0.5 * alto + 0.12 * Math.cos(fio * 16) + 0.05 * (sorteio(Math.floor(u * 256), Math.floor(v * 256)) - 0.5);
    return [t, t, t];
  }, 256, 80);
