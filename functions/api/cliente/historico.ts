import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) =>
  ROTAS['cliente/historico'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
