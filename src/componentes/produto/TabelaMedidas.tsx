import type { Medidas } from '@/lib/grade/medidas';

type Props = { medidas: Medidas; refDestacada: string | null };

const CELULA = 'py-2 pr-3 text-left';

/**
 * Tabela de medidas (spec §8.4): colunas Valor · Ref. · Medida, a mesma ordem do PDF. Sem medida nenhuma (as variantes de
 * cinta, cada uma com a sua REF), ela se chama "Referências".
 */
export function TabelaMedidas({ medidas, refDestacada }: Props) {
  return (
    <section aria-labelledby="medidas-titulo" className="border-t-2 border-marinho pt-3">
      <h2 id="medidas-titulo" className="texto-secao text-xl text-marinho">
        {medidas.temMedida ? 'Medidas' : 'Referências'}
      </h2>
      <table aria-labelledby="medidas-titulo" className="mt-3 w-full border-collapse font-mono text-xs">
        <thead>
          <tr className="border-b-2 border-marinho uppercase text-cinza">
            <th scope="col" className={`${CELULA} font-normal`}>
              {medidas.nomeEixo}
            </th>
            {medidas.temRef && (
              <th scope="col" className={`${CELULA} font-normal`}>
                Ref.
              </th>
            )}
            {medidas.temMedida && (
              <th scope="col" className={`${CELULA} font-normal`}>
                Medida
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {medidas.linhas.map((linha) => {
            const destacada = refDestacada !== null && linha.ref === refDestacada;
            return (
              <tr
                key={linha.id}
                aria-current={destacada ? 'true' : undefined}
                className={`border-b border-borda ${destacada ? 'bg-caramelo-claro font-semibold' : ''}`}
              >
                <th scope="row" className={`${CELULA} font-semibold text-marinho`}>
                  {linha.rotulo}
                </th>
                {medidas.temRef && <td className={CELULA}>{linha.ref ?? '—'}</td>}
                {medidas.temMedida && <td className={CELULA}>{linha.medida ?? '—'}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
