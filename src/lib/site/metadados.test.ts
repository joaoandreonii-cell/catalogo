import { describe, expect, it } from 'vitest';
import { DESCRICAO_PADRAO, imagemOg, metadadosDaPagina, NOME_SITE, TITULO_PADRAO } from './metadados';

describe('imagemOg', () => {
  it('usa a variante -og.jpg com o tamanho real gerado pelo pipeline (até 1200 px de largura)', () => {
    const foto = { arquivo: 'coleira-1a2b3c4d.jpg', alt: 'Coleira' };
    expect(imagemOg(foto, { largura: 1000, altura: 1000 })).toEqual({
      url: '/img/coleira-1a2b3c4d-og.jpg',
      largura: 1000,
      altura: 1000,
      alt: 'Coleira',
    });
    expect(imagemOg(foto, { largura: 3000, altura: 2000 })).toMatchObject({ largura: 1200, altura: 800 });
    expect(imagemOg(foto, { largura: 800, altura: 1200 })).toMatchObject({ largura: 800, altura: 1200 });
  });
});

describe('metadadosDaPagina', () => {
  const imagem = { url: '/img/coleira-1a2b3c4d-og.jpg', largura: 1000, altura: 1000, alt: 'Coleira' };

  it('monta título, descrição, endereço canônico e Open Graph com a foto', () => {
    expect(metadadosDaPagina({ titulo: 'Coleira Teste', descricao: 'Coleira de teste.', caminho: '/p/coleira-teste', imagem })).toEqual({
      title: 'Coleira Teste',
      description: 'Coleira de teste.',
      alternates: { canonical: '/p/coleira-teste' },
      openGraph: {
        type: 'website',
        locale: 'pt_BR',
        siteName: NOME_SITE,
        url: '/p/coleira-teste',
        title: 'Coleira Teste',
        description: 'Coleira de teste.',
        images: [{ url: '/img/coleira-1a2b3c4d-og.jpg', width: 1000, height: 1000, alt: 'Coleira' }],
      },
    });
  });

  it('sem título próprio, não define title e usa o título padrão no Open Graph', () => {
    const meta = metadadosDaPagina({ descricao: DESCRICAO_PADRAO, caminho: '/', imagem: null });
    expect(meta).not.toHaveProperty('title');
    expect(meta.openGraph).toMatchObject({ title: TITULO_PADRAO, images: [] });
  });
});
