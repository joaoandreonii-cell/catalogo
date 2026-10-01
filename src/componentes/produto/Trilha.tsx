import Link from 'next/link';

type Props = { linha: { id: string; nome: string }; categoria: { id: string; nome: string }; nome: string };

const CLASSE_LINK = 'inline-flex min-h-11 items-center text-marinho hover:underline';

/** Trilha da página de produto (spec §8.4): linha / categoria / nome. */
export function Trilha({ linha, categoria, nome }: Props) {
  return (
    <nav aria-label="Trilha" className="font-mono text-[11px] uppercase">
      <ol className="flex flex-wrap items-center gap-x-2 text-cinza">
        <li>
          <Link href={`/linha/${linha.id}`} className={CLASSE_LINK}>
            {linha.nome}
          </Link>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true">/</span>
          <Link href={`/linha/${linha.id}?categoria=${categoria.id}`} className={CLASSE_LINK}>
            {categoria.nome}
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="py-3 text-tinta [overflow-wrap:anywhere]">
            {nome}
          </span>
        </li>
      </ol>
    </nav>
  );
}
