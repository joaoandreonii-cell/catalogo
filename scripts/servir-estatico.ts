import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const raiz = path.resolve(process.argv[2] ?? 'out');
const porta = Number(process.argv[3] ?? 4173);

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

/** Resolve `/linha/pet` → `out/linha/pet.html`, `/` → `out/index.html`, como o Cloudflare Pages faz. */
function resolver(url: string): string | null {
  const caminho = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  for (const candidato of [caminho, `${caminho}.html`, path.join(caminho, 'index.html')]) {
    const arquivo = path.join(raiz, candidato);
    if (arquivo.startsWith(raiz) && fs.existsSync(arquivo) && fs.statSync(arquivo).isFile()) return arquivo;
  }
  return null;
}

http
  .createServer((req, res) => {
    const arquivo = resolver(req.url ?? '/');
    if (!arquivo) {
      const pagina404 = path.join(raiz, '404.html');
      res.writeHead(404, { 'content-type': TIPOS['.html'] });
      res.end(fs.existsSync(pagina404) ? fs.readFileSync(pagina404) : 'Não encontrado');
      return;
    }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' });
    fs.createReadStream(arquivo).pipe(res);
  })
  .listen(porta, () => console.log(`Servindo ${raiz} em http://localhost:${porta}`));
