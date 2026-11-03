import { describe, expect, it } from 'vitest';
import { outroCliente } from '../clientes/teste-clientes';
import { mudarSituacao } from './clientes-no-banco';
import { obterPedido } from './pedidos-no-banco';
import { ENVIOS_POR_HORA } from './pedidos-do-cliente';
import { tratarApi } from './roteador';
import { INSTANTE_INICIAL, pedido } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const IDENTIFICADOR = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

// O Nº 04 não tem preço de Lojista nem de Atacado; o Nº 99 e o produto "sumiu" não existem no catálogo.
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };
const pedidoDe = (mudanca: Record<string, unknown> = {}) => ({ identificador: IDENTIFICADOR, enviadoEm: INSTANTE_INICIAL, itens: [COLEIRA, CINTO], observacoes: 'entregar na terça', ...mudanca });

async function ambienteComCliente(categoria: 'lojista' | 'atacado' = 'lojista') {
  const amb = await criarAmbienteDoCliente();
  const cliente = await amb.cadastrar('ativo', outroCliente({ email: EMAIL }), categoria);
  await amb.entrarComo(EMAIL);
  return { amb, cliente };
}

describe('POST /api/cliente/pedidos', () => {
  it('sem cookie, ou com um cookie que não é de sessão, é 401 e nem toca o banco (nem com o banco desligado)', async () => {
    const semBanco = await criarAmbienteDoCliente({ DB: undefined });
    const sem = await semBanco.chamar('pedidos', pedidoDe());
    expect([sem.status, sem.corpo.erro]).toEqual([401, 'nao-autenticado']);
    const comBanco = await criarAmbienteDoCliente();
    const doPainel = await comBanco.chamar('pedidos', pedidoDe(), { cookie: await comBanco.cookieAberto() });
    expect(doPainel.status).toBe(401);
    expect(comBanco.banco.consultas()).toBe(0);
  });

  it('só aceita o próprio site, em JSON, e um cliente de verdade', async () => {
    const { amb } = await ambienteComCliente();
    expect((await amb.chamar('pedidos', pedidoDe(), { origem: 'https://outro.site' })).corpo.erro).toBe('origem-invalida');
    expect((await amb.chamar('pedidos', pedidoDe(), { tipo: 'text/plain' })).corpo.erro).toBe('tipo-invalido');
    expect((await amb.chamar('pedidos', JSON.stringify([1]))).corpo.erro).toBe('pedido-invalido');
    expect((await amb.chamar('pedidos', 'x'.repeat(60 * 1024))).corpo.erro).toBe('muito-grande');
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('o Lojista grava: o servidor confere os itens, calcula os valores com os preços dele e responde só o número', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo]).toEqual([200, { numero: 1 }]);
    expect(r.cabecalhos.get('cache-control')).toBe('no-store');
    const gravado = await obterPedido(amb.banco, cliente.id, 1);
    expect(gravado?.enviadoEm).toBe(new Date(INSTANTE_INICIAL).toISOString());
    const copia = gravado!.copia;
    // Nº 02: 10 × R$ 7,80; Nº 03: 5 × R$ 8,20; Nº 04 sem preço; cinto: 6 × R$ 89,00.
    expect(copia.total).toEqual({ centavos: 7800 + 4100 + 53400, semPreco: true });
    expect([copia.unidades, copia.observacoes]).toEqual([23, 'entregar na terça']);
    expect(copia.itens.map((i) => [i.produtoId, i.nome, i.ref, i.unidades])).toEqual([
      ['coleira-teste', 'Coleira Teste', null, 17],
      ['cinto-teste', 'Cinto Teste', '1727', 6],
    ]);
    expect(copia.itens[0].linhas.map((l) => [l.linha.rotulo, l.unitario, l.valor])).toEqual([
      ['Nº 02', 780, 7800],
      ['Nº 03', 820, 4100],
      ['Nº 04', null, null],
    ]);
    expect(JSON.stringify(copia)).not.toMatch(/lojista|atacado|categoria/i);
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('o Atacado grava com os preços de Atacado, e o navegador não escolhe preço nem categoria', async () => {
    const { amb, cliente } = await ambienteComCliente('atacado');
    const r = await amb.chamar('pedidos', pedidoDe({ categoria: 'lojista', precos: { 'cinto-teste': { _: 1 } }, itens: [{ ...COLEIRA, preco: 1 }, { ...CINTO, unitario: 1 }] }));
    expect(r.status).toBe(200);
    const { copia } = (await obterPedido(amb.banco, cliente.id, 1))!;
    // O Nº 03 só tem preço de Lojista: para o Atacado é "sob consulta".
    expect(copia.itens[0].linhas.map((l) => l.unitario)).toEqual([690, null, null]);
    expect(copia.itens[1].linhas.map((l) => l.unitario)).toEqual([7900]);
    expect(copia.total).toEqual({ centavos: 6900 + 47400, semPreco: true });
  });

  it('reenviar o mesmo pedido não duplica: grava por cima, com o mesmo número, e o próximo pedido ganha o seguinte', async () => {
    const { amb, cliente } = await ambienteComCliente();
    expect((await amb.chamar('pedidos', pedidoDe())).corpo).toEqual({ numero: 1 });
    expect((await amb.chamar('pedidos', pedidoDe({ observacoes: 'mudou a observação' }))).corpo).toEqual({ numero: 1 });
    expect((await obterPedido(amb.banco, cliente.id, 1))!.copia.observacoes).toBe('mudou a observação');
    expect((await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000' }))).corpo).toEqual({ numero: 2 });
    expect(amb.banco.ler('SELECT numero FROM pedidos ORDER BY numero')).toEqual([{ numero: 1 }, { numero: 2 }]);
  });

  it('produto que saiu do catálogo e célula que não existe ficam de fora; sobrando nada, é 400; o mesmo produto duas vezes vale a primeira', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const itens = [{ produtoId: 'sumiu', quantidades: { _: 3 } }, { ...COLEIRA, quantidades: { 'n-02|preto': 4, 'n-99|preto': 9 } }, { ...COLEIRA, quantidades: { 'n-03|azul': 8 } }];
    expect((await amb.chamar('pedidos', pedidoDe({ itens }))).status).toBe(200);
    const { copia } = (await obterPedido(amb.banco, cliente.id, 1))!;
    expect(copia.itens.map((i) => [i.produtoId, i.quantidades])).toEqual([['coleira-teste', { 'n-02|preto': 4 }]]);
    const nada = await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000', itens: [{ produtoId: 'sumiu', quantidades: { _: 3 } }, { ...COLEIRA, quantidades: { 'n-99|preto': 1 } }] }));
    expect([nada.status, nada.corpo.erro]).toEqual([400, 'pedido-invalido']);
    expect(amb.banco.ler('SELECT numero FROM pedidos')).toHaveLength(1);
  });

  it.each([
    ['identificador curto', { identificador: 'abc' }],
    ['identificador com caracteres estranhos', { identificador: 'a b c d e f g h i j k l m n o p' }],
    ['sem identificador', { identificador: undefined }],
    ['sem itens', { itens: [] }],
    ['itens que não é uma lista', { itens: { coleira: 1 } }],
    ['mais de 100 itens', { itens: Array.from({ length: 101 }, (_, i) => ({ produtoId: `p-${i}`, quantidades: { _: 1 } })) }],
    ['item sem produto', { itens: [{ quantidades: { _: 1 } }] }],
    ['quantidades que não é um objeto', { itens: [{ produtoId: 'cinto-teste', quantidades: [1] }] }],
    ['quantidade zero', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 0 } }] }],
    ['quantidade quebrada', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 1.5 } }] }],
    ['quantidade acima de 9999', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 10000 } }] }],
    ['quantidade em texto', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: '3' } }] }],
    ['observações que não são texto', { observacoes: 7 }],
  ])('recusa com 400: %s', async (_nome, mudanca) => {
    const { amb } = await ambienteComCliente();
    const r = await amb.chamar('pedidos', pedidoDe(mudanca));
    expect([r.status, r.corpo.erro]).toEqual([400, 'pedido-invalido']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('as observações vão aparadas e limitadas a 500 caracteres; sem elas, ficam vazias', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await amb.chamar('pedidos', pedidoDe({ observacoes: `  ${'x'.repeat(600)}  ` }));
    await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000', observacoes: undefined }));
    expect((await obterPedido(amb.banco, cliente.id, 1))!.copia.observacoes).toBe('x'.repeat(500));
    expect((await obterPedido(amb.banco, cliente.id, 2))!.copia.observacoes).toBe('');
  });

  it('a data do envio é a que o navegador mandou, se for das últimas 24 horas; fora disso (ou sem sentido), vale a do servidor', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const HORA = 3_600_000;
    const casos: [unknown, number][] = [
      [INSTANTE_INICIAL - 3 * HORA, INSTANTE_INICIAL - 3 * HORA],
      [INSTANTE_INICIAL - 30 * HORA, INSTANTE_INICIAL],
      [INSTANTE_INICIAL + HORA, INSTANTE_INICIAL],
      ['ontem', INSTANTE_INICIAL],
      [1.5, INSTANTE_INICIAL],
      [undefined, INSTANTE_INICIAL],
    ];
    for (const [i, [enviado]] of casos.entries()) await amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}`, enviadoEm: enviado }));
    const datas = await Promise.all(casos.map(async (_, i) => (await obterPedido(amb.banco, cliente.id, i + 1))!.enviadoEm));
    expect(datas).toEqual(casos.map(([, esperado]) => new Date(esperado).toISOString()));
  });

  it(`no máximo ${ENVIOS_POR_HORA} envios por hora por cliente: o seguinte é 429, e depois de uma hora volta a valer`, async () => {
    const { amb } = await ambienteComCliente();
    const enviar = (i: number) => amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}` }));
    for (let i = 0; i < ENVIOS_POR_HORA; i++) expect((await enviar(i)).status).toBe(200);
    const demais = await enviar(99);
    expect([demais.status, demais.corpo.erro]).toEqual([429, 'limite-de-tentativas']);
    amb.avancar(61 * 60 * 1000);
    expect((await enviar(99)).status).toBe(200);
  });

  it('cliente bloqueado ou excluído no meio do caminho: 401, e nada é gravado', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo.erro]).toEqual([401, 'nao-autenticado']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('sem o banco ligado, diz o que falta; com o catálogo fora do ar, é um erro do servidor e nada é gravado', async () => {
    const { amb } = await ambienteComCliente();
    amb.deps.catalogo = async () => {
      throw new Error('sem catálogo');
    };
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo.erro]).toEqual([500, 'interno']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
    const semBanco = await criarAmbienteDoCliente({ DB: undefined });
    semBanco.trocarCookie(`pc_cliente=${'a'.repeat(43)}`);
    const falta = await semBanco.chamar('pedidos', pedidoDe());
    expect([falta.status, falta.corpo.erro, falta.corpo.mensagem]).toEqual([500, 'configuracao', 'Falta configurar na Cloudflare: DB.']);
  });
});

/** Grava `quantos` pedidos do cliente da sessão, cada um com o seu identificador, e devolve os números. */
async function gravarVarios(amb: Awaited<ReturnType<typeof ambienteComCliente>>['amb'], quantos: number, inicio = 0) {
  const numeros: number[] = [];
  for (let i = inicio; i < inicio + quantos; i++) {
    numeros.push((await amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}`, observacoes: `pedido ${i}` }))).corpo.numero);
  }
  return numeros;
}

describe('GET /api/cliente/historico', () => {
  it('sem cookie, ou com o cookie do painel, é 401 e nem toca o banco', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.chamar('historico')).status).toBe(401);
    expect((await amb.chamar('historico', undefined, { cookie: await amb.cookieAberto() })).status).toBe(401);
    expect(amb.banco.consultas()).toBe(0);
  });

  it('lista os pedidos do cliente do mais novo para o mais antigo, 20 por página, sem cache e sem dizer a categoria', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 25);
    const primeira = await amb.chamar('historico');
    expect([primeira.status, primeira.cabecalhos.get('cache-control')]).toEqual([200, 'private, no-store']);
    expect([primeira.corpo.pagina, primeira.corpo.paginas, primeira.corpo.total, primeira.corpo.pedidos.length]).toEqual([1, 2, 25, 20]);
    expect(primeira.corpo.pedidos[0]).toEqual({ numero: 25, enviadoEm: new Date(INSTANTE_INICIAL).toISOString(), unidades: 23, total: { centavos: 65300, semPreco: true } });
    expect(primeira.corpo.pedidos.at(-1).numero).toBe(6);
    const segunda = await amb.chamar('historico?pagina=2');
    expect([segunda.corpo.pagina, segunda.corpo.pedidos.map((p: { numero: number }) => p.numero)]).toEqual([2, [5, 4, 3, 2, 1]]);
    expect(JSON.stringify([primeira.corpo, segunda.corpo])).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('uma página que não existe ou não é número vira a mais próxima', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 21);
    for (const [pagina, esperada] of [['99999', 2], ['0', 1], ['-3', 1], ['abc', 1], ['1.7', 1], ['', 1]] as const) {
      expect([pagina, (await amb.chamar(`historico?pagina=${pagina}`)).corpo.pagina]).toEqual([pagina, esperada]);
    }
  });

  it('cada cliente vê só os pedidos dele, e quem ainda não pediu recebe a lista vazia', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 2);
    await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
    await amb.entrarComo('outro@loja.com.br');
    expect((await amb.chamar('historico')).corpo).toEqual({ pedidos: [], pagina: 1, paginas: 1, total: 0 });
    await amb.chamar('pedidos', pedidoDe({ identificador: 'pedido-do-outro-cliente-0' }));
    expect((await amb.chamar('historico')).corpo.pedidos.map((p: { numero: number }) => p.numero)).toEqual([3]);
  });

  it('cliente bloqueado: 401', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await gravarVarios(amb, 1);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    expect((await amb.chamar('historico')).status).toBe(401);
  });
});

describe('GET /api/cliente/pedido', () => {
  it('devolve a cópia do pedido do cliente, como foi gravada, sem cache e sem dizer a categoria', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 1);
    const r = await amb.chamar('pedido?numero=1');
    expect([r.status, r.cabecalhos.get('cache-control')]).toEqual([200, 'private, no-store']);
    expect([r.corpo.numero, r.corpo.enviadoEm, r.corpo.copia.observacoes, r.corpo.copia.unidades]).toEqual([1, new Date(INSTANTE_INICIAL).toISOString(), 'pedido 0', 23]);
    expect(r.corpo.copia.itens[0].quantidades).toEqual(COLEIRA.quantidades);
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('o número de outro cliente é igual a um número que não existe: 404, sem dizer qual', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 1);
    await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
    await amb.entrarComo('outro@loja.com.br');
    const dele = await amb.chamar('pedido?numero=1');
    const inexistente = await amb.chamar('pedido?numero=99');
    expect([dele.status, dele.corpo]).toEqual([404, inexistente.corpo]);
    expect([inexistente.status, inexistente.corpo.erro]).toEqual([404, 'pedido-inexistente']);
  });

  it.each([[''], ['?numero='], ['?numero=abc'], ['?numero=0'], ['?numero=-1'], ['?numero=1.5'], ['?numero=12345678901'], ['?numero=1&numero=2x']])('o número "%s" não é um número de pedido: 400', async (consulta) => {
    const { amb } = await ambienteComCliente();
    const r = await amb.chamar(`pedido${consulta}`);
    expect([r.status, r.corpo.erro]).toEqual([400, 'pedido-invalido']);
  });

  it('sem cookie, ou com o cookie do painel, é 401', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.chamar('pedido?numero=1')).status).toBe(401);
    expect((await amb.chamar('pedido?numero=1', undefined, { cookie: await amb.cookieAberto() })).status).toBe(401);
    expect(amb.banco.consultas()).toBe(0);
  });
});

describe('excluir o cliente apaga os pedidos dele (spec da fase 8, §7.9)', () => {
  it('pela própria conta: os pedidos somem e o número do próximo não volta', async () => {
    const { amb } = await ambienteComCliente();
    await gravarVarios(amb, 2);
    expect((await amb.chamar('excluir', {})).status).toBe(204);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
    await amb.cadastrar('ativo', outroCliente({ email: 'novo@loja.com.br' }));
    await amb.entrarComo('novo@loja.com.br');
    expect((await amb.chamar('pedidos', pedidoDe({ identificador: 'pedido-depois-da-exclusao' }))).corpo).toEqual({ numero: 3 });
  });

  it('pelo painel: os pedidos dele somem, e os dos outros ficam', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await gravarVarios(amb, 2);
    const outro = await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
    await amb.entrarComo('outro@loja.com.br');
    await gravarVarios(amb, 1, 10);
    const r = await tratarApi(pedido('/api/clientes/excluir', { cookie: await amb.cookieAberto(), corpo: { id: cliente.id } }), amb.deps);
    expect(r.status).toBe(204);
    expect(amb.banco.ler('SELECT cliente_id FROM pedidos')).toEqual([{ cliente_id: outro.id }]);
  });
});
