import type { ReactNode } from 'react';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { areaDoClienteLigada } from '@/lib/clientes/area';
import { lerPdfsPublicados } from '@/lib/pdf/publicados';
import { AvisoPedido } from '@/componentes/pedido/AvisoPedido';
import { Cabecalho } from './Cabecalho';
import { Rodape } from './Rodape';

/** O molde das páginas públicas: cabeçalho, aviso do pedido e rodapé. O painel (`/admin`) não usa nada disto. */
export function MoldeDoSite({ children }: { children: ReactNode }) {
  const conteudo = obterConteudo();
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
      >
        Pular para o conteúdo
      </a>
      <Cabecalho linhas={linhasVisiveis(conteudo)} nomeDaLoja={conteudo.config.loja.nome} areaDoCliente={areaDoClienteLigada()} />
      <AvisoPedido />
      <main id="conteudo">{children}</main>
      <Rodape config={conteudo.config} pdfs={lerPdfsPublicados()} />
    </>
  );
}
