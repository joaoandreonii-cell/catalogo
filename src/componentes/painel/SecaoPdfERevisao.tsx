'use client';

import { MARCADORES_REVISAR, type MarcadorRevisar } from '@/lib/conteudo/esquemas';
import { AJUDA_PAGINA_INTEIRA, avisosDePdf } from '@/lib/painel/limites-pdf';
import { usaPaginaInteira } from '@/lib/pdf/paginacao';
import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
import type { PropsDaSecao } from './SecaoBasico';

const ROTULO_DO_MARCADOR: Record<MarcadorRevisar, string> = {
  cores: 'Cores',
  medidas: 'Medidas',
  referencia: 'Referências',
  grade: 'Grade',
  ficha: 'Ficha técnica',
  fotos: 'Fotos',
};

/** Seção "PDF" (spec §9.3): "Página inteira no PDF", com o que o PDF aguenta deste produto. */
export function SecaoPdf({ produto, alterar }: PropsDaSecao) {
  const avisos = avisosDePdf(produto);
  const inteira = usaPaginaInteira(produto);
  return (
    <section id="campo-pdfPaginaInteira" aria-labelledby="titulo-pdf" className={CARTAO}>
      <h2 id="titulo-pdf" className={TITULO_DE_SECAO}>
        PDF
      </h2>
      <label htmlFor="campo-pagina-inteira" className="mt-3 flex min-h-11 items-start gap-3 text-sm">
        <input
          id="campo-pagina-inteira"
          type="checkbox"
          checked={produto.pdfPaginaInteira}
          onChange={(e) => alterar((p) => ({ ...p, pdfPaginaInteira: e.target.checked }))}
          aria-describedby="ajuda-pagina-inteira"
          className="mt-0.5 size-5 shrink-0 accent-marinho"
        />
        <strong>Página inteira no PDF</strong>
      </label>
      <p id="ajuda-pagina-inteira" className="text-sm text-cinza">
        {AJUDA_PAGINA_INTEIRA}
      </p>
      <p className="mt-2 font-mono text-xs uppercase text-marinho">{inteira ? 'Neste produto, o PDF usa a página inteira.' : 'Neste produto, o PDF usa meia página.'}</p>
      {avisos.length > 0 && (
        // A região ao vivo fica em volta da lista: com o `role` na própria `ul`, ela deixa de ser lista e os itens ficam soltos.
        <div role="status" className={`${AVISO} mt-3`}>
          <ul className="grid list-disc gap-1 pl-4">
            {avisos.map((aviso) => (
              <li key={aviso.mensagem}>{aviso.mensagem}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Seção "Revisão" (spec §9.3): os marcadores "a revisar", que só o painel mostra. */
export function SecaoRevisao({ produto, alterar }: PropsDaSecao) {
  return (
    <section id="campo-revisar" aria-labelledby="titulo-revisao" className={CARTAO}>
      <h2 id="titulo-revisao" className={TITULO_DE_SECAO}>
        Revisão
      </h2>
      <p className="mt-1 text-sm text-cinza">Marque o que ainda precisa ser conferido. Desmarque quando estiver certo. Os marcadores aparecem só no painel.</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {MARCADORES_REVISAR.map((marcador) => (
          <li key={marcador}>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={produto.revisar.includes(marcador)}
                onChange={(e) =>
                  alterar((p) => ({
                    ...p,
                    revisar: e.target.checked ? MARCADORES_REVISAR.filter((m) => m === marcador || p.revisar.includes(m)) : p.revisar.filter((m) => m !== marcador),
                  }))
                }
                className="size-5 accent-marinho"
              />
              {ROTULO_DO_MARCADOR[marcador]}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
