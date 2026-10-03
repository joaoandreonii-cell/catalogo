import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { EstadoApi } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { lerBase } from './base';
import { estadoDeConteudo } from './teste-painel';

const SHA = 'a'.repeat(40);

/** Uma cópia do estado que o teste pode estragar à vontade. */
function estadoExemplo(): EstadoApi {
  return JSON.parse(JSON.stringify(estadoDeConteudo(conteudoExemplo(), SHA)));
}

const erros = <T extends { nivel: string }>(problemas: T[]) => problemas.filter((p) => p.nivel === 'erro');

describe('lerBase', () => {
  it('um catálogo válido vira a Base: commit, SHA dos arquivos e conteúdo', () => {
    const { base, problemas } = lerBase(estadoExemplo());
    expect(problemas).toEqual([]);
    expect(base?.sha).toBe(SHA);
    expect(base?.conteudo.produtos.map((p) => p.id).sort()).toEqual(['bainha-teste', 'cinto-teste', 'coleira-teste']);
    expect(base?.arquivos['content/config.json']).toMatch(/^[0-9a-f]{40}$/);
  });

  it('o conteúdo real do projeto passa, só com avisos ("a revisar", referências repetidas)', () => {
    const dir = path.join(process.cwd(), 'content');
    const json = (...partes: string[]) => JSON.parse(fs.readFileSync(path.join(dir, ...partes), 'utf8'));
    const nomes = fs.readdirSync(path.join(dir, 'produtos')).filter((f) => f.endsWith('.json')).sort();
    const arquivos: Record<string, string> = {};
    for (const n of ['config', 'linhas', 'categorias', 'cores']) arquivos[`content/${n}.json`] = 'b'.repeat(40);
    for (const n of nomes) arquivos[`content/produtos/${n}`] = 'c'.repeat(40);
    for (const f of fs.readdirSync(path.join(dir, 'fotos'))) arquivos[`content/fotos/${f}`] = 'd'.repeat(40);
    const estado: EstadoApi = {
      sha: SHA,
      arquivos,
      conteudo: {
        config: json('config.json'),
        linhas: json('linhas.json'),
        categorias: json('categorias.json'),
        cores: json('cores.json'),
        produtos: nomes.map((n) => json('produtos', n)),
      },
    };
    const { base, problemas } = lerBase(estado);
    expect(base?.conteudo.produtos).toHaveLength(nomes.length);
    expect(erros(problemas)).toEqual([]);
    expect(problemas.length).toBeGreaterThan(0);
  });

  it('um produto que não passa nos esquemas derruba a base, com o arquivo e o campo', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { nome: string }).nome = '';
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/bainha-teste.json → nome', mensagem: 'Campo obrigatório' });
  });

  it('um arquivo global com a forma errada derruba a base', () => {
    const estado = estadoExemplo();
    estado.conteudo.linhas = { nao: 'é uma lista' };
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(erros(problemas).map((p) => p.caminho)).toEqual(['linhas.json']);
  });

  it('a mesma regra do build: foto citada que não existe, categoria de outra linha e destaque inativo', () => {
    const semFoto = estadoExemplo();
    delete semFoto.arquivos['content/fotos/cinto-teste-11111111.jpg'];
    expect(lerBase(semFoto).problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/cinto-teste.json', mensagem: 'Foto não encontrada: cinto-teste-11111111.jpg' });

    const categoriaErrada = estadoExemplo();
    (categoriaErrada.conteudo.produtos[2] as { linha: string }).linha = 'profissional';
    expect(erros(lerBase(categoriaErrada).problemas).map((p) => p.mensagem)).toContain('A categoria Coleiras não pertence à linha profissional');

    const destaqueInativo = estadoExemplo();
    (destaqueInativo.conteudo.produtos[1] as { ativo: boolean }).ativo = false;
    expect(lerBase(destaqueInativo).base).toBeNull();
  });

  it('o id do produto tem de ser o nome do arquivo', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { id: string }).id = 'outro-id';
    const { base, problemas } = lerBase(estado);
    expect(base).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'produtos/bainha-teste.json', mensagem: 'O id do produto (outro-id) deve ser igual ao nome do arquivo' });
  });

  it('um produto que sobra no conteúdo, sem arquivo no mapa de SHAs, também é recusado', () => {
    const estado = estadoExemplo();
    delete estado.arquivos['content/produtos/coleira-teste.json'];
    expect(lerBase(estado).base).toBeNull();
  });

  it('os avisos (a revisar) não derrubam a base', () => {
    const estado = estadoExemplo();
    (estado.conteudo.produtos[0] as { revisar: string[] }).revisar = ['cores'];
    const { base, problemas } = lerBase(estado);
    expect(base).not.toBeNull();
    expect(problemas).toEqual([{ nivel: 'aviso', caminho: 'produtos/bainha-teste.json', mensagem: 'A revisar: cores' }]);
  });
});
