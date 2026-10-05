import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { diretorioConteudo, ErroConteudo, lerConteudo, obterConteudo } from './carregar';
import { serializarJson } from './escrever';
import { conteudoExemplo, produtoExemplo } from './exemplo';
import { criarDiretorioTemporario, escreverConteudoComFotos } from './teste-disco';

function diretorioValido(): string {
  const dir = criarDiretorioTemporario();
  escreverConteudoComFotos(dir, conteudoExemplo());
  return dir;
}

describe('lerConteudo', () => {
  it('lê de volta exatamente o que foi gravado, sem erros', () => {
    const dir = diretorioValido();
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toEqual([]);
    const esperado = conteudoExemplo();
    expect(conteudo?.config).toEqual(esperado.config);
    expect(conteudo?.produtos).toEqual([...esperado.produtos].sort((a, b) => a.id.localeCompare(b.id)));
  });

  it('aponta JSON malformado sem derrubar os outros produtos', () => {
    const dir = diretorioValido();
    fs.writeFileSync(path.join(dir, 'produtos', 'quebrado.json'), '{ "id": ');
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual(expect.objectContaining({ nivel: 'erro', caminho: 'produtos/quebrado.json' }));
    expect(conteudo?.produtos).toHaveLength(3);
  });

  it('exige que o id do produto seja igual ao nome do arquivo', () => {
    const dir = diretorioValido();
    fs.renameSync(path.join(dir, 'produtos', 'bainha-teste.json'), path.join(dir, 'produtos', 'outro-nome.json'));
    const { conteudo, problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual({
      nivel: 'erro',
      caminho: 'produtos/outro-nome.json',
      mensagem: 'O id do produto (bainha-teste) deve ser igual ao nome do arquivo',
    });
    expect(conteudo?.produtos.map((p) => p.id)).not.toContain('bainha-teste');
  });

  it('traduz erros de esquema com o caminho do campo', () => {
    const dir = diretorioValido();
    const invalido = produtoExemplo({ id: 'bainha-teste', resumo: 'x'.repeat(200) });
    fs.writeFileSync(path.join(dir, 'produtos', 'bainha-teste.json'), serializarJson(invalido));
    const { problemas } = lerConteudo(dir);
    expect(problemas).toContainEqual({
      nivel: 'erro',
      caminho: 'produtos/bainha-teste.json → resumo',
      mensagem: 'O resumo pode ter no máximo 180 caracteres',
    });
  });

  it('devolve conteúdo nulo quando falta um arquivo global', () => {
    const dir = diretorioValido();
    fs.rmSync(path.join(dir, 'config.json'));
    const { conteudo, problemas } = lerConteudo(dir);
    expect(conteudo).toBeNull();
    expect(problemas).toContainEqual({ nivel: 'erro', caminho: 'config.json', mensagem: 'Arquivo não encontrado' });
  });
});

describe('obterConteudo', () => {
  it('devolve o conteúdo quando não há erros', () => {
    expect(obterConteudo(diretorioValido()).produtos).toHaveLength(3);
  });

  it('lança ErroConteudo listando os erros', () => {
    const dir = diretorioValido();
    fs.rmSync(path.join(dir, 'fotos', 'cinto-teste-11111111.jpg'));
    expect(() => obterConteudo(dir)).toThrow(ErroConteudo);
    expect(() => obterConteudo(dir)).toThrow(/Foto não encontrada: cinto-teste-11111111\.jpg/);
  });
});

describe('diretorioConteudo', () => {
  it('é o content/ da pasta do projeto quando PASTA_DO_CONTEUDO não está definida', () => {
    expect(diretorioConteudo({})).toBe(path.resolve('content'));
    expect(diretorioConteudo({ PASTA_DO_CONTEUDO: '  ' })).toBe(path.resolve('content'));
  });

  it('PASTA_DO_CONTEUDO troca a pasta (o build de teste usa a cópia fixa do conteúdo inicial)', () => {
    expect(diretorioConteudo({ PASTA_DO_CONTEUDO: 'scripts/fixtures/conteudo-inicial' })).toBe(path.resolve('scripts/fixtures/conteudo-inicial'));
  });

  it('no build da Cloudflare, PASTA_DO_CONTEUDO é recusada: o site publicado sai sempre de content/', () => {
    expect(() => diretorioConteudo({ CF_PAGES: '1', PASTA_DO_CONTEUDO: 'scripts/fixtures/conteudo-inicial' })).toThrow(
      'PASTA_DO_CONTEUDO não vale no build da Cloudflare',
    );
    expect(diretorioConteudo({ CF_PAGES: '1' })).toBe(path.resolve('content'));
  });
});

describe('serializarJson', () => {
  it('usa 2 espaços de indentação e termina com quebra de linha', () => {
    expect(serializarJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });
});
