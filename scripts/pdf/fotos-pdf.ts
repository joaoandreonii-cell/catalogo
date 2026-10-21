import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { CORES_PDF } from '../../src/lib/pdf/tokens';

/** Spec §11: JPG de até 1200 px, qualidade 80, com o fundo pré-composto em multiply sobre o fundo das fotos. */
export const LARGURA_FOTO_PDF = 1200;
export const QUALIDADE_FOTO_PDF = 80;
/** O logo da capa (o completo, com o subtítulo creme) vira PNG: o PDF não desenha o SVG do logo. */
export const LARGURA_LOGO_PDF = 600;

/**
 * Pré-compõe a foto como o site faz com `mix-blend-mode: multiply` (spec §7.4): o branco vira a cor do
 * fundo das fotos e o resto escurece na mesma proporção.
 */
export async function gerarFotoPdf(origem: string, destino: string): Promise<void> {
  const { data, info } = await sharp(origem)
    .rotate()
    .resize({ width: LARGURA_FOTO_PDF, withoutEnlargement: true })
    .removeAlpha()
    .toBuffer({ resolveWithObject: true });
  await sharp(data)
    .composite([{ input: { create: { width: info.width, height: info.height, channels: 3, background: CORES_PDF.fundoFoto } }, blend: 'multiply' }])
    .jpeg({ quality: QUALIDADE_FOTO_PDF, mozjpeg: true })
    .toFile(destino);
}

/** Prepara as fotos do PDF numa pasta de cache, refazendo só as que mudaram. Devolve os arquivos prontos. */
export async function prepararFotosPdf(fotosDir: string, destinoDir: string): Promise<string[]> {
  fs.mkdirSync(destinoDir, { recursive: true });
  const arquivos = fs.existsSync(fotosDir) ? fs.readdirSync(fotosDir).filter((f) => f.endsWith('.jpg')).sort() : [];
  for (const arquivo of arquivos) {
    const origem = path.join(fotosDir, arquivo);
    const destino = path.join(destinoDir, arquivo);
    const emDia = fs.existsSync(destino) && fs.statSync(destino).mtimeMs >= fs.statSync(origem).mtimeMs;
    if (!emDia) await gerarFotoPdf(origem, destino);
  }
  return arquivos;
}

export async function gerarLogoPdf(svg: string, destino: string): Promise<void> {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  await sharp(svg, { density: 300 }).resize({ width: LARGURA_LOGO_PDF }).png().toFile(destino);
}

/** Arquivos que o PDF usa: as fotos pré-compostas e o logo da capa em PNG. */
export type RecursosPdf = { fotosDir: string; logo: string };

/**
 * Endereço de um arquivo local para o `<Image>` do react-pdf. Tem de ser `file://`: um caminho do Windows
 * ("C:\…") parece uma URL com protocolo "c:" e o react-pdf tenta baixá-lo da rede.
 */
export const srcDoArquivo = (caminho: string) => pathToFileURL(caminho).href;

export const srcDaFoto = (recursos: RecursosPdf, foto: { arquivo: string }) => srcDoArquivo(path.join(recursos.fotosDir, foto.arquivo));

/** Prepara fotos e logo numa pasta de cache (`.cache/pdf` no build). */
export async function prepararRecursosPdf(fotosDir: string, logoSvg: string, cacheDir: string): Promise<RecursosPdf> {
  const recursos: RecursosPdf = { fotosDir: path.join(cacheDir, 'fotos'), logo: path.join(cacheDir, 'logo-capa.png') };
  await prepararFotosPdf(fotosDir, recursos.fotosDir);
  await gerarLogoPdf(logoSvg, recursos.logo);
  return recursos;
}
