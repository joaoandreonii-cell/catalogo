import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import type { PdfIndice } from '@/lib/conteudo/indice';
import { plural } from '@/lib/texto/plural';
import { MenuPdf } from './MenuPdf';

type Props = {
  config: Config;
  totalLinhas: number;
  totalProdutos: number;
  hrefPedido: string;
  destaque: ReactNode;
  pdfs: PdfIndice[];
};

export function Abertura({ config, totalLinhas, totalProdutos, hrefPedido, destaque, pdfs }: Props) {
  const palavras = config.catalogo.titulo.trim().split(/\s+/);
  const ultima = palavras.pop() ?? '';
  const nomeProdutos = plural(totalProdutos, 'produto', 'produtos');
  const nomeLinhas = plural(totalLinhas, 'linha', 'linhas');
  const meta = ['Catálogo atacado', `Ed. ${config.catalogo.edicao}`, `${totalProdutos} ${nomeProdutos}`, `${totalLinhas} ${nomeLinhas}`].join(' — ');
  const numeros: [string, string][] = [
    [String(config.loja.fundacao), 'fundação'],
    [String(totalLinhas).padStart(2, '0'), nomeLinhas],
    [String(totalProdutos).padStart(2, '0'), nomeProdutos],
  ];
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-14">
      <div>
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wide text-marinho">
          <span aria-hidden="true" className="size-2.5 shrink-0 bg-amarelo ring-1 ring-marinho" />
          {meta}
        </p>
        <h1 className="texto-display mt-5 text-[clamp(3.25rem,9vw,6.5rem)] text-marinho">
          {palavras.join(' ')} <span className="block"><span className="marca-texto">{ultima}</span></span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta/85">{config.catalogo.subtitulo}</p>
        <div className="relative mt-8 flex flex-wrap gap-3">
          <Link
            href={hrefPedido}
            className="inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90"
          >
            Montar pedido →
          </Link>
          <MenuPdf pdfs={pdfs} />
        </div>
        <dl className="mt-10 flex w-max gap-10 border-t-2 border-marinho pt-4">
          {numeros.map(([valor, rotulo]) => (
            <div key={rotulo} className="flex flex-col-reverse">
              <dt className="font-mono text-[10px] uppercase text-cinza">{rotulo}</dt>
              <dd className="texto-display text-4xl text-marinho">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
      {destaque}
    </section>
  );
}
