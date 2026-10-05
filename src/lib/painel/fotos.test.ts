import { describe, expect, it, vi } from 'vitest';
import { esquemaFoto } from '../conteudo/esquemas';
import {
  conferirArquivoDeFoto,
  dimensoesReduzidas,
  ErroDeFoto,
  LIMITE_DA_FOTO,
  nomeDaFoto,
  qualidadesDeTentativa,
  reduzirFoto,
  sufixoAleatorio,
  textoAlternativoInicial,
  type Codificador,
} from './fotos';

/** Um "arquivo" que só finge ter este tamanho, para os testes não alocarem megabytes. */
const comTamanho = (bytes: number, tipo = 'image/jpeg') => Object.defineProperty(new Blob(['x'], { type: tipo }), 'size', { value: bytes });
const imagem = (bytes = 1) => comTamanho(bytes);

/** Um codificador de mentira: o tamanho do JPEG é uma função da área e da qualidade. */
function codificadorFalso(opcoes: { largura: number; altura: number; tamanho: (largura: number, altura: number, qualidade: number) => number; falhaAoAbrir?: boolean }) {
  const chamadas: { largura: number; altura: number; qualidade: number }[] = [];
  const fechar = vi.fn();
  const codificador: Codificador = {
    abrir: async () => {
      if (opcoes.falhaAoAbrir) throw new Error('EncodingError');
      return { largura: opcoes.largura, altura: opcoes.altura };
    },
    codificar: async (largura, altura, qualidade) => {
      chamadas.push({ largura, altura, qualidade });
      return comTamanho(opcoes.tamanho(largura, altura, qualidade));
    },
    fechar,
  };
  return { codificador, chamadas, fechar };
}

describe('dimensoesReduzidas', () => {
  it('o lado maior cabe em 2000 px, mantendo a proporção', () => {
    expect(dimensoesReduzidas(4000, 3000)).toEqual({ largura: 2000, altura: 1500 });
    expect(dimensoesReduzidas(3000, 4000)).toEqual({ largura: 1500, altura: 2000 });
    expect(dimensoesReduzidas(6001, 2000)).toEqual({ largura: 2000, altura: 667 });
  });

  it('nunca amplia', () => {
    expect(dimensoesReduzidas(800, 600)).toEqual({ largura: 800, altura: 600 });
    expect(dimensoesReduzidas(2000, 2000)).toEqual({ largura: 2000, altura: 2000 });
  });

  it('uma imagem muito comprida não fica com lado zero', () => {
    expect(dimensoesReduzidas(100_000, 1)).toEqual({ largura: 2000, altura: 1 });
  });
});

describe('qualidadesDeTentativa', () => {
  it('começa em 85% e cai de 5 em 5% até 40%', () => {
    expect(qualidadesDeTentativa()).toEqual([0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4]);
  });
});

describe('conferirArquivoDeFoto', () => {
  it('aceita imagem de até 25 MB', () => {
    expect(() => conferirArquivoDeFoto(imagem(1000))).not.toThrow();
    expect(() => conferirArquivoDeFoto(comTamanho(25 * 1024 * 1024, 'image/png'))).not.toThrow();
  });

  it('recusa o que não é imagem, com orientação', () => {
    expect(() => conferirArquivoDeFoto(new Blob(['x'], { type: 'application/pdf' }))).toThrowError('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
    expect(() => conferirArquivoDeFoto(new Blob(['x']))).toThrow(ErroDeFoto);
  });

  it('HEIC ou HEIF sem tipo (o Windows não conhece o tipo do .heic) leva a mensagem do HEIC, não a de "não é uma imagem"', () => {
    for (const nome of ['IMG_0001.HEIC', 'foto.heif', 'retrato.heic']) {
      const arquivo = Object.assign(new Blob(['x']), { name: nome });
      expect(() => conferirArquivoDeFoto(arquivo), nome).toThrowError(
        'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.',
      );
    }
    expect(() => conferirArquivoDeFoto(Object.assign(new Blob(['x']), { name: 'notas.txt' }))).toThrowError('Este arquivo não é uma imagem.');
  });

  it('recusa acima de 25 MB, dizendo o tamanho', () => {
    expect(() => conferirArquivoDeFoto(comTamanho(25 * 1024 * 1024 + 1))).toThrowError('A foto tem 25,0 MB e o limite é de 25 MB. Reduza a foto antes de enviar.');
  });
});

describe('reduzirFoto', () => {
  it('uma foto que já cabe sai na primeira tentativa, a 85%, no tamanho reduzido', async () => {
    const { codificador, chamadas, fechar } = codificadorFalso({ largura: 4000, altura: 3000, tamanho: () => 500_000 });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto).toMatchObject({ largura: 2000, altura: 1500, qualidade: 0.85 });
    expect(foto.bytes.size).toBe(500_000);
    expect(chamadas).toEqual([{ largura: 2000, altura: 1500, qualidade: 0.85 }]);
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it('se passa de 2 MB, a qualidade cai de 5 em 5% até caber (e para na primeira que cabe)', async () => {
    const { codificador, chamadas } = codificadorFalso({ largura: 4000, altura: 3000, tamanho: (_l, _a, q) => Math.round(q * 3_000_000) });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto.qualidade).toBe(0.65);
    expect(foto.bytes.size).toBeLessThanOrEqual(LIMITE_DA_FOTO);
    expect(chamadas.map((c) => c.qualidade)).toEqual([0.85, 0.8, 0.75, 0.7, 0.65]);
    expect(new Set(chamadas.map((c) => c.largura))).toEqual(new Set([2000]));
  });

  it('exatamente 2 MB ainda cabe', async () => {
    const { codificador } = codificadorFalso({ largura: 1000, altura: 1000, tamanho: () => LIMITE_DA_FOTO });
    expect((await reduzirFoto(imagem(), codificador)).bytes.size).toBe(LIMITE_DA_FOTO);
  });

  it('se nem a qualidade mínima basta, encolhe a imagem em 20% e recomeça', async () => {
    const { codificador, chamadas } = codificadorFalso({ largura: 2000, altura: 1000, tamanho: (l, a, q) => Math.round(l * a * q * 3) });
    const foto = await reduzirFoto(imagem(), codificador);
    expect(foto.largura).toBeLessThan(2000);
    expect(foto.bytes.size).toBeLessThanOrEqual(LIMITE_DA_FOTO);
    expect(chamadas.some((c) => c.largura === 2000 && c.qualidade === 0.4)).toBe(true);
    expect(foto.largura / foto.altura).toBeCloseTo(2, 1);
  });

  it('se nada resolve, desiste com uma mensagem clara (depois de 5 tamanhos)', async () => {
    const { codificador, chamadas, fechar } = codificadorFalso({ largura: 2000, altura: 2000, tamanho: () => 50 * 1024 * 1024 });
    await expect(reduzirFoto(imagem(), codificador)).rejects.toThrowError('Não foi possível reduzir esta foto para menos de 2 MB. Tente uma foto menor.');
    expect(new Set(chamadas.map((c) => c.largura)).size).toBe(5);
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it('formato que o navegador não abre (HEIC fora do Safari): mensagem com a saída', async () => {
    const { codificador, fechar } = codificadorFalso({ largura: 1, altura: 1, tamanho: () => 1, falhaAoAbrir: true });
    await expect(reduzirFoto(new Blob(['x'], { type: 'image/heic' }), codificador)).rejects.toThrowError(
      'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.',
    );
    expect(fechar).not.toHaveBeenCalled();
  });

  it('confere o arquivo antes de abrir', async () => {
    const { codificador } = codificadorFalso({ largura: 1, altura: 1, tamanho: () => 1 });
    const abrir = vi.spyOn(codificador, 'abrir');
    await expect(reduzirFoto(new Blob(['x'], { type: 'text/plain' }), codificador)).rejects.toThrow(ErroDeFoto);
    expect(abrir).not.toHaveBeenCalled();
  });

  it('o JPEG de 2 MB em Base64 cabe nos 3 MB que o servidor aceita', () => {
    expect(Math.ceil(LIMITE_DA_FOTO / 3) * 4 + 100).toBeLessThan(3 * 1024 * 1024);
  });
});

describe('nome e texto alternativo da foto', () => {
  it('<id>-<8 hex>.jpg, e passa no esquema do conteúdo', () => {
    const nome = nomeDaFoto('coleira-dupla');
    expect(nome).toMatch(/^coleira-dupla-[0-9a-f]{8}\.jpg$/);
    expect(esquemaFoto.safeParse({ arquivo: nome, alt: 'x', pontos: [] }).success).toBe(true);
    expect(nomeDaFoto('guia', '0a1b2c3d')).toBe('guia-0a1b2c3d.jpg');
  });

  it('o sufixo muda a cada foto', () => {
    expect(new Set(Array.from({ length: 50 }, sufixoAleatorio)).size).toBe(50);
    expect(sufixoAleatorio()).toMatch(/^[0-9a-f]{8}$/);
  });

  it('o texto alternativo parte do nome do produto', () => {
    expect(textoAlternativoInicial('Coleira Dupla', 0)).toBe('Coleira Dupla');
    expect(textoAlternativoInicial('Coleira Dupla', 2)).toBe('Coleira Dupla, foto 3');
    expect(textoAlternativoInicial('  ', 0)).toBe('Produto');
  });
});
