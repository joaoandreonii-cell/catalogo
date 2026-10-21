import type { ProdutoIndice } from '../conteudo/indice';
import { normalizar } from './normalizar';

export type ResultadoBusca = {
  produto: ProdutoIndice;
  variacao: { rotulo: string; ref: string } | null;
  href: string;
};

type Achado = ResultadoBusca & { peso: number; ordem: number };

const LIMITE_PADRAO = 12;

/**
 * Busca no índice público (spec §8.6). Nome, categoria, linha, valores da ficha e nomes das variantes casam por trecho;
 * referências casam pelo começo. Uma referência de variação vira resultado da própria variação.
 */
export function buscar(produtos: readonly ProdutoIndice[], consulta: string, limite = LIMITE_PADRAO): ResultadoBusca[] {
  const termos = normalizar(consulta).split(' ').filter(Boolean);
  if (termos.length === 0) return [];
  const achados: Achado[] = [];

  produtos.forEach((produto, ordem) => {
    // Os nomes das variantes (a cinta de um cinto) são o que o cartão mostra: quem os procura tem de achar o produto.
    const nomesDasVariantes = produto.principal?.tipo === 'texto' ? produto.principal.valores.map((v) => v.rotulo) : [];
    const texto = normalizar([produto.nome, produto.categoria.nome, produto.linha.nome, ...produto.ficha, ...nomesDasVariantes].join(' '));
    const refGeral = produto.ref ? normalizar(produto.ref) : null;
    const casaNoProduto = (t: string) => texto.includes(t) || (refGeral?.startsWith(t) ?? false);

    const variacoes = (produto.principal?.valores ?? []).flatMap((v) =>
      v.ref ? [{ rotulo: v.rotulo, ref: v.ref, normalizada: normalizar(v.ref) }] : [],
    );
    const porVariacao = variacoes.filter(
      (v) => termos.some((t) => v.normalizada.startsWith(t)) && termos.every((t) => v.normalizada.startsWith(t) || casaNoProduto(t)),
    );
    if (porVariacao.length > 0) {
      for (const v of porVariacao) {
        achados.push({
          produto,
          variacao: { rotulo: v.rotulo, ref: v.ref },
          href: `/p/${produto.id}?ref=${encodeURIComponent(v.ref)}`,
          peso: termos.includes(v.normalizada) ? 0 : 1,
          ordem,
        });
      }
      return;
    }

    if (!termos.every(casaNoProduto)) return;
    const nome = normalizar(produto.nome);
    let peso = 3;
    if (refGeral !== null && termos.includes(refGeral)) peso = 0;
    else if (refGeral !== null && termos.some((t) => refGeral.startsWith(t))) peso = 1;
    else if (termos.every((t) => nome.includes(t))) peso = 2;
    achados.push({ produto, variacao: null, href: `/p/${produto.id}`, peso, ordem });
  });

  return achados
    .sort((a, b) => a.peso - b.peso || a.ordem - b.ordem)
    .slice(0, limite)
    .map(({ produto, variacao, href }) => ({ produto, variacao, href }));
}
