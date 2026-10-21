/**
 * Os logos que o `npm run logos` gera de assets/marca/logo-pacce.pdf, com o tamanho de cada um em px (o do viewBox,
 * arredondado). A compacta é só o oval com PACCE; a completa tem "COLEIRAS & ACESSÓRIOS" embaixo, para fundo claro.
 */
export const LOGOS = {
  compacta: { src: '/marca/logo.svg', largura: 153, altura: 59 },
  completa: { src: '/marca/logo-completo.svg', largura: 155, altura: 70 },
} as const;

type Props = { variante: keyof typeof LOGOS; className?: string };

/**
 * O logo é decorativo (`alt=""`): quem dá o nome é o que está em volta, como o link "<loja>, página inicial" do cabeçalho,
 * que sai de Configurações. Assim nenhum nome de marca fica escrito no código.
 */
export function Logo({ variante, className = '' }: Props) {
  const { src, largura, altura } = LOGOS[variante];
  return <img src={src} alt="" width={largura} height={altura} className={className} />;
}
