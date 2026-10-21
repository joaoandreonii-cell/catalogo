import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lerRedirecionamentos, servirEstatico } from './estatico';

describe('lerRedirecionamentos', () => {
  it('uma regra por linha, com o status (302 quando falta); comentários e linhas em branco ficam de fora', () => {
    expect(lerRedirecionamentos('# Endereços antigos\n/p/velho /p/novo 301\n\n  /a   /b  \n')).toEqual([
      { origem: '/p/velho', destino: '/p/novo', status: 301 },
      { origem: '/a', destino: '/b', status: 302 },
    ]);
  });
});

describe('servirEstatico', () => {
  let raiz: string;
  let servidor: http.Server;
  let base: string;

  beforeAll(async () => {
    raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'estatico-'));
    fs.mkdirSync(path.join(raiz, 'p'));
    fs.writeFileSync(path.join(raiz, 'p', 'novo.html'), '<h1>Novo</h1>');
    fs.writeFileSync(path.join(raiz, '_redirects'), '/p/velho /p/novo 301\n');
    servidor = http.createServer((req, res) => servirEstatico(raiz, req, res));
    await new Promise<void>((pronto) => servidor.listen(0, pronto));
    base = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((fechado) => servidor.close(fechado));
    fs.rmSync(raiz, { recursive: true, force: true });
  });

  it('segue o _redirects do out/, como a Cloudflare, e o endereço novo responde', async () => {
    const velho = await fetch(`${base}/p/velho`, { redirect: 'manual' });
    expect(velho.status).toBe(301);
    expect(velho.headers.get('location')).toBe('/p/novo');
    const novo = await fetch(`${base}/p/novo`);
    expect(novo.status).toBe(200);
    expect(await novo.text()).toBe('<h1>Novo</h1>');
  });

  it('o redirecionamento leva a query string junto (a Cloudflare faz o mesmo): ?ref= de um link antigo chega ao produto novo', async () => {
    const velho = await fetch(`${base}/p/velho?ref=1690`, { redirect: 'manual' });
    expect(velho.status).toBe(301);
    expect(velho.headers.get('location')).toBe('/p/novo?ref=1690');
  });
});
