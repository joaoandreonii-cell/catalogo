export const LARGURAS = [400, 800, 1200] as const;
export type Largura = (typeof LARGURAS)[number];
export type Dimensoes = Record<string, { largura: number; altura: number }>;

export function baseFoto(arquivo: string): string {
  return arquivo.replace(/\.jpg$/i, '');
}

export function urlWebp(arquivo: string, largura: Largura): string {
  return `/img/${baseFoto(arquivo)}-${largura}.webp`;
}

export function srcSetWebp(arquivo: string): string {
  return LARGURAS.map((l) => `${urlWebp(arquivo, l)} ${l}w`).join(', ');
}

export function urlOg(arquivo: string): string {
  return `/img/${baseFoto(arquivo)}-og.jpg`;
}
