import type { Config } from '@/lib/conteudo/esquemas';

const PASSOS = [
  'Escolha os produtos do catálogo.',
  'Monte a grade de tamanhos e cores de cada produto.',
  'Envie o pedido pelo WhatsApp. A loja responde com preços e condições.',
];

export function Rodape({ config }: { config: Config }) {
  const { loja } = config;
  return (
    <footer className="fundo-tecnico-escuro mt-16 text-papel">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <section aria-labelledby="rodape-como-pedir">
          <h2 id="rodape-como-pedir" className="texto-secao text-3xl">
            Como fazer seu <span className="text-caramelo-luz">pedido</span>
          </h2>
          <ol className="mt-5 space-y-3 text-sm">
            {PASSOS.map((passo, i) => (
              <li key={passo} className="flex gap-3">
                <span className="font-mono text-caramelo-luz">{String(i + 1).padStart(2, '0')}</span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="rodape-contato">
          <h2 id="rodape-contato" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            Contato
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={`https://wa.me/${loja.whatsapp}`}>
                WhatsApp {loja.telefone}
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={`mailto:${loja.email}`}>
                {loja.email}
              </a>
            </li>
            <li className="text-papel/80">{loja.endereco}</li>
          </ul>
        </section>
        <section aria-labelledby="rodape-marca">
          <h2 id="rodape-marca" className="font-mono text-xs uppercase tracking-wider text-papel/75">
            {loja.nome}
          </h2>
          <p className="mt-3 text-sm text-papel/80">Fabricação própria em couro desde {loja.fundacao}.</p>
          <ul className="mt-3 flex gap-4 text-sm">
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={loja.instagram}>
                Instagram
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center hover:underline" href={loja.facebook}>
                Facebook
              </a>
            </li>
          </ul>
        </section>
      </div>
    </footer>
  );
}
