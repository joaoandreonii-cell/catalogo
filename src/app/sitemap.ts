import type { MetadataRoute } from 'next';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { rotasPublicas } from '@/lib/site/rotas';
import { urlAbsoluta } from '@/lib/site/url';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return rotasPublicas(obterConteudo()).map((caminho) => ({ url: urlAbsoluta(caminho) }));
}
