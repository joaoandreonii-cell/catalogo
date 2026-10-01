import type { ItemFicha } from '@/lib/conteudo/esquemas';

/** Ficha técnica em tabela mono (spec §8.4). */
export function FichaTecnica({ itens }: { itens: ItemFicha[] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="ficha-titulo" className="border-t-2 border-marinho pt-3">
      <h2 id="ficha-titulo" className="texto-secao text-xl text-marinho">
        Ficha técnica
      </h2>
      <table aria-labelledby="ficha-titulo" className="mt-3 w-full border-collapse font-mono text-xs">
        <tbody>
          {itens.map((item, i) => (
            <tr key={i} className="border-b border-borda">
              <th scope="row" className="w-2/5 py-2 pr-3 text-left align-top font-normal uppercase text-cinza">
                {item.rotulo}
              </th>
              <td className="py-2 align-top [overflow-wrap:anywhere]">{item.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
