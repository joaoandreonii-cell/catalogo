import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Tira os comentários, para não confundir a conferência com texto de explicação. */
const semComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

/** Os `import`/`export … from` que valem em tempo de execução (os `import type` somem na compilação). */
function importacoes(codigo: string): string[] {
  const achados: string[] = [];
  for (const m of semComentarios(codigo).matchAll(/(?:^|\n)\s*(import|export)\s+(type\s+)?[^;'"]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g)) {
    if (m[2]) continue;
    achados.push(m[3] ?? m[4]);
  }
  return achados;
}

/** Todos os arquivos que uma Pages Function carrega, seguindo os imports relativos. */
function grafoDe(entrada: string, visitados = new Set<string>()): Set<string> {
  if (visitados.has(entrada)) return visitados;
  visitados.add(entrada);
  for (const alvo of importacoes(fs.readFileSync(entrada, 'utf8'))) {
    if (!alvo.startsWith('.')) continue;
    const base = path.resolve(path.dirname(entrada), alvo);
    const arquivo = [`${base}.ts`, path.join(base, 'index.ts')].find((candidato) => fs.existsSync(candidato));
    if (arquivo) grafoDe(arquivo, visitados);
  }
  return visitados;
}

const raiz = process.cwd();
const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive: true }) as string[])
  .filter((f) => f.endsWith('.ts'))
  .map((f) => path.join(raiz, 'functions', 'api', f));

describe('a API roda nos Workers, sem Node', () => {
  it('há 24 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 11 do cliente no site)', () => {
    expect(funcoes).toHaveLength(24);
  });

  it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
    const arquivos = [...grafoDe(entrada)];
    expect(arquivos.length).toBeGreaterThan(5);
    const problemas: string[] = [];
    for (const arquivo of arquivos) {
      const codigo = semComentarios(fs.readFileSync(arquivo, 'utf8'));
      const relativo = path.relative(raiz, arquivo).split(path.sep).join('/');
      for (const alvo of importacoes(codigo)) if (!alvo.startsWith('.')) problemas.push(`${relativo} importa ${alvo}`);
      if (/\brequire\(/.test(codigo)) problemas.push(`${relativo} usa require`);
      if (/\bprocess\./.test(codigo)) problemas.push(`${relativo} usa process`);
      if (/\bBuffer\b/.test(codigo)) problemas.push(`${relativo} usa Buffer`);
      if (/\.test\.ts$|\/teste-/.test(relativo)) problemas.push(`${relativo} é de teste e foi carregado pela função`);
    }
    expect(problemas).toEqual([]);
  });

  it('a conferência enxerga um import de Node de verdade (o teste não é cego)', () => {
    expect(importacoes("import fs from 'node:fs';\nimport type { A } from 'zod';\nexport { b } from './b';")).toEqual(['node:fs', './b']);
  });
});
