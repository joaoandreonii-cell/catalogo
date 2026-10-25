import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/cadastro'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
