import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { arquivosDoDisco } from '../../src/lib/api/teste-github';
import { COLUNAS_DA_PLANILHA } from '../../src/lib/precos/planilha';
import { escreverXlsx } from '../../src/lib/precos/xlsx';
import { iniciarServidorDoPainel } from '../painel/servidor';
import { PASTA_DA_COPIA_FIXA, problemaDoBuildDeTeste } from '../teste/build-de-teste';

/**
 * As capturas de tela do guia do painel (docs/guia-do-painel.md): o painel de verdade, no servidor local com o GitHub de
 * mentira e a cópia fixa do conteúdo, num Chromium do Playwright. Nada vai para fora. Rode depois de `npm run build:teste`:
 *
 *   npm run guia:capturas
 */
const DESTINO = path.resolve('docs/guia-do-painel');
const SENHA = 'senha-das-capturas-do-guia';
const FOTO = path.resolve(PASTA_DA_COPIA_FIXA, 'fotos/coleira-de-couro-natural-sem-destorcedor-ef0e1926.jpg');
const NOME = 'Guia de exemplo';
const CAMINHO = 'content/produtos/guia-de-exemplo.json';

const problema = problemaDoBuildDeTeste(path.resolve('out'), path.resolve(PASTA_DA_COPIA_FIXA));
if (problema) {
  console.error(problema);
  process.exit(1);
}
fs.mkdirSync(DESTINO, { recursive: true });

/** PNG com paleta: as telas do painel têm poucas cores, e cada arquivo fica pequeno no repositório. */
async function salvar(nome: string, alvo: Page | Locator): Promise<void> {
  const png = await alvo.screenshot({ animations: 'disabled' });
  await sharp(png).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(path.join(DESTINO, `${nome}.png`));
  console.log(`  ${nome}.png`);
}

async function entrar(pagina: Page, destino = '/admin'): Promise<void> {
  await pagina.goto(`/admin/entrar?voltar=${encodeURIComponent(destino)}`);
  await pagina.getByLabel('Senha').fill(SENHA);
  await pagina.getByRole('button', { name: 'Entrar' }).click();
  await pagina.getByRole('navigation', { name: 'Telas do painel' }).waitFor();
}

const servidor = await iniciarServidorDoPainel({
  raiz: path.resolve('out'),
  porta: 0,
  senha: SENHA,
  arquivos: arquivosDoDisco(path.resolve(PASTA_DA_COPIA_FIXA)),
  atrasoDoBuildMs: 1500,
  rotasDeTeste: true,
});
const navegador = await chromium.launch();
console.log(`Capturas em ${path.relative(process.cwd(), DESTINO)}:`);

try {
  const celular = await (await navegador.newContext({ baseURL: servidor.url, viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  await celular.goto('/admin/entrar');
  await celular.getByLabel('Senha').waitFor();
  await salvar('01-entrar', celular);

  const computador = await navegador.newContext({ baseURL: servidor.url, viewport: { width: 1280, height: 800 } });
  // Nas capturas de uma seção, o cabeçalho fixo cobriria parte dela: aqui ele rola junto com a página.
  await computador.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const estilo = document.createElement('style');
      estilo.textContent = 'header.sticky { position: static !important; }';
      document.head.append(estilo);
    });
  });
  const pagina = await computador.newPage();
  await entrar(pagina);
  await pagina.getByRole('heading', { name: 'Produtos', level: 1 }).waitFor();
  await salvar('02-produtos', pagina);

  // Produto novo
  await pagina.getByRole('button', { name: 'Novo produto' }).click();
  const novo = pagina.getByRole('dialog', { name: 'Novo produto' });
  await novo.getByLabel('Nome do produto').fill(NOME);
  await novo.getByLabel('Linha', { exact: true }).selectOption({ label: 'Linha Pet' });
  await novo.getByLabel('Categoria').selectOption({ label: 'Coleiras' });
  await salvar('03-novo-produto', novo);
  await novo.getByRole('button', { name: 'Criar produto' }).click();
  await pagina.getByRole('heading', { name: NOME, level: 1 }).waitFor();

  // Dados básicos
  await pagina.getByLabel('Resumo (aparece nos cartões e no PDF)').fill('Guia de couro com costura dupla nas pontas.');
  await pagina.getByLabel(/^Descrição/).fill('Guia de couro para cães de porte médio.\n\n## Detalhes\n- Costura **dupla** nas pontas\n- Argola de metal');
  await salvar('04-dados-basicos', pagina.getByRole('region', { name: 'Básico' }));

  // Fotos
  const fotos = pagina.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles(FOTO);
  await fotos.getByLabel('Texto alternativo da foto 1').waitFor();
  await fotos.getByLabel('Texto alternativo da foto 1').fill('Guia de exemplo vista de frente');
  await salvar('05-fotos', fotos);

  // Pontos de anatomia
  const foto1 = fotos.getByRole('listitem').first();
  await foto1.getByText('Pontos de anatomia (0/6)').click();
  const imagem = foto1.getByRole('img', { name: /^Foto para marcar os pontos/ });
  await imagem.waitFor();
  const caixa = (await imagem.boundingBox())!;
  await imagem.click({ position: { x: caixa.width * 0.35, y: caixa.height * 0.45 } });
  await foto1.getByLabel('Legenda do ponto A').fill('Costura dupla');
  await salvar('06-pontos', foto1);

  // Ficha técnica
  const ficha = pagina.getByRole('region', { name: 'Ficha técnica' });
  await ficha.getByRole('button', { name: 'Adicionar item' }).click();
  await ficha.getByLabel('Rótulo do item 1').fill('Material');
  await ficha.getByLabel('Valor do item 1').fill('Couro');
  await ficha.getByRole('button', { name: 'Adicionar item' }).click();
  await ficha.getByLabel('Rótulo do item 2').fill('Comprimento');
  await ficha.getByLabel('Valor do item 2').fill('1,20 m');
  await salvar('07-ficha', ficha);

  // Grade
  const grade = pagina.getByRole('region', { name: 'Grade' });
  await grade.getByLabel('Um eixo').check();
  await grade.getByLabel(/^Nome do eixo principal/).fill('Tamanho');
  await grade.getByLabel(/^Colar lista de valores do eixo principal/).fill('P, M, G');
  await grade.getByRole('button', { name: 'Criar valores da lista' }).click();
  await grade.getByRole('button', { name: 'Remover o valor 3 do eixo principal' }).waitFor();
  await salvar('08-grade', grade);

  // Pré-visualização
  await salvar('09-previa', pagina.getByRole('complementary', { name: 'Pré-visualização' }));

  // Publicar
  await pagina.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  const dialogo = pagina.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Publicar agora' }).waitFor();
  await salvar('10-publicar', dialogo);
  await dialogo.getByRole('button', { name: 'Publicar agora' }).click();
  await dialogo.getByText('No ar ✓ (site e PDFs atualizados)').waitFor({ timeout: 45_000 });
  await salvar('11-no-ar', dialogo);
  await dialogo.getByRole('button', { name: 'Fechar' }).click();

  // Histórico
  await pagina.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: 'Histórico' }).click();
  await pagina.getByRole('heading', { name: 'Histórico', level: 1 }).waitFor();
  await pagina.getByText('Versão atual').waitFor();
  await salvar('12-historico', pagina);

  // Conflito: o rascunho mexe no produto, e uma publicação de outro lugar mexe no mesmo produto antes.
  await pagina.goto('/admin/produto?id=guia-de-exemplo');
  await pagina.getByLabel('Nome', { exact: true }).fill('Guia de exemplo reforçada');
  await pagina.waitForTimeout(400);
  const repositorio = (await (await pagina.request.get('/__teste/arquivos')).json()) as { arquivos: Record<string, string> };
  const publicado = JSON.parse(repositorio.arquivos[CAMINHO]) as Record<string, unknown>;
  await pagina.request.post('/__teste/commit-externo', {
    data: { alteracoes: { [CAMINHO]: `${JSON.stringify({ ...publicado, resumo: 'Resumo mudado em outra publicação.' }, null, 2)}\n` }, mensagem: 'Painel: altera Guia de exemplo' },
  });
  await pagina.reload();
  const conflitos = pagina.getByRole('region', { name: /mudou no catálogo publicado/ });
  await conflitos.waitFor();
  await salvar('13-conflito', conflitos);
  await conflitos.getByRole('button', { name: 'Descartar minhas alterações neste item' }).click();

  // Preços: um preço mudado (realçado, com o publicado riscado) e a janela do reajuste. Nada disso é publicado.
  await pagina.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: 'Preços' }).click();
  await pagina.getByRole('heading', { name: 'Preços', level: 1 }).waitFor();
  // O aviso "o catálogo publicado mudou" sobrou do conflito: fechado, a captura mostra só a tela.
  const entendi = pagina.getByRole('button', { name: 'Entendi' });
  if (await entendi.isVisible()) await entendi.click();
  await pagina.getByLabel('Buscar produto ou REF').fill('polipropileno');
  const lojista = pagina.getByLabel('Coleira Dupla de Polipropileno, Nº 03, preço Lojista');
  await lojista.fill('8,90');
  await lojista.press('Enter');
  await salvar('15-precos', pagina);
  await pagina.getByRole('button', { name: 'Reajustar preços…' }).click();
  const reajuste = pagina.getByRole('dialog', { name: 'Reajustar preços' });
  await reajuste.getByLabel('Percentual (%)').fill('8');
  await salvar('16-reajuste', reajuste);
  await reajuste.getByRole('button', { name: 'Cancelar' }).click();

  // Importar planilha: a janela de resumo, com três preços que mudam e um código que não existe mais. Nada é aplicado.
  const planilha = escreverXlsx({
    aba: 'Preços',
    colunas: COLUNAS_DA_PLANILHA,
    linhas: [
      [null, null, null, null, null, 8.2, 6.9, 'coleira-dupla-de-polipropileno/n-02'],
      [null, null, null, null, null, 9.3, 7.3, 'coleira-dupla-de-polipropileno/n-03'],
      [null, null, null, null, null, 9.1, 8.4, 'coleira-dupla-de-polipropileno/n-04'],
      [null, null, null, null, null, 9.6, 8.5, 'coleira-dupla-de-polipropileno/n-05'],
      [null, null, null, null, null, 12, null, 'coleira-dupla-de-polipropileno/n-15'],
    ],
  });
  await pagina.getByLabel('Planilha de preços para importar').setInputFiles({ name: 'precos-pacce.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(planilha) });
  const importacao = pagina.getByRole('dialog', { name: 'Importar planilha' });
  await importacao.getByText('3 preços mudam:').waitFor();
  await salvar('17-importar', importacao);
  await importacao.getByRole('button', { name: 'Cancelar' }).click();

  // O aviso de Atacado maior que o Lojista: o Atacado do Nº 03 passa do Lojista (8,90, o preço mudado acima). Nada é publicado.
  const atacadoDoN03 = pagina.getByLabel('Coleira Dupla de Polipropileno, Nº 03, preço Atacado');
  await atacadoDoN03.fill('9,50');
  await atacadoDoN03.press('Enter');
  await pagina.getByText(/1 item está com o preço de Atacado maior que o de Lojista/).waitFor();
  await salvar('20-atacado-maior', pagina);

  // O editor no celular
  await entrar(celular, '/admin/produto?id=guia-de-exemplo');
  await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
  await salvar('14-celular', celular);

  // Clientes (no fim, para o número de pedidos no menu não aparecer nas outras capturas): um pedido de cadastro do site e
  // dois clientes cadastrados, um deles com o mesmo CNPJ do pedido. Tudo no banco de mentira do servidor local.
  const endereco = { cep: '89665-000', rua: 'Rua Fortunato Melotto', numero: '297', complemento: '', bairro: 'Centro', uf: 'SC' };
  const boaVista = { ...endereco, razaoSocial: 'Agropecuária Boa Vista Ltda', nomeFantasia: 'Boa Vista Agro', cnpj: '11.222.333/0001-81', contato: 'Maria Souza', email: 'compras@boavista.com.br', cidade: 'Capinzal' };
  const petShop = { ...endereco, razaoSocial: 'Pet Shop Exemplo Ltda', nomeFantasia: '', cnpj: '11.444.777/0001-61', contato: 'João Lima', email: 'joao@petexemplo.com.br', cidade: 'Chapecó' };
  const filial = { ...boaVista, nomeFantasia: 'Boa Vista Agro (filial)', contato: 'Ana Lima', email: 'filial@boavista.com.br', cidade: 'Joaçaba' };
  await pagina.goto('/admin/clientes');
  // O preço mudado na captura dos Preços não interessa aqui: sem o rascunho, a tela aparece como a loja a vê no dia a dia.
  await pagina.getByRole('button', { name: 'Descartar rascunho' }).click();
  await pagina.getByRole('dialog', { name: 'Descartar o rascunho?' }).getByRole('button', { name: 'Descartar rascunho' }).click();
  // Pelo `fetch` da própria página, que leva o cookie da sessão (o do Playwright não manda cookie `Secure` para http).
  const ids = await pagina.evaluate(async (corpos) => {
    const criados: number[] = [];
    for (const corpo of corpos) {
      const resposta = await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      criados.push(((await resposta.json()) as { cliente: { id: number } }).cliente.id);
    }
    return criados;
  }, [{ dados: boaVista, categoria: 'lojista' }, { dados: petShop, categoria: 'atacado' }]);
  await pagina.request.post('/__teste/cliente-pendente', { data: filial });
  // Pedidos que os dois mandaram pelo site (datas fixas, para as capturas não mudarem a cada rodada): o "Último pedido" da lista e a linha "Pedidos" da ficha.
  for (const [clienteId, enviadoEm] of [[ids[0], Date.UTC(2026, 10, 3, 15, 0, 0)], [ids[0], Date.UTC(2026, 10, 5, 15, 0, 0)], [ids[1], Date.UTC(2026, 10, 4, 15, 0, 0)]]) {
    await pagina.request.post('/__teste/pedido-do-cliente', { data: { clienteId, enviadoEm } });
  }
  await pagina.reload();
  await pagina.getByRole('heading', { name: 'Aguardando aprovação (1)' }).waitFor();
  await pagina.getByRole('heading', { name: 'Clientes cadastrados (2)' }).waitFor();
  await salvar('18-clientes', pagina);
  await pagina.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Pet Shop Exemplo Ltda/ }).click();
  await salvar('19-ficha-do-cliente', pagina.getByRole('region', { name: 'Pet Shop Exemplo Ltda' }));
} finally {
  await navegador.close();
  await servidor.fechar();
}
