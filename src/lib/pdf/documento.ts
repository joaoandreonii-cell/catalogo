import { fotoDaLinha, linhasVisiveis, nomeCurto, obterCategoria, obterProduto, produtosDaLinha } from '../conteudo/consultas';
import type { Conteudo, Produto } from '../conteudo/esquemas';
import { urlAbsoluta } from '../site/url';
import { dataCurta, mesAno } from '../texto/datas';
import { plural } from '../texto/plural';
import { paginarProdutos, type PaginaDeProdutos } from './paginacao';
import { produtoPdf, type ProdutoPdf } from './produto';

export type AlvoPdf = { tipo: 'completo' } | { tipo: 'linha'; linhaId: string };
export type ArquivoPdf = { arquivo: string; titulo: string; alvo: AlvoPdf };

export const ARQUIVO_PDF_COMPLETO = 'catalogo-completo.pdf';

export type FotoPdf = { arquivo: string; alt: string };
export type SecaoPdf = { linhaId: string; nome: string; rotulo: string; abertura: string; foto: FotoPdf | null };
export type PaginaPdf =
  | { tipo: 'capa'; numero: number }
  | { tipo: 'abertura'; numero: number; secao: SecaoPdf }
  | { tipo: 'produtos'; numero: number; linha: string; categoria: string; conteudo: PaginaDeProdutos<ProdutoPdf> }
  | { tipo: 'contracapa'; numero: number };

export type ContatoPdf = {
  url: string;
  urlVisivel: string;
  whatsapp: string;
  linkWhatsapp: string;
  /** "@perfil", ou null quando a loja não tem Instagram (a contracapa esconde a linha). */
  instagram: string | null;
  endereco: string;
};

export type DocumentoPdf = {
  arquivo: string;
  /** Título nos metadados do arquivo. */
  titulo: string;
  loja: string;
  edicao: string;
  mesAno: string;
  tituloCatalogo: string;
  subtitulo: string;
  rotuloProdutos: string;
  fotosCapa: FotoPdf[];
  rodape: string;
  marca: string;
  contato: ContatoPdf;
  paginas: PaginaPdf[];
  geradoEm: Date;
};

export type OpcoesDocumento = { geradoEm: Date; env?: Record<string, string | undefined> };

function linhasComProdutos(c: Conteudo) {
  return linhasVisiveis(c).filter((l) => !l.emBreve);
}

/** Spec §11: o catálogo completo e um PDF por linha com pelo menos 1 produto ativo. */
export function arquivosDePdf(c: Conteudo): ArquivoPdf[] {
  return [
    { arquivo: ARQUIVO_PDF_COMPLETO, titulo: 'Catálogo completo', alvo: { tipo: 'completo' } },
    ...linhasComProdutos(c).map(({ linha }) => ({
      arquivo: `linha-${linha.id}.pdf`,
      titulo: linha.nome,
      alvo: { tipo: 'linha' as const, linhaId: linha.id },
    })),
  ];
}

const capa = (p: Produto): FotoPdf => ({ arquivo: p.fotos[0].arquivo, alt: p.fotos[0].alt });

/** Spec §11: no completo, o destaque e o primeiro de cada linha, completando com os seguintes; na linha, os 3 primeiros. */
function fotosDaCapa(c: Conteudo, alvo: AlvoPdf, porLinha: Produto[][]): FotoPdf[] {
  if (alvo.tipo === 'linha') return porLinha.flat().slice(0, 3).map(capa);
  const destaque = obterProduto(c, c.config.catalogo.destaqueInicio);
  const candidatos = [...(destaque?.ativo ? [destaque] : []), ...porLinha.map((ps) => ps[0]), ...porLinha.flat()];
  const unicos = [...new Map(candidatos.map((p) => [p.id, p])).values()];
  return unicos.slice(0, 3).map(capa);
}

function contato(c: Conteudo, alvo: AlvoPdf, env: OpcoesDocumento['env']): ContatoPdf {
  const url = urlAbsoluta(alvo.tipo === 'completo' ? '/' : `/linha/${alvo.linhaId}`, env);
  const { loja } = c.config;
  return {
    url,
    urlVisivel: url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
    whatsapp: loja.telefone,
    linkWhatsapp: `https://wa.me/${loja.whatsapp}`,
    instagram: loja.instagram ? `@${new URL(loja.instagram).pathname.replace(/\//g, '')}` : null,
    endereco: loja.endereco,
  };
}

/** O PDF inteiro em dados simples: o componente só desenha (spec §11). */
export function montarDocumento(c: Conteudo, arquivoPdf: ArquivoPdf, { geradoEm, env }: OpcoesDocumento): DocumentoPdf {
  const { alvo } = arquivoPdf;
  const { loja, catalogo } = c.config;
  const linhas = linhasComProdutos(c).filter(({ linha }) => alvo.tipo === 'completo' || linha.id === alvo.linhaId);
  const porLinha = linhas.map(({ linha }) => produtosDaLinha(c, linha.id));
  const total = porLinha.flat().length;
  const atualizadoEm = dataCurta(geradoEm);

  const paginas: PaginaPdf[] = [{ tipo: 'capa', numero: 1 }];
  linhas.forEach(({ linha, numero }, i) => {
    const produtos = porLinha[i];
    paginas.push({
      tipo: 'abertura',
      numero: paginas.length + 1,
      secao: {
        linhaId: linha.id,
        nome: linha.nome,
        rotulo: `Seção ${numero} — ${produtos.length} ${plural(produtos.length, 'produto', 'produtos')}`,
        abertura: linha.abertura,
        foto: fotoDaLinha(c, linha.id),
      },
    });
    for (const pagina of paginarProdutos(produtos)) {
      const primeiro = pagina.tipo === 'inteira' ? pagina.produto : pagina.cima;
      const conteudo: PaginaDeProdutos<ProdutoPdf> =
        pagina.tipo === 'inteira'
          ? { tipo: 'inteira', produto: produtoPdf(pagina.produto, c) }
          : { tipo: 'meia', cima: produtoPdf(pagina.cima, c), baixo: pagina.baixo ? produtoPdf(pagina.baixo, c) : null };
      paginas.push({
        tipo: 'produtos',
        numero: paginas.length + 1,
        linha: linha.nome,
        categoria: obterCategoria(c, primeiro.categoria)?.nome ?? primeiro.categoria,
        conteudo,
      });
    }
  });
  paginas.push({ tipo: 'contracapa', numero: paginas.length + 1 });

  return {
    arquivo: arquivoPdf.arquivo,
    titulo: `${loja.nome} · ${arquivoPdf.titulo} · Edição ${catalogo.edicao}`,
    loja: loja.nome,
    edicao: `Edição ${catalogo.edicao}`,
    mesAno: mesAno(geradoEm),
    tituloCatalogo: catalogo.titulo,
    subtitulo:
      alvo.tipo === 'completo' ? `Completo · ${linhas.map(({ linha }) => nomeCurto(linha.nome)).join(' + ')}` : linhas[0]?.linha.nome ?? '',
    rotuloProdutos: `${total} ${plural(total, 'produto', 'produtos')}`,
    fotosCapa: fotosDaCapa(c, alvo, porLinha),
    rodape: `${loja.nome} · Edição ${catalogo.edicao} · atualizado em ${atualizadoEm}`,
    marca: [`${loja.nome} · desde ${loja.fundacao}`, loja.slogan.trim()].filter(Boolean).join(' · '),
    contato: contato(c, alvo, env),
    paginas,
    geradoEm,
  };
}
