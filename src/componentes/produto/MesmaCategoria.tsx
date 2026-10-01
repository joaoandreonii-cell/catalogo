import { CartaoProduto } from '@/componentes/vitrine/CartaoProduto';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from '@/componentes/vitrine/classes';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';

type Props = { produtos: Produto[]; categoriaNome: string; cores: Cor[] };

/** Seção "Mesma categoria" da página de produto (spec §8.4): até 4 cartões. */
export function MesmaCategoria({ produtos, categoriaNome, cores }: Props) {
  if (produtos.length === 0) return null;
  return (
    <section aria-labelledby="mesma-categoria" className="mt-14">
      <h2 id="mesma-categoria" className="texto-secao text-3xl text-marinho">
        Mesma categoria
      </h2>
      <ul className={`mt-4 ${CLASSE_GRADE_CARTOES}`}>
        {produtos.map((produto) => (
          <li key={produto.id} className={CLASSE_CELULA_CARTAO}>
            <CartaoProduto produto={produto} categoriaNome={categoriaNome} cores={cores} />
          </li>
        ))}
      </ul>
    </section>
  );
}
