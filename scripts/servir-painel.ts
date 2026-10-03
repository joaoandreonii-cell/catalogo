import path from 'node:path';
import { arquivosDoDisco } from '../src/lib/api/teste-github';
import { iniciarServidorDoPainel } from './painel/servidor';

/**
 * Painel local para desenvolver e testar sem conta nenhuma: serve `out/` e a API de verdade, com um GitHub de mentira em
 * memória que parte do `content/` do projeto. Nada é gravado no disco nem enviado para fora.
 *
 *   PAINEL_SENHA=<senha> npm run painel:local          (porta 4175)
 *   PAINEL_ATRASO_BUILD_MS   quanto o "build" demora para atualizar /versao.json (padrão 0)
 *   PAINEL_ROTAS_DE_TESTE=1  liga /__teste/* (usado pelos testes ponta a ponta)
 *   PAINEL_CONTEUDO          a pasta de onde o GitHub de mentira parte (padrão: content/)
 */
const senha = process.env.PAINEL_SENHA;
if (!senha) {
  console.error('Defina PAINEL_SENHA com a senha que o painel local vai aceitar.');
  process.exit(1);
}

const raiz = path.resolve(process.argv[2] ?? 'out');
const porta = Number(process.argv[3] ?? 4175);
const servidor = await iniciarServidorDoPainel({
  raiz,
  porta,
  senha,
  arquivos: arquivosDoDisco(path.resolve(process.env.PAINEL_CONTEUDO ?? 'content')),
  atrasoDoBuildMs: Number(process.env.PAINEL_ATRASO_BUILD_MS ?? 0),
  rotasDeTeste: process.env.PAINEL_ROTAS_DE_TESTE === '1',
});
console.log(`Painel local em ${servidor.url} (GitHub simulado; site em ${raiz})`);
