import type { Metadata } from 'next';
import { AreaIndisponivel } from '@/componentes/clientes/AreaIndisponivel';
import { TelaDeEntrar } from '@/componentes/clientes/TelaDeEntrar';
import { chaveDoTurnstile } from '@/lib/clientes/area';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    ...metadadosDaPagina({ titulo: 'Entrar', descricao: 'Entre com o e-mail do cadastro para ver os preços e fazer pedidos com os dados da empresa já preenchidos.', caminho: '/entrar', imagem: null }, textos),
    // Página da área do cliente: fora do sitemap e dos buscadores (o _headers também manda o X-Robots-Tag).
    robots: { index: false, follow: true },
  };
}

export default function Pagina() {
  const chave = chaveDoTurnstile();
  const { whatsapp } = obterConteudo().config.loja;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Entrar</h1>
      {chave ? <TelaDeEntrar chave={chave} whatsapp={whatsapp} /> : <AreaIndisponivel whatsapp={whatsapp} />}
    </div>
  );
}
