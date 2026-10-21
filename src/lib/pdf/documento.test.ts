import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { arquivosDePdf, montarDocumento, type DocumentoPdf, type PaginaPdf } from './documento';

const GERADO_EM = new Date('2026-10-01T15:00:00-03:00');
const ENV = { SITE_URL: 'https://catalogo-3yn.pages.dev' };

function documento(alvo: 'completo' | string, c = conteudoExemplo()): DocumentoPdf {
  const arquivo = arquivosDePdf(c).find((a) => (alvo === 'completo' ? a.alvo.tipo === 'completo' : a.arquivo === `linha-${alvo}.pdf`));
  if (!arquivo) throw new Error(`PDF não encontrado: ${alvo}`);
  return montarDocumento(c, arquivo, { geradoEm: GERADO_EM, env: ENV });
}

/** Resume as páginas: "capa", "abertura pet", "cinto-teste+_", "[produto]" e "contracapa". */
function resumo(paginas: PaginaPdf[]): string[] {
  return paginas.map((p) => {
    if (p.tipo === 'abertura') return `abertura ${p.secao.linhaId}`;
    if (p.tipo !== 'produtos') return p.tipo;
    const { conteudo } = p;
    return conteudo.tipo === 'inteira' ? `[${conteudo.produto.id}]` : `${conteudo.cima.id}+${conteudo.baixo?.id ?? '_'}`;
  });
}

describe('arquivosDePdf', () => {
  it('o completo e um por linha com produto ativo, sem a linha "em breve"', () => {
    expect(arquivosDePdf(conteudoExemplo())).toEqual([
      { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', alvo: { tipo: 'completo' } },
      { arquivo: 'linha-profissional.pdf', titulo: 'Linha Profissional', alvo: { tipo: 'linha', linhaId: 'profissional' } },
      { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', alvo: { tipo: 'linha', linhaId: 'pet' } },
    ]);
  });

  it('linha com todos os produtos inativos não tem PDF', () => {
    const c = conteudoExemplo();
    c.produtos[2] = { ...c.produtos[2], ativo: false };
    expect(arquivosDePdf(c).map((a) => a.arquivo)).toEqual(['catalogo-completo.pdf', 'linha-profissional.pdf']);
  });
});

describe('montarDocumento', () => {
  it('completo: capa, cada linha com abertura e produtos, e contracapa, numeradas', () => {
    const doc = documento('completo');
    expect(resumo(doc.paginas)).toEqual([
      'capa',
      'abertura profissional',
      'cinto-teste+_', // a bainha é de outra categoria: começa noutra página
      'bainha-teste+_',
      'abertura pet',
      'coleira-teste+_',
      'contracapa',
    ]);
    expect(doc.paginas.map((p) => p.numero)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('completo: textos da capa, do rodapé e dos metadados', () => {
    const doc = documento('completo');
    expect(doc).toMatchObject({
      arquivo: 'catalogo-completo.pdf',
      titulo: 'Pacce Coleiras · Catálogo completo · Edição 2026',
      edicao: 'Edição 2026',
      mesAno: 'out/2026',
      tituloCatalogo: 'Feito para o trabalho.',
      subtitulo: 'Completo · Profissional + Pet',
      rotuloProdutos: '3 produtos',
      rodape: 'Pacce Coleiras · Edição 2026 · atualizado em 01/10/2026',
      marca: 'Pacce Coleiras · desde 1988 · Procurando fazer melhor',
    });
  });

  it('abertura e cabeçalho das páginas de produtos', () => {
    const [, abertura, paginaCinto] = documento('completo').paginas;
    expect(abertura).toEqual({
      tipo: 'abertura',
      numero: 2,
      secao: {
        linhaId: 'profissional',
        nome: 'Linha Profissional',
        rotulo: 'Seção 01 — 2 produtos',
        abertura: 'Abertura profissional.',
        foto: { arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste' },
      },
    });
    expect(paginaCinto).toMatchObject({ tipo: 'produtos', linha: 'Linha Profissional', categoria: 'Cintos para Carpinteiro' });
  });

  it('capa do completo: o destaque, o primeiro de cada linha e depois os seguintes, sem repetir', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-b', fotos: [{ arquivo: 'coleira-b-bbbbbbbb.jpg', alt: 'B', pontos: [] }] }));
    expect(documento('completo', c).fotosCapa.map((f) => f.arquivo)).toEqual([
      'cinto-teste-11111111.jpg', // destaque e primeiro da Profissional
      'coleira-teste-0a1b2c3d.jpg', // primeiro da Pet
      'bainha-teste-22222222.jpg', // o seguinte na ordem do catálogo
    ]);
  });

  it('PDF de linha: só aquela linha, com os 3 primeiros produtos na capa e o QR code da página da linha', () => {
    const c = conteudoExemplo();
    c.produtos.push(
      produtoExemplo({ id: 'coleira-b', ordem: 20 }),
      produtoExemplo({ id: 'coleira-c', ordem: 30 }),
      produtoExemplo({ id: 'coleira-d', ordem: 40 }),
    );
    const doc = documento('pet', c);
    expect(resumo(doc.paginas)).toEqual(['capa', 'abertura pet', 'coleira-teste+coleira-b', 'coleira-c+coleira-d', 'contracapa']);
    expect(doc.subtitulo).toBe('Linha Pet');
    expect(doc.rotuloProdutos).toBe('4 produtos');
    expect(doc.fotosCapa).toHaveLength(3);
    expect(doc.contato.url).toBe('https://catalogo-3yn.pages.dev/linha/pet');
    expect(doc.contato.urlVisivel).toBe('catalogo-3yn.pages.dev/linha/pet');
  });

  it('contracapa do completo: QR code do site, WhatsApp e endereço; a loja sem Instagram fica sem a linha', () => {
    expect(documento('completo').contato).toEqual({
      url: 'https://catalogo-3yn.pages.dev/',
      urlVisivel: 'catalogo-3yn.pages.dev',
      whatsapp: '(49) 3555-2636',
      linkWhatsapp: 'https://wa.me/554935552636',
      instagram: null,
      endereco: 'Rua Fortunato Melotto, 297 - Sub-Solo - Capinzal/SC - CEP 89665-000',
    });
  });

  it('loja sem Instagram: a contracapa fica sem a linha; com slogan, ele entra na marca do rodapé', () => {
    const c = conteudoExemplo();
    c.config.loja = { ...c.config.loja, nome: 'Loja Teste', instagram: '', facebook: '', slogan: 'Procurando fazer melhor' };
    const doc = documento('completo', c);
    expect(doc.contato.instagram).toBeNull();
    expect(doc.marca).toBe('Loja Teste · desde 1988 · Procurando fazer melhor');
  });

  it('loja com Instagram: a contracapa mostra o @ do perfil, com ou sem a barra no fim do endereço', () => {
    for (const instagram of ['https://www.instagram.com/loja.teste/', 'https://www.instagram.com/loja.teste']) {
      const c = conteudoExemplo();
      c.config.loja = { ...c.config.loja, instagram };
      expect(documento('completo', c).contato.instagram, instagram).toBe('@loja.teste');
    }
  });

  it('slogan vazio ou só com espaços não entra na marca', () => {
    const c = conteudoExemplo();
    c.config.loja = { ...c.config.loja, nome: 'Loja Teste', slogan: '   ' };
    expect(documento('completo', c).marca).toBe('Loja Teste · desde 1988');
  });

  it('produto inativo fica fora do PDF e da contagem', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    const doc = documento('pet', c);
    expect(resumo(doc.paginas)).not.toContain('coleira-inativa+_');
    expect(doc.rotuloProdutos).toBe('1 produto');
  });

  it('no build da Cloudflare sem SITE_URL, falha em vez de pôr localhost no QR code', () => {
    const c = conteudoExemplo();
    expect(() => montarDocumento(c, arquivosDePdf(c)[0], { geradoEm: GERADO_EM, env: { CF_PAGES: '1' } })).toThrow(/SITE_URL/);
  });

  it('nunca leva preço', () => {
    expect(JSON.stringify(documento('completo'))).not.toMatch(/R\$|pre[cç]o/i);
  });
});
