import type { Metadata } from 'next';
import type { Config } from '../conteudo/esquemas';
import { urlOg } from '../imagens/variantes';

/** Os textos do site que levam o nome da loja. Saem de Configurações: trocar o nome no painel troca todos. */
export type TextosDoSite = { nome: string; tituloPadrao: string; descricaoPadrao: string };

export function textosDoSite({ loja }: Config): TextosDoSite {
  return {
    nome: loja.nome,
    tituloPadrao: `${loja.nome} | Catálogo de atacado`,
    descricaoPadrao: `Catálogo de atacado da ${loja.nome}: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde ${loja.fundacao}.`,
  };
}

export type ImagemOg = { url: string; largura: number; altura: number; alt: string };

/** A variante -og.jpg tem até 1200 px de largura e nunca é ampliada (scripts/imagens/variantes-sharp.ts). */
export function imagemOg(foto: { arquivo: string; alt: string }, dims: { largura: number; altura: number }): ImagemOg {
  const largura = Math.min(1200, dims.largura);
  return { url: urlOg(foto.arquivo), largura, altura: Math.round((dims.altura * largura) / dims.largura), alt: foto.alt };
}

type Pagina = { titulo?: string; descricao: string; caminho: string; imagem: ImagemOg | null };

/**
 * Metadados de uma página (spec §8.8). O Open Graph de uma página substitui o do layout inteiro, por
 * isso cada página monta o seu completo. As URLs relativas viram absolutas pelo `metadataBase`.
 */
export function metadadosDaPagina({ titulo, descricao, caminho, imagem }: Pagina, textos: TextosDoSite): Metadata {
  return {
    ...(titulo ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: textos.nome,
      url: caminho,
      title: titulo ?? textos.tituloPadrao,
      description: descricao,
      images: imagem ? [{ url: imagem.url, width: imagem.largura, height: imagem.altura, alt: imagem.alt }] : [],
    },
  };
}
