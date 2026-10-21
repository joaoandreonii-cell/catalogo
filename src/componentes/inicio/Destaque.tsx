import Link from 'next/link';
import { LegendaPontos, Marcador } from '@/componentes/vitrine/anatomia';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import type { Produto } from '@/lib/conteudo/esquemas';
import { srcSetWebp } from '@/lib/imagens/variantes';

type Props = { produto: Produto; dimensoes: { largura: number; altura: number }; rotuloRef: string | null };

/**
 * A partir daqui (o `lg` do Tailwind, 64rem = 1024 px com a fonte padrão) a abertura tem duas colunas e o destaque aparece.
 * Em rem, como o `lg`: com a fonte do navegador maior ou menor, a figura (CSS) e a foto (esta `media`) trocam juntas.
 */
export const MIDIA_DO_DESTAQUE = '(min-width: 64rem)';
/** Um GIF transparente de 1 px: é o que o `<img>` carrega quando a `<source>` não vale (celular e tablet em pé). */
export const GIF_VAZIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Foto do produto em destaque com réguas decorativas e pontos de anatomia (spec §7.3 e §8.2). Só no computador: abaixo de
 * 1024 px a figura some e, como a foto vem só pela `<source>` com `media`, o celular nem a baixa.
 */
export function Destaque({ produto, dimensoes, rotuloRef }: Props) {
  const foto = produto.fotos[0];
  return (
    <figure className="relative hidden pl-5 pt-5 lg:block">
      <div aria-hidden="true" className="regua-horizontal absolute left-5 right-0 top-0 h-3" />
      <div aria-hidden="true" className="regua-vertical absolute bottom-0 left-0 top-5 w-3" />
      <Link href={`/p/${produto.id}`} aria-label={`Ver ${produto.nome}`} className="relative block bg-fundo-foto">
        <picture>
          <source media={MIDIA_DO_DESTAQUE} srcSet={srcSetWebp(foto.arquivo)} sizes="50vw" type="image/webp" />
          <img
            src={GIF_VAZIO}
            width={dimensoes.largura}
            height={dimensoes.altura}
            alt={foto.alt}
            fetchPriority="high"
            className="block h-auto w-full mix-blend-multiply"
          />
        </picture>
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
