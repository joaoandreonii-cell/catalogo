import { urlWebp } from '@/lib/imagens/variantes';

type Props = { arquivo: string | null; tamanho?: 'size-8' | 'size-11' };

/**
 * A miniatura da foto ligada a uma variante, na linha da grade (spec da 7b, §3.1). Sem foto, a caixa fica vazia, só para
 * os rótulos das linhas continuarem alinhados. É decorativa: o nome da variante já está escrito ao lado.
 */
export function Miniatura({ arquivo, tamanho = 'size-11' }: Props) {
  return (
    <span aria-hidden="true" className={`${tamanho} block shrink-0 overflow-hidden ${arquivo ? 'bg-fundo-foto' : ''}`}>
      {arquivo && <img src={urlWebp(arquivo, 400)} alt="" loading="lazy" decoding="async" className="size-full object-cover mix-blend-multiply" />}
    </span>
  );
}
