import type { MetadataRoute } from 'next';
import { urlAbsoluta } from '@/lib/site/url';

export const dynamic = 'force-static';

/** Indexação liberada no site público. /admin sai pelo X-Robots-Tag do public/_headers (spec §8.8 e §13). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: urlAbsoluta('/sitemap.xml') };
}
