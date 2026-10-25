import Link from 'next/link';
import type { Config } from '@/lib/conteudo/esquemas';
import type { PdfIndice } from '@/lib/conteudo/indice';
import { urlDoPdf } from '@/lib/pdf/menu';
import { tamanhoArquivo } from '@/lib/texto/tamanho';

const PASSOS = [
  'Escolha os produtos do catálogo.',
  'Monte a grade de tamanhos e cores de cada produto.',
  'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
];

export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] }) {
  const { loja } = config;
  // Rede que a loja não tem fica vazia em Configurações e não aparece.
  const redes = (
    [
      ['Instagram', loja.instagram],
      ['Facebook', loja.facebook],
    ] as const
  ).filter(([, href]) => href !== '');
  return (
    <footer className="fundo-tecnico-escuro mt-16 text-papel">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <section aria-labelledby="rodape-como-pedir">
          <h2 id="rodape-como-pedir" className="texto-secao text-3xl">
            Como fazer seu <span className="text-amarelo">pedido</span>
          </h2>
          <ol className="mt-5 space-y-3 text-sm">
            {PASSOS.map((passo, i) => (
              <li key={passo} className="flex gap-3">
                <span className="font-mono text-amarelo">{String(i + 1).padStart(2, '0')}</span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="rodape-contato">
          <h2 id="rodape-contato" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            Contato
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={`https://wa.me/${loja.whatsapp}`}>
                WhatsApp {loja.telefone}
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={`mailto:${loja.email}`}>
                {loja.email}
              </a>
            </li>
            <li className="text-papel/80">{loja.endereco}</li>
          </ul>
        </section>
        <section aria-labelledby="rodape-marca">
          <h2 id="rodape-marca" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            {loja.nome}
          </h2>
          {loja.slogan.trim() && <p className="mt-3 text-sm font-semibold text-amarelo">{loja.slogan.trim()}</p>}
          <p className="mt-3 text-sm text-papel/80">Fabricação própria em couro desde {loja.fundacao}.</p>
          {redes.length > 0 && (
            <ul className="mt-3 flex gap-4 text-sm">
              {redes.map(([nome, href]) => (
                <li key={nome}>
                  <a className="inline-flex min-h-11 items-center hover:underline" href={href}>
                    {nome}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        {pdfs.length > 0 ? (
          <section aria-labelledby="rodape-pdfs">
            <h2 id="rodape-pdfs" className="font-mono text-xs uppercase tracking-wider text-papel/75">
              Catálogo em PDF
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {pdfs.map((pdf) => (
                <li key={pdf.arquivo}>
                  <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href={urlDoPdf(pdf)} type="application/pdf">
                    {pdf.titulo} <span className="font-mono text-xs text-papel/75">{tamanhoArquivo(pdf.bytes)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <div className="border-t border-papel/20">
        <p className="mx-auto max-w-7xl px-4 text-xs sm:px-6">
          <Link href="/privacidade" className="inline-flex min-h-11 items-center hover:underline">
            Política de privacidade
          </Link>
        </p>
      </div>
    </footer>
  );
}
