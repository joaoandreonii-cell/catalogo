import type { Metadata } from 'next';
import Link from 'next/link';
import { MoldeDoSite } from '@/componentes/layout/MoldeDoSite';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';

export const metadata: Metadata = { title: 'Produto não encontrado' };

/** Fica fora do grupo `(site)`, então traz o molde do site por conta própria. */
export default function NaoEncontrado() {
  const linhas = linhasVisiveis(obterConteudo()).filter((l) => !l.emBreve);
  return (
    <MoldeDoSite>
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase text-cinza">Erro 404</p>
        <h1 className="texto-display mt-3 text-6xl text-marinho">Produto não encontrado</h1>
        <p className="mt-4 text-lg">O endereço pode ter mudado ou o produto saiu do catálogo.</p>
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {linhas.map(({ linha }) => (
            <li key={linha.id}>
              <Link
                href={`/linha/${linha.id}`}
                className="inline-flex min-h-11 items-center bg-marinho px-5 text-sm font-bold uppercase text-white [font-stretch:80%]"
              >
                {linha.nome}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </MoldeDoSite>
  );
}
