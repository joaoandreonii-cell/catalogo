import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CartaoProduto } from '@/componentes/vitrine/CartaoProduto';
import { GradeFiltravel } from '@/componentes/vitrine/GradeFiltravel';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { categoriasDaLinha, fotoDaLinha, linhasVisiveis, obterLinha, produtosDaLinha } from '@/lib/conteudo/consultas';
import { dimensoesDe } from '@/lib/imagens/dimensoes';
import { imagemOg, metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';
import { contagem } from '@/lib/texto/plural';

type Props = { params: Promise<{ linha: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return linhasVisiveis(obterConteudo())
    .filter((l) => !l.emBreve)
    .map((l) => ({ linha: l.linha.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { linha: id } = await params;
  const conteudo = obterConteudo();
  const linha = obterLinha(conteudo, id);
  if (!linha) return {};
  const foto = fotoDaLinha(conteudo, id);
  const textos = textosDoSite(conteudo.config);
  return metadadosDaPagina(
    {
      titulo: linha.nome,
      descricao: linha.abertura || textos.descricaoPadrao,
      caminho: `/linha/${id}`,
      imagem: foto ? imagemOg(foto, dimensoesDe(foto.arquivo)) : null,
    },
    textos,
  );
}

export default async function PaginaLinha({ params }: Props) {
  const { linha: id } = await params;
  const conteudo = obterConteudo();
  const visivel = linhasVisiveis(conteudo).find((l) => l.linha.id === id && !l.emBreve);
  if (!visivel) notFound();

  const produtos = produtosDaLinha(conteudo, id);
  const nomeCategoria = new Map(conteudo.categorias.map((c) => [c.id, c.nome]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
        <span aria-hidden="true" className="size-2.5 shrink-0 bg-amarelo ring-1 ring-marinho" />
        {visivel.numero} — {contagem(produtos.length, 'produto', 'produtos')}
      </p>
      <h1 className="texto-display mt-3 text-[clamp(2.75rem,7vw,5rem)] text-marinho">{visivel.linha.nome}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tinta/85">{visivel.linha.abertura}</p>
      <div className="mt-8">
        <GradeFiltravel
          categorias={categoriasDaLinha(conteudo, id).map((c) => ({ id: c.id, nome: c.nome }))}
          itens={produtos.map((produto) => ({
            id: produto.id,
            categoria: produto.categoria,
            no: (
              <CartaoProduto
                produto={produto}
                categoriaNome={nomeCategoria.get(produto.categoria) ?? ''}
                cores={conteudo.cores}
                nivelTitulo={2}
              />
            ),
          }))}
        />
      </div>
    </div>
  );
}
