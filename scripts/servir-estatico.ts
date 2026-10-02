import http from 'node:http';
import path from 'node:path';
import { servirEstatico } from './servidor/estatico';

const raiz = path.resolve(process.argv[2] ?? 'out');
const porta = Number(process.argv[3] ?? 4173);

http.createServer((req, res) => servirEstatico(raiz, req, res)).listen(porta, () => console.log(`Servindo ${raiz} em http://localhost:${porta}`));
