import sharp from 'sharp';

/** Converte qualquer imagem para JPG (fundo branco, lado maior ≤ 2000 px, orientação corrigida). */
export async function converterFoto(origem: string, destino: string): Promise<void> {
  await sharp(origem)
    .rotate()
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(destino);
}
