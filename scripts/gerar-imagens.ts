import path from 'node:path';
import { diretorioConteudo } from '../src/lib/conteudo/carregar';
import { gerarTodas } from './imagens/variantes-sharp';

const dimensoes = await gerarTodas(path.join(diretorioConteudo(), 'fotos'), path.resolve('public/img'));
console.log(`Imagens prontas: ${Object.keys(dimensoes).length} foto(s).`);
