import { srcSetWebp, urlWebp } from '@/lib/imagens/variantes';

type Props = {
  arquivo: string;
  alt: string;
  sizes: string;
  proporcao?: '4/3' | '1/1';
  prioridade?: boolean;
  className?: string;
};

/** Foto de produto: o fundo branco das fotos "some" no tom do contêiner (multiply), spec §7.4. */
export function Foto({ arquivo, alt, sizes, proporcao = '4/3', prioridade = false, className = '' }: Props) {
  const aspecto = proporcao === '1/1' ? 'aspect-square' : 'aspect-[4/3]';
  return (
    <div className={`relative overflow-hidden bg-fundo-foto ${aspecto} ${className}`}>
      <img
        src={urlWebp(arquivo, 800)}
        srcSet={srcSetWebp(arquivo)}
        sizes={sizes}
        alt={alt}
        loading={prioridade ? 'eager' : 'lazy'}
        fetchPriority={prioridade ? 'high' : 'auto'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover mix-blend-multiply"
      />
    </div>
  );
}
