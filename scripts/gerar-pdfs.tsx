import path from 'node:path';
import { diretorioConteudo, obterConteudo } from '../src/lib/conteudo/carregar';
import { urlDoSite } from '../src/lib/site/url';
import { tamanhoArquivo } from '../src/lib/texto/tamanho';
import { prepararRecursosPdf } from './pdf/fotos-pdf';
import { avisoDePaginas, avisoDeTamanho, gerarPdfs } from './pdf/gerar';

// Spec §5.4, passo 3: os PDFs saem antes dos índices, que publicam o tamanho e a data de cada um.
const site = urlDoSite(); // no build da Cloudflare, falha aqui se SITE_URL faltar (o QR code depende dela)
if (!process.env.SITE_URL) console.warn(`SITE_URL não definida: o QR code dos PDFs aponta para ${site} (só serve para uso local).`);

const pasta = diretorioConteudo();
const conteudo = obterConteudo(pasta);
const recursos = await prepararRecursosPdf(path.join(pasta, 'fotos'), path.resolve('public/marca/logo-completo-clara.svg'), path.resolve('.cache/pdf'));
const gerados = await gerarPdfs(conteudo, { ...recursos, destinoDir: path.resolve('public/pdf'), geradoEm: new Date() });
for (const pdf of gerados) {
  console.log(`  ${pdf.arquivo}: ${pdf.paginas} páginas, ${tamanhoArquivo(pdf.bytes)}`);
  for (const aviso of [avisoDeTamanho(pdf), avisoDePaginas(pdf)]) if (aviso) console.warn(`  ${aviso}`);
}
console.log(`PDFs prontos: ${gerados.length} arquivo(s).`);
