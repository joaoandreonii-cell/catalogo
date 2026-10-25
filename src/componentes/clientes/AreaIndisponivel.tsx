import Link from 'next/link';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { LINK } from './classes';

/** O que as páginas da área do cliente mostram enquanto ela não foi ligada (sem a chave do Turnstile no build). */
export function AreaIndisponivel({ whatsapp }: { whatsapp: string }) {
  return (
    <div className="mt-6 max-w-[60ch] space-y-3 text-lg">
      <p>A área do cliente ainda não está disponível.</p>
      <p className="text-base">
        Para fazer um pedido, monte no{' '}
        <Link href="/" className={LINK}>
          catálogo
        </Link>{' '}
        e envie pelo WhatsApp. Dúvidas,{' '}
        <a href={linkWhatsApp(whatsapp)} className={LINK}>
          fale com a loja pelo WhatsApp
        </a>
        .
      </p>
    </div>
  );
}
