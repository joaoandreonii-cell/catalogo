import fs from 'node:fs';
import type http from 'node:http';
import path from 'node:path';

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

export type Redirecionamento = { origem: string; destino: string; status: number };

/** As regras do `_redirects` da Cloudflare que o catálogo usa: "origem destino [status]" por linha (302 sem status); "#" é comentário. */
export function lerRedirecionamentos(texto: string): Redirecionamento[] {
  return texto.split(/\r?\n/).flatMap((linha) => {
    const [origem, destino, status] = linha.trim().split(/\s+/);
    if (!origem || !destino || origem.startsWith('#')) return [];
    return [{ origem, destino, status: Number(status ?? 302) }];
  });
}

function redirecionamentosDe(raiz: string): Redirecionamento[] {
  const arquivo = path.join(raiz, '_redirects');
  return fs.existsSync(arquivo) ? lerRedirecionamentos(fs.readFileSync(arquivo, 'utf8')) : [];
}

/** Resolve `/linha/pet` → `out/linha/pet.html`, `/` → `out/index.html`, como o Cloudflare Pages faz. */
export function resolverArquivo(raiz: string, url: string): string | null {
  const caminho = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  for (const candidato of [caminho, `${caminho}.html`, path.join(caminho, 'index.html')]) {
    const arquivo = path.join(raiz, candidato);
    if (arquivo.startsWith(raiz) && fs.existsSync(arquivo) && fs.statSync(arquivo).isFile()) return arquivo;
  }
  return null;
}

/** Entrega o arquivo do `out/` que casa com a URL, ou a página 404 do site. Antes, como a Cloudflare, segue o `_redirects`. */
export function servirEstatico(raiz: string, req: http.IncomingMessage, res: http.ServerResponse): void {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const caminho = decodeURIComponent(url.pathname);
  const regra = redirecionamentosDe(raiz).find((r) => r.origem === caminho);
  if (regra) {
    // A Cloudflare leva a query string junto (um link antigo com ?ref= chega ao produto novo com ?ref=).
    res.writeHead(regra.status, { location: regra.destino + url.search });
    res.end();
    return;
  }
  const arquivo = resolverArquivo(raiz, req.url ?? '/');
  if (!arquivo) {
    const pagina404 = path.join(raiz, '404.html');
    res.writeHead(404, { 'content-type': TIPOS['.html'] });
    res.end(fs.existsSync(pagina404) ? fs.readFileSync(pagina404) : 'Não encontrado');
    return;
  }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' });
  fs.createReadStream(arquivo).pipe(res);
}
