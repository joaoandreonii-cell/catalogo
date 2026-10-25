import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

// Os clientes ficam no D1 de mentira do servidor das telas: estes testes não mexem no repositório de mentira dos outros.
test.use({ extraHTTPHeaders: ipDeTeste(41) });
test.describe.configure({ mode: 'serial' });

const PEDIDO = {
  razaoSocial: 'Pet Shop Ponta a Ponta Ltda',
  nomeFantasia: '',
  cnpj: '11.444.777/0001-61',
  contato: 'João Lima',
  email: 'pedido@pontaaponta.test',
  cep: '89665-000',
  rua: 'Rua Fortunato Melotto',
  numero: '297',
  complemento: '',
  bairro: 'Centro',
  cidade: 'Capinzal',
  uf: 'SC',
};

type EmailNaCaixa = { to: string[]; subject: string; text: string };

async function caixaDeSaida(request: APIRequestContext): Promise<EmailNaCaixa[]> {
  return (await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[];
}

const clientesNoMenu = (page: Page) => page.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: /Clientes/ });

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test('um pedido de cadastro aparece no menu e na tela; aprovar como Lojista manda o e-mail com o link para entrar', async ({ page, request }) => {
  await request.post('/__teste/cliente-pendente', { data: PEDIDO });
  await entrarNoPainel(page, '/admin/clientes');
  await expect(clientesNoMenu(page)).toContainText('(1 aguardando aprovação)');

  // No celular mais estreito, o número de pedidos fica no canto da aba, sem passar por cima do rótulo "Clientes" nem sair da aba.
  const tamanho = page.viewportSize()!;
  await page.setViewportSize({ width: 304, height: 700 });
  const medidas = await clientesNoMenu(page).evaluate((link) => {
    const selo = link.querySelector('[aria-hidden="true"]')!.getBoundingClientRect();
    const rotulo = [...link.querySelectorAll('span')].find((s) => getComputedStyle(s).display !== 'none' && !s.hasAttribute('aria-hidden') && !s.classList.contains('sr-only'))!.getBoundingClientRect();
    const aba = link.getBoundingClientRect();
    return { folgaVertical: Math.floor(rotulo.top - selo.bottom), foraDaAba: selo.left < aba.left || selo.right > aba.right || selo.top < aba.top };
  });
  expect(medidas).toEqual({ folgaVertical: expect.any(Number), foraDaAba: false });
  expect(medidas.folgaVertical).toBeGreaterThanOrEqual(0);
  await page.setViewportSize(tamanho);

  const cartao = page.getByRole('article', { name: 'Pet Shop Ponta a Ponta Ltda' });
  await expect(cartao.getByText('Rua Fortunato Melotto, 297 - Centro - Capinzal/SC - CEP 89665-000')).toBeVisible();
  await semViolacoes(page);

  await cartao.getByRole('button', { name: 'Aprovar como Lojista' }).click();
  await expect(page.getByText('Pet Shop Ponta a Ponta Ltda aprovado como Lojista. O e-mail de aprovação foi enviado para pedido@pontaaponta.test.')).toBeFocused();
  await expect(clientesNoMenu(page)).not.toContainText('aguardando');
  const email = (await caixaDeSaida(request)).find((e) => e.to[0] === 'pedido@pontaaponta.test');
  expect(email?.subject).toBe('Cadastro aprovado na Pacce Coleiras');
  expect(email?.text).toContain('/entrar');
});

test('cadastrar quem já compra, mudar a categoria, bloquear e excluir, tudo sem Publicar', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('button', { name: '+ Novo cliente' }).click();
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await expect(page.getByLabel('Razão social')).toBeFocused();
  await semViolacoes(page);

  await page.getByLabel('Razão social').fill('Agropecuária Ponta a Ponta Ltda');
  await page.getByLabel('CNPJ').fill('11.222.333/0001-81');
  await page.getByLabel('Contato').fill('Maria Souza');
  await page.getByLabel('E-mail').fill('compras@pontaaponta.test');
  await page.getByLabel('CEP').fill('89665-000');
  await page.getByLabel('Rua').fill('Rua Fortunato Melotto');
  await page.getByLabel('Número').fill('297');
  await page.getByLabel('Bairro').fill('Centro');
  await page.getByLabel('Cidade').fill('Capinzal');
  await page.getByLabel('UF').selectOption('SC');
  await page.getByRole('radio', { name: 'Atacado' }).check();
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await expect(page.getByText(/^Agropecuária Ponta a Ponta Ltda cadastrado como Atacado\. O e-mail de boas-vindas foi enviado/)).toBeVisible();
  expect((await caixaDeSaida(request)).some((e) => e.to[0] === 'compras@pontaaponta.test' && e.subject === 'Sua conta no catálogo da Pacce Coleiras')).toBe(true);
  await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();

  const lista = page.getByRole('region', { name: /Clientes cadastrados/ });
  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('radio', { name: 'Lojista' }).check();
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Dados de Agropecuária Ponta a Ponta Ltda salvos.')).toBeVisible();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toContainText('Lojista');

  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toContainText('Bloqueado');

  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Excluir cliente…' }).click();
  await page.getByRole('dialog', { name: 'Excluir Agropecuária Ponta a Ponta Ltda?' }).getByRole('button', { name: 'Excluir cliente' }).click();
  await expect(page.getByText('Agropecuária Ponta a Ponta Ltda excluído.')).toBeVisible();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toHaveCount(0);
});
