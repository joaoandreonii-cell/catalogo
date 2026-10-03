'use client';

import { useMemo, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Conteudo } from '@/lib/conteudo/esquemas';
import { CAMPO, ERRO, ROTULO } from './classes';

export type DadosDoNovoProduto = { nome: string; linha: string; categoria: string };

type Props = { aberto: boolean; conteudo: Conteudo; aoCriar: (dados: DadosDoNovoProduto) => void; aoFechar: () => void };

/** "Novo produto" (spec §9.3): o nome, a linha e a categoria; o resto a pessoa preenche no editor. O id nasce do nome e não muda. */
export function DialogoNovoProduto({ aberto, conteudo, aoCriar, aoFechar }: Props) {
  const linhas = useMemo(() => conteudo.linhas.filter((l) => conteudo.categorias.some((c) => c.linha === l.id)), [conteudo]);
  const [nome, setNome] = useState('');
  const [linha, setLinha] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tentou, setTentou] = useState(false);
  const categorias = conteudo.categorias.filter((c) => c.linha === linha);
  const faltando = nome.trim() === '' || linha === '' || categoria === '';

  function criar() {
    setTentou(true);
    if (faltando) return;
    aoCriar({ nome: nome.trim(), linha, categoria });
    setNome('');
    setLinha('');
    setCategoria('');
    setTentou(false);
  }

  return (
    <DialogoConfirmacao aberto={aberto} titulo="Novo produto" confirmar="Criar produto" aoConfirmar={criar} aoFechar={aoFechar}>
      <div>
        <label htmlFor="novo-nome" className={ROTULO}>
          Nome do produto
        </label>
        <input id="novo-nome" value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={tentou && nome.trim() === '' ? true : undefined} className={CAMPO} />
      </div>
      <div>
        <label htmlFor="novo-linha" className={ROTULO}>
          Linha
        </label>
        <select
          id="novo-linha"
          value={linha}
          onChange={(e) => {
            setLinha(e.target.value);
            setCategoria('');
          }}
          aria-invalid={tentou && linha === '' ? true : undefined}
          className={CAMPO}
        >
          <option value="">Escolha a linha</option>
          {linhas.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="novo-categoria" className={ROTULO}>
          Categoria
        </label>
        <select
          id="novo-categoria"
          value={categoria}
          disabled={linha === ''}
          onChange={(e) => setCategoria(e.target.value)}
          aria-invalid={tentou && categoria === '' ? true : undefined}
          className={CAMPO}
        >
          <option value="">{linha === '' ? 'Escolha a linha antes' : 'Escolha a categoria'}</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>
      {tentou && faltando && (
        <p role="alert" className={ERRO}>
          Preencha o nome e escolha a linha e a categoria.
        </p>
      )}
    </DialogoConfirmacao>
  );
}
