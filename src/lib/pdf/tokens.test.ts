import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CORES_PDF, GRADE_TECNICA } from './tokens';

const css = fs.readFileSync(path.resolve('src/app/globals.css'), 'utf8');

/** "rgb(19 49 99 / 0.2)", "rgba(19, 49, 99, 0.2)" ou "#bf6429" → números comparáveis. */
function normalizar(cor: string): number[] {
  const hex = /^#([0-9a-f]{6})$/i.exec(cor.trim());
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const numeros = cor.match(/[\d.]+/g)?.map(Number) ?? [];
  return numeros.length === 3 ? [...numeros, 1] : numeros;
}

function tokenCss(nome: string): string {
  const achado = new RegExp(`--color-${nome}:\\s*([^;]+);`).exec(css);
  if (!achado) throw new Error(`Token --color-${nome} não encontrado em globals.css`);
  return achado[1];
}

describe('CORES_PDF', () => {
  it('são as mesmas cores dos tokens do site', () => {
    const pares: [keyof typeof CORES_PDF, string][] = [
      ['marinho', 'marinho'],
      ['caramelo', 'caramelo'],
      ['carameloAcao', 'caramelo-acao'],
      ['carameloClaro', 'caramelo-claro'],
      ['carameloLuz', 'caramelo-luz'],
      ['concreto', 'concreto'],
      ['tinta', 'tinta'],
      ['cinza', 'cinza'],
      ['borda', 'borda'],
      ['fundoFoto', 'fundo-foto'],
      ['papel', 'papel'],
    ];
    for (const [pdf, site] of pares) expect(normalizar(CORES_PDF[pdf]), pdf).toEqual(normalizar(tokenCss(site)));
  });

  it('a grade técnica é a mesma das utilidades fundo-tecnico e fundo-tecnico-escuro', () => {
    const { clara, escura } = GRADE_TECNICA;
    expect(css).toContain(`rgb(${normalizar(clara.cor).slice(0, 3).join(' ')} / ${clara.opacidade})`);
    expect(css).toContain(`rgb(${normalizar(escura.cor).slice(0, 3).join(' ')} / ${escura.opacidade})`);
  });
});
