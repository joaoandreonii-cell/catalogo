import path from 'node:path';
import { diretorioConteudo, formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';
import { lerPrecosDaPasta } from '../src/lib/precos/disco';

// Sem argumento, a pasta do build: content/ ou a de PASTA_DO_CONTEUDO (no build de teste). Na Cloudflare, a variável derruba o build aqui.
const dir = process.argv[2] ? path.resolve(process.argv[2]) : diretorioConteudo();
if (!process.argv[2] && process.env.PASTA_DO_CONTEUDO) console.log(`Build de teste: conteúdo de ${process.env.PASTA_DO_CONTEUDO}, não de content/.`);
const { conteudo, problemas } = lerConteudo(dir);
// Os preços só são conferidos aqui: nenhuma outra etapa do build os lê (spec da fase 8, §6.1).
if (conteudo) problemas.push(...lerPrecosDaPasta(dir, conteudo).problemas);
if (problemas.length > 0) console.log(formatarProblemas(problemas));
const erros = problemas.filter((p) => p.nivel === 'erro').length;
if (!conteudo || erros > 0) {
  console.error(`\n${erros} erro(s) no conteúdo. Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`Conteúdo válido: ${conteudo.produtos.length} produtos, ${problemas.length} aviso(s).`);
