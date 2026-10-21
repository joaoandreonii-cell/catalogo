import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { textosDoSite } from '@/lib/site/metadados';
import { urlDoSite } from '@/lib/site/url';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

/** O nome da loja nos títulos ("Pedido | <loja>") vem de Configurações, lido no build. */
export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    metadataBase: new URL(urlDoSite()),
    title: { default: textos.tituloPadrao, template: `%s | ${textos.nome}` },
    description: textos.descricaoPadrao,
  };
}

/** Só o `<html>`, as fontes e o fundo. O cabeçalho e o rodapé do site ficam em `(site)/layout.tsx`; o painel tem o dele. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">{children}</body>
    </html>
  );
}
