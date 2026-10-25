import type { Config, Conteudo, Produto } from '../conteudo/esquemas';
import type { Precos } from '../precos/esquema';
import { podarPrecos } from '../precos/operacoes';
import type { Base } from './base';

/**
 * O rascunho do painel (spec §9.5): só o que mudou, sobreposto ao catálogo publicado (a `Base`).
 * Assim, ao abrir com um catálogo publicado mais novo, o que não foi mexido já vem atualizado.
 */
export type ChaveGlobal = 'config' | 'linhas' | 'categorias' | 'cores' | 'precos';
/** O valor de cada arquivo global. Os preços ficam fora do `Conteudo` (o site nunca os vê), mas no rascunho são um global como os outros. */
export type ValoresGlobais = Pick<Conteudo, 'config' | 'linhas' | 'categorias' | 'cores'> & { precos: Precos };
export type GlobaisDoRascunho = Partial<ValoresGlobais>;

export type Rascunho = {
  versao: 1;
  /** O commit do catálogo publicado em que o rascunho foi atualizado pela última vez. */
  baseSha: string;
  iniciadoEm: string;
  /** Produto alterado ou criado; `null` é produto excluído. */
  produtos: Record<string, Produto | null>;
  globais: GlobaisDoRascunho;
  /** Fotos novas (já reduzidas), pelo nome do arquivo. */
  fotos: Record<string, Blob>;
  /** SHA do blob que o painel viu de cada arquivo alterado (`null` se o arquivo é novo): é o `shaOriginal` da publicação. */
  shaOriginal: Record<string, string | null>;
};

export const caminhoDoProduto = (id: string) => `content/produtos/${id}.json`;
export const caminhoDaFoto = (arquivo: string) => `content/fotos/${arquivo}`;
export const caminhoGlobal = (chave: ChaveGlobal) => `content/${chave}.json`;
export const CHAVES_GLOBAIS: readonly ChaveGlobal[] = ['config', 'linhas', 'categorias', 'cores', 'precos'];

/** O valor publicado de um arquivo global. */
export function valorPublicado<K extends ChaveGlobal>(base: Base, chave: K): ValoresGlobais[K] {
  return (chave === 'precos' ? base.precos : base.conteudo[chave as Exclude<ChaveGlobal, 'precos'>]) as ValoresGlobais[K];
}

export function rascunhoVazio(base: Base, agora: Date = new Date()): Rascunho {
  return { versao: 1, baseSha: base.sha, iniciadoEm: agora.toISOString(), produtos: {}, globais: {}, fotos: {}, shaOriginal: {} };
}

/** Igualdade de dados JSON, sem depender da ordem das chaves. */
export function igualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => igualJson(item, b[i]));
  const ca = Object.keys(a as object);
  const cb = Object.keys(b as object);
  if (ca.length !== cb.length) return false;
  return ca.every((chave) => chave in (b as object) && igualJson((a as Record<string, unknown>)[chave], (b as Record<string, unknown>)[chave]));
}

/** Os nomes das fotos que o conteúdo cita: as dos produtos e as de abertura das linhas. */
export function fotosEmUso(conteudo: Conteudo): Set<string> {
  const usadas = new Set<string>();
  for (const produto of conteudo.produtos) for (const foto of produto.fotos) usadas.add(foto.arquivo);
  for (const linha of conteudo.linhas) if (linha.fotoAbertura) usadas.add(linha.fotoAbertura);
  return usadas;
}

/**
 * O rascunho volta do IndexedDB como foi gravado, sem passar pelo esquema: um guardado antes de um campo opcional existir
 * (o slogan, da fase 7a; a razão social e o CNPJ, da 8b2) não o traz, e o `Config` promete texto. Aqui o campo que falta ganha o
 * padrão do esquema.
 */
function configDoRascunho(config: Config): Config {
  const { slogan = '', razaoSocial = '', cnpj = '' } = config.loja as Partial<Config['loja']>;
  if (config.loja.slogan === slogan && config.loja.razaoSocial === razaoSocial && config.loja.cnpj === cnpj) return config;
  return { ...config, loja: { ...config.loja, slogan, razaoSocial, cnpj } };
}

/** O catálogo como o painel o mostra: a base publicada com as alterações do rascunho por cima. */
export function conteudoDeTrabalho(base: Base, r: Rascunho): Conteudo {
  const { conteudo } = base;
  const produtos = conteudo.produtos.filter((p) => r.produtos[p.id] !== null).map((p) => r.produtos[p.id] ?? p);
  const novos = Object.values(r.produtos).filter((p): p is Produto => p !== null && !conteudo.produtos.some((b) => b.id === p.id));
  return {
    config: r.globais.config ? configDoRascunho(r.globais.config) : conteudo.config,
    linhas: r.globais.linhas ?? conteudo.linhas,
    categorias: r.globais.categorias ?? conteudo.categorias,
    cores: r.globais.cores ?? conteudo.cores,
    produtos: [...produtos, ...novos],
  };
}

/**
 * Os preços como o painel os mostra e os publica: os do rascunho (ou os publicados) só dos itens que existem no catálogo
 * de trabalho. Excluir um produto ou um tamanho tira o preço dele na mesma publicação, sem apagar o que a pessoa digitou:
 * se ela desfizer a exclusão, o preço volta.
 */
export function precosDeTrabalho(base: Base, r: Rascunho): Precos {
  return podarPrecos(r.globais.precos ?? base.precos, conteudoDeTrabalho(base, r));
}

/** Tira do rascunho o que voltou a ser igual ao publicado, as fotos novas que ninguém cita (ou que já estão publicadas) e os SHAs que sobraram. */
export function normalizar(r: Rascunho, base: Base): Rascunho {
  const produtos: Rascunho['produtos'] = {};
  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    if (produto === null ? !publicado : publicado && igualJson(produto, publicado)) continue;
    produtos[id] = produto;
  }
  const globais: GlobaisDoRascunho = {};
  for (const chave of CHAVES_GLOBAIS) {
    const valor = r.globais[chave];
    if (valor !== undefined && !igualJson(valor, valorPublicado(base, chave))) (globais as Record<string, unknown>)[chave] = valor;
  }
  const semFotos: Rascunho = { ...r, produtos, globais };
  const usadas = fotosEmUso(conteudoDeTrabalho(base, semFotos));
  // Os bytes de uma foto só ficam enquanto alguém a cita e ela ainda não está no repositório.
  const fotos = Object.fromEntries(Object.entries(r.fotos).filter(([arquivo]) => usadas.has(arquivo) && !(caminhoDaFoto(arquivo) in base.arquivos)));
  const alterados = new Set([...Object.keys(produtos).map(caminhoDoProduto), ...Object.keys(globais).map((c) => caminhoGlobal(c as ChaveGlobal))]);
  const shaOriginal = Object.fromEntries(Object.entries(r.shaOriginal).filter(([caminho]) => alterados.has(caminho)));
  return { ...r, produtos, globais, fotos, shaOriginal };
}

/** Guarda o SHA original na primeira vez que o arquivo é alterado (e não o troca nas seguintes). */
function comShaOriginal(r: Rascunho, base: Base, caminho: string): Rascunho['shaOriginal'] {
  return caminho in r.shaOriginal ? r.shaOriginal : { ...r.shaOriginal, [caminho]: base.arquivos[caminho] ?? null };
}

export function definirProduto(r: Rascunho, base: Base, produto: Produto): Rascunho {
  const caminho = caminhoDoProduto(produto.id);
  const novo = normalizar({ ...r, produtos: { ...r.produtos, [produto.id]: produto }, shaOriginal: comShaOriginal(r, base, caminho) }, base);
  // Um produto novo que pega o id de um excluído no mesmo rascunho é "item novo": começa sem preço, sem herdar os do excluído.
  const precos = r.globais.precos ?? base.precos;
  if (r.produtos[produto.id] !== null || !(produto.id in precos.precos)) return novo;
  const { [produto.id]: _herdados, ...semOProduto } = precos.precos;
  return definirGlobal(novo, base, 'precos', { precos: semOProduto });
}

/** Exclui um produto publicado (vira `null`) ou esquece um produto que só existia no rascunho. */
export function excluirProduto(r: Rascunho, base: Base, id: string): Rascunho {
  const publicado = base.conteudo.produtos.some((p) => p.id === id);
  const produtos = { ...r.produtos };
  if (publicado) produtos[id] = null;
  else delete produtos[id];
  return normalizar({ ...r, produtos, shaOriginal: publicado ? comShaOriginal(r, base, caminhoDoProduto(id)) : r.shaOriginal }, base);
}

export function definirGlobal<K extends ChaveGlobal>(r: Rascunho, base: Base, chave: K, valor: ValoresGlobais[K]): Rascunho {
  return normalizar({ ...r, globais: { ...r.globais, [chave]: valor }, shaOriginal: comShaOriginal(r, base, caminhoGlobal(chave)) }, base);
}

/** Guarda os bytes de uma foto nova. Quem a cita (`definirProduto` ou `definirGlobal`) vem logo depois; sem citação, ela some na próxima alteração. */
export function guardarFoto(r: Rascunho, arquivo: string, bytes: Blob): Rascunho {
  return { ...r, fotos: { ...r.fotos, [arquivo]: bytes } };
}

/** Desiste das alterações de um arquivo (produto ou arquivo global): "Descartar minhas alterações neste item". */
export function descartarItem(r: Rascunho, base: Base, caminho: string): Rascunho {
  const produtos = { ...r.produtos };
  const globais = { ...r.globais };
  for (const id of Object.keys(produtos)) if (caminhoDoProduto(id) === caminho) delete produtos[id];
  for (const chave of CHAVES_GLOBAIS) if (caminhoGlobal(chave) === caminho) delete globais[chave];
  return normalizar({ ...r, produtos, globais }, base);
}

/** Aceita o catálogo publicado mais novo como ponto de partida de um arquivo e mantém a minha versão dele: "Manter a minha versão". */
export function manterMinha(r: Rascunho, base: Base, caminho: string): Rascunho {
  return { ...r, shaOriginal: { ...r.shaOriginal, [caminho]: base.arquivos[caminho] ?? null } };
}

/** O produto como o painel o mostra agora (o do rascunho ou, se não foi mexido, o publicado). */
export function produtoAtual(base: Base, r: Rascunho, id: string): Produto | undefined {
  const mexido = r.produtos[id];
  if (mexido !== undefined) return mexido ?? undefined;
  return base.conteudo.produtos.find((p) => p.id === id);
}

export function estaVazio(r: Rascunho): boolean {
  return Object.keys(r.produtos).length === 0 && Object.keys(r.globais).length === 0 && Object.keys(r.fotos).length === 0;
}

/** As fotos que o catálogo publicado usava e o de trabalho já não usa: saem no mesmo commit (spec §9.3). */
export function fotosOrfas(base: Base, r: Rascunho): string[] {
  const usadasAgora = fotosEmUso(conteudoDeTrabalho(base, r));
  return [...fotosEmUso(base.conteudo)].filter((arquivo) => !usadasAgora.has(arquivo) && caminhoDaFoto(arquivo) in base.arquivos).sort();
}

export type ItemAlterado = {
  caminho: string;
  tipo: 'produto' | 'global' | 'foto';
  acao: 'gravar' | 'apagar';
  /** Para a pessoa: o nome do produto, "Cores", o nome do arquivo da foto. */
  rotulo: string;
  /** O arquivo ainda não existe no catálogo publicado. */
  novo: boolean;
};

export const ROTULO_GLOBAL: Record<ChaveGlobal, string> = {
  config: 'Configurações',
  linhas: 'Linhas',
  categorias: 'Categorias',
  cores: 'Cores',
  precos: 'Preços',
};

/** Os preços mudam na publicação quando a pessoa os mexeu ou quando um produto ou tamanho com preço foi excluído. */
export function precosMudam(base: Base, r: Rascunho): boolean {
  return !igualJson(precosDeTrabalho(base, r), base.precos);
}

/** Cada arquivo que a publicação mexe, na ordem: produtos, arquivos globais, fotos novas e fotos apagadas. */
export function itensAlterados(base: Base, r: Rascunho): ItemAlterado[] {
  const itens: ItemAlterado[] = [];
  for (const [id, produto] of Object.entries(r.produtos)) {
    const publicado = base.conteudo.produtos.find((p) => p.id === id);
    itens.push({
      caminho: caminhoDoProduto(id),
      tipo: 'produto',
      acao: produto === null ? 'apagar' : 'gravar',
      rotulo: (produto ?? publicado)?.nome || id,
      novo: !publicado,
    });
  }
  for (const chave of CHAVES_GLOBAIS) {
    const muda = chave === 'precos' ? precosMudam(base, r) : r.globais[chave] !== undefined;
    const caminho = caminhoGlobal(chave);
    if (muda) itens.push({ caminho, tipo: 'global', acao: 'gravar', rotulo: ROTULO_GLOBAL[chave], novo: !(caminho in base.arquivos) });
  }
  const usadas = fotosEmUso(conteudoDeTrabalho(base, r));
  // Uma foto com esse nome que já está no repositório já foi publicada (um envio que deu 5xx, por exemplo): não vai de novo.
  for (const arquivo of Object.keys(r.fotos).filter((a) => usadas.has(a) && !(caminhoDaFoto(a) in base.arquivos)).sort()) {
    itens.push({ caminho: caminhoDaFoto(arquivo), tipo: 'foto', acao: 'gravar', rotulo: arquivo, novo: true });
  }
  for (const arquivo of fotosOrfas(base, r)) {
    itens.push({ caminho: caminhoDaFoto(arquivo), tipo: 'foto', acao: 'apagar', rotulo: arquivo, novo: false });
  }
  return itens;
}

export const contarAlteracoes = (base: Base, r: Rascunho): number => itensAlterados(base, r).length;
