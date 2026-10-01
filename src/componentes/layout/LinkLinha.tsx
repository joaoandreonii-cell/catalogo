'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Link de uma linha no menu: marca com aria-current a linha da página atual. */
export function LinkLinha({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const atual = usePathname() === href;
  return (
    <Link href={href} aria-current={atual ? 'page' : undefined} className={className}>
      {children}
    </Link>
  );
}
