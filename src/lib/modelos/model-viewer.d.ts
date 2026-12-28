import type { ModelViewerElement } from '@google/model-viewer';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

/** O `<model-viewer>` no JSX, com os atributos que o catálogo usa. Só tipos: o visualizador é baixado no toque (Quadro3D). */
type Atributos = {
  src: string;
  alt: string;
  a11y: string;
  loading: 'eager';
  'environment-image': string;
  'shadow-intensity': string;
  'interaction-prompt': 'none';
  'camera-controls': boolean;
  'disable-tap': boolean;
  'touch-action': 'pan-y';
  'auto-rotate': boolean;
  'auto-rotate-delay': string;
  'rotation-per-second': string;
  'interpolation-decay': string;
  'camera-orbit': string;
  'camera-target': string;
  'field-of-view': string;
  'min-camera-orbit': string;
  'max-camera-orbit': string;
  'min-field-of-view': string;
  'max-field-of-view': string;
};

declare module 'react' {
  interface HTMLAttributes<T> {
    /** Num marcador: o visualizador liga e desliga `data-<nome>` nele, conforme a peça está na frente ou atrás. */
    'data-visibility-attribute'?: string;
  }
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': DetailedHTMLProps<HTMLAttributes<ModelViewerElement>, ModelViewerElement> & Atributos;
    }
  }
}
