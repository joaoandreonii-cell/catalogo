import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * A cópia fixa do conteúdo (`scripts/fixtures/conteudo-inicial/precos.json`) tem um preço-sentinela de R$ 98.765,43
 * na Coleira de Couro Natural sem Destorcedor, Nº 13. Nenhum arquivo do site público pode trazer esse valor, em nenhuma
 * forma: o build do site nunca lê os preços (spec da fase 8, §6.6).
 */
const SENTINELA = ['9876543', '98.765,43', '98765,43', '98765.43'];

function arquivos(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[]).map((a) => path.join(pasta, a)).filter((a) => fs.statSync(a).isFile());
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

test('o site não serve o arquivo de preços', async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Basta uma vez.');
  for (const caminho of ['/precos.json', '/content/precos.json']) expect((await request.get(caminho)).status(), caminho).toBe(404);
});
