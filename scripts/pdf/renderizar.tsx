import { Document, renderToBuffer } from '@react-pdf/renderer';
import type { DocumentoPdf } from '../../src/lib/pdf/documento';
import { Abertura, Capa, Contracapa } from './capas';
import { registrarFontes } from './fontes';
import type { RecursosPdf } from './fotos-pdf';
import { PaginaProdutos } from './produtos';

export function CatalogoPdf({ doc, recursos }: { doc: DocumentoPdf; recursos: RecursosPdf }) {
  return (
    <Document
      title={doc.titulo}
      author={doc.loja}
      creator={doc.loja}
      producer={doc.loja}
      language="pt-BR"
      creationDate={doc.geradoEm}
      modificationDate={doc.geradoEm}
    >
      {doc.paginas.map((pagina) => {
        switch (pagina.tipo) {
          case 'capa':
            return <Capa key={pagina.numero} doc={doc} recursos={recursos} />;
          case 'abertura':
            return <Abertura key={pagina.numero} pagina={pagina} doc={doc} recursos={recursos} />;
          case 'produtos':
            return <PaginaProdutos key={pagina.numero} pagina={pagina} doc={doc} recursos={recursos} />;
          case 'contracapa':
            return <Contracapa key={pagina.numero} doc={doc} />;
        }
      })}
    </Document>
  );
}

/** Desenha o documento num PDF em memória. */
export async function renderizarPdf(doc: DocumentoPdf, recursos: RecursosPdf): Promise<Buffer> {
  registrarFontes();
  return renderToBuffer(<CatalogoPdf doc={doc} recursos={recursos} />);
}
