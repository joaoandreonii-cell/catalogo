import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './telas/apoio-telas';

// O site e a API no servidor do painel (o das telas tem a tela Clientes, que conta os pedidos pendentes), com o banco, o Resend e o
// Turnstile de mentira (o build de teste liga a área do cliente).
test.use({ extraHTTPHeaders: ipDeTeste(51) });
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

async function entrarNoSite(page: Page, request: APIRequestContext) {
  const caixaAntes = ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length;
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(EMAIL);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await expect(page.getByRole('heading', { name: 'Digite o código' })).toBeVisible();
  await expect.poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length).toBeGreaterThan(caixaAntes);
  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, EMAIL));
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
