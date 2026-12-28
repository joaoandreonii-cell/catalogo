/** Contas de vetor e de curva usadas na montagem dos modelos 3D. As medidas são em milímetros. */
export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];

export const somar = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtrair = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const escalar = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const produtoEscalar = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const produtoVetorial = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tamanho = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export function unitario(a: V3): V3 {
  const t = tamanho(a);
  return t < 1e-12 ? [0, 0, 0] : [a[0] / t, a[1] / t, a[2] / t];
}
/** `origem + eixoX·x + eixoY·y + eixoZ·z`. */
export const noQuadro = (origem: V3, eixoX: V3, eixoY: V3, eixoZ: V3, x: number, y: number, z: number): V3 => [
  origem[0] + eixoX[0] * x + eixoY[0] * y + eixoZ[0] * z,
  origem[1] + eixoX[1] * x + eixoY[1] * y + eixoZ[1] * z,
  origem[2] + eixoX[2] * x + eixoY[2] * y + eixoZ[2] * z,
];
export const misturar = (a: number, b: number, t: number): number => a + (b - a) * t;
export const misturarV3 = (a: V3, b: V3, t: number): V3 => [misturar(a[0], b[0], t), misturar(a[1], b[1], t), misturar(a[2], b[2], t)];
export const limitar = (x: number, min: number, max: number): number => Math.min(max, Math.max(min, x));
/** Vai de 0 (em `a`) a 1 (em `b`) sem quina nas pontas. */
export function suavizar(a: number, b: number, x: number): number {
  const t = limitar((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
/** `n + 1` valores igualmente espaçados de `a` a `b`. */
export const passos = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => misturar(a, b, i / n));
/** Valores de `a` a `b` com espaçamento de no máximo `passo`. */
export const aCada = (a: number, b: number, passo: number): number[] => passos(a, b, Math.max(1, Math.ceil(Math.abs(b - a) / passo - 1e-9)));
