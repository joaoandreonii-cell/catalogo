import { describe, expect, it } from 'vitest';
import PRONTOS from '../../src/lib/modelos/prontos.json';
import { conferirSite, formatarConferencias, type Buscar, type Conferencia } from './conferir';

const BASE = 'https://catalogo.exemplo.dev';
const SHA = '0123456789abcdef0123456789abcdef01234567';
const HTML = { 'content-type': 'text/html; charset=utf-8' };
const JSON_ = { 'content-type': 'application/json; charset=utf-8' };
const PAINEL = { ...HTML, 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' };
const UM_ANO = { 'cache-control': 'public, max-age=31536000, immutable' };
const MODELO = PRONTOS.modelos[0];

type Resposta = { status?: number; cabecalhos?: Record<string, string>; corpo?: string };

/** O site publicado como deve estar: a resposta de cada pedido que a conferência faz. */
function siteCerto(): Record<string, Resposta> {
  return {
    'GET /': { cabecalhos: { ...HTML, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' }, corpo: '<html></html>' },
    'GET /__next.!KHNpdGUp.__PAGE__.txt': { cabecalhos: { 'content-type': 'text/plain; charset=utf-8' }, corpo: '0:{}' },
    'GET /admin': { cabecalhos: PAINEL, corpo: '<html></html>' },
    'GET /admin/produto?id=conferencia': { cabecalhos: PAINEL, corpo: '<html></html>' },
    'GET /p/pagina-que-nao-existe': { status: 404, cabecalhos: HTML, corpo: 'Produto não encontrado' },
    'GET /versao.json': { cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ commit: SHA, geradoEm: '2026-10-05T12:00:00.000Z' }) },
    'GET /catalogo.json': {
      cabecalhos: { ...JSON_, 'cache-control': 'no-cache' },
      corpo: JSON.stringify({ produtos: [{ id: 'coleira', foto: { arquivo: 'coleira-0a1b2c3d.jpg', alt: 'Coleira' } }], pdfs: [] }),
    },
    'HEAD /pdf/catalogo-completo.pdf': { cabecalhos: { 'content-type': 'application/pdf', 'content-length': '1782579', 'cache-control': 'no-cache' } },
    'GET /img/coleira-0a1b2c3d-400.webp': { cabecalhos: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' }, corpo: 'webp' },
    ...Object.fromEntries(PRONTOS.modelos.flatMap((m) => [m.glb, m.luz, m.miniatura]).map((arquivo) => [`HEAD ${arquivo}`, { cabecalhos: UM_ANO }])),
    'GET /robots.txt': { cabecalhos: { 'content-type': 'text/plain' }, corpo: `User-Agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n` },
    'GET /sitemap.xml': { cabecalhos: { 'content-type': 'application/xml' }, corpo: `<urlset><url><loc>${BASE}/</loc></url></urlset>` },
    'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
    'GET /api/cliente/conta': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
    'GET /api/cliente/precos': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
    'GET /api/cliente/historico': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
    'GET /api/cliente/pedido?numero=1': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
    'POST /api/cliente/pedidos': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
    'GET /api/clientes/lista': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
    'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
  };
}

/** Um `fetch` que responde com o site dado, e guarda o que foi pedido. */
function buscarDe(site: Record<string, Resposta>, pedidos: string[] = []): Buscar {
  return async (url, init) => {
    const { pathname, search } = new URL(url);
    const chave = `${init?.method ?? 'GET'} ${pathname}${search}`;
    pedidos.push(`${chave}${init?.redirect === 'manual' ? '' : ' (segue redirecionamentos)'}`);
    const resposta = site[chave];
    if (!resposta) return new Response('Não encontrado', { status: 404, headers: HTML });
    return new Response(init?.method === 'HEAD' ? null : (resposta.corpo ?? ''), { status: resposta.status ?? 200, headers: resposta.cabecalhos });
  };
}

async function conferir(mudar: (site: Record<string, Resposta>) => void = () => {}): Promise<Conferencia[]> {
  const site = siteCerto();
  mudar(site);
  return conferirSite(BASE, buscarDe(site));
}

const falhas = (lista: Conferencia[]) => lista.filter((c) => !c.ok).map((c) => `${c.item}: ${c.detalhe}`);

describe('conferirSite', () => {
  it('um site publicado certo passa em tudo, e o detalhe diz o que foi visto', async () => {
    const lista = await conferir();
    expect(falhas(lista)).toEqual([]);
    expect(lista.map((c) => c.item)).toEqual([
      'Página inicial',
      'Navegação entre páginas (segmentos do Next)',
      'Painel fora dos buscadores',
      'Editor do painel (/admin/produto?id=…)',
      'Página que não existe',
      'Versão no ar (versao.json)',
      'Catálogo (catalogo.json)',
      'Preços fora do site público',
      'PDF completo',
      'Fotos guardadas por um ano',
      'Modelos em 3D guardados por um ano',
      'SITE_URL no sitemap e no robots.txt',
      'API (Pages Functions)',
      'API da tela Clientes',
      'API da área do cliente',
      'Preços só para quem entrou',
      'Histórico de pedidos só para quem entrou',
      'Variáveis do painel na Cloudflare',
    ]);
    expect(lista.find((c) => c.item === 'API da tela Clientes')?.detalhe).toBe('a lista dos clientes só abre com a sessão do painel (401 sem ela)');
    expect(lista.find((c) => c.item === 'Versão no ar (versao.json)')?.detalhe).toBe('commit 0123456 (gerado em 2026-10-05T12:00:00.000Z)');
    expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('1,7 MB (o critério é até 8 MB)');
  });

  it('o arquivo de preços servido pelo site falha, com o endereço e o status', async () => {
    const lista = await conferir((site) => {
      site['GET /content/precos.json'] = { cabecalhos: JSON_, corpo: '{"precos":{}}' };
    });
    expect(falhas(lista)).toEqual(['Preços fora do site público: /content/precos.json respondeu 200, esperado 404']);
    expect((await conferir()).find((c) => c.item === 'Preços fora do site público')?.detalhe).toBe('precos.json não é servido (404)');
  });

  it('os preços do cliente respondendo sem sessão (200), com cache, ou uma rota que não subiu (HTML) falham, dizendo o que viu', async () => {
    const aberta = await conferir((site) => {
      site['GET /api/cliente/precos'] = { status: 200, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: '{"coleira":{"n-02":780}}' };
    });
    expect(falhas(aberta)).toEqual(['Preços só para quem entrou: respondeu 200 (sem código), esperado 401 nao-autenticado']);
    const comCache = await conferir((site) => {
      site['GET /api/cliente/precos'] = { status: 401, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'x' }) };
    });
    expect(falhas(comCache)).toHaveLength(1);
    expect(falhas(comCache)[0]).toMatch(/^Preços só para quem entrou: /);
    const semFuncao = await conferir((site) => {
      delete site['GET /api/cliente/precos'];
    });
    expect(falhas(semFuncao)[0]).toMatch(/^Preços só para quem entrou: respondeu 404 sem JSON: a rota dos preços não está no ar/);
    expect((await conferir()).find((c) => c.item === 'Preços só para quem entrou')?.detalhe).toBe('os preços só saem com a sessão do cliente (401 sem ela, sem cache)');
  });

  it('o histórico de pedidos: as três rotas respondem 401 sem sessão e sem cache; uma que abre, que tem cache ou que não subiu falha dizendo qual', async () => {
    expect((await conferir()).find((c) => c.item === 'Histórico de pedidos só para quem entrou')?.detalhe).toBe(
      'o histórico e a gravação de pedidos só abrem com a sessão do cliente (401 sem ela, sem cache)',
    );
    const aberta = await conferir((site) => {
      site['GET /api/cliente/historico'] = { status: 200, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: '{"pedidos":[]}' };
    });
    expect(falhas(aberta)).toEqual(['Histórico de pedidos só para quem entrou: /api/cliente/historico respondeu 200 (sem código), esperado 401 nao-autenticado']);
    const comCache = await conferir((site) => {
      site['GET /api/cliente/pedido?numero=1'] = { status: 401, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'x' }) };
    });
    expect(falhas(comCache)).toHaveLength(1);
    expect(falhas(comCache)[0]).toMatch(/^Histórico de pedidos só para quem entrou: \/api\/cliente\/pedido\?numero=1: Cache-Control /);
    const semFuncao = await conferir((site) => {
      delete site['POST /api/cliente/pedidos'];
    });
    expect(falhas(semFuncao)[0]).toMatch(/^Histórico de pedidos só para quem entrou: \/api\/cliente\/pedidos respondeu 404 sem JSON: a rota não está no ar/);
  });

  it('a área do cliente sem o banco ligado ainda conta como no ar (as Functions respondem dizendo o que falta)', async () => {
    const lista = await conferir((site) => {
      site['GET /api/cliente/conta'] = { status: 500, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' }) };
    });
    expect(falhas(lista)).toEqual([]);
    expect(lista.find((c) => c.item === 'API da área do cliente')?.detalhe).toBe('no ar, ainda sem o banco: Falta configurar na Cloudflare: DB.');
  });

  it('não segue redirecionamentos: o endereço tem de responder ele mesmo', async () => {
    const pedidos: string[] = [];
    await conferirSite(BASE, buscarDe(siteCerto(), pedidos));
    expect(pedidos.filter((p) => p.endsWith('(segue redirecionamentos)'))).toEqual([]);
  });

  it.each<[string, (site: Record<string, Resposta>) => void, string]>([
    ['sem o X-Robots-Tag no painel', (s) => void (s['GET /admin'].cabecalhos = HTML), 'Painel fora dos buscadores: falta X-Robots-Tag: noindex; falta X-Frame-Options: DENY'],
    ['o editor que cai num redirecionamento', (s) => void (s['GET /admin/produto?id=conferencia'] = { status: 308, cabecalhos: { location: '/admin/produto' } }), 'Editor do painel (/admin/produto?id=…): respondeu 308, esperado 200'],
    ['página inexistente com 200 (sem o 404.html, o Pages trata como aplicação de uma página só)', (s) => void (s['GET /p/pagina-que-nao-existe'].status = 200), 'Página que não existe: respondeu 200, esperado 404'],
    ['versao.json sem commit (não foi o build da Cloudflare)', (s) => void (s['GET /versao.json'].corpo = JSON.stringify({ commit: null, geradoEm: 'x' })), 'Versão no ar (versao.json): sem commit: o build não rodou na Cloudflare (CF_PAGES_COMMIT_SHA)'],
    ['catálogo ainda com max-age', (s) => void (s['GET /catalogo.json'].cabecalhos = { ...JSON_, 'cache-control': 'public, max-age=60' }), 'Catálogo (catalogo.json): Cache-Control "public, max-age=60", esperado "no-cache"'],
    ['PDF completo acima de 8 MB', (s) => void (s['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'] = String(9 * 1024 * 1024)), 'PDF completo: 9,0 MB, acima dos 8 MB do critério'],
    ['fotos sem o cache longo', (s) => void (s['GET /img/coleira-0a1b2c3d-400.webp'].cabecalhos = { 'content-type': 'image/webp' }), 'Fotos guardadas por um ano: Cache-Control "(nenhum)", esperado "public, max-age=31536000, immutable"'],
    ['o modelo em 3D que não subiu', (s) => void delete s[`HEAD ${MODELO.glb}`], `Modelos em 3D guardados por um ano: ${MODELO.glb} respondeu 404, esperado 200`],
    [
      'a luz do 3D sem o cache longo',
      (s) => void (s[`HEAD ${MODELO.luz}`].cabecalhos = {}),
      `Modelos em 3D guardados por um ano: ${MODELO.luz} Cache-Control "(nenhum)", esperado "public, max-age=31536000, immutable"`,
    ],
    [
      'sem os arquivos de segmento do Next (o build do Windows os grava em subpastas)',
      (s) => void delete s['GET /__next.!KHNpdGUp.__PAGE__.txt'],
      'Navegação entre páginas (segmentos do Next): respondeu 404, esperado 200: sem os arquivos de segmento, cada clique carrega a página inteira (o site funciona, mais devagar); confira se o build foi o da Cloudflare',
    ],
    [
      'PDF sem Content-Length que não baixa',
      (s) => {
        delete s['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
        s['GET /pdf/catalogo-completo.pdf'] = { status: 503, cabecalhos: HTML, corpo: 'erro' };
      },
      'PDF completo: sem Content-Length, e baixar o PDF para medir respondeu 503',
    ],
    ['sitemap com o endereço de teste', (s) => void (s['GET /sitemap.xml'].corpo = '<urlset><url><loc>http://localhost:4173/</loc></url></urlset>'), `SITE_URL no sitemap e no robots.txt: o sitemap não cita ${BASE}/ (confira SITE_URL no build)`],
    ['API sem as Pages Functions (404 do site)', (s) => void delete s['GET /api/estado'], 'API (Pages Functions): respondeu 404 sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)'],
    [
      'sem as Functions da tela Clientes (deploy anterior à fase 8b)',
      (s) => void delete s['GET /api/clientes/lista'],
      'API da tela Clientes: respondeu 404 sem JSON: as Functions da tela Clientes não estão no ar (confira a pasta functions/api/clientes/)',
    ],
    [
      'sem as Functions da área do cliente (deploy anterior à fase 8b2)',
      (s) => void delete s['GET /api/cliente/conta'],
      'API da área do cliente: respondeu 404 sem JSON: as Functions da área do cliente não estão no ar (confira a pasta functions/api/cliente/)',
    ],
    [
      'a conta do cliente aberta sem sessão',
      (s) => void (s['GET /api/cliente/conta'] = { cabecalhos: JSON_, corpo: '{"nome":"x"}' }),
      'API da área do cliente: respondeu 200 (sem código), esperado 401 nao-autenticado',
    ],
    [
      'a lista dos clientes aberta sem sessão',
      (s) => void (s['GET /api/clientes/lista'] = { cabecalhos: JSON_, corpo: '{"clientes":[]}' }),
      'API da tela Clientes: respondeu 200 (sem código), esperado 401 nao-autenticado',
    ],
    ['variáveis faltando', (s) => void (s['POST /api/login'] = { status: 500, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.' }) }), 'Variáveis do painel na Cloudflare: Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.'],
  ])('%s', async (_caso, mudar, esperado) => {
    expect(falhas(await conferir(mudar))).toEqual([esperado]);
  });

  it('PDF sem Content-Length: baixa o PDF e mede, em vez de dizer "0 B" e passar', async () => {
    const pedidos: string[] = [];
    const site = siteCerto();
    delete site['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
    site['GET /pdf/catalogo-completo.pdf'] = { cabecalhos: { 'content-type': 'application/pdf', 'cache-control': 'no-cache' }, corpo: 'x'.repeat(3 * 1024) };
    const lista = await conferirSite(BASE, buscarDe(site, pedidos));
    expect(falhas(lista)).toEqual([]);
    expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('3 KB (o critério é até 8 MB)');
    expect(pedidos).toContain('GET /pdf/catalogo-completo.pdf');
  });

  it.each(['', '0'])('Content-Length "%s" (vazio ou zero) não é o tamanho do PDF: baixa e mede, em vez de aprovar "0 B"', async (valor) => {
    const site = siteCerto();
    site['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'] = valor;
    site['GET /pdf/catalogo-completo.pdf'] = { cabecalhos: { 'content-type': 'application/pdf', 'cache-control': 'no-cache' }, corpo: 'x'.repeat(3 * 1024) };
    const lista = await conferirSite(BASE, buscarDe(site));
    expect(falhas(lista)).toEqual([]);
    expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('3 KB (o critério é até 8 MB)');
  });

  it('PDF sem Content-Length e acima de 8 MB, medido baixando, falha', async () => {
    const site = siteCerto();
    delete site['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
    site['GET /pdf/catalogo-completo.pdf'] = { cabecalhos: { 'content-type': 'application/pdf' }, corpo: 'x'.repeat(9 * 1024 * 1024) };
    expect(falhas(await conferirSite(BASE, buscarDe(site)))).toEqual(['PDF completo: 9,0 MB, acima dos 8 MB do critério']);
  });

  it('a foto que ainda não existe não é conferida: o painel pede as fotos publicadas com ?site=, e um 404 guardado não o atrapalha', async () => {
    const pedidos: string[] = [];
    const site = siteCerto();
    site['GET /img/conferencia-00000000-400.webp'] = { status: 404, cabecalhos: { ...HTML, 'cache-control': 'public, max-age=31536000, immutable' } };
    expect(falhas(await conferirSite(BASE, buscarDe(site, pedidos)))).toEqual([]);
    expect(pedidos.filter((p) => p.includes('conferencia-00000000'))).toEqual([]);
  });

  it('uma conferência que não tem resposta (rede) falha sozinha; as outras seguem', async () => {
    const site = siteCerto();
    const buscar = buscarDe(site);
    const lista = await conferirSite(BASE, async (url, init) => {
      if (new URL(url).pathname === '/robots.txt') throw new TypeError('fetch failed');
      return buscar(url, init);
    });
    expect(falhas(lista)).toEqual(['SITE_URL no sitemap e no robots.txt: sem resposta (fetch failed)']);
  });

  it('aceita o endereço com barra no fim', async () => {
    expect(falhas(await conferirSite(`${BASE}/`, buscarDe(siteCerto())))).toEqual([]);
  });
});

describe('formatarConferencias', () => {
  it('uma linha por conferência, com ✓ ou ✗, e a contagem no fim', () => {
    expect(
      formatarConferencias([
        { item: 'Página inicial', ok: true, detalhe: '200' },
        { item: 'PDF completo', ok: false, detalhe: '9,0 MB, acima dos 8 MB do critério' },
      ]),
    ).toBe('✓ Página inicial — 200\n✗ PDF completo — 9,0 MB, acima dos 8 MB do critério\n\n1 de 2 conferências passaram.');
  });
});
