import { chavesValidas } from '../grade/celulas';
import { faixaReferencias, rotuloValor } from '../grade/resumo';
import { gradeComSortidas } from '../grade/sortidas';
import { obterCategoria, obterLinha, produtosAtivos } from './consultas';
import type { Conteudo, Cor, Eixo, Produto } from './esquemas';

export type ValorIndice = { id: string; rotulo: string; ref: string | null };
export type EixoIndice = { nome: string; tipo: Eixo['tipo']; valores: ValorIndice[] };

/** Um produto ativo no `/catalogo.json`: busca (fase 2) e reconciliação do pedido (fase 3). */
export type ProdutoIndice = {
  id: string;
  nome: string;
  linha: { id: string; nome: string };
  categoria: { id: string; nome: string };
  ref: string | null;
  faixaRef: string | null;
  foto: { arquivo: string; alt: string };
  ficha: string[];
  principal: EixoIndice | null;
  secundario: EixoIndice | null;
  celulas: string[];
};

/** Um PDF do catálogo (spec §11): o menu "PDF ↓" e o rodapé mostram título, tamanho e data. */
export type PdfIndice = { arquivo: string; titulo: string; bytes: number; atualizadoEm: string };

export type CatalogoIndice = { versao: 1; geradoEm: string; produtos: ProdutoIndice[]; pdfs: PdfIndice[] };
export type VersaoPublicada = { commit: string | null; geradoEm: string };

function eixoIndice(eixo: Eixo | null, cores: readonly Cor[]): EixoIndice | null {
  if (!eixo) return null;
  return {
    nome: eixo.nome,
    tipo: eixo.tipo,
    valores: eixo.valores.map((v) => ({ id: v.id, rotulo: rotuloValor(eixo, v, cores), ref: v.ref ?? null })),
  };
}

function produtoIndice(c: Conteudo, p: Produto): ProdutoIndice {
  const capa = p.fotos[0];
  // As Sortidas valem no pedido: a reconciliação e a mensagem do WhatsApp leem os eixos e as células daqui.
  const grade = gradeComSortidas(p.grade);
  return {
    id: p.id,
    nome: p.nome,
    linha: { id: p.linha, nome: obterLinha(c, p.linha)?.nome ?? p.linha },
    categoria: { id: p.categoria, nome: obterCategoria(c, p.categoria)?.nome ?? p.categoria },
    ref: p.ref,
    faixaRef: faixaReferencias(p),
    foto: { arquivo: capa.arquivo, alt: capa.alt },
    ficha: p.ficha.map((item) => item.valor),
    principal: eixoIndice(grade.principal, c.cores),
    secundario: eixoIndice(grade.secundario, c.cores),
    celulas: chavesValidas(grade),
  };
}

/** `/catalogo.json` (spec §5.4, passo 4): os produtos ativos e os PDFs gerados antes, no mesmo build. */
export function gerarCatalogo(c: Conteudo, geradoEm: string, pdfs: PdfIndice[] = []): CatalogoIndice {
  return { versao: 1, geradoEm, produtos: produtosAtivos(c).map((p) => produtoIndice(c, p)), pdfs };
}

/** `/versao.json`: o painel (fase 5) compara `commit` com o SHA que acabou de publicar. */
export function gerarVersao(env: Record<string, string | undefined>, geradoEm: string): VersaoPublicada {
  return { commit: env.CF_PAGES_COMMIT_SHA?.trim() || null, geradoEm };
}
