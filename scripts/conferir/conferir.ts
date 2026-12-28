import { urlWebp } from '../../src/lib/imagens/variantes';
import PRONTOS from '../../src/lib/modelos/prontos.json';
import { tamanhoArquivo } from '../../src/lib/texto/tamanho';

/**
 * A conferência do site publicado (fase 6): só leitura, sem senha nem token. Confere o que o build e a Cloudflare têm de
 * entregar (cabeçalhos do `_headers`, URLs sem `.html`, 404, `versao.json`, cache, PDF, `SITE_URL`) e se as Pages
 * Functions estão no ar e configuradas. O que precisa de senha (entrar, publicar) fica para o checklist manual.
 */

export type Conferencia = { item: string; ok: boolean; detalhe: string };
export type Buscar = (url: string, init?: RequestInit) => Promise<Response>;

const LIMITE_DO_PDF = 8 * 1024 * 1024;
const IMUTAVEL = 'public, max-age=31536000, immutable';

type Contexto = { base: string; pedir: (caminho: string, init?: RequestInit) => Promise<Response>; catalogo: () => Promise<{ produtos?: { foto?: { arquivo?: string } }[] }> };
type Conferir = (ctx: Contexto) => Promise<string[] | string>;

const cabecalho = (r: Response, nome: string) => r.headers.get(nome) ?? '(nenhum)';
const status = (r: Response, esperado: number) => (r.status === esperado ? [] : [`respondeu ${r.status}, esperado ${esperado}`]);
const cache = (r: Response, esperado: string) => (r.headers.get('cache-control') === esperado ? [] : [`Cache-Control "${cabecalho(r, 'cache-control')}", esperado "${esperado}"`]);
const contem = (r: Response, nome: string, valor: string, texto: string) => ((r.headers.get(nome) ?? '').toLowerCase().includes(valor.toLowerCase()) ? [] : [`falta ${texto}`]);

/** Cada conferência devolve a lista do que está errado (vazia = certo) ou, quando certo, o detalhe a mostrar. */
const CONFERENCIAS: [string, Conferir][] = [
  [
    'Página inicial',
    async ({ pedir }) => {
      const r = await pedir('/');
      return [...status(r, 200), ...contem(r, 'x-content-type-options', 'nosniff', 'X-Content-Type-Options: nosniff'), ...contem(r, 'referrer-policy', 'strict-origin-when-cross-origin', 'Referrer-Policy')];
    },
  ],
  [
    'Navegação entre páginas (segmentos do Next)',
    async ({ pedir }) => {
      // Ao clicar num link, o navegador pede só o pedaço que muda: um arquivo com pontos no nome ("!KHNpdGUp" é o grupo "(site)"
      // em base64). O build do Linux grava assim; o do Windows grava em subpastas, e aí cada clique carrega a página inteira.
      const r = await pedir('/__next.!KHNpdGUp.__PAGE__.txt');
      return r.status === 200
        ? []
        : [`${status(r, 200)[0]}: sem os arquivos de segmento, cada clique carrega a página inteira (o site funciona, mais devagar); confira se o build foi o da Cloudflare`];
    },
  ],
  [
    'Painel fora dos buscadores',
    async ({ pedir }) => {
      const r = await pedir('/admin');
      return [...status(r, 200), ...contem(r, 'x-robots-tag', 'noindex', 'X-Robots-Tag: noindex'), ...contem(r, 'x-frame-options', 'deny', 'X-Frame-Options: DENY')];
    },
  ],
  [
    'Editor do painel (/admin/produto?id=…)',
    async ({ pedir }) => {
      const r = await pedir('/admin/produto?id=conferencia');
      return [...status(r, 200), ...(r.status === 200 ? contem(r, 'x-robots-tag', 'noindex', 'X-Robots-Tag: noindex') : [])];
    },
  ],
  ['Página que não existe', async ({ pedir }) => status(await pedir('/p/pagina-que-nao-existe'), 404)],
  [
    'Versão no ar (versao.json)',
    async ({ pedir }) => {
      const r = await pedir('/versao.json');
      if (r.status !== 200) return status(r, 200);
      const { commit, geradoEm } = (await r.json()) as { commit?: string | null; geradoEm?: string };
      if (!commit || !/^[0-9a-f]{40}$/.test(commit)) return ['sem commit: o build não rodou na Cloudflare (CF_PAGES_COMMIT_SHA)', ...cache(r, 'no-store')];
      const erros = cache(r, 'no-store');
      return erros.length > 0 ? erros : `commit ${commit.slice(0, 7)} (gerado em ${geradoEm})`;
    },
  ],
  [
    'Catálogo (catalogo.json)',
    async ({ pedir, catalogo }) => {
      const r = await pedir('/catalogo.json');
      if (r.status !== 200) return status(r, 200);
      const produtos = (await catalogo()).produtos?.length ?? 0;
      const erros = [...cache(r, 'no-cache'), ...(produtos > 0 ? [] : ['nenhum produto no catálogo'])];
      return erros.length > 0 ? erros : `${produtos} produtos ativos`;
    },
  ],
  [
    'Preços fora do site público',
    async ({ pedir }) => {
      // Os preços ficam no repositório (content/precos.json) e nunca no site (spec da fase 8, §6.6).
      const erros: string[] = [];
      for (const caminho of ['/precos.json', '/content/precos.json']) {
        const r = await pedir(caminho);
        if (r.status !== 404) erros.push(`${caminho} respondeu ${r.status}, esperado 404`);
      }
      return erros.length > 0 ? erros : 'precos.json não é servido (404)';
    },
  ],
  [
    'PDF completo',
    async ({ pedir }) => {
      const r = await pedir('/pdf/catalogo-completo.pdf', { method: 'HEAD' });
      if (r.status !== 200) return status(r, 200);
      // Ausente, vazio ou zero (`Number(null)` e `Number('')` dão 0) não é um tamanho: um PDF de verdade nunca tem 0 byte.
      const declarado = Number(r.headers.get('content-length'));
      let bytes = declarado > 0 ? declarado : NaN;
      if (!Number.isFinite(bytes)) {
        // Sem Content-Length no HEAD (resposta comprimida ou em partes): mede baixando o arquivo, em vez de ler "0".
        const inteiro = await pedir('/pdf/catalogo-completo.pdf');
        if (inteiro.status !== 200) return [`sem Content-Length, e baixar o PDF para medir respondeu ${inteiro.status}`];
        bytes = (await inteiro.arrayBuffer()).byteLength;
      }
      const erros = [
        ...(r.headers.get('content-type') === 'application/pdf' ? [] : [`tipo "${cabecalho(r, 'content-type')}", esperado "application/pdf"`]),
        ...(bytes > LIMITE_DO_PDF ? [`${tamanhoArquivo(bytes)}, acima dos 8 MB do critério`] : []),
        ...cache(r, 'no-cache'),
      ];
      return erros.length > 0 ? erros : `${tamanhoArquivo(bytes)} (o critério é até 8 MB)`;
    },
  ],
  [
    'Fotos guardadas por um ano',
    async ({ pedir, catalogo }) => {
      const arquivo = (await catalogo()).produtos?.[0]?.foto?.arquivo;
      if (!arquivo) return ['o catálogo não tem foto para conferir'];
      // Só a foto que existe: a que ainda não existe (logo depois de publicar) o painel pede com `?site=<commit>`, então um 404
      // guardado por um ano fica num endereço que ninguém pede de novo (veja useUrlDaFoto).
      const r = await pedir(urlWebp(arquivo, 400));
      return [...status(r, 200), ...(r.status === 200 ? cache(r, IMUTAVEL) : [])];
    },
  ],
  [
    'Modelos em 3D guardados por um ano',
    async ({ pedir }) => {
      // Os arquivos que a ficha dos modelos cita (fase 9): o modelo, a luz do estúdio e a miniatura.
      const erros: string[] = [];
      for (const arquivo of new Set(PRONTOS.modelos.flatMap((m) => [m.glb, m.luz, m.miniatura]))) {
        const r = await pedir(arquivo, { method: 'HEAD' });
        erros.push(...(r.status === 200 ? cache(r, IMUTAVEL) : status(r, 200)).map((erro) => `${arquivo} ${erro}`));
      }
      return erros;
    },
  ],
  [
    'SITE_URL no sitemap e no robots.txt',
    async ({ base, pedir }) => {
      const robots = await (await pedir('/robots.txt')).text();
      const sitemap = await (await pedir('/sitemap.xml')).text();
      return [
        ...(robots.includes(`Sitemap: ${base}/sitemap.xml`) ? [] : [`o robots.txt não aponta ${base}/sitemap.xml (confira SITE_URL no build)`]),
        ...(sitemap.includes(`<loc>${base}/</loc>`) ? [] : [`o sitemap não cita ${base}/ (confira SITE_URL no build)`]),
      ];
    },
  ],
  [
    'API (Pages Functions)',
    async ({ pedir }) => {
      const r = await pedir('/api/estado');
      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
      if (!corpo) return [`respondeu ${r.status} sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)`];
      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
      return cache(r, 'no-store');
    },
  ],
  [
    'API da tela Clientes',
    async ({ pedir }) => {
      // As Functions em functions/api/clientes/ (fase 8b): sem a sessão do painel, a lista dos clientes não abre.
      const r = await pedir('/api/clientes/lista');
      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
      if (!corpo) return [`respondeu ${r.status} sem JSON: as Functions da tela Clientes não estão no ar (confira a pasta functions/api/clientes/)`];
      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
      const erros = cache(r, 'no-store');
      return erros.length > 0 ? erros : 'a lista dos clientes só abre com a sessão do painel (401 sem ela)';
    },
  ],
  [
    'API da área do cliente',
    async ({ pedir }) => {
      // As Functions em functions/api/cliente/ (fase 8b2): sem a sessão do cliente, a conta não abre, nem com o banco desligado
      // (aí a resposta diz o que falta configurar, e isso também vale: as Functions estão no ar).
      const r = await pedir('/api/cliente/conta');
      const corpo = (await r.json().catch(() => null)) as { erro?: string; mensagem?: string } | null;
      if (!corpo) return [`respondeu ${r.status} sem JSON: as Functions da área do cliente não estão no ar (confira a pasta functions/api/cliente/)`];
      if (corpo.erro === 'configuracao') return cache(r, 'no-store').length > 0 ? cache(r, 'no-store') : `no ar, ainda sem o banco: ${corpo.mensagem}`;
      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
      const erros = cache(r, 'no-store');
      return erros.length > 0 ? erros : 'a conta do cliente só abre com a sessão dele (401 sem ela)';
    },
  ],
  [
    'Preços só para quem entrou',
    async ({ pedir }) => {
      // GET /api/cliente/precos (fase 8b3): sem a sessão do cliente é 401, sem cache e sem preço, com a área ligada ou não. Um 404 ou um
      // HTML aqui quer dizer que a Function não subiu.
      const r = await pedir('/api/cliente/precos');
      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
      if (!corpo) return [`respondeu ${r.status} sem JSON: a rota dos preços não está no ar (confira functions/api/cliente/precos.ts)`];
      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
      const erros = cache(r, 'no-store');
      return erros.length > 0 ? erros : 'os preços só saem com a sessão do cliente (401 sem ela, sem cache)';
    },
  ],
  [
    'Histórico de pedidos só para quem entrou',
    async ({ base, pedir }) => {
      // As três rotas da fase 8c: sem a sessão do cliente, nenhum pedido abre e nenhum é gravado, com a área ligada ou não. Um 404 ou um
      // HTML aqui quer dizer que a Function não subiu. O POST leva o Origin do próprio site e um corpo vazio: sem sessão, é 401.
      const rotas: [string, RequestInit][] = [
        ['/api/cliente/historico', {}],
        ['/api/cliente/pedido?numero=1', {}],
        ['/api/cliente/pedidos', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{}' }],
      ];
      const erros: string[] = [];
      for (const [caminho, init] of rotas) {
        const r = await pedir(caminho, init);
        const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
        if (!corpo) erros.push(`${caminho} respondeu ${r.status} sem JSON: a rota não está no ar (confira a pasta functions/api/cliente/)`);
        else if (r.status !== 401 || corpo.erro !== 'nao-autenticado') erros.push(`${caminho} respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`);
        else erros.push(...cache(r, 'no-store').map((e) => `${caminho}: ${e}`));
      }
      return erros.length > 0 ? erros : 'o histórico e a gravação de pedidos só abrem com a sessão do cliente (401 sem ela, sem cache)';
    },
  ],
  [
    'Variáveis do painel na Cloudflare',
    async ({ pedir }) => {
      // Sem Origin, o login para antes de olhar a senha e o KV: 403 se as variáveis existem, 500 dizendo quais faltam se não.
      const r = await pedir('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const corpo = (await r.json().catch(() => null)) as { erro?: string; mensagem?: string } | null;
      if (corpo?.erro === 'configuracao') return [corpo.mensagem ?? 'falta configurar variáveis'];
      if (r.status !== 403 || corpo?.erro !== 'origem-invalida') return [`respondeu ${r.status} (${corpo?.erro ?? 'sem JSON'}), esperado 403 origem-invalida`];
      return 'ADMIN_SENHA_HASH, SESSAO_SEGREDO e o KV LIMITES estão cadastrados (a senha e o token só se conferem entrando no painel)';
    },
  ],
];

/** Roda todas as conferências contra o endereço publicado. Sem redirecionamento: cada endereço tem de responder ele mesmo. */
export async function conferirSite(endereco: string, buscar: Buscar = (url, init) => fetch(url, init)): Promise<Conferencia[]> {
  const base = endereco.replace(/\/+$/, '');
  const pedir = (caminho: string, init: RequestInit = {}) => buscar(`${base}${caminho}`, { ...init, redirect: 'manual' });
  let catalogo: Promise<{ produtos?: { foto?: { arquivo?: string } }[] }> | null = null;
  const ctx: Contexto = { base, pedir, catalogo: () => (catalogo ??= pedir('/catalogo.json').then((r) => r.json()).catch(() => ({}))) };
  const resultado: Conferencia[] = [];
  for (const [item, conferir] of CONFERENCIAS) {
    try {
      const saida = await conferir(ctx);
      resultado.push(typeof saida === 'string' ? { item, ok: true, detalhe: saida } : { item, ok: saida.length === 0, detalhe: saida.length === 0 ? 'certo' : saida.join('; ') });
    } catch (e) {
      resultado.push({ item, ok: false, detalhe: `sem resposta (${e instanceof Error ? e.message : String(e)})` });
    }
  }
  return resultado;
}

export function formatarConferencias(lista: Conferencia[]): string {
  const linhas = lista.map((c) => `${c.ok ? '✓' : '✗'} ${c.item} — ${c.detalhe}`);
  return `${linhas.join('\n')}\n\n${lista.filter((c) => c.ok).length} de ${lista.length} conferências passaram.`;
}
