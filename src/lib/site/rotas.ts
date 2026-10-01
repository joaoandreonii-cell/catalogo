import { linhasVisiveis, produtosAtivos } from '../conteudo/consultas';
import type { Conteudo } from '../conteudo/esquemas';

/** Páginas públicas que vão para o sitemap (spec §8.8). */
export function rotasPublicas(c: Conteudo): string[] {
  return [
    '/',
    ...linhasVisiveis(c)
      .filter((l) => !l.emBreve)
      .map((l) => `/linha/${l.linha.id}`),
    ...produtosAtivos(c).map((p) => `/p/${p.id}`),
  ];
}
