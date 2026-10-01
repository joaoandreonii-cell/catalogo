import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { baseFoto, LARGURAS, type Dimensoes } from '../../src/lib/imagens/variantes';

export type ResultadoVariantes = { largura: number; altura: number; gerados: string[] };

async function dimensoesDaOrigem(origem: string): Promise<{ largura: number; altura: number }> {
  const meta = await sharp(origem).metadata();
  if (!meta.width || !meta.height) throw new Error(`Não foi possível ler as dimensões de ${origem}`);
  return { largura: meta.width, altura: meta.height };
}

export async function gerarVariantes(origem: string, destinoDir: string): Promise<ResultadoVariantes> {
  fs.mkdirSync(destinoDir, { recursive: true });
  const base = baseFoto(path.basename(origem));
  const gerados: string[] = [];
  for (const largura of LARGURAS) {
    const saida = path.join(destinoDir, `${base}-${largura}.webp`);
    await sharp(origem).rotate().resize({ width: largura, withoutEnlargement: true }).webp({ quality: 80 }).toFile(saida);
    gerados.push(saida);
  }
  const og = path.join(destinoDir, `${base}-og.jpg`);
  await sharp(origem).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(og);
  gerados.push(og);
  return { ...(await dimensoesDaOrigem(origem)), gerados };
}

export async function gerarTodas(fotosDir: string, destinoDir: string): Promise<Dimensoes> {
  fs.mkdirSync(destinoDir, { recursive: true });
  const arquivos = fs.existsSync(fotosDir) ? fs.readdirSync(fotosDir).filter((f) => f.endsWith('.jpg')).sort() : [];
  const dimensoes: Dimensoes = {};
  for (const arquivo of arquivos) {
    const origem = path.join(fotosDir, arquivo);
    const ultimaVariante = path.join(destinoDir, `${baseFoto(arquivo)}-og.jpg`);
    const emDia = fs.existsSync(ultimaVariante) && fs.statSync(ultimaVariante).mtimeMs >= fs.statSync(origem).mtimeMs;
    if (emDia) {
      dimensoes[arquivo] = await dimensoesDaOrigem(origem);
      continue;
    }
    const { largura, altura } = await gerarVariantes(origem, destinoDir);
    dimensoes[arquivo] = { largura, altura };
  }
  fs.writeFileSync(path.join(destinoDir, 'dimensoes.json'), `${JSON.stringify(dimensoes, null, 2)}\n`);
  return dimensoes;
}
