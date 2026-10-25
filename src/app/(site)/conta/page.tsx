import type { Metadata } from 'next';
import { AreaIndisponivel } from '@/componentes/clientes/AreaIndisponivel';
import { TelaDaConta } from '@/componentes/clientes/TelaDaConta';
import { areaDoClienteLigada } from '@/lib/clientes/area';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    ...metadadosDaPagina({ titulo: 'Minha conta', descricao: 'Os dados da sua empresa no catálogo online.', caminho: '/conta', imagem: null }, textos),
    // Página pessoal: fora do sitemap e dos buscadores (o _headers também manda o X-Robots-Tag).
    robots: { index: false, follow: false },
  };
}

export default function Conta() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Minha conta</h1>
      {areaDoClienteLigada() ? <TelaDaConta /> : <AreaIndisponivel whatsapp={obterConteudo().config.loja.whatsapp} />}
    </div>
  );
}
