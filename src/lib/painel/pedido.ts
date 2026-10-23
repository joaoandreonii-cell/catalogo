import type { ArquivoPublicacao, PedidoPublicar } from '../api/tipos';
import { serializarJson } from '../conteudo/serializar';
import type { Base } from './base';
import { CAMINHO_DOS_PRECOS } from '../precos/esquema';
import { CHAVES_GLOBAIS, caminhoDaFoto, caminhoGlobal, itensAlterados, precosDeTrabalho, type ChaveGlobal, type ItemAlterado, type Rascunho } from './rascunho';

/**
 * O SHA que a publicação confere. Os preços podem mudar sem a pessoa ter mexido neles (a exclusão de um produto com preço
 * os poda): aí o painel não guardou o SHA que viu, e vale o do catálogo publicado agora.
 */
function shaOriginalDe(base: Base, r: Rascunho, item: ItemAlterado): string | null {
  if (item.tipo === 'foto') return item.novo ? null : (base.arquivos[item.caminho] ?? null);
  if (item.caminho === CAMINHO_DOS_PRECOS && !(item.caminho in r.shaOriginal)) return base.arquivos[item.caminho] ?? null;
  return r.shaOriginal[item.caminho] ?? null;
}

const VERBOS = ['altera', 'cria', 'exclui'] as const;
const MAXIMO_DE_NOMES = 3;

function verboDe(item: ItemAlterado): (typeof VERBOS)[number] {
  if (item.acao === 'apagar') return 'exclui';
  return item.novo ? 'cria' : 'altera';
}

/**
 * A mensagem do commit (spec §9.5): "Painel: altera Coleira Dupla; cria Guia Reforçada (+2 alterações)".
 * Cita até 3 produtos ou arquivos globais pelo nome e conta o resto (fotos incluídas) em "+N alterações".
 */
export function mensagemAutomatica(base: Base, r: Rascunho): string {
  const itens = itensAlterados(base, r);
  const nomeados = itens.filter((i) => i.tipo !== 'foto').map((i) => ({ verbo: verboDe(i), nome: i.rotulo }));
  nomeados.sort((a, b) => VERBOS.indexOf(a.verbo) - VERBOS.indexOf(b.verbo));
  const citados = nomeados.slice(0, MAXIMO_DE_NOMES);
  const grupos = VERBOS.flatMap((verbo) => {
    const nomes = citados.filter((c) => c.verbo === verbo).map((c) => c.nome);
    return nomes.length > 0 ? [`${verbo} ${nomes.join(', ')}`] : [];
  });
  const resto = itens.length - citados.length;
  const sufixo = resto > 0 ? ` (+${resto} ${resto === 1 ? 'alteração' : 'alterações'})` : '';
  return `Painel: ${grupos.length > 0 ? grupos.join('; ') : 'altera as fotos'}${sufixo}`;
}

/**
 * O pedido de `/api/publicar` com tudo o que o rascunho muda. `blobShas` traz o SHA de cada foto nova já enviada
 * (por `/api/blob`), pelo nome do arquivo.
 */
export function montarPedido(base: Base, r: Rascunho, blobShas: Record<string, string>): PedidoPublicar {
  const arquivos: ArquivoPublicacao[] = [];
  for (const item of itensAlterados(base, r)) {
    const shaOriginal = shaOriginalDe(base, r, item);
    if (item.acao === 'apagar') {
      if (shaOriginal) arquivos.push({ caminho: item.caminho, acao: 'apagar', shaOriginal });
      continue;
    }
    if (item.tipo === 'foto') {
      const arquivo = item.rotulo;
      const blobSha = blobShas[arquivo];
      if (!blobSha) throw new Error(`A foto ${arquivo} ainda não foi enviada.`);
      arquivos.push({ caminho: caminhoDaFoto(arquivo), acao: 'gravar', blobSha, shaOriginal: null });
    } else if (item.tipo === 'produto') {
      const id = item.caminho.slice('content/produtos/'.length, -'.json'.length);
      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(r.produtos[id]), shaOriginal });
    } else {
      const chave = CHAVES_GLOBAIS.find((c) => caminhoGlobal(c) === item.caminho) as ChaveGlobal;
      // Os preços vão podados: só os de itens que continuam no catálogo.
      const valor = chave === 'precos' ? precosDeTrabalho(base, r) : r.globais[chave];
      arquivos.push({ caminho: item.caminho, acao: 'gravar', texto: serializarJson(valor), shaOriginal });
    }
  }
  return { mensagem: mensagemAutomatica(base, r), arquivos };
}

/** O que a publicação faz com um arquivo, em uma frase para a pessoa ("Cria o produto Guia Reforçada"). */
export function descricaoDoItem(item: ItemAlterado): string {
  if (item.tipo === 'foto') return item.acao === 'apagar' ? `Apaga a foto ${item.rotulo}` : `Envia a foto ${item.rotulo}`;
  if (item.tipo === 'global') return `Altera ${item.rotulo}`;
  const verbo = item.acao === 'apagar' ? 'Exclui' : item.novo ? 'Cria' : 'Altera';
  return `${verbo} o produto ${item.rotulo}`;
}
