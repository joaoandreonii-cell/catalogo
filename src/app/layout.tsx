import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { DESCRICAO_PADRAO, TITULO_PADRAO } from '@/lib/site/metadados';
import { urlDoSite } from '@/lib/site/url';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: TITULO_PADRAO, template: '%s | Real Acessórios' },
  description: DESCRICAO_PADRAO,
};

/** Só o `<html>`, as fontes e o fundo. O cabeçalho e o rodapé do site ficam em `(site)/layout.tsx`; o painel tem o dele. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="fundo-tecnico min-h-screen font-sans text-tinta antialiased">{children}</body>
    </html>
  );
}
