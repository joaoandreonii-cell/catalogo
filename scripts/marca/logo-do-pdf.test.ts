import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AMARELO_DO_OVAL, AZUL_DA_MARCA, caixaDe, lerCaminhosDoPdf, logosDoPdf, montarSvg, separarLogo, type CaminhoDoPdf } from './logo-do-pdf';

const PDF_DO_LOGO = new Uint8Array(fs.readFileSync(path.resolve('assets/marca/logo-pacce.pdf')));
const caminho = (cor: string, caixa: CaminhoDoPdf['caixa'], regra: CaminhoDoPdf['regra'] = 'nonzero'): CaminhoDoPdf => ({ d: 'M0 0Z', cor, regra, caixa });

describe('lerCaminhosDoPdf (assets/marca/logo-pacce.pdf)', () => {
  it('lê os 8 caminhos preenchidos, na ordem de pintura, com a cor e a regra de cada um', async () => {
    const caminhos = await lerCaminhosDoPdf(PDF_DO_LOGO);
    expect(caminhos.map((c) => `${c.cor} ${c.regra}`)).toEqual([
      '#ffec17 evenodd', // o oval amarelo
      '#3e4095 nonzero', // o contorno azul
      '#3e4095 evenodd', // PACCE
      '#3e4095 evenodd', // o slogan, lá embaixo
      '#3e4095 nonzero', // COLEIRAS
      '#3e4095 nonzero', // &
      '#3e4095 nonzero', // ACESSÓRIOS
      '#000000 nonzero', // o telefone
    ]);
    // Em pontos, com o y para baixo (o oval fica no meio da folha A4 de 595 × 842 pt).
    expect(caminhos[0].caixa).toEqual({ x0: 223.68, y0: 374.4, x1: 371.76, y1: 429 });
    expect(caminhos[0].d).toMatch(/^M297\.72 429C/);
  });
});

describe('separarLogo', () => {
  it('o oval é o amarelo, o contorno e as letras; o subtítulo são os 3 caminhos azuis logo abaixo dele', async () => {
    const { oval, subtitulo } = separarLogo(await lerCaminhosDoPdf(PDF_DO_LOGO));
    expect(oval.map((c) => c.cor)).toEqual([AMARELO_DO_OVAL, AZUL_DA_MARCA, AZUL_DA_MARCA]);
    expect(caixaDe(oval)).toEqual({ x0: 222.36, y0: 372.96, x1: 373.2, y1: 430.44 });
    expect(subtitulo).toHaveLength(3);
    expect(caixaDe(subtitulo)).toEqual({ x0: 221.16, y0: 433.08, x1: 373.92, y1: 440.64 });
  });

  it('deixa de fora o que está longe do oval (o slogan) e o que não é azul (o telefone)', () => {
    const amarelo = caminho(AMARELO_DO_OVAL, { x0: 0, y0: 0, x1: 100, y1: 40 });
    const sub = caminho(AZUL_DA_MARCA, { x0: 0, y0: 42, x1: 100, y1: 48 });
    const telefone = caminho('#000000', { x0: 0, y0: 44, x1: 50, y1: 50 });
    const slogan = caminho(AZUL_DA_MARCA, { x0: 0, y0: 60, x1: 100, y1: 64 });
    expect(separarLogo([amarelo, sub, telefone, slogan])).toEqual({ oval: [amarelo], subtitulo: [sub] });
  });

  it('recusa um PDF sem o oval amarelo ou sem o subtítulo', () => {
    expect(() => separarLogo([caminho(AZUL_DA_MARCA, { x0: 0, y0: 0, x1: 1, y1: 1 })])).toThrow('O PDF não tem o oval amarelo');
    expect(() => separarLogo([caminho(AMARELO_DO_OVAL, { x0: 0, y0: 0, x1: 100, y1: 40 })])).toThrow('O PDF não tem o subtítulo azul');
  });
});

describe('montarSvg', () => {
  it('recorta na caixa dos caminhos com 1 pt de margem e guarda cor e regra de cada caminho, na ordem', () => {
    const svg = montarSvg([caminho('#ffec17', { x0: 10, y0: 20, x1: 30, y1: 25 }, 'evenodd'), caminho('#3e4095', { x0: 12, y0: 21, x1: 28, y1: 24 })]);
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="7" viewBox="9 19 22 7"><path fill="#ffec17" fill-rule="evenodd" d="M0 0Z"/><path fill="#3e4095" d="M0 0Z"/></svg>',
    );
  });
});

describe('os logos do repositório estão em dia com o PDF (npm run logos)', () => {
  it('public/marca tem os três logos montados de assets/marca/logo-pacce.pdf', async () => {
    const logos = await logosDoPdf(PDF_DO_LOGO);
    for (const [nome, svg] of Object.entries(logos)) expect(fs.readFileSync(path.resolve('public/marca', nome), 'utf8'), nome).toBe(svg);
  });

  it('o completo claro só muda a cor do subtítulo: o oval continua amarelo com as letras azuis', async () => {
    const logos = await logosDoPdf(PDF_DO_LOGO);
    const clara = logos['logo-completo-clara.svg'];
    expect(clara).toContain('fill="#f4f1ea"');
    expect(clara).toContain('fill="#ffec17"');
    expect(clara).toContain('fill="#3e4095"');
    expect(logos['logo-completo.svg']).not.toContain('#f4f1ea');
    expect(logos['logo.svg']).not.toContain('#f4f1ea');
  });
});
