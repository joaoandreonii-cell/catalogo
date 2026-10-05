import { conferirSite, formatarConferencias } from './conferir/conferir';

/**
 * Confere o site publicado, só lendo (sem senha nem token): `npm run conferir -- https://<projeto>.pages.dev`.
 * Sai com código 1 se alguma conferência falhar. O passo a passo da primeira publicação (docs/operacao.md) diz quando rodar.
 */
const endereco = process.argv[2];
if (!endereco || !/^https?:\/\//.test(endereco)) {
  console.error('Uso: npm run conferir -- https://<projeto>.pages.dev');
  process.exit(2);
}
const lista = await conferirSite(endereco);
console.log(formatarConferencias(lista));
process.exitCode = lista.every((c) => c.ok) ? 0 : 1;
