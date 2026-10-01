'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { CLASSE_CELULA_CARTAO, CLASSE_GRADE_CARTOES } from './classes';

type Item = { id: string; categoria: string; no: ReactNode };
type Props = { categorias: { id: string; nome: string }[]; itens: Item[] };

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`min-h-11 border-[1.5px] border-marinho px-4 font-mono text-xs uppercase ${
        ativo ? 'bg-marinho text-white' : 'bg-white/70 text-marinho hover:bg-white'
      }`}
    >
      {children}
    </button>
  );
}

export function GradeFiltravel({ categorias, itens }: Props) {
  const [ativa, setAtiva] = useState<string | null>(null);

  useEffect(() => {
    const daUrl = new URLSearchParams(window.location.search).get('categoria');
    if (daUrl && categorias.some((c) => c.id === daUrl)) setAtiva(daUrl);
  }, [categorias]);

  function escolher(id: string | null) {
    setAtiva(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('categoria', id);
    else url.searchParams.delete('categoria');
    window.history.replaceState(null, '', url);
  }

  const visiveis = ativa ? itens.filter((item) => item.categoria === ativa) : itens;

  return (
    <div>
      {categorias.length > 1 && (
        <div role="group" aria-label="Filtrar por categoria" className="mb-5 flex flex-wrap gap-2">
          <Chip ativo={ativa === null} onClick={() => escolher(null)}>
            Todas
          </Chip>
          {categorias.map((categoria) => (
            <Chip key={categoria.id} ativo={ativa === categoria.id} onClick={() => escolher(categoria.id)}>
              {categoria.nome}
            </Chip>
          ))}
        </div>
      )}
      <ul className={CLASSE_GRADE_CARTOES}>
        {visiveis.map((item) => (
          <li key={item.id} className={CLASSE_CELULA_CARTAO}>
            {item.no}
          </li>
        ))}
      </ul>
    </div>
  );
}
