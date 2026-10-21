import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { icoDePng, svgDoIcone } from './marca/icones';
import { logosDoPdf } from './marca/logo-do-pdf';

/** O logo da Pacce em vetor, como veio da loja: um PDF A4 com o logo no meio. */
const ORIGEM = 'assets/marca/logo-pacce.pdf';

const logos = await logosDoPdf(new Uint8Array(fs.readFileSync(path.resolve(ORIGEM))));
const destino = path.resolve('public/marca');
fs.mkdirSync(destino, { recursive: true });
for (const [nome, svg] of Object.entries(logos)) fs.writeFileSync(path.join(destino, nome), svg);
const tamanhos = Object.entries(logos).map(([nome, svg]) => `${nome} (${Math.round(svg.length / 1024)} KB)`);
console.log(`Logos gerados de ${ORIGEM}: ${tamanhos.join(', ')}.`);

// O ícone do site: o oval num quadrado creme. O Next publica src/app/icon.svg e src/app/apple-icon.png com os <link> certos;
// o favicon.ico fica em public/ para quem pede /favicon.ico direto.
const icone = svgDoIcone(logos['logo.svg']);
fs.writeFileSync(path.resolve('src/app/icon.svg'), icone);
await sharp(Buffer.from(icone), { density: 300 }).resize(180, 180).png().toFile(path.resolve('src/app/apple-icon.png'));
const png32 = await sharp(Buffer.from(icone), { density: 300 }).resize(32, 32).png().toBuffer();
fs.writeFileSync(path.resolve('public/favicon.ico'), icoDePng(png32, 32));
console.log('Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).');
