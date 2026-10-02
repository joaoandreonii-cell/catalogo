import { fileURLToPath } from 'node:url';
import { Font } from '@react-pdf/renderer';

/** Famílias do PDF (spec §11): TTFs estáticos em assets/fontes/, licença OFL. */
export const FONTE_TITULO = 'Archivo ExtraCondensed';
export const FONTE_TEXTO = 'Archivo';
export const FONTE_MONO = 'JetBrains Mono';

const pasta = (arquivo: string) => fileURLToPath(new URL(`../../assets/fontes/${arquivo}`, import.meta.url));

let registradas = false;

/** Registra as fontes uma vez por processo e desliga a hifenização (a padrão do react-pdf é a do inglês). */
export function registrarFontes(): void {
  if (registradas) return;
  registradas = true;
  Font.register({ family: FONTE_TITULO, src: pasta('ArchivoExtraCondensed-ExtraBold.ttf'), fontWeight: 800 });
  Font.register({
    family: FONTE_TEXTO,
    fonts: [
      { src: pasta('Archivo-Regular.ttf'), fontWeight: 400 },
      { src: pasta('Archivo-SemiBold.ttf'), fontWeight: 600 },
    ],
  });
  Font.register({
    family: FONTE_MONO,
    fonts: [
      { src: pasta('JetBrainsMono-Regular.ttf'), fontWeight: 400 },
      { src: pasta('JetBrainsMono-SemiBold.ttf'), fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((palavra) => [palavra]);
}
