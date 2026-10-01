import path from 'node:path';
import { formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';

const dir = path.resolve(process.argv[2] ?? 'content');
const { conteudo, problemas } = lerConteudo(dir);
if (problemas.length > 0) console.log(formatarProblemas(problemas));
const erros = problemas.filter((p) => p.nivel === 'erro').length;
if (!conteudo || erros > 0) {
  console.error(`\n${erros} erro(s) no conteúdo. Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`Conteúdo válido: ${conteudo.produtos.length} produtos, ${problemas.length} aviso(s).`);
