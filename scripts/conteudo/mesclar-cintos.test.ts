import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { lerConteudo } from '../../src/lib/conteudo/carregar';
import type { Conteudo } from '../../src/lib/conteudo/esquemas';
import { PASTA_DA_COPIA_FIXA } from '../teste/build-de-teste';
import { conteudoExemplo, FOTOS_EXEMPLO, produtoExemplo } from '../../src/lib/conteudo/exemplo';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import { converterDescricao, converterDescricoes, ErroDaMescla, MESCLAS_DOS_CINTOS, mesclarProdutos, textoDosRedirecionamentos, type Mescla } from './mesclar-cintos';

/** Dois cintos de carpinteiro (sem grade, cada um com a sua REF e a sua foto) para juntar num produto com a cinta como variante. */
function comDoisCintos(): Conteudo {
  const c = conteudoExemplo();
  c.produtos = c.produtos.filter((p) => p.id !== 'cinto-teste');
  c.produtos.push(
    produtoExemplo({
      id: 'cinto-pp',
      nome: 'Cinto com Cinta de Polipropileno',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 30,
      ref: '1727',
      resumo: 'Cinto com cinta de polipropileno.',
      descricao: 'Cinto profissional.\n\nCuidados:\nLimpe com pano úmido;\nGuarde seco.',
      ficha: [
        { rotulo: 'Couro', valor: 'Cromo' },
        { rotulo: 'Cinta', valor: 'Polipropileno' },
      ],
      fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de polipropileno', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }] }],
      revisar: ['referencia'],
    }),
    produtoExemplo({
      id: 'cinto-couro',
      nome: 'Cinto com Cinta de Couro',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      ref: '1690',
      fotos: [{ arquivo: 'bainha-teste-22222222.jpg', alt: 'Cinto de couro', pontos: [] }],
    }),
  );
  c.config.catalogo.destaqueInicio = 'cinto-pp';
  return c;
}

const MESCLA: Mescla = {
  id: 'cinto-carpinteiro-cromo',
  nome: 'Cinto para Carpinteiro em Couro Cromo',
  eixo: 'Cinta',
  variantes: [
    { produto: 'cinto-pp', ref: '1727', valor: { id: 'polipropileno', rotulo: 'Polipropileno' } },
    { produto: 'cinto-couro', ref: '1690', valor: { id: 'couro', rotulo: 'Couro' } },
  ],
};

describe('mesclarProdutos', () => {
  it('junta os produtos num só, com a cinta como eixo principal e cada variante com a sua REF', () => {
    const { conteudo, apagados } = mesclarProdutos(comDoisCintos(), [MESCLA]);
    expect(apagados).toEqual(['cinto-pp', 'cinto-couro']);
    expect(conteudo.produtos.map((p) => p.id)).toEqual(['bainha-teste', 'coleira-teste', 'cinto-carpinteiro-cromo']);
    const mesclado = conteudo.produtos.at(-1)!;
    expect(mesclado).toMatchObject({
      id: 'cinto-carpinteiro-cromo',
      nome: 'Cinto para Carpinteiro em Couro Cromo',
      linha: 'profissional',
      categoria: 'cintos-carpinteiro',
      ordem: 10,
      ativo: true,
      ref: null,
      resumo: 'Cinto com cinta de polipropileno.',
      descricao: 'Cinto profissional.\n\nCuidados:\nLimpe com pano úmido;\nGuarde seco.',
      pdfPaginaInteira: false,
    });
    expect(mesclado.grade).toEqual({
      principal: {
        nome: 'Cinta',
        tipo: 'texto',
        valores: [
          { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
          { id: 'couro', rotulo: 'Couro', ref: '1690' },
        ],
      },
      secundario: null,
      indisponiveis: [],
    });
    // A ficha é a da primeira variante, sem o item da cinta (agora a cinta é a variante).
    expect(mesclado.ficha).toEqual([{ rotulo: 'Couro', valor: 'Cromo' }]);
    // As fotos, na ordem das variantes, com os pontos e a ligação com a variante.
    expect(mesclado.fotos).toEqual([
      { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de polipropileno', pontos: [{ x: 50, y: 50, texto: 'Porta-pregos' }], variante: 'polipropileno' },
      { arquivo: 'bainha-teste-22222222.jpg', alt: 'Cinto de couro', pontos: [], variante: 'couro' },
    ]);
    // O que estava marcado para revisar continua, e a ficha entra: o João confere os textos no painel.
    expect(mesclado.revisar).toEqual(['referencia', 'ficha']);
    expect(conteudo.config.catalogo.destaqueInicio).toBe('cinto-carpinteiro-cromo');
    expect(validarConteudo(conteudo, FOTOS_EXEMPLO).filter((p) => p.nivel === 'erro')).toEqual([]);
  });

  it('não mexe no conteúdo recebido', () => {
    const original = comDoisCintos();
    const copia = structuredClone(original);
    mesclarProdutos(original, [MESCLA]);
    expect(original).toEqual(copia);
  });

  it('para com uma mensagem clara quando o conteúdo não é o esperado (e não devolve nada pela metade)', () => {
    const semUm = comDoisCintos();
    semUm.produtos = semUm.produtos.filter((p) => p.id !== 'cinto-couro');
    expect(() => mesclarProdutos(semUm, [MESCLA])).toThrow(new ErroDaMescla('Produto não encontrado: cinto-couro (REF 1690). Os cintos já foram mesclados?'));

    const outraRef = comDoisCintos();
    outraRef.produtos.find((p) => p.id === 'cinto-couro')!.ref = '1691';
    expect(() => mesclarProdutos(outraRef, [MESCLA])).toThrow('cinto-couro tem a REF 1691, e a mescla espera 1690');

    const comGrade = comDoisCintos();
    comGrade.produtos.find((p) => p.id === 'cinto-pp')!.grade = conteudoExemplo().produtos[2].grade;
    expect(() => mesclarProdutos(comGrade, [MESCLA])).toThrow('cinto-pp já tem grade; a mescla só junta produtos sem grade');

    const idOcupado = comDoisCintos();
    idOcupado.produtos.push(produtoExemplo({ id: 'cinto-carpinteiro-cromo' }));
    expect(() => mesclarProdutos(idOcupado, [MESCLA])).toThrow('O id cinto-carpinteiro-cromo já existe');
  });

  it('as mesclas dos cintos: 8 produtos viram 3 novos (o 1691 fica como está) e 7 endereços antigos', () => {
    expect(MESCLAS_DOS_CINTOS.map((m) => [m.id, m.variantes.map((v) => v.ref)])).toEqual([
      ['cinto-para-carpinteiro-couro-cromo', ['1727', '1690']],
      ['cinto-para-carpinteiro-couro-atanado', ['105', '1547']],
      ['cinto-para-eletricista-couro-atanado', ['894', '1548', '1549']],
    ]);
    expect(textoDosRedirecionamentos(MESCLAS_DOS_CINTOS).split('\n').filter((l) => l.startsWith('/p/'))).toEqual([
      '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-cromo 301',
      '/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro /p/cinto-para-carpinteiro-couro-cromo 301',
      '/p/cinto-para-carpinteiro-couro-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301',
      '/p/cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno /p/cinto-para-carpinteiro-couro-atanado 301',
      '/p/cinto-para-eletricista-rebitado /p/cinto-para-eletricista-couro-atanado 301',
      '/p/cinto-para-eletricista-rebitado-couro-natural /p/cinto-para-eletricista-couro-atanado 301',
      '/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno /p/cinto-para-eletricista-couro-atanado 301',
    ]);
  });
});

describe('a mescla feita', () => {
  it('o public/_redirects leva os 7 endereços antigos aos produtos novos', () => {
    expect(fs.readFileSync(path.resolve('public/_redirects'), 'utf8')).toBe(textoDosRedirecionamentos(MESCLAS_DOS_CINTOS));
  });

  it('a cópia fixa do conteúdo inicial (o gabarito dos testes ponta a ponta) já passou pela mescla', () => {
    const { conteudo } = lerConteudo(path.resolve(PASTA_DA_COPIA_FIXA));
    const ids = conteudo!.produtos.map((p) => p.id);
    expect(ids).toHaveLength(12);
    for (const mescla of MESCLAS_DOS_CINTOS) {
      expect(ids).toContain(mescla.id);
      for (const v of mescla.variantes) expect(ids).not.toContain(v.produto);
    }
    expect(conteudo!.config.catalogo.destaqueInicio).toBe('cinto-para-carpinteiro-couro-cromo');
  });
});

describe('converterDescricao', () => {
  it('linha curta terminada em ":" vira subtítulo, e as linhas logo abaixo viram lista (sem o ";" do fim)', () => {
    expect(converterDescricao('Bainha de couro.\nCaracterísticas:\n\nCouro de ótima qualidade;\nCostura dupla;\nAnatômica.\n\nCuidados:\nLimpe;\nGuarde.')).toBe(
      'Bainha de couro.\n\n## Características\n\n- Couro de ótima qualidade\n- Costura dupla\n- Anatômica.\n\n## Cuidados\n\n- Limpe\n- Guarde.',
    );
  });

  it('uma linha só abaixo do subtítulo continua parágrafo', () => {
    expect(converterDescricao('Acompanha cinta em couro.\nCuidados com o produto:\n\nA limpeza deve ser feita com pano úmido.')).toBe(
      'Acompanha cinta em couro.\n\n## Cuidados com o produto\n\nA limpeza deve ser feita com pano úmido.',
    );
  });

  it('linha longa terminada em ":" fica no parágrafo (é a frase que apresenta a lista), e a lista vem abaixo', () => {
    expect(converterDescricao('Coleira ideal!\nFeita com material de alta qualidade, esta coleira:\n\nÉ resistente;\nÉ leve;\n\nAdquira já.')).toBe(
      'Coleira ideal!\nFeita com material de alta qualidade, esta coleira:\n\n- É resistente\n- É leve\n\nAdquira já.',
    );
  });

  it('dentro da lista, um item longo terminado em ":" continua item; o próximo subtítulo curto fecha a lista', () => {
    expect(converterDescricao('Benefícios:\nProtege;\nFacilidade e segurança no transporte e no armazenamento:\nDura mais.\nCuidados:\nLimpe;\nGuarde.')).toBe(
      '## Benefícios\n\n- Protege\n- Facilidade e segurança no transporte e no armazenamento:\n- Dura mais.\n\n## Cuidados\n\n- Limpe\n- Guarde.',
    );
  });

  it('texto sem ":" fica como está; texto já convertido também', () => {
    const simples = 'Cinto em couro cromo.\n\nAcompanha cinta em polipropileno.';
    expect(converterDescricao(simples)).toBe(simples);
    const convertido = 'Cinto.\n\n## Cuidados\n\n- Limpe\n- Guarde.';
    expect(converterDescricao(convertido)).toBe(convertido);
  });

  it('converterDescricoes passa por todos os produtos', () => {
    const c = conteudoExemplo();
    c.produtos[0].descricao = 'Cuidados:\nLimpe;\nGuarde.';
    expect(converterDescricoes(c).produtos[0].descricao).toBe('## Cuidados\n\n- Limpe\n- Guarde.');
    expect(c.produtos[0].descricao).toBe('Cuidados:\nLimpe;\nGuarde.');
  });
});
