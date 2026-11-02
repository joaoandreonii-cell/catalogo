import { useEffect, useSyncExternalStore } from 'react';
import { armazemDaArea, type AreaDoCliente, type ArmazemDaArea } from '@/lib/clientes/area-na-memoria';

type Opcoes = {
  /** A página do pedido renova sempre que abre: a mensagem do WhatsApp sai com os preços e os dados de agora. */
  renovar?: boolean;
  /** Só para testes. */
  armazem?: ArmazemDaArea;
};

/**
 * Os preços e a conta de quem entrou, da memória da página (spec da fase 8, §7.7). Quem não entrou é `anonimo` e a página não
 * chama a API; quem entrou dispara a busca ao abrir a página.
 */
export function useAreaDoCliente({ renovar = false, armazem = armazemDaArea }: Opcoes = {}): AreaDoCliente {
  const area = useSyncExternalStore(armazem.assinar, armazem.obter, armazem.obterServidor);
  const entrou = area.estado !== 'anonimo';
  useEffect(() => {
    if (entrou) void armazem.carregar({ renovar });
  }, [armazem, entrou, renovar]);
  return area;
}
