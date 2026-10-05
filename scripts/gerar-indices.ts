import path from 'node:path';
import { diretorioConteudo, obterConteudo } from '../src/lib/conteudo/carregar';
import { arquivosDePdf } from '../src/lib/pdf/documento';
import { urlDoSite } from '../src/lib/site/url';
import { gravarIndices } from './indices/gravar';

// Falha aqui, antes do next build, se o build da Cloudflare estiver sem SITE_URL.
const site = urlDoSite();
if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: usando ${site} (só serve para uso local).`);

const conteudo = obterConteudo(diretorioConteudo());
const { catalogo } = gravarIndices(path.resolve('public'), conteudo, process.env, new Date().toISOString());
const faltando = arquivosDePdf(conteudo).length - catalogo.pdfs.length;
if (faltando > 0) console.warn(`${faltando} PDF(s) não encontrado(s) em public/pdf: rode "npm run pdfs" antes dos índices.`);
console.log(`Índices prontos: catalogo.json com ${catalogo.produtos.length} produtos e ${catalogo.pdfs.length} PDFs, e versao.json.`);
