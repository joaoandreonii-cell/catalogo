import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Os preços e os dados da conta ficam só na memória da página (spec da fase 8, §7.7): nada de localStorage, sessionStorage,
 * IndexedDB, Cache API ou cookie escrito pelo site para eles, para não ficarem num computador compartilhado depois de "Sair".
 * Só três arquivos do site guardam algo no navegador: o pedido em montagem (sem preço nem dado da conta), o sinal de quem entrou
 * (só o nome) e os envios para o histórico (produtos e quantidades, sem preço; `envios.test.ts` confere). O painel tem as suas
 * próprias guardas (rascunho no IndexedDB).
 */
const PODEM_GUARDAR = ['src/lib/pedido/armazem.ts', 'src/lib/pedido/envios.ts', 'src/lib/clientes/sinal.ts', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/'];

const semComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const GUARDA_NO_NAVEGADOR = /\b(?:localStorage|sessionStorage|indexedDB|caches)\b|document\.cookie/;

function codigo(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[])
    .map((arquivo) => path.join(pasta, arquivo).replaceAll('\\', '/'))
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo) && !/\/teste-[^/]*$/.test(arquivo));
}

describe('o site não guarda preço nem conta no navegador', () => {
  it('só o pedido em montagem, o sinal de quem entrou e os envios para o histórico usam o armazenamento do navegador', () => {
    const arquivos = codigo('src').filter((arquivo) => !PODEM_GUARDAR.some((p) => arquivo.startsWith(p)));
    expect(arquivos.length).toBeGreaterThan(100);
    expect(arquivos.filter((arquivo) => GUARDA_NO_NAVEGADOR.test(semComentarios(fs.readFileSync(arquivo, 'utf8'))))).toEqual([]);
  });

  it('a regra pega as formas de guardar que o navegador oferece', () => {
    for (const trecho of ["localStorage.setItem('a', b)", 'window.sessionStorage', 'indexedDB.open("x")', 'await caches.open("x")', "document.cookie = 'a=b'"]) {
      expect(GUARDA_NO_NAVEGADOR.test(trecho), trecho).toBe(true);
    }
    expect(GUARDA_NO_NAVEGADOR.test('const precos = armazemDaArea.obter();')).toBe(false);
  });
});
