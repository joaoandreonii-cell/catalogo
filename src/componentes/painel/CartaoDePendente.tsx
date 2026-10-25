import type { ClienteDoPainel } from '@/lib/api/tipos';
import { dadosParaMostrar, enderecoEmLinha } from '@/lib/clientes/dados';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO } from './classes';

type Props = {
  cliente: ClienteDoPainel;
  /** As razões sociais dos outros clientes com o mesmo CNPJ. */
  repetido: string[];
  ocupado: boolean;
  aoAprovar: (categoria: CategoriaDePreco) => void;
  aoRecusar: () => void;
  /** Abre a ficha para corrigir os dados antes de aprovar (sem ela, o botão não aparece). */
  aoCorrigir?: () => void;
};

const TERMO = 'font-mono text-[11px] uppercase text-cinza sm:pt-0.5';

/** Um pedido de cadastro esperando a loja (spec da fase 8, §7.5): todos os dados, o aviso de CNPJ repetido e as decisões. */
export function CartaoDePendente({ cliente, repetido, ocupado, aoAprovar, aoRecusar, aoCorrigir }: Props) {
  const d = dadosParaMostrar(cliente.dados);
  const titulo = `pendente-${cliente.id}`;
  return (
    <article aria-labelledby={titulo} className={CARTAO}>
      <h3 id={titulo} className="text-lg font-bold text-marinho [overflow-wrap:anywhere]">
        {d.razaoSocial}
      </h3>
      {d.nomeFantasia && <p className="text-sm">{d.nomeFantasia}</p>}
      <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
        <dt className={TERMO}>CNPJ</dt>
        <dd className="font-mono">{d.cnpj}</dd>
        <dt className={TERMO}>Contato</dt>
        <dd>{d.contato}</dd>
        <dt className={TERMO}>E-mail</dt>
        <dd className="[overflow-wrap:anywhere]">{d.email}</dd>
        <dt className={TERMO}>Endereço</dt>
        <dd>{enderecoEmLinha(cliente.dados)}</dd>
        <dt className={TERMO}>Pedido em</dt>
        <dd>{dataHoraCurta(new Date(cliente.criadoEm))}</dd>
      </dl>
      {repetido.length > 0 && <p className={`${AVISO} mt-3`}>CNPJ já cadastrado em {repetido.join(', ')}.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIAS_DE_PRECO.map((categoria) => (
          <button key={categoria} type="button" disabled={ocupado} onClick={() => aoAprovar(categoria)} className={BOTAO_PRIMARIO}>
            Aprovar como {NOME_DA_CATEGORIA[categoria]}
          </button>
        ))}
        {aoCorrigir && (
          <button type="button" disabled={ocupado} onClick={aoCorrigir} className={BOTAO_SECUNDARIO}>
            Corrigir dados
          </button>
        )}
        <button type="button" disabled={ocupado} onClick={aoRecusar} className={BOTAO_PERIGO}>
          Recusar…
        </button>
      </div>
    </article>
  );
}
