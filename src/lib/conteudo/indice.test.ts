import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from './exemplo';
import { gerarCatalogo, gerarVersao } from './indice';

const GERADO_EM = '2026-10-01T12:00:00.000Z';

describe('gerarCatalogo', () => {
  it('lista só os produtos ativos, na ordem do catálogo, e nenhum PDF quando não recebe a lista', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    const catalogo = gerarCatalogo(c, GERADO_EM);
    expect(catalogo.versao).toBe(1);
    expect(catalogo.geradoEm).toBe(GERADO_EM);
    expect(catalogo.produtos.map((p) => p.id)).toEqual(['cinto-teste', 'bainha-teste', 'coleira-teste']);
    expect(catalogo.pdfs).toEqual([]);
  });

  it('publica os PDFs do build com título, bytes e data', () => {
    const pdfs = [{ arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1_800_000, atualizadoEm: GERADO_EM }];
    expect(gerarCatalogo(conteudoExemplo(), GERADO_EM, pdfs).pdfs).toEqual(pdfs);
  });

  it('produto sem grade: ref geral, capa, valores da ficha e a célula "_"', () => {
    const cinto = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[0];
    expect(cinto).toEqual({
      id: 'cinto-teste',
      nome: 'Cinto Teste',
      linha: { id: 'profissional', nome: 'Linha Profissional' },
      categoria: { id: 'cintos-carpinteiro', nome: 'Cintos para Carpinteiro' },
      ref: '1727',
      faixaRef: 'REF. 1727',
      foto: { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' },
      ficha: ['Couro', 'Sim', 'Natural'],
      principal: null,
      secundario: null,
      celulas: ['_'],
    });
  });

  it('produto com grade: rótulos, refs das variações, nomes das cores com as Sortidas e só as células válidas', () => {
    const coleira = gerarCatalogo(conteudoExemplo(), GERADO_EM).produtos[2];
    expect(coleira.ref).toBeNull();
    expect(coleira.faixaRef).toBe('REFS. 1593 · 1594 · 1595');
    expect(coleira.principal).toEqual({
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', ref: '1593' },
        { id: 'n-03', rotulo: 'Nº 03', ref: '1594' },
        { id: 'n-04', rotulo: 'Nº 04', ref: '1595' },
      ],
    });
    expect(coleira.secundario).toEqual({
      nome: 'Cor',
      tipo: 'cor',
      valores: [
        { id: 'preto', rotulo: 'Preto', ref: null },
        { id: 'azul', rotulo: 'Azul', ref: null },
        { id: 'sortidas', rotulo: 'Sortidas', ref: null },
      ],
    });
    expect(coleira.celulas).toEqual(['n-02|preto', 'n-02|sortidas', 'n-03|preto', 'n-03|azul', 'n-03|sortidas', 'n-04|preto', 'n-04|azul', 'n-04|sortidas']);
  });

  it('não leva preço nem os marcadores internos de revisão', () => {
    const c = conteudoExemplo();
    c.produtos[0] = { ...c.produtos[0], revisar: ['ficha'] };
    const texto = JSON.stringify(gerarCatalogo(c, GERADO_EM));
    expect(texto).not.toMatch(/pre[cç]o/i);
    expect(texto).not.toContain('revisar');
  });
});

describe('gerarVersao', () => {
  it('usa o commit do build da Cloudflare', () => {
    expect(gerarVersao({ CF_PAGES_COMMIT_SHA: 'abc123' }, GERADO_EM)).toEqual({ commit: 'abc123', geradoEm: GERADO_EM });
  });

  it('fora da Cloudflare, o commit fica nulo', () => {
    expect(gerarVersao({}, GERADO_EM)).toEqual({ commit: null, geradoEm: GERADO_EM });
  });
});
