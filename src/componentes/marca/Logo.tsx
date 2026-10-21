type Props = { variante: 'azul' | 'clara'; className?: string };

/**
 * O logo é decorativo (`alt=""`): quem dá o nome é o que está em volta, como o link "<loja>, página inicial" do cabeçalho,
 * que sai de Configurações. Assim nenhum nome de marca fica escrito no código.
 */
export function Logo({ variante, className = '' }: Props) {
  return (
    <img
      src={variante === 'azul' ? '/marca/logo.svg' : '/marca/logo-clara.svg'}
      alt=""
      width={130}
      height={120}
      className={className}
    />
  );
}
