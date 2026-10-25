import type { Metadata } from 'next';
import { PoliticaDePrivacidade } from '@/componentes/clientes/PoliticaDePrivacidade';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return metadadosDaPagina(
    { titulo: 'Política de privacidade', descricao: `Como a ${textos.nome} cuida dos dados da área do cliente do catálogo online.`, caminho: '/privacidade', imagem: null },
    textos,
  );
}

export default function Privacidade() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PoliticaDePrivacidade loja={obterConteudo().config.loja} />
    </div>
  );
}
