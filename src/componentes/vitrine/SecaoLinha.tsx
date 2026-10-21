import Link from 'next/link';
import type { LinhaVisivel } from '@/lib/conteudo/consultas';
import type { Categoria, Cor, Produto } from '@/lib/conteudo/esquemas';
import { contagem, plural } from '@/lib/texto/plural';
import { CartaoProduto, type SetaDoCartao } from './CartaoProduto';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from './classes';

type Props = { linhaVisivel: LinhaVisivel; produtos: Produto[]; categorias: Categoria[]; cores: Cor[] };

/** Uma linha na página inicial. Se a linha tem mais produtos do que os mostrados, o último cartão ganha a seta "ver todos". */
export function SecaoLinha({ linhaVisivel, produtos, categorias, cores }: Props) {
  const { linha, numero, quantidade } = linhaVisivel;
  const nomeCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
  const seta: SetaDoCartao | undefined =
    quantidade > produtos.length
      ? { href: `/linha/${linha.id}`, rotulo: `Ver todos os ${quantidade} ${plural(quantidade, 'produto', 'produtos')} da ${linha.nome}` }
      : undefined;
  return (
    <section aria-labelledby={`linha-${linha.id}`} className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`linha-${linha.id}`} className="texto-secao text-3xl text-marinho">
          <span className="mr-2 font-mono text-sm font-normal text-cinza">{numero}</span> {linha.nome}
        </h2>
        <Link href={`/linha/${linha.id}`} className="inline-flex min-h-11 items-center font-mono text-xs uppercase text-marinho hover:underline">
          {contagem(quantidade, 'produto', 'produtos')} — ver todos →
        </Link>
      </div>
      <ul className={`mt-4 ${CLASSE_GRADE_CARTOES}`}>
        {produtos.map((produto, i) => (
          <li key={produto.id} className={CLASSE_CELULA_CARTAO}>
            <CartaoProduto
              produto={produto}
              categoriaNome={nomeCategoria.get(produto.categoria) ?? ''}
              cores={cores}
              seta={i === produtos.length - 1 ? seta : undefined}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
