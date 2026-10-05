import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { icoDePng, svgDoIcone } from './icones';

describe('svgDoIcone', () => {
  it('põe o logo num quadrado creme, com margem de 10% do lado maior, guardando o fill da raiz num grupo', () => {
    const logo = '<svg xmlns="http://www.w3.org/2000/svg" width="130" height="120" fill="none" viewBox="0 0 130 120"><path fill="#133163" d="M0 0h1"/></svg>';
    expect(svgDoIcone(logo)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -18 156 156"><rect x="-13" y="-18" width="156" height="156" fill="#F4F1EA"/><g fill="none"><path fill="#133163" d="M0 0h1"/></g></svg>',
    );
  });

  it('recusa o que não é um SVG com viewBox', () => {
    expect(() => svgDoIcone('<svg><path/></svg>')).toThrow('O logo precisa ser um SVG com viewBox');
  });
});

describe('icoDePng', () => {
  it('um ICO com uma imagem: o cabeçalho, a entrada (tamanho, 32 bits, bytes e posição) e o PNG a partir do byte 22', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const ico = icoDePng(png, 32);
    const leitor = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
    expect([...ico.slice(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);
    expect([ico[6], ico[7], ico[8], ico[9]]).toEqual([32, 32, 0, 0]);
    expect([leitor.getUint16(10, true), leitor.getUint16(12, true)]).toEqual([1, 32]);
    expect([leitor.getUint32(14, true), leitor.getUint32(18, true)]).toEqual([7, 22]);
    expect([...ico.slice(22)]).toEqual([...png]);
  });

  it('256 px se escreve 0 no cabeçalho, como o formato manda', () => {
    const ico = icoDePng(new Uint8Array([1]), 256);
    expect([ico[6], ico[7]]).toEqual([0, 0]);
  });
});

describe('os ícones do repositório estão em dia com o logo (npm run logos)', () => {
  it('src/app/icon.svg é o logo de public/marca/logo.svg no quadrado', () => {
    const logo = fs.readFileSync(path.resolve('public/marca/logo.svg'), 'utf8');
    expect(fs.readFileSync(path.resolve('src/app/icon.svg'), 'utf8')).toBe(svgDoIcone(logo));
  });

  it('public/favicon.ico é um ICO com um PNG de 32 px, e src/app/apple-icon.png é um PNG', () => {
    const ico = fs.readFileSync(path.resolve('public/favicon.ico'));
    expect([...ico.subarray(0, 8)]).toEqual([0, 0, 1, 0, 1, 0, 32, 32]);
    expect([...ico.subarray(22, 26)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect([...fs.readFileSync(path.resolve('src/app/apple-icon.png')).subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });
});
