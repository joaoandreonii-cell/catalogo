import { describe, expect, it } from 'vitest';
import { baseFoto, srcSetWebp, urlOg, urlWebp } from './variantes';

describe('variantes de foto', () => {
  it('monta as URLs a partir do nome do arquivo', () => {
    expect(baseFoto('coleira-1a2b3c4d.jpg')).toBe('coleira-1a2b3c4d');
    expect(urlWebp('coleira-1a2b3c4d.jpg', 800)).toBe('/img/coleira-1a2b3c4d-800.webp');
    expect(urlOg('coleira-1a2b3c4d.jpg')).toBe('/img/coleira-1a2b3c4d-og.jpg');
  });

  it('monta o srcset com as três larguras', () => {
    expect(srcSetWebp('coleira-1a2b3c4d.jpg')).toBe(
      '/img/coleira-1a2b3c4d-400.webp 400w, /img/coleira-1a2b3c4d-800.webp 800w, /img/coleira-1a2b3c4d-1200.webp 1200w',
    );
  });
});
