import type { Conflito } from './reconciliar';

export const ROTA_DE_ENTRADA = '/admin/entrar';

/** As telas do painel (spec §9.1 e §9.2), na ordem do menu. `curto` cabe na barra de baixo do celular. */
export const TELAS = [
  { href: '/admin', rotulo: 'Produtos', curto: 'Produtos' },
  { href: '/admin/precos', rotulo: 'Preços', curto: 'Preços' },
  { href: '/admin/clientes', rotulo: 'Clientes', curto: 'Clientes' },
  { href: '/admin/linhas', rotulo: 'Linhas e categorias', curto: 'Linhas' },
  { href: '/admin/cores', rotulo: 'Cores', curto: 'Cores' },
  { href: '/admin/configuracoes', rotulo: 'Configurações', curto: 'Config.' },
  { href: '/admin/historico', rotulo: 'Histórico', curto: 'Histórico' },
] as const;

/** A tela do menu a que um caminho pertence (o editor de produto é parte de "Produtos"). */
export function telaDoCaminho(caminho: string): (typeof TELAS)[number]['href'] | null {
  if (caminho === '/admin' || caminho.startsWith('/admin/produto')) return '/admin';
  return TELAS.find((t) => t.href === caminho)?.href ?? null;
}

/**
 * Para onde voltar depois de entrar. Só vale um caminho de dentro do painel: nada de outro site (`//outro.com`,
 * `https://…`, barras invertidas) e nunca a própria tela de entrada.
 */
export function caminhoDeRetorno(voltar: string | null | undefined): string {
  if (typeof voltar !== 'string' || !/^\/admin(?:[/?#]|$)/.test(voltar)) return '/admin';
  if (/[\\\u0000-\u001f]/.test(voltar) || voltar.startsWith('//')) return '/admin';
  if (/^\/admin\/entrar(?:[/?#]|$)/.test(voltar)) return '/admin';
  return voltar;
}

/** O endereço da tela de entrada que depois traz a pessoa de volta para `atual` (uma sessão que acabou no meio do trabalho). */
export function enderecoDeEntrada(atual: string): string {
  const destino = caminhoDeRetorno(atual);
  return destino === '/admin' ? ROTA_DE_ENTRADA : `${ROTA_DE_ENTRADA}?voltar=${encodeURIComponent(destino)}`;
}

export type TextosDoConflito = { descricao: string; manter: string; descartar: string };

/** O que a pessoa lê num conflito do rascunho (spec §12): o que houve e as duas saídas. */
export function textosDoConflito(c: Conflito): TextosDoConflito {
  if (c.minha === 'apagar') {
    return {
      descricao: 'Você excluiu este produto, mas outra publicação o alterou.',
      manter: 'Excluir mesmo assim',
      descartar: 'Manter o produto como está publicado',
    };
  }
  if (c.motivo === 'apagado-por-outro') {
    return {
      descricao: 'Outra publicação excluiu este item.',
      manter: 'Manter a minha versão (o item volta)',
      descartar: 'Aceitar a exclusão (descarta as minhas alterações)',
    };
  }
  if (c.motivo === 'criado-por-outro') {
    // Só os preços chegam aqui como arquivo global: os outros quatro já existem desde o começo.
    return {
      descricao: c.tipo === 'global' ? 'Outra publicação também criou os preços.' : 'Outra publicação criou um item com o mesmo nome interno.',
      manter: 'Manter a minha versão (substitui a outra)',
      descartar: 'Descartar o meu',
    };
  }
  return {
    descricao: 'Outra publicação também alterou este item.',
    manter: 'Manter a minha versão',
    descartar: 'Descartar minhas alterações neste item',
  };
}
