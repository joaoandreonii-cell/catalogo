import type { Metadata } from 'next';
import { PaginaPedido } from '@/componentes/pedido/PaginaPedido';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { metadadosDaPagina } from '@/lib/site/metadados';

export const metadata: Metadata = {
  ...metadadosDaPagina({
    titulo: 'Pedido',
    descricao: 'Revise o pedido de atacado e envie pelo WhatsApp da Real Acessórios.',
    caminho: '/pedido',
    imagem: null,
  }),
  // Página pessoal de cada lojista: não vai para o sitemap nem para a busca do Google.
  robots: { index: false, follow: true },
};

export default function Pedido() {
  const conteudo = obterConteudo();
  const primeira = linhasVisiveis(conteudo).find((l) => !l.emBreve);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Pedido</h1>
      <PaginaPedido
        whatsapp={conteudo.config.loja.whatsapp}
        nomeLoja={conteudo.config.loja.nome}
        hrefMontar={primeira ? `/linha/${primeira.linha.id}` : '/'}
      />
    </div>
  );
}
