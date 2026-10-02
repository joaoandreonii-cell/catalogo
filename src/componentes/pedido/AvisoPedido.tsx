'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { reconciliar, textoRemocao, type Remocao } from '@/lib/pedido/reconciliar';

/**
 * Reconciliação do pedido (spec §8.7): ao carregar qualquer página com pedido, compara com o `/catalogo.json`, grava
 * o pedido corrigido e mostra o que saiu. Sem pedido, não baixa nada. O layout não remonta nas navegações internas, então
 * a conferência volta a rodar a cada página até dar certo: se o catálogo falhar, tenta de novo na próxima.
 */
export function AvisoPedido() {
  const [remocoes, setRemocoes] = useState<Remocao[]>([]);
  const caminho = usePathname();
  const conferido = useRef(false);

  useEffect(() => {
    if (conferido.current || armazemPedido.obter().itens.length === 0) return;
    let ativo = true;
    carregarIndice().then(
      (indice) => {
        if (!ativo) return;
        conferido.current = true;
        let encontradas: Remocao[] = [];
        armazemPedido.atualizar((pedido) => {
          const resultado = reconciliar(pedido, indice.produtos);
          encontradas = resultado.remocoes;
          return resultado.pedido;
        });
        if (encontradas.length > 0) setRemocoes(encontradas);
      },
      () => {},
    );
    return () => {
      ativo = false;
    };
  }, [caminho]);

  const fechar = () => setRemocoes([]);

  return (
    <div role="status">
      {remocoes.length > 0 && (
        <div className="border-b-2 border-caramelo bg-caramelo-claro">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
            <p className="font-mono text-xs font-semibold uppercase text-caramelo-acao">Atualizamos seu pedido</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {remocoes.map((r) => (
                <li key={r.produtoId}>{textoRemocao(r)}</li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link
                href="/pedido"
                onClick={fechar}
                className="inline-flex min-h-11 items-center border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
              >
                Ver pedido
              </Link>
              <button type="button" onClick={fechar} className="min-h-11 px-4 font-mono text-xs uppercase text-marinho underline">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
