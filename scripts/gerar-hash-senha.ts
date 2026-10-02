import readline from 'node:readline';
import { erroDaSenhaNova, gerarHashSenha, ITERACOES_PADRAO, TAMANHO_MINIMO_SENHA } from '../src/lib/api/senha';

/**
 * Gera o valor de `ADMIN_SENHA_HASH` (spec §13) a partir da senha do painel. A senha não vai na linha de comando, para não
 * ficar no histórico do terminal: é digitada (sem aparecer na tela) ou lida da entrada padrão.
 *
 *   npm run gerar-hash-senha
 *   npm run gerar-hash-senha -- --iteracoes 20000
 */
function iteracoesPedidas(): number {
  const posicao = process.argv.indexOf('--iteracoes');
  return posicao === -1 ? ITERACOES_PADRAO : Number(process.argv[posicao + 1]);
}

async function lerDaEntradaPadrao(): Promise<string> {
  const pedacos: Buffer[] = [];
  for await (const pedaco of process.stdin) pedacos.push(pedaco as Buffer);
  return Buffer.concat(pedacos).toString('utf8').replace(/\r?\n$/, '');
}

function lerDigitando(): Promise<string> {
  return new Promise((resolver) => {
    const entrada = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const saida = entrada as unknown as { _writeToOutput: (texto: string) => void };
    const escrever = saida._writeToOutput.bind(entrada);
    process.stdout.write(`Senha do painel (mínimo de ${TAMANHO_MINIMO_SENHA} caracteres): `);
    // Mostra só a quebra de linha do Enter, nunca as teclas.
    saida._writeToOutput = (texto) => {
      if (texto.includes('\n')) escrever('\n');
    };
    entrada.question('', (senha) => {
      entrada.close();
      resolver(senha);
    });
  });
}

const senha = process.stdin.isTTY ? await lerDigitando() : await lerDaEntradaPadrao();
const erro = erroDaSenhaNova(senha);
if (erro) {
  console.error(erro);
  process.exit(1);
}

let hash: string;
try {
  hash = await gerarHashSenha(senha, iteracoesPedidas());
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
console.log(`ADMIN_SENHA_HASH=${hash}`);
console.error('\nCadastre esse valor como segredo (Secret) do projeto na Cloudflare. Não o grave no repositório.');
