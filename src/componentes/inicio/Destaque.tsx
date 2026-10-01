import Link from 'next/link';
import { LegendaPontos, Marcador } from '@/componentes/vitrine/anatomia';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Produto } from '@/lib/conteudo/esquemas';
import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Props = { produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null };

/** Foto do produto em destaque com réguas decorativas e pontos de anatomia (spec §7.3 e §8.2). */
export function Destaque({ produto, dimensoes, rotuloRef }: Props) {
  const foto = produto.fotos[0];
  return (
    <figure className="relative pl-5 pt-5">
      <div aria-hidden="true" className="regua-horizontal absolute left-5 right-0 top-0 h-3" />
      <div aria-hidden="true" className="regua-vertical absolute bottom-0 left-0 top-5 w-3" />
      <Link href={`/p/${produto.id}`} aria-label={`Ver ${produto.nome}`} className="relative block bg-fundo-foto">
        <img
          src={urlWebp(foto.arquivo, 1200)}
          srcSet={srcSetWebp(foto.arquivo)}
          sizes="(min-width: 1024px) 50vw, 100vw"
          width={dimensoes.largura}
          height={dimensoes.altura}
          alt={foto.alt}
          fetchPriority="high"
          className="block h-auto w-full mix-blend-multiply"
        />
        {foto.pontos.map((ponto, i) => (
          <span
            key={i}
            data-testid={`ponto-${i}`}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${ponto.x}%`, top: `${ponto.y}%` }}
          >
            <Marcador indice={i} />
          </span>
        ))}
        {rotuloRef && (
          <span className="absolute right-3 top-3">
            <EtiquetaRef>{rotuloRef}</EtiquetaRef>
          </span>
        )}
      </Link>
      {foto.pontos.length > 0 && (
        <figcaption className="mt-3 border-t-2 border-marinho bg-cartao p-3">
          <LegendaPontos pontos={foto.pontos} />
        </figcaption>
      )}
    </figure>
  );
}
