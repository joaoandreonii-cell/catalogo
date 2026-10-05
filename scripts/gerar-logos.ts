import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from 'svgo';
import { trocarCores } from './marca/cores-svg';
import { icoDePng, svgDoIcone } from './marca/icones';

const original = fs.readFileSync(path.resolve('assets/marca/logo-original.svg'), 'utf8');
const otimizar = (svg: string) => optimize(svg, { multipass: true, floatPrecision: 2 }).data;

const destino = path.resolve('public/marca');
fs.mkdirSync(destino, { recursive: true });

// Versão clara para o cabeçalho marinho: traço creme e preenchimento da fivela marinho.
const azul = otimizar(original);
const clara = otimizar(trocarCores(original, { '#133163': '#F4F1EA', '#FEFEFE': '#133163' }));
fs.writeFileSync(path.join(destino, 'logo.svg'), azul);
fs.writeFileSync(path.join(destino, 'logo-clara.svg'), clara);
console.log(`Logos gerados: logo.svg (${Math.round(azul.length / 1024)} KB) e logo-clara.svg (${Math.round(clara.length / 1024)} KB).`);

// O ícone do site: o logo num quadrado creme. O Next publica src/app/icon.svg e src/app/apple-icon.png com os <link> certos;
// o favicon.ico fica em public/ para quem pede /favicon.ico direto.
const icone = svgDoIcone(azul);
fs.writeFileSync(path.resolve('src/app/icon.svg'), icone);
await sharp(Buffer.from(icone), { density: 300 }).resize(180, 180).png().toFile(path.resolve('src/app/apple-icon.png'));
const png32 = await sharp(Buffer.from(icone), { density: 300 }).resize(32, 32).png().toBuffer();
fs.writeFileSync(path.resolve('public/favicon.ico'), icoDePng(png32, 32));
console.log('Ícones gerados: src/app/icon.svg, src/app/apple-icon.png (180 px) e public/favicon.ico (32 px).');
