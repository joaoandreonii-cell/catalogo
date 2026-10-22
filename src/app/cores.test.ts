import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ESTE_TESTE = path.join('src', 'app', 'cores.test.ts');

/** Os arquivos de código do site, do painel, dos scripts e dos testes de ponta a ponta (menos este, que cita o nome antigo). */
function arquivosDeCodigo(): string[] {
  return ['src', 'scripts', 'e2e']
    .flatMap((pasta) => fs.readdirSync(pasta, { recursive: true, encoding: 'utf8' }).map((arquivo) => path.join(pasta, arquivo)))
    .filter((arquivo) => /\.(ts|tsx|css|mjs)$/.test(arquivo) && arquivo !== ESTE_TESTE);
}

const queCitam = (nome: string) => arquivosDeCodigo().filter((arquivo) => fs.readFileSync(arquivo, 'utf8').includes(nome));

/** Os nomes das cores do tema, na ordem de `globals.css` (`--color-<nome>: ...`). */
function coresDoTema(): string[] {
  const css = fs.readFileSync(path.join('src', 'app', 'globals.css'), 'utf8');
  return [...css.matchAll(/--color-([a-z-]+):/g)].map((achado) => achado[1]);
}

describe('cores do tema (spec §4.1)', () => {
  it('são o azul-marinho de sempre, o amarelo e o amarelo-claro do logo, o vermelho de erro e os neutros de antes', () => {
    expect(coresDoTema()).toEqual(['marinho', 'amarelo', 'amarelo-claro', 'erro', 'concreto', 'tinta', 'cinza', 'borda', 'fundo-foto', 'cartao', 'papel']);
  });

  // Uma classe com uma cor que não existe no tema não dá erro no Tailwind: a cor só some da tela.
  it('nenhum arquivo usa mais o caramelo, que saiu do tema', () => {
    expect(queCitam('caramelo')).toEqual([]);
  });
});
