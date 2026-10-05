/**
 * A redução das fotos antes do envio (spec §9.4): lado maior até 2000 px, JPEG a 85% e, se passar de 2 MB, a qualidade
 * cai de 5 em 5% até caber. A parte que depende do navegador (abrir, desenhar e codificar) fica atrás de `Codificador`,
 * em `fotos-navegador.ts`; o resto, que decide tamanho e qualidade, é testado aqui.
 */
export const LADO_MAXIMO = 2000;
export const LIMITE_DA_FOTO = 2 * 1024 * 1024;
export const LIMITE_DO_ARQUIVO_DE_ORIGEM = 25 * 1024 * 1024;
export const QUALIDADE_INICIAL = 0.85;
export const QUALIDADE_MINIMA = 0.4;
const PASSO_DA_QUALIDADE = 0.05;
const ENCOLHIMENTO = 0.8;
const MAXIMO_DE_ENCOLHIMENTOS = 4;

export class ErroDeFoto extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeFoto';
  }
}

export type Codificador = {
  /** Abre a imagem e diz o tamanho dela já com a orientação do EXIF aplicada (foto de celular em pé continua em pé). */
  abrir(arquivo: Blob): Promise<{ largura: number; altura: number }>;
  /** Desenha a imagem aberta no tamanho pedido, sobre fundo branco, e codifica em JPEG com essa qualidade (de 0 a 1). */
  codificar(largura: number, altura: number, qualidade: number): Promise<Blob>;
  /** Solta a imagem aberta. */
  fechar(): void;
};

export type FotoReduzida = { bytes: Blob; largura: number; altura: number; qualidade: number };

/** O tamanho depois da redução: o lado maior cabe em `maximo`, a proporção se mantém e nunca amplia. */
export function dimensoesReduzidas(largura: number, altura: number, maximo = LADO_MAXIMO): { largura: number; altura: number } {
  const maior = Math.max(largura, altura);
  if (maior <= maximo) return { largura, altura };
  const fator = maximo / maior;
  return { largura: Math.max(1, Math.round(largura * fator)), altura: Math.max(1, Math.round(altura * fator)) };
}

/** As qualidades a tentar, da inicial até a mínima, de 5 em 5%. */
export function qualidadesDeTentativa(): number[] {
  const qualidades: number[] = [];
  for (let q = QUALIDADE_INICIAL; q >= QUALIDADE_MINIMA - 1e-9; q -= PASSO_DA_QUALIDADE) qualidades.push(Math.round(q * 100) / 100);
  return qualidades;
}

const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1).replace('.', ',');

const NAO_ABRE = 'Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo.';

/** Recusa o que nem vale tentar: não é imagem, ou passa dos 25 MB (spec §9.4). */
export function conferirArquivoDeFoto(arquivo: Blob & { name?: string }): void {
  if (!arquivo.type.startsWith('image/')) {
    // O Windows não conhece o tipo do .heic e o entrega vazio: é foto, só que num formato que o navegador não abre.
    if (/\.(heic|heif)$/i.test(arquivo.name ?? '')) throw new ErroDeFoto(NAO_ABRE);
    throw new ErroDeFoto('Este arquivo não é uma imagem. Envie uma foto em JPG ou PNG.');
  }
  if (arquivo.size > LIMITE_DO_ARQUIVO_DE_ORIGEM) {
    throw new ErroDeFoto(`A foto tem ${megabytes(arquivo.size)} MB e o limite é de 25 MB. Reduza a foto antes de enviar.`);
  }
}

/** Reduz uma foto para o que o catálogo guarda: até 2000 px de lado e até 2 MB. Lança `ErroDeFoto` com a orientação certa para quem enviou. */
export async function reduzirFoto(arquivo: Blob, codificador: Codificador): Promise<FotoReduzida> {
  conferirArquivoDeFoto(arquivo);
  let aberta: { largura: number; altura: number };
  try {
    aberta = await codificador.abrir(arquivo);
  } catch {
    throw new ErroDeFoto(NAO_ABRE);
  }
  try {
    let tamanho = dimensoesReduzidas(aberta.largura, aberta.altura);
    for (let encolhimento = 0; encolhimento <= MAXIMO_DE_ENCOLHIMENTOS; encolhimento += 1) {
      for (const qualidade of qualidadesDeTentativa()) {
        const bytes = await codificador.codificar(tamanho.largura, tamanho.altura, qualidade);
        if (bytes.size <= LIMITE_DA_FOTO) return { bytes, largura: tamanho.largura, altura: tamanho.altura, qualidade };
      }
      tamanho = { largura: Math.max(1, Math.round(tamanho.largura * ENCOLHIMENTO)), altura: Math.max(1, Math.round(tamanho.altura * ENCOLHIMENTO)) };
    }
    throw new ErroDeFoto('Não foi possível reduzir esta foto para menos de 2 MB. Tente uma foto menor.');
  } finally {
    codificador.fechar();
  }
}

/** 8 caracteres hexadecimais aleatórios, para o nome da foto nunca repetir (e trocar uma foto não deixar cache velho). */
export function sufixoAleatorio(): string {
  return [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** O nome do arquivo da foto: `<id>-<8 hex>.jpg` (spec §9.4). */
export function nomeDaFoto(id: string, sufixo: string = sufixoAleatorio()): string {
  return `${id}-${sufixo}.jpg`;
}

/** O texto alternativo de partida: o nome do produto (e o número da foto, da segunda em diante). A pessoa melhora depois. */
export function textoAlternativoInicial(nomeDoProduto: string, indice: number): string {
  const nome = nomeDoProduto.trim() || 'Produto';
  return indice === 0 ? nome : `${nome}, foto ${indice + 1}`;
}
