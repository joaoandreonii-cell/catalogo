import { AmostrasCor } from '@/componentes/vitrine/AmostrasCor';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { resumoGrade } from '@/lib/grade/resumo';

type Props = { produto: Produto; cores: Cor[]; whatsapp: string };

/**
 * Lugar da grade de pedido: é a âncora #grade dos cartões. Até a fase 3, mostra as variações do
 * produto e o WhatsApp da loja; a fase 3 troca o conteúdo pela grade (planilha e sanfona).
 */
export function SecaoGrade({ produto, cores, whatsapp }: Props) {
  const { principal, secundario } = produto.grade;
  const resumo = resumoGrade(produto.grade, cores);
  return (
    <section id="grade" aria-labelledby="grade-titulo" className="scroll-mt-20 border-t-2 border-marinho bg-cartao p-4 sm:p-6">
      <h2 id="grade-titulo" className="texto-secao text-2xl text-marinho">
        Grade de pedido
      </h2>
      {principal ? (
        <dl className="mt-4 grid gap-x-6 gap-y-2 font-mono text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
          {resumo.principal && (
            <div className="contents">
              <dt className="uppercase text-cinza">{principal.nome}</dt>
              <dd className="[overflow-wrap:anywhere]">{resumo.principal}</dd>
            </div>
          )}
          {secundario && resumo.secundarioTexto && (
            <div className="contents">
              <dt className="uppercase text-cinza">{secundario.nome}</dt>
              <dd className="[overflow-wrap:anywhere]">{resumo.secundarioTexto}</dd>
            </div>
          )}
          {resumo.cores.length > 0 && (
            <div className="contents">
              <dt className="uppercase text-cinza">Cores</dt>
              <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <AmostrasCor cores={resumo.cores} tamanho="medio" />
                <span>{resumo.cores.map((c) => c.nome).join(' · ')}</span>
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 font-mono text-xs uppercase text-cinza">Sem variações de tamanho ou cor.</p>
      )}
      <p className="mt-5 max-w-xl text-sm">Para pedir este produto, fale com a loja pelo WhatsApp.</p>
      <a
        href={`https://wa.me/${whatsapp}`}
        className="mt-4 inline-flex min-h-11 items-center bg-caramelo-acao px-5 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
      >
        Falar no WhatsApp →
      </a>
    </section>
  );
}
