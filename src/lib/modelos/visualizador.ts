/** Baixa o `<model-viewer>`. Fica num arquivo à parte para os testes poderem trocar o download. */
export const baixarVisualizador = (): Promise<unknown> => import('@google/model-viewer');
