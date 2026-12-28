import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Lê o formato do `_headers` da Cloudflare: um caminho por bloco, com os cabeçalhos indentados abaixo. */
function regras(texto: string): Map<string, Record<string, string>> {
  const mapa = new Map<string, Record<string, string>>();
  let atual: Record<string, string> | null = null;
  for (const linha of texto.split(/\r?\n/)) {
    if (!linha.trim() || linha.trim().startsWith('#')) continue;
    if (!/^\s/.test(linha)) {
      atual = {};
      mapa.set(linha.trim(), atual);
      continue;
    }
    const [nome, ...valor] = linha.trim().split(':');
    if (atual) atual[nome.trim()] = valor.join(':').trim();
  }
  return mapa;
}

describe('public/_headers (spec §13)', () => {
  const r = regras(fs.readFileSync(path.resolve('public/_headers'), 'utf8'));

  it('protege o site todo e tira /admin dos buscadores', () => {
    expect(r.get('/*')).toEqual({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    for (const caminho of ['/admin', '/admin/*']) {
      expect(r.get(caminho), caminho).toEqual({ 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex' });
    }
  });

  it('as páginas da área do cliente (entrar, cadastro e Minha conta) ficam fora dos buscadores', () => {
    for (const caminho of ['/entrar', '/cadastro', '/conta']) expect(r.get(caminho), caminho).toEqual({ 'X-Robots-Tag': 'noindex' });
  });

  it('versao.json nunca vai para o cache; o catálogo e os PDFs, que mudam a cada publicação com o mesmo nome, sempre conferem a versão', () => {
    expect(r.get('/versao.json')).toEqual({ 'Cache-Control': 'no-store' });
    // Com max-age, uma página recarregada logo depois de um deploy reconciliava o pedido com o catálogo velho e tirava dele o produto novo.
    expect(r.get('/catalogo.json')).toEqual({ 'Cache-Control': 'no-cache' });
    expect(r.get('/pdf/*')).toEqual({ 'Cache-Control': 'no-cache' });
  });

  it('o que tem hash no nome (scripts, estilos e fontes do Next, as fotos e os modelos 3D) fica guardado por um ano', () => {
    for (const caminho of ['/_next/static/*', '/img/*', '/modelos/*']) {
      expect(r.get(caminho), caminho).toEqual({ 'Cache-Control': 'public, max-age=31536000, immutable' });
    }
  });

  it('só estas regras: as outras páginas e arquivos ficam com o padrão da Cloudflare (revalidar sempre)', () => {
    expect([...r.keys()]).toEqual(['/*', '/admin', '/admin/*', '/entrar', '/cadastro', '/conta', '/versao.json', '/catalogo.json', '/pdf/*', '/_next/static/*', '/img/*', '/modelos/*']);
  });
});

describe('public/_routes.json (spec §5.5)', () => {
  it('só /api/* passa pelas Pages Functions: o resto do site é estático e não gasta as 100.000 requisições por dia', () => {
    const rotas = JSON.parse(fs.readFileSync(path.resolve('public/_routes.json'), 'utf8'));
    expect(rotas).toEqual({ version: 1, include: ['/api/*'], exclude: [] });
  });
});
