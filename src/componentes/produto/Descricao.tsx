import { Fragment, type ReactNode } from 'react';
import { blocosDaDescricao, type Trecho } from '@/lib/texto/descricao';

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((trecho, i) => {
    let conteudo: ReactNode = trecho.texto;
    if (trecho.italico) conteudo = <em>{conteudo}</em>;
    if (trecho.negrito) conteudo = <strong className="font-semibold text-tinta">{conteudo}</strong>;
    return <Fragment key={i}>{conteudo}</Fragment>;
  });
}

type Props = { texto: string; nivelDoSubtitulo?: 2 | 3 | 4 };

/**
 * A descrição do produto com os estilos fixos (spec da 7b, §3.3): subtítulos no estilo dos títulos do site (maiúsculas,
 * azul-marinho), listas com marcador, negrito em tinta escura, mais respiro entre as seções e linhas de uns 70 caracteres.
 */
export function Descricao({ texto, nivelDoSubtitulo = 2 }: Props) {
  const Subtitulo = `h${nivelDoSubtitulo}` as const;
  return (
    <div className="max-w-[70ch] leading-relaxed text-tinta/85">
      {blocosDaDescricao(texto).map((bloco, i) => {
        if (bloco.tipo === 'subtitulo') {
          return (
            <Subtitulo key={i} className="texto-secao mt-7 text-lg text-marinho first:mt-0">
              <Trechos trechos={bloco.trechos} />
            </Subtitulo>
          );
        }
        if (bloco.tipo === 'lista') {
          return (
            <ul key={i} className="mt-3 list-disc space-y-1.5 pl-5 marker:text-caramelo first:mt-0">
              {bloco.itens.map((item, j) => (
                <li key={j}>
                  <Trechos trechos={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="mt-3 first:mt-0">
            {bloco.linhas.map((linha, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Trechos trechos={linha} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
