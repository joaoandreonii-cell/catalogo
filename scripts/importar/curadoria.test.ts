import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { lerConteudo } from '../../src/lib/conteudo/carregar';
import { esquemaProduto, type Conteudo, type Produto } from '../../src/lib/conteudo/esquemas';
import { validarConteudo } from '../../src/lib/conteudo/validar';
import { MESCLAS_DOS_CINTOS } from '../conteudo/mesclar-cintos';
import { curadoria, IDS_ESPERADOS } from './curadoria';

function produtosDaCuradoria(): Produto[] {
  return Object.entries(curadoria.produtos).map(([id, c]) => ({
    id,
    nome: c.nome,
    linha: curadoria.categorias.find((cat) => cat.id === c.categoria)?.linha ?? 'inexistente',
    categoria: c.categoria,
    ordem: c.ordem,
    ativo: true,
    ref: null,
    resumo: c.resumo,
    descricao: 'Descrição.',
    ficha: c.ficha,
    fotos: [{ arquivo: `${id}-00000000.jpg`, alt: c.nome, pontos: c.pontos ?? [] }],
    grade: c.grade ?? { principal: null, secundario: null, indisponiveis: [] },
    pdfPaginaInteira: false,
    revisar: c.revisar,
  }));
}

describe('curadoria', () => {
  it('cobre exatamente os 16 produtos do protótipo', () => {
    expect(Object.keys(curadoria.produtos).sort()).toEqual([...IDS_ESPERADOS].sort());
  });

  it('gera produtos válidos e conteúdo sem erros', () => {
    const produtos = produtosDaCuradoria();
    for (const p of produtos) expect(esquemaProduto.safeParse(p).success, p.id).toBe(true);
    const conteudo: Conteudo = {
      config: curadoria.config,
      linhas: curadoria.linhas,
      categorias: curadoria.categorias,
      cores: curadoria.cores,
      produtos,
    };
    const fotos = new Set(produtos.map((p) => p.fotos[0].arquivo));
    expect(validarConteudo(conteudo, fotos).filter((p) => p.nivel === 'erro')).toEqual([]);
  });

  it('usa as medidas do guia de cada coleira de polipropileno', () => {
    const grade = curadoria.produtos['coleira-dupla-de-polipropileno'].grade!;
    expect(grade.principal!.valores).toHaveLength(13);
    expect(grade.principal!.valores[0]).toEqual({ id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593' });
    expect(grade.principal!.valores[12]).toEqual({ id: 'n-14', rotulo: 'Nº 14', medida: '4 × 81 cm', ref: '1782' });
    expect(grade.secundario!.valores).toHaveLength(8);
  });

  it('usa o guia de tamanhos das coleiras de couro', () => {
    const semDestorcedor = curadoria.produtos['coleira-de-couro-cromo-sem-destorcedor'].grade!.principal!.valores;
    expect(semDestorcedor.map((v) => v.rotulo)).toEqual(
      ['Nº 02', 'Nº 03', 'Nº 04', 'Nº 05', 'Nº 06', 'Nº 07', 'Nº 08', 'Nº 09', 'Nº 10', 'Nº 11', 'Nº 12', 'Nº 13'],
    );
    expect(semDestorcedor[0].medida).toBe('29 cm');
    const dupla = curadoria.produtos['coleira-de-couro-dupla-com-destorcedor'].grade!.principal!.valores;
    expect(dupla.map((v) => v.medida)).toEqual(['51 cm', '56 cm', '62 cm', '65 cm', '77 cm', '83 cm']);
  });

  it('marca para revisão as divergências da fonte, sem incluir o item duvidoso na ficha', () => {
    for (const id of ['cinto-para-carpinteiro-rebitado-couro-cromo-e-polipropileno', 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro']) {
      expect(curadoria.produtos[id].revisar).toContain('ficha');
      expect(curadoria.produtos[id].ficha.map((i) => i.rotulo)).not.toContain('Cinta');
    }
    const cromo = curadoria.produtos['coleira-de-couro-cromo-com-destorcedor'];
    expect(cromo.revisar).toContain('ficha');
    expect(cromo.ficha.map((i) => i.rotulo)).not.toContain('Couro');
  });

  it('mantém fichas com até 6 itens e põe 3 pontos de anatomia no produto em destaque', () => {
    for (const [id, c] of Object.entries(curadoria.produtos)) expect(c.ficha.length, id).toBeLessThanOrEqual(6);
    expect(curadoria.produtos[curadoria.config.catalogo.destaqueInicio].pontos).toHaveLength(3);
  });
});

describe('conteúdo inicial importado (cópia fixa em scripts/fixtures)', () => {
  // O `content/` de hoje muda pelo painel; a cópia fixa é o que a importação gerou, mais a mescla dos cintos da fase 7b
  // (scripts/mesclar-cintos.ts), e é ela que tem de bater com a curadoria.
  const absorvidos = new Map(MESCLAS_DOS_CINTOS.flatMap((m) => m.variantes.map((v) => [v.produto, m] as const)));

  it('bate com a curadoria: textos, fichas, grades, pontos e marcadores', () => {
    const { conteudo, problemas } = lerConteudo(path.resolve('scripts/fixtures/conteudo-inicial'));
    expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
    const { config, linhas, categorias, cores, produtos } = conteudo!;
    const destaque = absorvidos.get(curadoria.config.catalogo.destaqueInicio)?.id ?? curadoria.config.catalogo.destaqueInicio;
    expect({ config, linhas, categorias, cores }).toEqual({
      config: { ...curadoria.config, catalogo: { ...curadoria.config.catalogo, destaqueInicio: destaque } },
      linhas: curadoria.linhas,
      categorias: curadoria.categorias,
      cores: curadoria.cores,
    });
    expect(produtos.map((p) => p.id).sort()).toEqual([...IDS_ESPERADOS.filter((id) => !absorvidos.has(id)), ...MESCLAS_DOS_CINTOS.map((m) => m.id)].sort());
    for (const [id, cur] of Object.entries(curadoria.produtos)) {
      if (absorvidos.has(id)) continue;
      const p = produtos.find((x) => x.id === id)!;
      expect(
        {
          nome: p.nome,
          categoria: p.categoria,
          ordem: p.ordem,
          resumo: p.resumo,
          ficha: p.ficha,
          grade: p.grade,
          revisar: p.revisar,
          pontos: p.fotos[0].pontos,
        },
        id,
      ).toEqual({
        nome: cur.nome,
        categoria: cur.categoria,
        ordem: cur.ordem,
        resumo: cur.resumo,
        ficha: cur.ficha,
        grade: cur.grade ?? { principal: null, secundario: null, indisponiveis: [] },
        revisar: cur.revisar,
        pontos: cur.pontos ?? [],
      });
    }
  });

  it('os cintos mesclados: a cinta virou variante, com a REF, a foto e os pontos de cada um', () => {
    const { conteudo } = lerConteudo(path.resolve('scripts/fixtures/conteudo-inicial'));
    for (const mescla of MESCLAS_DOS_CINTOS) {
      const p = conteudo!.produtos.find((x) => x.id === mescla.id)!;
      const primeira = curadoria.produtos[mescla.variantes[0].produto];
      expect(p.grade.principal?.valores, mescla.id).toEqual(mescla.variantes.map((v) => ({ id: v.valor.id, rotulo: v.valor.rotulo, ref: v.ref })));
      expect(p.fotos.map((f) => f.variante), mescla.id).toEqual(mescla.variantes.map((v) => v.valor.id));
      expect(p.resumo, mescla.id).toBe(primeira.resumo);
      expect(p.fotos[0].pontos, mescla.id).toEqual(primeira.pontos ?? []);
    }
  });
});
