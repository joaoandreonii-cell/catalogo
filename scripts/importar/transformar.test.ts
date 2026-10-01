import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor } from '../../src/lib/conteudo/exemplo';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import type { Curadoria, DadosRaspados } from './tipos';
import { limparDescricao, planejarImportacao, refDoSku } from './transformar';

const dados = JSON.parse(
  fs.readFileSync(new URL('./__fixtures__/raspado-mini.json', import.meta.url), 'utf8'),
) as DadosRaspados;

function curadoriaMini(): Curadoria {
  const base = conteudoExemplo();
  return {
    config: {
      ...base.config,
      catalogo: { ...base.config.catalogo, destaqueInicio: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno' },
    },
    linhas: base.linhas,
    categorias: base.categorias,
    cores: base.cores,
    agrupamentos: [
      {
        id: 'coleira-dupla-de-polipropileno',
        prefixoSlug: 'coleira-dupla-de-polipropileno-no-',
        fotoDe: 'coleira-dupla-de-polipropileno-no-02',
      },
    ],
    produtos: {
      'cinto-para-carpinteiro-couro-cromo-e-polipropileno': {
        nome: 'Cinto Teste',
        categoria: 'cintos-carpinteiro',
        ordem: 10,
        resumo: 'Resumo.',
        ficha: [],
        revisar: [],
        pontos: [{ x: 72, y: 54, texto: 'Porta-pregos' }],
      },
      'coleira-de-couro-cromo-sem-destorcedor': {
        nome: 'Coleira Cromo',
        categoria: 'coleiras',
        ordem: 20,
        resumo: 'Resumo.',
        ficha: [],
        revisar: ['referencia'],
      },
      'coleira-dupla-de-polipropileno': {
        nome: 'Coleira PP',
        categoria: 'coleiras',
        ordem: 30,
        resumo: 'Resumo.',
        ficha: [],
        revisar: ['cores'],
        grade: gradeTamanhoCor(),
      },
    },
  };
}

const plano = () => planejarImportacao(dados, curadoriaMini(), () => 'abcd1234');

describe('refDoSku', () => {
  it('tira o sufixo PAI', () => {
    expect(refDoSku('1656PAI')).toBe('1656');
    expect(refDoSku('1727')).toBe('1727');
  });
});

describe('limparDescricao', () => {
  it('remove o guia de tamanhos e corrige "conforoto"', () => {
    const texto = limparDescricao(dados.produtos[1].descricao);
    expect(texto).toBe('Coleira resistente, oferecendo durabilidade e conforto para o seu cão.\nCaracterísticas:\n\nDesign clássico;');
  });

  it('quebra a linha quando ";" ou ":" está colado em letra maiúscula', () => {
    expect(limparDescricao('Cuidados:Limpe;Guarde')).toBe('Cuidados:\nLimpe;\nGuarde');
  });

  it('corta o guia que começa direto em "Tam."', () => {
    expect(limparDescricao('Texto.\n\nTam. 8: 51cm comprimento;')).toBe('Texto.');
  });
});

describe('planejarImportacao', () => {
  it('gera um produto por slug e agrupa as coleiras de polipropileno', () => {
    expect(plano().conteudo.produtos.map((p) => p.id)).toEqual([
      'cinto-para-carpinteiro-couro-cromo-e-polipropileno',
      'coleira-de-couro-cromo-sem-destorcedor',
      'coleira-dupla-de-polipropileno',
    ]);
  });

  it('usa a curadoria, a ref sem PAI e a categoria certa', () => {
    const coleira = plano().conteudo.produtos.find((p) => p.id === 'coleira-de-couro-cromo-sem-destorcedor')!;
    expect(coleira).toMatchObject({
      nome: 'Coleira Cromo',
      linha: 'pet',
      categoria: 'coleiras',
      ref: '1656',
      revisar: ['referencia'],
      ativo: true,
      pdfPaginaInteira: false,
    });
    expect(coleira.descricao).not.toMatch(/Tam\./);
  });

  it('o produto agrupado não tem ref geral e usa a foto do nº 02', () => {
    const p = plano();
    const pp = p.conteudo.produtos.find((x) => x.id === 'coleira-dupla-de-polipropileno')!;
    expect(pp.ref).toBeNull();
    expect(pp.descricao).toBe('Coleira Dupla de Polipropileno é a escolha ideal!');
    expect(p.fotos).toContainEqual({
      origem: '/produtos/coleira-dupla-de-polipropileno-no-02-1.png',
      destino: 'coleira-dupla-de-polipropileno-abcd1234.jpg',
    });
  });

  it('nomeia as fotos como <id>-<sufixo>.jpg, com alt = nome e pontos da curadoria', () => {
    const cinto = plano().conteudo.produtos.find((p) => p.id === 'cinto-para-carpinteiro-couro-cromo-e-polipropileno')!;
    expect(cinto.fotos).toEqual([
      {
        arquivo: 'cinto-para-carpinteiro-couro-cromo-e-polipropileno-abcd1234.jpg',
        alt: 'Cinto Teste',
        pontos: [{ x: 72, y: 54, texto: 'Porta-pregos' }],
      },
    ]);
  });

  it('gera conteúdo sem erros de validação', () => {
    const p = plano();
    const erros = validarConteudo(p.conteudo, new Set(p.fotos.map((f) => f.destino))).filter((x) => x.nivel === 'erro');
    expect(erros).toEqual([]);
  });

  it('falha com mensagem clara quando falta curadoria', () => {
    const curadoria = curadoriaMini();
    delete curadoria.produtos['coleira-de-couro-cromo-sem-destorcedor'];
    expect(() => planejarImportacao(dados, curadoria, () => 'abcd1234')).toThrow(
      'Produto sem curadoria: coleira-de-couro-cromo-sem-destorcedor',
    );
  });
});
