import { reduzirFoto, type Codificador, type FotoReduzida } from './fotos';

/**
 * O `Codificador` do navegador: abre com `createImageBitmap` (o `imageOrientation: 'from-image'` aplica a orientação do
 * EXIF, spec §9.4), desenha num `<canvas>` sobre fundo branco (um PNG com transparência não vira preto) e codifica em JPEG.
 * Só roda num navegador de verdade; o Playwright confere (e2e/painel/fotos.spec.ts).
 */
export function codificadorDoNavegador(): Codificador {
  let imagem: ImageBitmap | null = null;
  return {
    async abrir(arquivo) {
      imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
      return { largura: imagem.width, altura: imagem.height };
    },
    async codificar(largura, altura, qualidade) {
      if (!imagem) throw new Error('Nenhuma imagem aberta');
      const tela = document.createElement('canvas');
      tela.width = largura;
      tela.height = altura;
      const contexto = tela.getContext('2d');
      if (!contexto) throw new Error('O navegador não deixou desenhar a foto');
      contexto.fillStyle = '#ffffff';
      contexto.fillRect(0, 0, largura, altura);
      contexto.drawImage(imagem, 0, 0, largura, altura);
      const bytes = await new Promise<Blob | null>((resolver) => tela.toBlob(resolver, 'image/jpeg', qualidade));
      if (!bytes) throw new Error('O navegador não conseguiu gerar o JPEG');
      return bytes;
    },
    fechar() {
      imagem?.close();
      imagem = null;
    },
  };
}

/** Reduz uma foto no navegador (spec §9.4). */
export function reduzirNoNavegador(arquivo: Blob): Promise<FotoReduzida> {
  return reduzirFoto(arquivo, codificadorDoNavegador());
}
