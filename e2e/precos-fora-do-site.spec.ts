import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { formatarReais } from '../src/lib/precos/dinheiro';
import { lerPdf } from '../scripts/pdf/ler-pdf';

/**
 * A cópia fixa do conteúdo (`scripts/fixtures/conteudo-inicial/precos.json`) tem um preço-sentinela de R$ 98.765,43
 * na Coleira de Couro Natural sem Destorcedor, Nº 13. Nenhum arquivo do site público pode trazer esse valor, em nenhuma
 * forma: o build do site nunca lê os preços (spec da fase 8, §6.6).
 */
const SENTINELA = ['9876543', '98.765,43', '98765,43', '98765.43'];

function arquivos(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[]).map((a) => path.join(pasta, a)).filter((a) => fs.statSync(a).isFile());
}

function precosDaCopiaFixa(): number[] {
  const fixo = JSON.parse(fs.readFileSync('scripts/fixtures/conteudo-inicial/precos.json', 'utf8')) as {
    precos: Record<string, Record<string, Record<string, number>>>;
  };
  return Object.values(fixo.precos).flatMap((itens) => Object.values(itens).flatMap((categorias) => Object.values(categorias)));
}

test('nenhum arquivo do out/ traz o preço-sentinela da cópia fixa', ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
  const fixo = JSON.parse(fs.readFileSync('scripts/fixtures/conteudo-inicial/precos.json', 'utf8'));
  expect(fixo.precos['coleira-de-couro-natural-sem-destorcedor']['n-13'].lojista).toBe(9876543);
  const todos = arquivos('out');
  expect(todos.length).toBeGreaterThan(100);
  const comSentinela = todos.filter((a) => {
    const texto = fs.readFileSync(a).toString('latin1');
    return SENTINELA.some((s) => texto.includes(s));
  });
  expect(comSentinela).toEqual([]);
});

test('nenhum arquivo do out/ traz um preço da cópia fixa escrito como o site escreve ("R$ 7,80")', ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
  const escritos = [...new Set(precosDaCopiaFixa())].map((centavos) => `R$ ${formatarReais(centavos)}`);
  expect(escritos.length).toBeGreaterThan(10);
  const comPreco = arquivos('out').filter((a) => {
    const texto = fs.readFileSync(a).toString('utf8');
    return escritos.some((s) => texto.includes(s));
  });
  expect(comPreco).toEqual([]);
});

test('nenhum PDF tem preço: nem "R$" nem os valores da cópia fixa (o texto de cada página é lido de verdade)', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
  const pdfs = arquivos('out').filter((a) => a.endsWith('.pdf'));
  expect(pdfs.length).toBeGreaterThanOrEqual(3);
  const escritos = [...new Set(precosDaCopiaFixa())].map((centavos) => `R$ ${formatarReais(centavos)}`);
  for (const pdf of pdfs) {
    const lido = await lerPdf(new Uint8Array(fs.readFileSync(pdf)));
    const texto = lido.paginas.join('\n');
    // Se a leitura falhasse e devolvesse vazio, a conferência passaria à toa: o texto tem de ter o catálogo.
    expect(texto.length, path.basename(pdf)).toBeGreaterThan(500);
    expect(texto, path.basename(pdf)).not.toContain('R$');
    for (const proibido of [...SENTINELA, ...escritos]) expect(texto, `${path.basename(pdf)}: ${proibido}`).not.toContain(proibido);
  }
});

test('o site não serve o arquivo de preços', async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Basta uma vez.');
  for (const caminho of ['/precos.json', '/content/precos.json']) expect((await request.get(caminho)).status(), caminho).toBe(404);
});
