import type { Base } from './base';
import {
  CHAVES_GLOBAIS,
  ROTULO_GLOBAL,
  caminhoDoProduto,
  caminhoGlobal,
  descartarItem,
  estaVazio,
  igualJson,
  normalizar,
  valorPublicado,
  type Rascunho,
} from './rascunho';

export type Conflito = {
  caminho: string;
  tipo: 'produto' | 'global';
  /** O nome do produto ou "Cores", "Linhas"…: o que a pessoa reconhece. */
  rotulo: string;
  motivo: 'alterado' | 'apagado-por-outro' | 'criado-por-outro';
  /** O que o rascunho queria fazer com o arquivo. */
  minha: 'gravar' | 'apagar';
};

export type Reconciliacao = {
  rascunho: Rascunho;
  /** Arquivos mexidos no rascunho que também mudaram no catálogo publicado e ainda pedem uma decisão. */
  conflitos: Conflito[];
  /** O que o rascunho queria e o catálogo publicado já tem (uma publicação que deu 5xx, ou outro aparelho): saiu do rascunho. */
  jaPublicados: string[];
  /** O catálogo publicado mudou desde a última vez que o rascunho foi atualizado. */
  desatualizado: boolean;
};

/**
 * Confere cada arquivo do rascunho com o catálogo publicado agora (spec §9.5 e §10). O arquivo que não mudou lá
 * segue normal. O que mudou lá e é igual ao meu já está publicado e sai do rascunho. O que mudou lá e é diferente
 * é um conflito, para a pessoa resolver com `manterMinha` ou `descartarItem` antes de publicar.
 */
export function reconciliar(r: Rascunho, base: Base): Reconciliacao {
  let atual = r;
  const conflitos: Conflito[] = [];
  const jaPublicados: string[] = [];
  const desatualizado = r.baseSha !== base.sha && !estaVazio(r);

  function conferir<T>(caminho: string, rotulo: string, tipo: Conflito['tipo'], minha: T | null, publicado: T | undefined) {
    const original = r.shaOriginal[caminho] ?? null;
    if ((base.arquivos[caminho] ?? null) === original) return;
    if (minha === null ? publicado === undefined : publicado !== undefined && igualJson(minha, publicado)) {
      jaPublicados.push(rotulo);
      atual = descartarItem(atual, base, caminho);
      return;
    }
    let motivo: Conflito['motivo'] = 'alterado';
    if (minha !== null && publicado === undefined) motivo = 'apagado-por-outro';
    else if (minha !== null && original === null) motivo = 'criado-por-outro';
    conflitos.push({ caminho, tipo, rotulo, motivo, minha: minha === null ? 'apagar' : 'gravar' });
  }

  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    conferir(caminhoDoProduto(id), produto?.nome || publicado?.nome || id, 'produto', produto, publicado);
  }
  for (const chave of CHAVES_GLOBAIS) {
    const minha = r.globais[chave];
    if (minha !== undefined) conferir(caminhoGlobal(chave), ROTULO_GLOBAL[chave], 'global', minha, valorPublicado(base, chave));
  }
  return { rascunho: normalizar({ ...atual, baseSha: base.sha }, base), conflitos, jaPublicados, desatualizado };
}
