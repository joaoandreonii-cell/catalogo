import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
import { Galeria } from '@/componentes/produto/Galeria';
import { GaleriaComRef } from '@/componentes/produto/GaleriaComRef';
import { MesmaCategoria } from '@/componentes/produto/MesmaCategoria';
import { SecaoGrade } from '@/componentes/produto/SecaoGrade';
import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
import { TabelaMedidasComRef } from '@/componentes/produto/TabelaMedidasComRef';
import { Trilha } from '@/componentes/produto/Trilha';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import { obterConteudo } from '@/lib/conteudo/carregar';
import {
  obterCategoria,
  obterLinha,
  obterProduto,
  produtosAtivos,
  produtosDaMesmaCategoria,
  resumoTexto,
} from '@/lib/conteudo/consultas';
import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
import { medidasDaGrade } from '@/lib/grade/medidas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { variantesDasFotos } from '@/lib/grade/variantes';
import { dimensoesDe, lerDimensoes } from '@/lib/imagens/dimensoes';
import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
import { paragrafos } from '@/lib/texto/paragrafos';

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return produtosAtivos(obterConteudo()).map((p) => ({ id: p.id }));
}

function produtoAtivo(conteudo: Conteudo, id: string): Produto | undefined {
  const produto = obterProduto(conteudo, id);
  return produto?.ativo ? produto : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const conteudo = obterConteudo();
  const produto = produtoAtivo(conteudo, id);
  if (!produto) return {};
  const capa = produto.fotos[0];
  return metadadosDaPagina(
    {
      titulo: produto.nome,
      descricao: resumoTexto(produto),
      caminho: `/p/${produto.id}`,
      imagem: imagemOg(capa, dimensoesDe(capa.arquivo)),
    },
    textosDoSite(conteudo.config),
  );
}

export default async function PaginaProduto({ params }: Props) {
  const { id } = await params;
  const conteudo = obterConteudo();
  const produto = produtoAtivo(conteudo, id);
  if (!produto) notFound();
  const linha = obterLinha(conteudo, produto.linha);
  const categoria = obterCategoria(conteudo, produto.categoria);
  if (!linha || !categoria) notFound();

  const dims = lerDimensoes();
  const medidas = medidasDaGrade(produto.grade, conteudo.cores);
  const faixa = faixaReferencias(produto);
  const galeria = {
    fotos: produto.fotos,
    dimensoes: produto.fotos.map((f) => dimensoesDe(f.arquivo, dims)),
    variantes: variantesDasFotos(produto, conteudo.cores),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Trilha linha={linha} categoria={categoria} nome={produto.nome} />
      <div className="mt-4 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Suspense fallback={<Galeria {...galeria} />}>
          <GaleriaComRef {...galeria} />
        </Suspense>
        <div className="min-w-0">
          {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
          <h1 className="texto-secao mt-3 text-[clamp(1.875rem,4.5vw,3rem)] text-marinho [overflow-wrap:anywhere]">
            {produto.nome}
          </h1>
          <div className="mt-5 space-y-3 leading-relaxed text-tinta/85">
            {paragrafos(produto.descricao).map((paragrafo, i) => (
              <p key={i} className="whitespace-pre-line">
                {paragrafo}
              </p>
            ))}
          </div>
          <div className="mt-8 grid gap-8">
            <FichaTecnica itens={produto.ficha} />
            {medidas && (
              <Suspense fallback={<TabelaMedidas medidas={medidas} refDestacada={null} />}>
                <TabelaMedidasComRef medidas={medidas} />
              </Suspense>
            )}
          </div>
        </div>
      </div>
      <div className="mt-12">
        <SecaoGrade produto={produto} cores={conteudo.cores} />
      </div>
      <MesmaCategoria
        produtos={produtosDaMesmaCategoria(conteudo, produto)}
        categoriaNome={categoria.nome}
        cores={conteudo.cores}
      />
    </div>
  );
}
