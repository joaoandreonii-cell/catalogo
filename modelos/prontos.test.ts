import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import prontos from '../src/lib/modelos/prontos.json';
import { FONTES, impressaoDasFontes, nomeComHash, PASTA_DOS_PRONTOS } from './fontes';

const doModelo = (m: (typeof prontos.modelos)[number]) => [m.glb, m.luz, m.miniatura];
const ler = (url: string) => fs.readFileSync(path.join('public', url));

describe('arquivos prontos (npm run modelos)', () => {
  it('são os do código de hoje: quem muda uma fonte tem de rodar `npm run modelos` de novo', () => {
    expect(prontos.fonte).toBe(impressaoDasFontes());
  });

  it('a ficha pronta diz o mesmo que a fonte (textos, posições e câmeras): ninguém a edita à mão', () => {
    const daPagina = prontos.modelos.map(({ glb: _glb, luz: _luz, miniatura: _miniatura, ...ficha }) => ficha);
    const daFonte = FONTES.map(({ nome: _nome, gerar: _gerar, ...ficha }) => ficha);
    expect(daPagina).toEqual(JSON.parse(JSON.stringify(daFonte)));
  });

  it('cada arquivo citado existe com o hash do próprio conteúdo no nome, e nada sobra na pasta', () => {
    const citados = [...new Set(prontos.modelos.flatMap(doModelo))];
    for (const url of citados) {
      const [, nome, extensao] = /^\/modelos\/(.+)-[0-9a-f]{8}\.(\w+)$/.exec(url)!;
      expect(`/modelos/${nomeComHash(nome, ler(url), extensao)}`).toBe(url);
    }
    expect(fs.readdirSync(PASTA_DOS_PRONTOS).map((a) => `/modelos/${a}`).sort()).toEqual(citados.sort());
  });

  it.each(prontos.modelos)('$glb tem até 2 MB e só usa extensões que o visualizador lê sem buscar nada em outro site', ({ glb }) => {
    const arquivo = ler(glb);
    expect(arquivo.length).toBeLessThanOrEqual(2 * 1024 * 1024);
    const json = JSON.parse(arquivo.toString('utf8', 20, 20 + arquivo.readUInt32LE(12)));
    expect(json.extensionsUsed).toEqual(['KHR_mesh_quantization', 'KHR_texture_transform', 'EXT_texture_webp']);
    expect([...json.images, ...json.buffers].filter((x: { uri?: string }) => x.uri)).toEqual([]);
  });
});
