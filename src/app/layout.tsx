import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { Cabecalho } from '@/componentes/layout/Cabecalho';
import { Rodape } from '@/componentes/layout/Rodape';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Real Acessórios | Catálogo de atacado', template: '%s | Real Acessórios' },
  description:
    'Catálogo de atacado da Real Acessórios: cintos profissionais, bainhas e coleiras em couro, fabricados em Capinzal/SC desde 1988.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const conteudo = obterConteudo();
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
        >
          Pular para o conteúdo
        </a>
        <Cabecalho linhas={linhasVisiveis(conteudo)} />
        <main id="conteudo">{children}</main>
        <Rodape config={conteudo.config} />
      </body>
    </html>
  );
}
