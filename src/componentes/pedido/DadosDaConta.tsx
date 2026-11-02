import Link from 'next/link';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { formatarCnpj } from '@/lib/pedido/cnpj';

const ROTULO = 'font-mono text-[11px] uppercase text-cinza';
const VALOR = 'mt-0.5 text-base [overflow-wrap:anywhere]';

/**
 * "Dados da sua conta" no pedido de quem entrou (spec da fase 8, §7.7): só para leitura. São os que a mensagem do WhatsApp usa
 * (o endereço não vai nela). Para mudar algum, a pessoa vai a Minha conta.
 */
export function DadosDaConta({ conta }: { conta: DadosDoCliente }) {
  return (
    <div>
      <dl className="grid gap-3">
        <div>
          <dt className={ROTULO}>Razão social</dt>
          <dd className={VALOR}>{conta.razaoSocial}</dd>
        </div>
        {conta.nomeFantasia && (
          <div>
            <dt className={ROTULO}>Nome fantasia</dt>
            <dd className={VALOR}>{conta.nomeFantasia}</dd>
          </div>
        )}
        <div>
          <dt className={ROTULO}>CNPJ</dt>
          <dd className={`${VALOR} font-mono`}>{formatarCnpj(conta.cnpj)}</dd>
        </div>
        <div>
          <dt className={ROTULO}>Cidade</dt>
          <dd className={VALOR}>
            {conta.cidade}/{conta.uf}
          </dd>
        </div>
        <div>
          <dt className={ROTULO}>Contato</dt>
          <dd className={VALOR}>{conta.contato}</dd>
        </div>
      </dl>
      <Link href="/conta" className="mt-2 inline-flex min-h-11 items-center font-semibold text-marinho underline">
        Alterar em Minha conta
      </Link>
    </div>
  );
}
