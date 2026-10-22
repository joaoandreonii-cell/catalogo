import Link from 'next/link';
import type { ReactNode } from 'react';
import { SeloNoPedido } from '@/componentes/pedido/SeloNoPedido';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { faixaReferencias, resumoGrade } from '@/lib/grade/resumo';
import { AmostrasCor } from './AmostrasCor';
import { Foto } from './Foto';

/** A seta redonda "ver todos" que a página inicial põe no último cartão da linha. */
export type SetaDoCartao = { href: string; rotulo: string };
type Props = { produto: Produto; categoriaNome: string; cores: Cor[]; nivelTitulo?: 2 | 3; seta?: SetaDoCartao };
export type Informacao = { rotulo: string; valor: ReactNode };

/**
 * Centrada na altura da foto, sobre a borda direita do cartão. No celular passa só 12 px da borda (a margem da página é de
 * 16 px e não pode rolar de lado); do `sm` em diante, metade dela (22 px, numa margem de 24 px).
 */
function Seta({ href, rotulo }: SetaDoCartao) {
  return (
    <Link
      href={href}
      aria-label={rotulo}
      className="absolute -right-6 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-marinho text-papel shadow-lg ring-2 ring-papel hover:bg-amarelo hover:text-marinho sm:-right-[38px]"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
        <path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="square" />
      </svg>
    </Link>
  );
}

export function informacoesDoCartao(produto: Produto, cores: Cor[]): Informacao[] {
  if (!produto.grade.principal) {
    return produto.ficha.slice(0, 2).map((item) => ({ rotulo: item.rotulo, valor: item.valor }));
  }
  const resumo = resumoGrade(produto.grade, cores);
  const lista: Informacao[] = [];
  if (resumo.principal) lista.push({ rotulo: resumo.nomePrincipal ?? '', valor: resumo.principal });
  if (resumo.secundarioTexto) lista.push({ rotulo: produto.grade.secundario?.nome ?? '', valor: resumo.secundarioTexto });
  if (resumo.cores.length > 0) lista.push({ rotulo: 'Cores', valor: <AmostrasCor cores={resumo.cores} sortidas={resumo.sortidas} /> });
  return lista;
}

export function CartaoProduto({ produto, categoriaNome, cores, nivelTitulo = 3, seta }: Props) {
  const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
  const foto = produto.fotos[0];
  const lista = informacoesDoCartao(produto, cores);
  const temGrade = produto.grade.principal !== null;
  return (
    <article className="relative flex h-full flex-col bg-cartao p-3 sm:p-4">
      <div className="mb-3 flex min-h-4 items-start justify-between gap-2 font-mono text-[10px] uppercase leading-tight">
        <span className="font-semibold text-marinho">{faixaReferencias(produto)}</span>
        <span className="text-right text-cinza">{categoriaNome}</span>
      </div>
      <div className="relative">
        <Foto arquivo={foto.arquivo} alt={foto.alt} sizes="(min-width: 1024px) 22vw, 46vw" />
        {seta && <Seta {...seta} />}
      </div>
      <Titulo className="texto-cartao mt-3 line-clamp-2 text-[15px] leading-tight sm:text-base">
        {/* Link esticado: o cartão todo, foto incluída, abre a página do produto. */}
        <Link href={`/p/${produto.id}`} className="after:absolute after:inset-0 hover:underline">
          {produto.nome}
        </Link>
      </Titulo>
      {lista.length > 0 && (
        <dl className="mt-2 grid grid-cols-1 gap-y-0.5 font-mono text-[11px] sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-3 sm:gap-y-1">
          {lista.map((info, i) => (
            <div key={`${info.rotulo}-${i}`} className="contents">
              <dt className="uppercase text-cinza">{info.rotulo}</dt>
              <dd className="mb-1 [overflow-wrap:anywhere] sm:mb-0">{info.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto pt-4">
        <SeloNoPedido produtoId={produto.id} />
        <Link
          href={`/p/${produto.id}#grade`}
          className="relative z-10 block min-h-11 border-[1.5px] border-marinho px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-white"
        >
          {temGrade ? '+ Montar grade' : '+ Adicionar'}
        </Link>
      </div>
    </article>
  );
}
