import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { caminhoPermitido, ehFoto, SHA_GIT } from './caminhos';

function arquivosDe(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivosDe(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

describe('caminhoPermitido', () => {
  it('aceita os 5 arquivos globais (os preços inclusive), um produto e uma foto', () => {
    for (const caminho of [
      'content/config.json',
      'content/linhas.json',
      'content/categorias.json',
      'content/cores.json',
      'content/precos.json',
      'content/produtos/coleira-dupla-de-polipropileno.json',
      'content/fotos/coleira-dupla-de-polipropileno-3f9a1c2e.jpg',
    ]) {
      expect(caminhoPermitido(caminho), caminho).toBe(true);
    }
  });

  it.each([
    ['fora de content/', 'src/app/page.tsx'],
    ['segredo na raiz', '.env'],
    ['subir pastas', 'content/../package.json'],
    ['subir pastas dentro de produtos', 'content/produtos/../../package.json'],
    ['barra no início', '/content/config.json'],
    ['barra dupla', 'content//config.json'],
    ['barra invertida', 'content\\config.json'],
    ['subpasta além do previsto', 'content/produtos/a/b.json'],
    ['JSON solto em content/', 'content/outro.json'],
    ['foto em PNG', 'content/fotos/foto.png'],
    ['foto com maiúscula', 'content/fotos/Foto.jpg'],
    ['foto fora de fotos/', 'content/foto.jpg'],
    ['produto que não é JSON', 'content/produtos/x.jpg'],
    ['id de produto com maiúscula', 'content/produtos/Coleira.json'],
    ['id de produto com espaço', 'content/produtos/coleira dupla.json'],
    ['id de produto vazio', 'content/produtos/.json'],
    ['extensão dupla', 'content/produtos/x.json.sh'],
    ['quebra de linha no fim', 'content/config.json\n'],
    ['vazio', ''],
  ])('recusa %s', (_motivo, caminho) => {
    expect(caminhoPermitido(caminho)).toBe(false);
  });

  it('aceita todos os arquivos do content/ real (o escopo cobre tudo o que o painel edita)', () => {
    const raiz = path.join(process.cwd(), 'content');
    const caminhos = arquivosDe(raiz).map((a) => `content/${path.relative(raiz, a).split(path.sep).join('/')}`);
    expect(caminhos.length).toBeGreaterThan(20);
    expect(caminhos.filter((c) => !caminhoPermitido(c))).toEqual([]);
  });

  it('ehFoto só vale para .jpg em content/fotos', () => {
    expect(ehFoto('content/fotos/x-1.jpg')).toBe(true);
    expect(ehFoto('content/produtos/x.json')).toBe(false);
  });
});

describe('SHA_GIT', () => {
  it('é um SHA-1 em minúsculas, com 40 caracteres', () => {
    expect(SHA_GIT.test('a'.repeat(40))).toBe(true);
    expect(SHA_GIT.test('A'.repeat(40))).toBe(false);
    expect(SHA_GIT.test('a'.repeat(39))).toBe(false);
    expect(SHA_GIT.test(`${'a'.repeat(40)}\n`)).toBe(false);
  });
});
