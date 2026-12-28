import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import type { Camera3D } from '../src/lib/modelos/modelos';

const VISUALIZADOR = 'node_modules/@google/model-viewer/dist/model-viewer.min.js';
const LADO = 192;

/**
 * A miniatura "3D" da galeria: o próprio modelo, fotografado no visualizador, na câmera em que ele abre. O desenho é feito pelo
 * processador (SwiftShader), e não pela placa de vídeo, para sair igual em qualquer computador.
 */
export async function fotografarMiniatura(glb: Buffer, luz: Buffer, camera: Camera3D): Promise<Buffer> {
  const navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pagina = await navegador.newPage({ viewport: { width: LADO * 3, height: LADO * 3 } });
    const respostas: Record<string, { contentType: string; body: string | Buffer }> = {
      '/': {
        contentType: 'text/html',
        body: `<!doctype html><style>body{margin:0}model-viewer{width:100vw;height:100vh}</style><script type="module" src="/visualizador.js"></script>
<model-viewer src="/modelo.glb" environment-image="/luz.hdr" shadow-intensity="0" interaction-prompt="none" interpolation-decay="0"
  camera-orbit="${camera.giro}deg ${camera.altura}deg ${camera.distancia}m" field-of-view="${camera.campo * 0.92}deg" camera-target="${camera.alvo.map((v) => `${v}m`).join(' ')}"><span slot="progress-bar"></span></model-viewer>`,
      },
      '/visualizador.js': { contentType: 'text/javascript', body: fs.readFileSync(VISUALIZADOR) },
      '/modelo.glb': { contentType: 'model/gltf-binary', body: glb },
      '/luz.hdr': { contentType: 'image/vnd.radiance', body: luz },
    };
    await pagina.route('http://modelo.local/**', (rota) => rota.fulfill(respostas[new URL(rota.request().url()).pathname] ?? { status: 404 }));
    await pagina.goto('http://modelo.local/');
    await pagina.waitForFunction(() => (document.querySelector('model-viewer') as unknown as { loaded?: boolean } | null)?.loaded, undefined, { timeout: 60_000 });
    const png = await pagina.screenshot({ omitBackground: true });
    return await sharp(png).resize(LADO, LADO).webp({ quality: 88 }).toBuffer();
  } finally {
    await navegador.close();
  }
}
