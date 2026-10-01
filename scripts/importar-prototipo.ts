import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { escreverConteudo } from '../src/lib/conteudo/escrever';
import { curadoria } from './importar/curadoria';
import { converterFoto } from './importar/fotos';
import type { DadosRaspados } from './importar/tipos';
import { planejarImportacao } from './importar/transformar';

const argumentos = process.argv.slice(2);
const forcar = argumentos.includes('--forcar');
const origem = path.resolve(argumentos.find((a) => !a.startsWith('--')) ?? '../loja_real_acessorios');
const destino = path.resolve('content');
const dirProdutos = path.join(destino, 'produtos');
const dirFotos = path.join(destino, 'fotos');

if (fs.existsSync(dirProdutos) && fs.readdirSync(dirProdutos).length > 0 && !forcar) {
  console.error('content/produtos já tem arquivos. Rode de novo com --forcar para sobrescrever tudo.');
  process.exit(1);
}

const dados = JSON.parse(fs.readFileSync(path.join(origem, 'scraped-data.json'), 'utf8')) as DadosRaspados;
const plano = planejarImportacao(dados, curadoria, () => crypto.randomBytes(4).toString('hex'));

fs.rmSync(dirProdutos, { recursive: true, force: true });
fs.rmSync(dirFotos, { recursive: true, force: true });
escreverConteudo(destino, plano.conteudo);
fs.mkdirSync(dirFotos, { recursive: true });
for (const foto of plano.fotos) {
  await converterFoto(path.join(origem, 'public', foto.origem), path.join(dirFotos, foto.destino));
}
console.log(`Importados ${plano.conteudo.produtos.length} produtos e ${plano.fotos.length} fotos para ${destino}.`);
