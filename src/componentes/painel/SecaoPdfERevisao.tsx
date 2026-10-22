'use client';

import { MARCADORES_REVISAR, type MarcadorRevisar } from '@/lib/conteudo/esquemas';
import { avisosDePdf } from '@/lib/painel/limites-pdf';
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

/** Seção "PDF" (spec da 7c, §4.3): cada produto tem a sua página no PDF; aqui ficam os avisos do que pode não caber nela. */
export function SecaoPdf({ produto }: PropsDaSecao) {
  const avisos = avisosDePdf(produto);
  return (
    <section id="secao-pdf" aria-labelledby="titulo-pdf" className={CARTAO}>
      <h2 id="titulo-pdf" className={TITULO_DE_SECAO}>
        PDF
      </h2>
      <p className="mt-1 text-sm text-cinza">No PDF, cada produto tem uma página só dele. O que não couber continua na página seguinte.</p>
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
