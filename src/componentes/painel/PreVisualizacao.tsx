'use client';

import { useState } from 'react';
import { FichaTecnica } from '@/componentes/produto/FichaTecnica';
import { LegendaDaVariante } from '@/componentes/produto/LegendaDaVariante';
import { TabelaMedidas } from '@/componentes/produto/TabelaMedidas';
import { AmostrasCor } from '@/componentes/vitrine/AmostrasCor';
import { LegendaPontos, letraPonto, Marcador } from '@/componentes/vitrine/anatomia';
import { informacoesDoCartao } from '@/componentes/vitrine/CartaoProduto';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Conteudo, Foto, Produto } from '@/lib/conteudo/esquemas';
import { medidasDaGrade } from '@/lib/grade/medidas';
import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
import { variantesDasFotos, type VarianteDaFoto } from '@/lib/grade/variantes';
import { paragrafos } from '@/lib/texto/paragrafos';
import { BOTAO_SECUNDARIO, ROTULO } from './classes';
import { useImagemQuebrada } from './useImagemQuebrada';
import { useUrlDaFoto } from './useUrlDaFoto';

type Visao = 'cartao' | 'pagina';
type Props = { produto: Produto; conteudo: Conteudo };

const SEM_FOTO = (
  <p className="grid aspect-[4/3] place-items-center bg-fundo-foto p-3 text-center font-mono text-xs uppercase text-cinza">Sem foto ainda</p>
);

/** No lugar de uma foto publicada que o site ainda não gerou (o build não terminou). */
function Processando({ alt }: { alt: string }) {
  return (
    <span role="img" aria-label={`${alt} (processando)`} className="absolute inset-0 grid place-items-center p-3 text-center font-mono text-xs uppercase text-cinza">
      Processando
    </span>
  );
}

function FotoDoCartao({ foto }: { foto: Foto | undefined }) {
  const src = useUrlDaFoto(foto?.arquivo ?? '', 800);
  const { quebrada, aoFalhar } = useImagemQuebrada(src);
  if (!foto) return SEM_FOTO;
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-fundo-foto">
      {quebrada ? <Processando alt={foto.alt} /> : src && <img src={src} alt={foto.alt} onError={aoFalhar} className="absolute inset-0 size-full object-cover mix-blend-multiply" />}
    </div>
  );
}

/** O cartão como aparece na lista e na busca do site (spec §8.3), sem os links: aqui nada leva para fora do painel. */
function Cartao({ produto, conteudo }: Props) {
  const categoria = conteudo.categorias.find((c) => c.id === produto.categoria);
  const lista = informacoesDoCartao(produto, conteudo.cores);
  return (
    <article aria-label="Cartão do produto" className="flex flex-col bg-cartao p-3 sm:p-4">
      <div className="mb-3 flex min-h-4 items-start justify-between gap-2 font-mono text-[10px] uppercase leading-tight">
        <span className="font-semibold text-marinho">{faixaReferencias(produto)}</span>
        <span className="text-right text-cinza">{categoria?.nome}</span>
      </div>
      <FotoDoCartao foto={produto.fotos[0]} />
      <h3 className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">{produto.nome || 'Produto sem nome'}</h3>
      {lista.length > 0 && (
        <dl className="mt-2 grid grid-cols-1 gap-y-0.5 font-mono text-[11px] sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-3 sm:gap-y-1">
          {lista.map((info, i) => (
            <div key={`${info.rotulo}-${i}`} className="contents">
              <dt className="uppercase text-cinza">{info.rotulo}</dt>
              <dd className="mb-1 [overflow-wrap:anywhere] sm:mb-0">{info.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-4 border-[1.5px] border-marinho px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%]">
        {produto.grade.principal ? '+ Montar grade' : '+ Adicionar'}
      </p>
    </article>
  );
}

function FotoDaPagina({ foto, variante }: { foto: Foto; variante: VarianteDaFoto | null }) {
  const src = useUrlDaFoto(foto.arquivo, 800);
  const { quebrada, aoFalhar } = useImagemQuebrada(src);
  return (
    <div className={`relative bg-fundo-foto ${quebrada ? 'aspect-square' : ''}`}>
      {quebrada ? <Processando alt={foto.alt} /> : src && <img src={src} alt={foto.alt} onError={aoFalhar} className="block h-auto w-full mix-blend-multiply" />}
      {variante && <LegendaDaVariante variante={variante} />}
      {foto.pontos.map((ponto, i) => (
        <span
          key={i}
          role="img"
          aria-label={`Ponto ${letraPonto(i)}: ${ponto.texto}`}
          className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
          style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
        >
          <Marcador indice={i} />
        </span>
      ))}
    </div>
  );
}

/** A página do produto (spec §8.4): foto com os pontos, nome, descrição, ficha técnica, medidas e o resumo da grade. */
function Pagina({ produto, conteudo }: Props) {
  const [escolhida, setEscolhida] = useState(0);
  const indice = Math.min(escolhida, Math.max(produto.fotos.length - 1, 0));
  const foto = produto.fotos[indice];
  const variante = variantesDasFotos(produto, conteudo.cores)[indice] ?? null;
  const faixa = faixaReferencias(produto);
  const medidas = medidasDaGrade(produto.grade, conteudo.cores);
  const resumo = resumoGrade(produto.grade, conteudo.cores);
  return (
    <article aria-label="Página do produto" className="grid gap-5 bg-cartao p-3 sm:p-4">
      <div>
        {foto ? <FotoDaPagina key={foto.arquivo} foto={foto} variante={variante} /> : SEM_FOTO}
        {foto && foto.pontos.length > 0 && (
          <div className="mt-3 border-t-2 border-marinho p-3">
            <LegendaPontos pontos={foto.pontos} />
          </div>
        )}
        {produto.fotos.length > 1 && (
          <ul aria-label="Fotos do produto" className="mt-3 flex flex-wrap gap-2">
            {produto.fotos.map((_, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-label={`Ver a foto ${i + 1} de ${produto.fotos.length}`}
                  aria-pressed={i === indice}
                  onClick={() => setEscolhida(i)}
                  className={`${BOTAO_SECUNDARIO} size-11 px-0 ${i === indice ? 'bg-white' : ''}`}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="min-w-0">
        {faixa && <EtiquetaRef>{faixa}</EtiquetaRef>}
        <h3 className="texto-secao mt-3 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h3>
        <div className="mt-4 space-y-3 leading-relaxed text-tinta/85">
          {paragrafos(produto.descricao).map((paragrafo, i) => (
            <p key={i} className="whitespace-pre-line">
              {paragrafo}
            </p>
          ))}
        </div>
        <div className="mt-6 grid gap-6">
          <FichaTecnica itens={produto.ficha} />
          {medidas && <TabelaMedidas medidas={medidas} refDestacada={null} />}
          {produto.grade.principal && (
            <section aria-label="Resumo da grade" className="border-t-2 border-marinho pt-3 font-mono text-xs">
              <h4 className="texto-secao text-xl text-marinho">Grade</h4>
              <dl className="mt-3 grid gap-1">
                <div className="flex gap-3">
                  <dt className="uppercase text-cinza">{resumo.nomePrincipal}</dt>
                  <dd>{resumo.principal ?? <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} />}</dd>
                </div>
                {produto.grade.secundario && (
                  <div className="flex gap-3">
                    <dt className="uppercase text-cinza">{produto.grade.secundario.nome}</dt>
                    <dd>{resumo.secundarioTexto ?? <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} />}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * "Como vai ficar" (spec §9.3): o cartão e a página do produto, com o que está no rascunho (fotos novas incluídas). É uma
 * aproximação sem os links e sem o pedido; a conferência final é o próprio site depois de publicar.
 */
export function PreVisualizacao({ produto, conteudo }: Props) {
  const [visao, setVisao] = useState<Visao>('cartao');
  return (
    <section aria-labelledby="titulo-previa" className="grid gap-3">
      <h2 id="titulo-previa" className={ROTULO}>
        Como vai ficar
      </h2>
      <div role="group" aria-label="O que mostrar" className="flex gap-2">
        {(
          [
            ['cartao', 'Cartão'],
            ['pagina', 'Página do produto'],
          ] as const
        ).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={visao === valor}
            onClick={() => setVisao(valor)}
            className={`${BOTAO_SECUNDARIO} flex-1 px-2 aria-pressed:bg-marinho aria-pressed:text-white`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {visao === 'cartao' ? <Cartao produto={produto} conteudo={conteudo} /> : <Pagina produto={produto} conteudo={conteudo} />}
      <p className="text-xs text-cinza">Aproximação do site, sem os links nem o pedido. O resultado de verdade aparece depois de publicar.</p>
    </section>
  );
}

/**
 * A pré-visualização ao lado do editor: no computador fica sempre à vista, na coluna da direita; no celular fica acima
 * do formulário, fechada, e abre por um botão (spec §9.3).
 */
export function PreVisualizacaoLateral({ produto, conteudo }: Props) {
  const [aberta, setAberta] = useState(false);
  return (
    <aside aria-label="Pré-visualização" className="order-first min-w-0 lg:sticky lg:top-20 lg:order-none lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <button type="button" aria-expanded={aberta} aria-controls="previa-do-produto" onClick={() => setAberta((a) => !a)} className={`${BOTAO_SECUNDARIO} w-full lg:hidden`}>
        {aberta ? 'Esconder como vai ficar' : 'Ver como vai ficar'}
      </button>
      <div id="previa-do-produto" className={`mt-3 lg:mt-0 lg:block ${aberta ? 'block' : 'hidden'}`}>
        <PreVisualizacao produto={produto} conteudo={conteudo} />
      </div>
    </aside>
  );
}
