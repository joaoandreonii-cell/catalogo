import fs from 'node:fs';
import path from 'node:path';
import type { Modelo3D } from '../src/lib/modelos/modelos';
import { gravarHdr } from './comum/luz';
import { FONTES, impressaoDasFontes, nomeComHash, PASTA_DOS_PRONTOS } from './fontes';
import { fotografarMiniatura } from './miniatura';

/**
 * `npm run modelos`: monta os modelos 3D e grava os arquivos prontos em public/modelos/, com a ficha em src/lib/modelos/prontos.json.
 * Os prontos vão para o Git; o build do site só copia. Rode depois de mexer em qualquer coisa desta pasta. Leva perto de um minuto.
 */
const luz = gravarHdr();
const arquivos = new Map<string, Buffer>();
const guardar = (nome: string, conteudo: Buffer, extensao: string) => {
  const arquivo = nomeComHash(nome, conteudo, extensao);
  arquivos.set(arquivo, conteudo);
  return `/modelos/${arquivo}`;
};

const modelos: Modelo3D[] = [];
for (const { nome, gerar, ...ficha } of FONTES) {
  const glb = await gerar();
  const miniatura = await fotografarMiniatura(glb, luz, ficha.camera);
  modelos.push({ ...ficha, glb: guardar(nome, glb, 'glb'), luz: guardar('estudio', luz, 'hdr'), miniatura: guardar(nome, miniatura, 'webp') });
}

fs.rmSync(PASTA_DOS_PRONTOS, { recursive: true, force: true });
fs.mkdirSync(PASTA_DOS_PRONTOS, { recursive: true });
for (const [arquivo, conteudo] of arquivos) {
  fs.writeFileSync(path.join(PASTA_DOS_PRONTOS, arquivo), conteudo);
  console.log(`${arquivo}: ${Math.round(conteudo.length / 1024)} KB`);
}
fs.writeFileSync('src/lib/modelos/prontos.json', `${JSON.stringify({ fonte: impressaoDasFontes(), modelos }, null, 2)}\n`);
