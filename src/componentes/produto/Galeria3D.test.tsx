// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Foto } from '@/lib/conteudo/esquemas';
import type { ModeloDaPagina } from '@/lib/modelos/modelos';
import { baixarVisualizador } from '@/lib/modelos/visualizador';
import { mostrarFotoDaVariante } from './canalDaVariante';
import { Galeria } from './Galeria';

vi.mock('@/lib/modelos/visualizador', () => ({ baixarVisualizador: vi.fn() }));

const polipropileno: Foto = { arquivo: 'cinto-33333333.jpg', alt: 'Cinta de polipropileno', pontos: [{ x: 50, y: 50, texto: 'Fivela' }], variante: 'polipropileno' };
const couro: Foto = { arquivo: 'cinto-44444444.jpg', alt: 'Cinta de couro', pontos: [], variante: 'couro' };
const VARIANTES = [
  { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' },
  { id: 'couro', rotulo: 'Couro', ref: '1690' },
];
const camera = (giro: number, campo: number) => ({ giro, altura: 70, distancia: 0.5, campo, alvo: [0.1, -0.1, 0.05] });
const MODELO: ModeloDaPagina = {
  produto: 'cinto',
  variante: 'polipropileno',
  legenda: VARIANTES[0],
  descricao: 'Cinto em 3D',
  glb: '/modelos/cinto-aaaaaaaa.glb',
  luz: '/modelos/estudio-bbbbbbbb.hdr',
  miniatura: '/modelos/cinto-cccccccc.webp',
  camera: { giro: -20, altura: 74, distancia: 1, campo: 27, alvo: [0, -0.07, 0] },
  destaques: [
    { titulo: 'Porta-martelo', texto: 'Alça para o cabo.', posicao: [0, 0, 0], normal: [0, 0, 1], camera: camera(-30, 21) },
    { titulo: 'Porta-pregos', texto: 'A bolsa maior.', posicao: [0, 0, 0], normal: [0, 0, 1], camera: camera(14, 21) },
  ],
};
const QUADRADA = { largura: 1000, altura: 1000 };

/** O `<model-viewer>` de mentira: guarda o que o catálogo pede e deixa o teste disparar os eventos. */
class VisualizadorFalso extends HTMLElement {
  autoRotate = true;
  cameraTarget = '';
  cameraOrbit = '';
  turntableRotation = 0;
  updateComplete = Promise.resolve(true);
  jumpCameraToGoal = vi.fn();
  campos: string[] = [];
  set fieldOfView(valor: string) {
    this.campos.push(valor);
  }
  getCameraOrbit() {
    return { theta: Math.PI, phi: 1, radius: 1 };
  }
  /** A área de dentro do visualizador que ouve o arrasto. */
  arrastos: PointerEvent[] = [];
  constructor() {
    super();
    const area = document.createElement('div');
    area.className = 'userInput';
    area.addEventListener('pointerdown', (e) => this.arrastos.push(e));
    this.attachShadow({ mode: 'open' }).append(area);
  }
}

beforeAll(() => {
  customElements.define('model-viewer', VisualizadorFalso);
  Element.prototype.scrollIntoView = vi.fn();
});
/** Com o que o aparelho de mentira desenha em 3D, e quantos desenhos de teste ele devolveu. */
let desenho: 'placa' | 'processador' | null;
const devolver = vi.fn();
beforeEach(() => {
  vi.restoreAllMocks();
  desenho = 'placa';
  devolver.mockClear();
  vi.mocked(Element.prototype.scrollIntoView).mockClear();
  const desenhoDeTeste = { getExtension: (nome: string) => (nome === 'WEBGL_lose_context' ? { loseContext: devolver } : null) };
  const contexto = (_tipo: string, op?: WebGLContextAttributes) =>
    desenho === 'placa' || (desenho === 'processador' && !op?.failIfMajorPerformanceCaveat) ? desenhoDeTeste : null;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(contexto as never);
  vi.mocked(baixarVisualizador).mockReset().mockResolvedValue({});
});

const mostrar = (props: Partial<Parameters<typeof Galeria>[0]> = {}) =>
  render(<Galeria fotos={[polipropileno, couro]} dimensoes={[QUADRADA, QUADRADA]} variantes={VARIANTES} modelo={MODELO} {...props} />);
const mv = () => document.querySelector('model-viewer') as unknown as VisualizadorFalso;
const avisar = (tipo: string, detail: object = {}) => act(() => void mv().dispatchEvent(new CustomEvent(tipo, { detail })));
const parte = (nome: string) => within(screen.getByRole('list', { name: 'Partes do produto' })).getByRole('button', { name: nome });

async function tocarEm3D() {
  fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }));
  await waitFor(() => expect(mv()).not.toBeNull());
}
async function abrir() {
  await tocarEm3D();
  avisar('load');
}
/** Os elementos que o catálogo trouxe para a tela, na ordem. */
const trazidos = () => vi.mocked(Element.prototype.scrollIntoView).mock.contexts as Element[];

describe('Galeria com modelo 3D (spec da fase 9, §3)', () => {
  it('abre na foto, como hoje, com o botão e a miniatura 3D; nada é baixado antes do toque', () => {
    mostrar();
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver em 3D' })).toBeInTheDocument();
    const miniaturas = within(screen.getByRole('list', { name: 'Fotos do produto' })).getAllByRole('button');
    expect(miniaturas.map((b) => b.getAttribute('aria-label'))).toEqual(['Foto 1 de 2: Polipropileno', 'Foto 2 de 2: Couro', 'Modelo em 3D: Polipropileno']);
    expect(baixarVisualizador).not.toHaveBeenCalled();
    expect(mv()).toBeNull();
  });

  it('o botão só aparece na foto da variante do modelo; a miniatura aparece sempre, até com uma foto só', () => {
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 2: Couro' }));
    expect(screen.queryByRole('button', { name: 'Ver em 3D' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Modelo em 3D: Polipropileno' })).toBeInTheDocument();
  });

  it('na foto do produto todo, que não diz de que variante é, o botão aparece, e a foto continua a mesma até o 3D abrir', async () => {
    const capa: Foto = { arquivo: 'cinto-55555555.jpg', alt: 'Os dois cintos', pontos: [] };
    mostrar({ fotos: [capa, couro, polipropileno], dimensoes: [QUADRADA, QUADRADA, QUADRADA], variantes: [null, VARIANTES[1], VARIANTES[0]] });
    await tocarEm3D();
    expect(screen.getByAltText('Os dois cintos')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à foto' }));
    expect(screen.getByAltText('Os dois cintos')).toBeInTheDocument();
  });

  it('o 3D aberto pela miniatura, na foto de outra variante, passa para a foto da variante dele', async () => {
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 de 2: Couro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modelo em 3D: Polipropileno' }));
    await waitFor(() => expect(mv()).not.toBeNull());
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
  });

  it.each([
    ['o cinto', 1.05, 27, 'auto 12deg 0.4m', '8.1deg'],
    ['a coleira, bem menor', 0.42, 19, 'auto 12deg 0.16m', '5.7deg'],
  ])('o zoom acompanha o tamanho da peça: %s', async (_peca, distancia, campo, maisPerto, menorCampo) => {
    mostrar({ modelo: { ...MODELO, camera: { ...MODELO.camera, distancia, campo } } });
    await tocarEm3D();
    expect(mv()).toHaveAttribute('min-camera-orbit', maisPerto);
    expect(mv()).toHaveAttribute('min-field-of-view', menorCampo);
  });

  it('no toque, a foto fica com a barra de progresso até o modelo estar desenhado', async () => {
    mostrar();
    await tocarEm3D();
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Abrindo o 3D' })).toHaveAttribute('aria-valuenow', '10');
    expect(parte('Porta-pregos')).toBeDisabled();
    avisar('progress', { totalProgress: 0.5 });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '55');
    avisar('load');
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByAltText('Cinta de polipropileno')).toBeNull();
    expect(screen.getByRole('button', { name: 'Voltar à foto' })).toBeInTheDocument();
    expect(screen.getByText('Polipropileno · Ref. 1727')).toBeInTheDocument();
    expect(mv()).toHaveAttribute('touch-action', 'pan-y');
  });

  it('o destaque leva a câmera à peça e abre o cartão; a legenda da variante sai enquanto ele está aberto', async () => {
    mostrar();
    await abrir();
    mv().turntableRotation = Math.PI / 2;
    fireEvent.click(parte('Porta-pregos'));
    expect(screen.getByText('A bolsa maior.')).toBeInTheDocument();
    expect(screen.queryByText('Polipropileno · Ref. 1727')).toBeNull();
    expect(parte('Porta-pregos')).toHaveAttribute('aria-pressed', 'true');
    // 14° da peça mais os 90° que o giro automático já andou.
    expect(mv().cameraOrbit).toBe('104deg 70deg 0.5m');
    expect(mv().cameraTarget).toBe('0.1m -0.1m 0.05m');
    expect(mv().autoRotate).toBe(false);
  });

  it('de um destaque para outro com o mesmo zoom, o zoom é pedido de novo (a pessoa pode ter mexido nele)', async () => {
    mostrar();
    await abrir();
    fireEvent.click(parte('Porta-pregos'));
    fireEvent.click(parte('Porta-martelo'));
    expect(screen.getByText('Alça para o cabo.')).toBeInTheDocument();
    expect(mv().campos).toEqual(['auto', '21deg', 'auto', '21deg']);
  });

  it.each([
    ['"Fechar"', () => fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))],
    ['a tecla Esc', () => fireEvent.keyDown(window, { key: 'Escape' })],
  ])('%s fecha o cartão, devolve o foco ao item da lista e volta para a vista inteira, do lado em que a pessoa está', async (_nome, fechar) => {
    mostrar();
    await abrir();
    fireEvent.click(screen.getByTestId('marcador-B'));
    expect(screen.getByText('A bolsa maior.')).toBeInTheDocument();
    fechar();
    expect(screen.queryByText('A bolsa maior.')).toBeNull();
    expect(parte('Porta-pregos')).toHaveFocus();
    expect(mv().cameraOrbit).toBe('180deg 74deg 1m');
    expect(mv().cameraTarget).toBe('0m -0.07m 0m');
  });

  it('o giro automático para na primeira vez que a pessoa mexe', async () => {
    mostrar();
    await abrir();
    avisar('camera-change', { source: 'automatic' });
    expect(mv().autoRotate).toBe(true);
    avisar('camera-change', { source: 'user-interaction' });
    expect(mv().autoRotate).toBe(false);
  });

  it.each([
    ['quem pediu menos movimento', () => void vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)],
    ['um computador sem placa de vídeo, em que o giro travaria a página', () => void (desenho = 'processador')],
  ])('%s: o modelo não gira sozinho, e a câmera chega ao destaque sem animação', async (_nome, preparar) => {
    preparar();
    mostrar();
    await abrir();
    expect(mv()).not.toHaveAttribute('auto-rotate');
    mv().jumpCameraToGoal.mockClear();
    fireEvent.click(parte('Porta-pregos'));
    await waitFor(() => expect(mv().jumpCameraToGoal).toHaveBeenCalled());
  });

  it('a grade: mexer em "Couro" volta para a foto do couro; mexer em "Polipropileno" deixa o 3D aberto', async () => {
    mostrar();
    await abrir();
    act(() => mostrarFotoDaVariante('polipropileno'));
    expect(mv()).not.toBeNull();
    act(() => mostrarFotoDaVariante('couro'));
    expect(mv()).toBeNull();
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });

  it('o 3D aberto pela miniatura num produto sem foto dessa variante também volta quando a grade pede o couro', async () => {
    mostrar({ fotos: [couro], dimensoes: [QUADRADA], variantes: [VARIANTES[1]] });
    fireEvent.click(screen.getByRole('button', { name: 'Modelo em 3D: Polipropileno' }));
    await waitFor(() => expect(mv()).not.toBeNull());
    avisar('load');
    act(() => mostrarFotoDaVariante('couro'));
    expect(mv()).toBeNull();
    expect(screen.getByAltText('Cinta de couro')).toBeInTheDocument();
  });

  it('"Voltar à foto" antes de terminar cancela; um download que chega depois não abre nada', async () => {
    let chegar = () => {};
    vi.mocked(baixarVisualizador).mockReturnValue(new Promise((pronto) => (chegar = () => pronto({}))));
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à foto' }));
    await act(async () => chegar());
    expect(mv()).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ponto A: Fivela' })).toBeInTheDocument();
  });

  it('a conexão cai no meio: a foto fica, com um aviso, e a nova tentativa pede o modelo por outro endereço', async () => {
    mostrar();
    await tocarEm3D();
    expect(mv()).toHaveAttribute('src', '/modelos/cinto-aaaaaaaa.glb');
    avisar('error', { type: 'loadfailure' });
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('O 3D não abriu. Confira a conexão e toque de novo em “Ver em 3D”.');
    await tocarEm3D();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(mv()).toHaveAttribute('src', '/modelos/cinto-aaaaaaaa.glb?1');
  });

  it('o próprio visualizador não baixa: mesmo aviso, e dá para tentar de novo', async () => {
    vi.mocked(baixarVisualizador).mockRejectedValueOnce(new Error('sem rede'));
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('O 3D não abriu.'));
    await abrir();
    expect(screen.getByRole('button', { name: 'Voltar à foto' })).toBeInTheDocument();
  });

  it('o aparelho perde o vídeo com o 3D aberto: volta a foto, com um aviso que não fala em conexão', async () => {
    mostrar();
    await abrir();
    avisar('error', { type: 'webglcontextlost' });
    expect(screen.getByAltText('Cinta de polipropileno')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('O 3D parou. Toque de novo em “Ver em 3D”.');
  });

  it('clique duplo em "Ver em 3D": o segundo clique cai no "Voltar à foto" e não fecha o 3D que mal começou a abrir', async () => {
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }), { detail: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à foto' }), { detail: 2 });
    await waitFor(() => expect(mv()).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à foto' }), { detail: 1 });
    expect(mv()).toBeNull();
  });

  it('ao abrir, pede mais um desenho: depois de o aparelho perder o vídeo, o primeiro sai em branco, e sem o giro não viria outro', async () => {
    mostrar();
    await tocarEm3D();
    expect(mv().jumpCameraToGoal).not.toHaveBeenCalled();
    avisar('load');
    expect(mv().jumpCameraToGoal).toHaveBeenCalledTimes(1);
  });

  it('o teste do aparelho devolve os desenhos que pediu: o navegador só aceita alguns por página', () => {
    desenho = 'processador';
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }));
    // Sem placa, só o segundo pedido volta com um desenho.
    expect(devolver).toHaveBeenCalledTimes(1);
  });

  it('cada marcador diz ao visualizador para onde a peça olha e por onde avisar que ela está na frente', async () => {
    mostrar();
    await abrir();
    for (const letra of ['A', 'B']) {
      expect(screen.getByTestId(`marcador-${letra}`)).toHaveAttribute('data-normal', '0 0 1');
      expect(screen.getByTestId(`marcador-${letra}`)).toHaveAttribute('data-visibility-attribute', 'na-frente');
    }
  });

  it('o leitor de tela ouve o lado do modelo e a instrução de uso em português', async () => {
    mostrar();
    await tocarEm3D();
    const falas = JSON.parse(mv().getAttribute('a11y')!);
    expect(falas.front).toBe('Visto de frente');
    expect(falas['upper-back']).toBe('Visto de trás, por cima');
    expect(falas['interaction-prompt']).toBe('Use o mouse, o toque ou as setas do teclado para girar.');
  });

  it('um toque simples no modelo não tira o cinto do lugar', async () => {
    mostrar();
    await tocarEm3D();
    expect(mv()).toHaveAttribute('disable-tap');
  });

  it.each([
    ['pelo marcador', () => screen.getByTestId('marcador-B')],
    ['pela lista', () => parte('Porta-pregos')],
  ])('o cartão aberto %s é trazido para a tela', async (_nome, onde) => {
    mostrar();
    await abrir();
    fireEvent.click(onde());
    expect(trazidos().at(-1)).toContainElement(screen.getByText('A bolsa maior.'));
    expect(trazidos().at(-1)).not.toContainElement(mv() as unknown as HTMLElement);
  });

  it.each(['Ver em 3D', 'Modelo em 3D: Polipropileno'])('"%s" traz o quadro para a tela', async (nome) => {
    mostrar();
    expect(trazidos()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: nome }));
    await waitFor(() => expect(mv()).not.toBeNull());
    expect(trazidos()).toHaveLength(1);
    expect(trazidos()[0]).toContainElement(mv() as unknown as HTMLElement);
  });

  it('só o Esc fecha o cartão, e só quando não é de outra parte da página: o foco fica onde a pessoa está', async () => {
    render(<input aria-label="Quantidade" />);
    mostrar();
    await abrir();
    fireEvent.click(parte('Porta-pregos'));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByText('A bolsa maior.')).toBeInTheDocument();
    const quantidade = screen.getByLabelText('Quantidade');
    quantidade.focus();
    fireEvent.keyDown(quantidade, { key: 'Escape' });
    expect(screen.getByText('A bolsa maior.')).toBeInTheDocument();
    expect(quantidade).toHaveFocus();
    parte('Porta-martelo').focus();
    fireEvent.keyDown(parte('Porta-martelo'), { key: 'Escape' });
    expect(screen.queryByText('A bolsa maior.')).toBeNull();
    expect(parte('Porta-pregos')).toHaveFocus();
  });

  it('o arrasto que começa num marcador gira o modelo; o tremor de um toque, não', async () => {
    mostrar();
    await abrir();
    const marcador = screen.getByTestId('marcador-B');
    fireEvent.pointerDown(marcador, { pointerId: 7, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(marcador, { pointerId: 7, clientX: 103, clientY: 101 });
    expect(mv().arrastos).toHaveLength(0);
    fireEvent.pointerMove(marcador, { pointerId: 7, clientX: 88, clientY: 101 });
    fireEvent.pointerMove(marcador, { pointerId: 7, clientX: 70, clientY: 101 });
    // Uma vez só, com o dedo no lugar em que ele pousou: dali em diante quem ouve é o visualizador.
    expect(mv().arrastos.map((e) => [e.pointerId, e.clientX, e.clientY])).toEqual([[7, 100, 100]]);
    fireEvent.pointerDown(marcador, { pointerId: 8, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(marcador, { pointerId: 8, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(marcador, { pointerId: 8, clientX: 60, clientY: 100 });
    expect(mv().arrastos).toHaveLength(1);
  });

  it('aparelho sem WebGL 2: avisa sem baixar nada', () => {
    desenho = null;
    mostrar();
    fireEvent.click(screen.getByRole('button', { name: 'Ver em 3D' }));
    expect(screen.getByRole('status')).toHaveTextContent('Este aparelho não consegue mostrar o 3D. A foto continua aqui.');
    expect(baixarVisualizador).not.toHaveBeenCalled();
  });
});
