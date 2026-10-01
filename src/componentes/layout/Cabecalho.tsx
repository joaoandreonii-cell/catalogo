import Link from 'next/link';
import { Logo } from '@/componentes/marca/Logo';
import type { LinhaVisivel } from '@/lib/conteudo/consultas';

export function nomeCurto(nome: string): string {
  return nome.replace(/^Linha\s+/i, '');
}

function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; vertical?: boolean }) {
  const item = `flex items-center gap-2 text-sm font-bold uppercase [font-stretch:75%] ${vertical ? 'min-h-11 px-4' : ''}`;
  return (
    <ul className={vertical ? 'flex flex-col' : 'flex items-center gap-7'}>
      {linhas.map(({ linha, numero, emBreve }) => (
        <li key={linha.id}>
          {emBreve ? (
            <span className={`${item} opacity-60`}>
              <span className="font-mono text-[10px] font-normal">{numero}</span> {nomeCurto(linha.nome)}
              <span className="border border-current px-1 font-mono text-[9px] font-normal">em breve</span>
            </span>
          ) : (
            <Link href={`/linha/${linha.id}`} className={`${item} hover:text-white`}>
              <span className="font-mono text-[10px] font-normal opacity-70">{numero}</span> {nomeCurto(linha.nome)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Cabecalho({ linhas }: { linhas: LinhaVisivel[] }) {
  return (
    <header className="sticky top-0 z-40 bg-marinho text-papel">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-4 py-2 sm:px-6">
        <Link href="/" aria-label="Real Acessórios, página inicial" className="shrink-0">
          <Logo variante="clara" className="h-11 w-auto sm:h-12" />
        </Link>
        <nav aria-label="Linhas de produtos" className="hidden md:block">
          <ItensLinhas linhas={linhas} />
        </nav>
        <details className="relative ml-auto md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center border border-papel/40 px-4 font-mono text-xs uppercase">
            Linhas
          </summary>
          <nav aria-label="Linhas de produtos (menu)" className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
            <ItensLinhas linhas={linhas} vertical />
          </nav>
        </details>
      </div>
    </header>
  );
}
