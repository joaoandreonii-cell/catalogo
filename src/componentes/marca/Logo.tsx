type Props = { variante: 'azul' | 'clara'; className?: string };

export function Logo({ variante, className = '' }: Props) {
  return (
    <img
      src={variante === 'azul' ? '/marca/logo.svg' : '/marca/logo-clara.svg'}
      alt="Real Acessórios"
      width={130}
      height={120}
      className={className}
    />
  );
}
