import fs from 'node:fs';
import path from 'node:path';
import { optimize } from 'svgo';
import { trocarCores } from './marca/cores-svg';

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
