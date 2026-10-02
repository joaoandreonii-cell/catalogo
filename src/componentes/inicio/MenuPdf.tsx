'use client';

import { useEffect, useRef } from 'react';
import type { PdfIndice } from '@/lib/conteudo/indice';
import { descricaoPdf, urlDoPdf } from '@/lib/pdf/menu';

/**
 * Botão "PDF ↓" da abertura (spec §8.2 e §11): lista os PDFs do build com título, tamanho e data.
 * É um `<details>`, que abre e fecha sem JavaScript; o efeito só fecha com Esc e com clique fora.
 * A lista se posiciona pelo contêiner dos botões (que precisa de `relative`), para caber em 320 px.
 */
export function MenuPdf({ pdfs }: { pdfs: PdfIndice[] }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      const menu = ref.current;
      if (evento.key !== 'Escape' || !menu?.open) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    };
    const aoTocar = (evento: PointerEvent) => {
      const menu = ref.current;
      if (menu?.open && !menu.contains(evento.target as Node)) menu.open = false;
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoTocar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoTocar);
    };
  }, []);

  if (pdfs.length === 0) return null;
  return (
    <details ref={ref}>
      <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-2 border-2 border-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho/5 [&::-webkit-details-marker]:hidden">
        <span className="sr-only">Catálogos em</span> PDF <span aria-hidden="true">↓</span>
      </summary>
      <ul className="absolute left-0 top-full z-30 mt-2 w-full max-w-sm border-t-2 border-marinho bg-papel py-1 shadow-xl">
        {pdfs.map((pdf) => (
          <li key={pdf.arquivo}>
            <a href={urlDoPdf(pdf)} type="application/pdf" className="flex min-h-11 flex-col justify-center px-4 py-2 hover:bg-caramelo-claro">
              <span className="text-sm font-bold text-marinho">{pdf.titulo}</span>{' '}
              <span className="font-mono text-[11px] text-cinza">{descricaoPdf(pdf)}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
