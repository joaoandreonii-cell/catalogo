import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A garantia de que o preço não vaza (spec da fase 8, §6.6): só o painel, a API e a validação do build leem os preços.
 * Página, índice, PDF ou imagem que importasse `lib/precos` (ou abrisse `precos.json`) poderia levar preço para o `out/`.
 */
const PODEM_LER = [
  'src/lib/precos/',
  'src/lib/painel/',
  'src/componentes/painel/',
  'src/app/admin/',
  'src/lib/api/',
  'scripts/validar-conteudo.ts',
  // Cita o arquivo só para conferir, de fora, que o site publicado NÃO o serve.
  'scripts/conferir/conferir.ts',
  // Monta uma planilha de exemplo para a captura do guia do painel (fora do build do site).
  'scripts/guia/capturar.ts',
  // O servidor local dos testes ponta a ponta faz o papel das Functions: entrega a elas os preços do `content/precos.json`.
  'scripts/painel/servidor.ts',
];

function codigo(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[])
    .map((arquivo) => path.join(pasta, arquivo).replaceAll('\\', '/'))
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo));
}

const LE_PRECOS = /(?:from\s+|import\(\s*)['"][^'"]*\/precos(?:\/[^'"]*)?['"]|precos\.json/;

describe('isolamento dos preços', () => {
  it('nenhum código fora do painel, da API e da validação importa lib/precos ou abre precos.json', () => {
    const fora = [...codigo('src'), ...codigo('scripts')].filter((arquivo) => !PODEM_LER.some((p) => arquivo.startsWith(p)));
    expect(fora.length).toBeGreaterThan(50);
    expect(fora.filter((arquivo) => LE_PRECOS.test(fs.readFileSync(arquivo, 'utf8')))).toEqual([]);
  });

  it('a regra pega as formas de importar que o projeto usa', () => {
    expect(LE_PRECOS.test("import { reajustar } from '@/lib/precos/reajuste';")).toBe(true);
    expect(LE_PRECOS.test("import { lerPrecosDaPasta } from '../src/lib/precos/disco';")).toBe(true);
    expect(LE_PRECOS.test("const caminho = path.join(dir, 'precos.json');")).toBe(true);
    expect(LE_PRECOS.test("import { lerConteudo } from '../src/lib/conteudo/carregar';")).toBe(false);
  });
});
