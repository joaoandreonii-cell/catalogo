import type { AreaDoCliente } from '@/lib/clientes/area-na-memoria';

type Props = { area: AreaDoCliente; aoTentar: () => void; className?: string };

/**
 * O que a página diz a quem entrou enquanto os preços não chegam, ou quando não chegaram (spec da fase 8, §7.7). Quem não entrou
 * não vê nada, e com os preços na memória também não: a página só mostra os valores.
 */
export function AvisoDosPrecos({ area, aoTentar, className = '' }: Props) {
  if (area.estado === 'carregando') {
    return (
      <p role="status" className={`font-mono text-xs uppercase text-cinza ${className}`}>
        Carregando os seus preços…
      </p>
    );
  }
  if (area.estado === 'erro') {
    return (
      <div role="alert" className={`border-l-4 border-erro bg-white/70 px-3 py-2 text-sm ${className}`}>
        <p>Não foi possível carregar os seus preços. Sem eles, a página e o pedido seguem sem valores.</p>
        <button type="button" onClick={aoTentar} className="mt-1 inline-flex min-h-11 items-center font-semibold text-marinho underline">
          Tentar de novo
        </button>
      </div>
    );
  }
  return null;
}
