import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { interceptarSaidas, linksAbertos, preencherAteValer, semViolacoesGraves } from '../apoio-pedido';
import { entrarNoPainel, ipDeTeste } from './telas/apoio-telas';

// O site e a API no servidor do painel (o das telas tem a tela Clientes, que conta os pedidos pendentes), com o banco, o Resend e o
// Turnstile de mentira (o build de teste liga a área do cliente).
test.use({ extraHTTPHeaders: ipDeTeste(51), timezoneId: 'America/Sao_Paulo' });
test.describe.configure({ mode: 'serial' });

const EMAIL = 'compras@ponta-a-ponta-cliente.test';
const DADOS: Record<string, string> = {
  'Razão social': 'Agropecuária Ponta a Ponta Ltda',
  'Nome fantasia (opcional)': 'Ponta Agro',
  CNPJ: '11.222.333/0001-81',
  Contato: 'Maria Souza',
  'E-mail': EMAIL,
  CEP: '89665-000',
  Rua: 'Rua Fortunato Melotto',
  Número: '297',
  Bairro: 'Centro',
  Cidade: 'Capinzal',
};

type EmailNaCaixa = { to: string[]; subject: string; text: string };

/** O número do último e-mail com código mandado para o endereço (o servidor manda o de entrar depois da resposta). */
async function ultimoCodigo(request: APIRequestContext, email: string): Promise<string> {
  let codigo: string | undefined;
  await expect
    .poll(async () => {
      const caixa = (await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[];
      codigo = caixa.filter((e) => e.to[0] === email && /\d{3} \d{3}$/.test(e.subject)).at(-1)?.subject.slice(-7).replace(' ', '');
      return codigo;
    })
    .toBeTruthy();
  return codigo!;
}

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

/** `abrirEntrar: false` entra pela página que já está aberta (o fluxo de quem chegou por um link do site, sem recarregar). */
async function entrarNoSite(page: Page, request: APIRequestContext, email = EMAIL, abrirEntrar = true) {
  const caixaAntes = ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length;
  if (abrirEntrar) await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await expect(page.getByRole('heading', { name: 'Digite o código' })).toBeVisible();
  await expect.poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length).toBeGreaterThan(caixaAntes);
  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, email));
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/conta$/);
}

test('pedir cadastro: o formulário, a Política e o código no e-mail; o pedido chega à loja', async ({ page, request }) => {
  await page.goto('/cadastro');
  await semViolacoes(page);
  for (const [rotulo, valor] of Object.entries(DADOS)) await page.getByRole('main').getByLabel(rotulo, { exact: true }).fill(valor);
  await page.getByLabel('UF').selectOption('SC');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar pedido de cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Confirme o e-mail' })).toBeVisible();
  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, EMAIL));
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.');
  await expect
    .poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).some((e) => e.subject === 'Novo pedido de cadastro: Agropecuária Ponta a Ponta Ltda'))
    .toBe(true);
});

test('a loja aprova no painel; o cliente entra com o código e vê Minha conta, com o nome no cabeçalho', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('article', { name: 'Agropecuária Ponta a Ponta Ltda' }).getByRole('button', { name: 'Aprovar como Lojista' }).click();
  await expect(page.getByText(/^Agropecuária Ponta a Ponta Ltda aprovado como Lojista\./)).toBeVisible();

  await entrarNoSite(page, request);
  await expect(page.getByRole('heading', { name: 'Dados da empresa' })).toBeVisible();
  await expect(page.getByRole('banner').getByLabel('Conta de Ponta Agro')).toBeVisible();
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue(EMAIL);
  await semViolacoes(page);

  await page.getByRole('main').getByLabel('Contato').fill('Ana Lima');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Dados salvos.')).toBeVisible();
});

test('bloquear no painel derruba a sessão: Minha conta leva para Entrar', async ({ page, request }) => {
  await entrarNoSite(page, request);
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
  await expect(page.getByText(/bloqueado: não entra mais no site/)).toBeVisible();
  await page.goto('/conta');
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fconta$/);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();

  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Desbloquear acesso' }).click();
  await expect(page.getByText(/desbloqueado\.$/)).toBeVisible();
});

test('excluir a própria conta apaga tudo e volta para o início, sem a conta no cabeçalho', async ({ page, request }) => {
  await entrarNoSite(page, request);
  await page.getByRole('button', { name: 'Excluir minha conta…' }).click();
  await page.getByRole('dialog', { name: 'Excluir a sua conta?' }).getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await entrarNoPainel(page, '/admin/clientes');
  await expect(page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toHaveCount(0);
});

// ---- Preços para quem entrou (fase 8b3) ----
// Dois clientes novos, cadastrados pelo painel (a Lojista e a Atacado), cada um com o seu e-mail: o cliente de cima já usou os códigos
// que o e-mail dele pode pedir por hora. Os preços são os de `scripts/fixtures/conteudo-inicial/precos.json`.

const EMAIL_LOJISTA = 'precos-lojista@ponta-a-ponta-cliente.test';
const EMAIL_ATACADO = 'precos-atacado@ponta-a-ponta-cliente.test';

/** Cadastra um cliente ativo pelo painel (o mesmo que a tela Clientes faz) e devolve o id dele. */
async function cadastrarPeloPainel(page: Page, razaoSocial: string, email: string, categoria: 'lojista' | 'atacado'): Promise<number> {
  await entrarNoPainel(page, '/admin/clientes');
  const dados = {
    razaoSocial,
    nomeFantasia: '',
    cnpj: '11.444.777/0001-61',
    contato: 'Carla Dias',
    email,
    cep: '89665-000',
    rua: 'Rua Fortunato Melotto',
    numero: '297',
    complemento: '',
    bairro: 'Centro',
    cidade: 'Capinzal',
    uf: 'SC',
  };
  const resposta = await page.evaluate(
    async (corpo) => {
      const r = await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      return { status: r.status, corpo: (await r.json()) as { cliente: { id: number } } };
    },
    { dados, categoria },
  );
  expect(resposta.status).toBe(200);
  return resposta.corpo.cliente.id;
}

async function excluirPeloPainel(page: Page, id: number) {
  await entrarNoPainel(page, '/admin/clientes');
  const status = await page.evaluate(
    async (corpo) => (await fetch('/api/clientes/excluir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).status,
    { id },
  );
  expect(status).toBe(204);
}

const gradeDe = (page: Page) => page.getByRole('region', { name: 'Grade de pedido' });
const larguraDoDocumento = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('Lojista: vê os preços de Lojista na planilha, na lista e sem eixos; monta o pedido com valores e manda a mensagem do WhatsApp', async ({ page, request }) => {
  const id = await cadastrarPeloPainel(page, 'Loja Preços Um Ltda', EMAIL_LOJISTA, 'lojista');
  await interceptarSaidas(page);
  await entrarNoSite(page, request, EMAIL_LOJISTA);

  // Dois eixos, no computador: a planilha ganha "Preço un." e "Valor".
  await page.goto('/p/coleira-dupla-de-polipropileno');
  let grade = gradeDe(page);
  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
  const linha = (rotulo: string) => planilha.getByRole('row').filter({ has: page.getByRole('rowheader', { name: rotulo, exact: true }) });
  const celula = (nome: string) => planilha.getByRole('textbox', { name: nome, exact: true });
  await expect(planilha.getByRole('columnheader', { name: 'Preço un.' })).toBeVisible();
  await expect(linha('Nº 02')).toContainText('R$ 7,80');
  await expect(linha('Nº 03')).toContainText('R$ 8,20');
  await expect(linha('Nº 07')).toContainText('sob consulta');
  await preencherAteValer(celula('Nº 02, Preto'), '10', grade.getByRole('button', { name: 'Adicionar ao pedido (10 un.)' }));
  await expect(linha('Nº 02')).toContainText('R$ 78,00');
  await celula('Nº 03, Azul').fill('5');
  await expect(grade).toContainText('Total desta grade: 15 un. · R$ 119,00');
  await celula('Nº 07, Preto').fill('2');
  await expect(grade).toContainText('Total desta grade: 17 un. · R$ 119,00 + itens sob consulta');
  await semViolacoesGraves(page);
  await grade.getByRole('button', { name: 'Adicionar ao pedido (17 un.)' }).click();
  await expect(grade.getByRole('status')).toContainText('Adicionado ✓');

  // Um eixo (a cinta): o preço ao lado da ref.
  await page.goto('/p/cinto-para-carpinteiro-couro-cromo');
  grade = gradeDe(page);
  await expect(grade.getByRole('listitem').filter({ hasText: 'Polipropileno' })).toContainText('Ref. 1727 · R$ 79,00/un.');
  await expect(grade.getByRole('listitem').filter({ hasText: 'Couro' })).toContainText('Ref. 1690 · R$ 89,00/un.');
  const adicionarCinto = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
  await preencherAteValer(grade.getByRole('textbox', { name: 'Couro' }), '6', adicionarCinto);
  await expect(grade).toContainText('Total desta grade: 6 un. · R$ 534,00');
  await adicionarCinto.click();

  // Sem eixos: o preço junto da quantidade.
  await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
  grade = gradeDe(page);
  await expect(grade.getByText('R$ 95,00/un.')).toBeVisible();
  const adicionarEletricista = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
  await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionarEletricista);
  await expect(grade).toContainText('Total desta grade: 3 un. · R$ 285,00');
  await adicionarEletricista.click();

  // O pedido: valores por linha, subtotais, total e os dados da conta (só para ler).
  await page.goto('/pedido');
  await expect(page.getByRole('heading', { name: 'Dados da sua conta', level: 2 })).toBeVisible();
  const principal = page.getByRole('main');
  await expect(principal).toContainText('10 × R$ 7,80 = R$ 78,00');
  await expect(principal).toContainText('5 × R$ 8,20 = R$ 41,00');
  await expect(principal).toContainText('2 un. · preço sob consulta');
  await expect(principal).toContainText('Subtotal: 17 un. · R$ 119,00 + itens sob consulta');
  await expect(principal).toContainText('6 × R$ 89,00 = R$ 534,00');
  await expect(principal).toContainText('3 × R$ 95,00 = R$ 285,00');
  await expect(principal).toContainText('Total: R$ 938,00 + itens sob consulta');
  await expect(principal).toContainText('Loja Preços Um Ltda');
  await expect(principal.getByRole('link', { name: 'Alterar em Minha conta' })).toHaveAttribute('href', '/conta');
  await expect(principal.getByLabel('Nome da loja ou razão social')).toHaveCount(0);
  await semViolacoesGraves(page);

  // A mensagem do WhatsApp sai com os dados da conta e os valores, sem a categoria.
  await principal.getByLabel('Observações (opcional)').fill('entregar na terça');
  await principal.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
  const mensagem = decodeURIComponent((await linksAbertos(page))[0].split('?text=')[1]);
  expect(mensagem).toMatch(/^\*PEDIDO · Pacce Coleiras\*\nGerado em \d\d\/\d\d\/\d{4} \d\d:\d\d pelo catálogo online\n/);
  expect(mensagem).toContain('Loja: Loja Preços Um Ltda · CNPJ 11.444.777/0001-61\nCidade: Capinzal/SC · Contato: Carla Dias');
  expect(mensagem).toContain('Nº 02 (Ref. 1593): Preto 10\n  10 un. × R$ 7,80 = R$ 78,00');
  expect(mensagem).toContain('Nº 07 (Ref. 1598): Preto 2\n  2 un. · preço sob consulta');
  expect(mensagem).toContain('Subtotal: 17 un. · R$ 119,00 + itens sob consulta');
  expect(mensagem).toContain('Couro (Ref. 1690): 6 un. × R$ 89,00 = R$ 534,00');
  expect(mensagem).toContain('Quantidade: 3 un. × R$ 95,00 = R$ 285,00');
  expect(mensagem).toContain('*Total: 26 un. em 3 produtos · R$ 938,00 + itens sob consulta*');
  expect(mensagem).toContain('Obs.: entregar na terça');
  expect(mensagem).not.toMatch(/lojista|atacado|categoria/i);

  // No celular: a sanfona leva o preço ao lado da medida, e nada passa da tela, nem a barra de total nem o pedido.
  for (const largura of [390, 320]) {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/p/coleira-dupla-de-polipropileno');
    await expect(page.getByText('R$ 7,80/un.').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('Total desta grade:')).toContainText('17 un. · R$ 119,00 + itens sob consulta');
    expect(await larguraDoDocumento(page), `produto em ${largura} px`).toBeLessThanOrEqual(largura);
    await page.goto('/pedido');
    await expect(page.getByRole('main')).toContainText('Total: R$ 938,00 + itens sob consulta');
    expect(await larguraDoDocumento(page), `pedido em ${largura} px`).toBeLessThanOrEqual(largura);
  }
  await excluirPeloPainel(page, id);
});

test('Atacado: vê os preços de Atacado, o que só tem preço de Lojista fica "sob consulta", a resposta não diz a categoria e bloquear tira os preços', async ({ page, request }) => {
  const id = await cadastrarPeloPainel(page, 'Loja Preços Dois Ltda', EMAIL_ATACADO, 'atacado');
  await entrarNoSite(page, request, EMAIL_ATACADO);

  const resposta = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/cliente/precos');
  await page.goto('/p/coleira-dupla-de-polipropileno');
  const precos = await resposta;
  expect([precos.status(), precos.headers()['cache-control']]).toEqual([200, 'private, no-store']);
  const texto = await precos.text();
  expect(texto).not.toMatch(/lojista|atacado|categoria/i);
  expect(JSON.parse(texto)['coleira-dupla-de-polipropileno']['n-02']).toBe(690);

  const grade = gradeDe(page);
  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
  await expect(planilha.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Nº 02', exact: true }) })).toContainText('R$ 6,90');
  await planilha.getByRole('textbox', { name: 'Nº 02, Preto', exact: true }).fill('10');
  await expect(grade).toContainText('Total desta grade: 10 un. · R$ 69,00');
  await grade.getByRole('button', { name: 'Adicionar ao pedido (10 un.)' }).click();

  // O cinto sem eixos só tem preço de Lojista na cópia fixa: para o Atacado, "sob consulta".
  await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
  const cinto = gradeDe(page);
  await expect(cinto.getByText('sob consulta')).toBeVisible();
  const adicionar = cinto.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
  await preencherAteValer(cinto.getByRole('textbox', { name: 'Quantidade' }), '3', adicionar);
  await expect(cinto).toContainText('Total desta grade: 3 un. · sob consulta');
  await adicionar.click();
  await page.goto('/pedido');
  await expect(page.getByRole('main')).toContainText('Total: R$ 69,00 + itens sob consulta');
  await expect(page.getByRole('main')).toContainText('3 un. · preço sob consulta');

  // Bloquear no painel derruba a sessão: a página volta a ser a de quem não entrou, sem nenhum valor.
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Loja Preços Dois Ltda/ }).click();
  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
  await expect(page.getByText(/bloqueado: não entra mais no site/)).toBeVisible();
  await page.goto('/pedido');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dados da loja', level: 2 })).toBeVisible();
  expect(await page.getByRole('main').innerText()).not.toMatch(/R\$|sob consulta/);
  await excluirPeloPainel(page, id);
});

test('sair em Minha conta e entrar como outra pessoa, só clicando no site (sem recarregar), não mostra os preços de quem saiu', async ({ page, request }) => {
  const idLojista = await cadastrarPeloPainel(page, 'Loja Troca Um Ltda', 'troca-lojista@ponta-a-ponta-cliente.test', 'lojista');
  const idAtacado = await cadastrarPeloPainel(page, 'Loja Troca Dois Ltda', 'troca-atacado@ponta-a-ponta-cliente.test', 'atacado');
  const cinto = page.getByRole('main').getByText('R$ 95,00/un.');
  const irParaOCinto = async () => {
    await page.getByRole('banner').locator('a[href="/"]').first().click();
    await page.locator('a[href="/p/cinto-para-eletricista-em-couro-cromo"]').first().click();
    await expect(page).toHaveURL(/\/p\/cinto-para-eletricista-em-couro-cromo/);
  };

  // A (Lojista) entra e vê o preço dele no cinto sem eixos (R$ 95,00 de Lojista; o Atacado ainda não tem preço neste produto).
  await entrarNoSite(page, request, 'troca-lojista@ponta-a-ponta-cliente.test');
  await irParaOCinto();
  await expect(cinto).toBeVisible();

  // Vai a Minha conta (a página sem a área) e sai: ninguém está olhando os preços enquanto a pessoa muda.
  await page.getByRole('banner').getByLabel(/^Conta de /).click();
  await page.getByRole('banner').getByRole('link', { name: 'Minha conta' }).click();
  await expect(page).toHaveURL(/\/conta$/);
  await page.getByRole('main').getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/$/);

  // B (Atacado) entra pelo "Entrar" do cabeçalho, sempre sem recarregar a página, e abre o mesmo produto.
  await page.getByRole('banner').getByRole('link', { name: 'Entrar' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await entrarNoSite(page, request, 'troca-atacado@ponta-a-ponta-cliente.test', false);
  await irParaOCinto();
  await expect(page.getByRole('main').getByText('sob consulta')).toBeVisible();
  await expect(cinto).toHaveCount(0);
  await excluirPeloPainel(page, idLojista);
  await excluirPeloPainel(page, idAtacado);
});
