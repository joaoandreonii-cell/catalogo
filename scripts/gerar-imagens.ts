import path from 'node:path';
import { gerarTodas } from './imagens/variantes-sharp';

const dimensoes = await gerarTodas(path.resolve('content/fotos'), path.resolve('public/img'));
console.log(`Imagens prontas: ${Object.keys(dimensoes).length} foto(s).`);
