import fs from 'node:fs';
import path from 'node:path';
import { formatarProblemas, lerConteudo } from '../src/lib/conteudo/carregar';
import { escreverConteudo } from '../src/lib/conteudo/escrever';
import { validarConteudo } from '../src/lib/conteudo/validar';
import { converterDescricoes, ErroDaMescla, MESCLAS_DOS_CINTOS, mesclarProdutos } from './conteudo/mesclar-cintos';

/**
 * Fase 7b, uma vez só: junta os 8 cintos em 4 produtos (a cinta vira variante) e converte as descrições para os estilos
 * fixos. Lê a pasta, confere tudo e só então grava; com qualquer problema, não grava nada. Grava os produtos novos antes de
 * apagar os absorvidos (cair no meio nunca perde produto). Se isso acontecer, a 2ª rodada para com "O id … já existe":
 * desfaça com `git restore content` (apagando os 3 produtos novos que sobrarem) e rode de novo.
 *
 *   npx tsx scripts/mesclar-cintos.ts content
 *   npx tsx scripts/mesclar-cintos.ts scripts/fixtures/conteudo-inicial
 */
const dir = path.resolve(process.argv[2] ?? 'content');
const { conteudo, problemas } = lerConteudo(dir);
if (!conteudo || problemas.some((p) => p.nivel === 'erro')) {
  console.error(`O conteúdo de ${dir} tem erros; corrija antes:\n${formatarProblemas(problemas.filter((p) => p.nivel === 'erro'))}`);
  process.exit(1);
}

let resultado: ReturnType<typeof mesclarProdutos>;
try {
  resultado = mesclarProdutos(conteudo, MESCLAS_DOS_CINTOS);
} catch (e) {
  if (!(e instanceof ErroDaMescla)) throw e;
  console.error(`Nada foi gravado: ${e.message}`);
  process.exit(1);
}

const final = converterDescricoes(resultado.conteudo);
const fotos = new Set(fs.readdirSync(path.join(dir, 'fotos')));
const erros = validarConteudo(final, fotos).filter((p) => p.nivel === 'erro');
if (erros.length > 0) {
  console.error(`Nada foi gravado: o resultado teria erros.\n${formatarProblemas(erros)}`);
  process.exit(1);
}

escreverConteudo(dir, final);
for (const id of resultado.apagados) fs.rmSync(path.join(dir, 'produtos', `${id}.json`));
console.log(`${resultado.apagados.length} cintos viraram ${MESCLAS_DOS_CINTOS.length} produtos: ${MESCLAS_DOS_CINTOS.map((m) => m.id).join(', ')}.`);
console.log(`Descrições convertidas: ${final.produtos.filter((p, i) => p.descricao !== resultado.conteudo.produtos[i].descricao).length} de ${final.produtos.length}.`);
console.log(`Agora ${final.produtos.length} produtos. Confira com: npx tsx scripts/validar-conteudo.ts ${path.relative(process.cwd(), dir) || '.'}`);
